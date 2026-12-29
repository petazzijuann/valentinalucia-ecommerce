import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { notifyAdmin } from "@/lib/telegram/notify";

// Solo se aceptan archivos subidos por /api/upload (nuestro Cloudinary): si no,
// se podría guardar cualquier link para que lo abra el administrador.
const PROOF_PREFIX = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;

function decodeURIComponentSafe(u: string): string {
  try { return decodeURIComponent(u); } catch { return u; }
}

const schema = z.object({
  payment_proof_url: z.string().url().max(500).refine(
    (u) => u.startsWith(PROOF_PREFIX) && decodeURIComponentSafe(u).includes("/VALENTINA LUCIA/comprobantes/"),
    "Comprobante inválido"
  ),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }

  // Solo se guarda el comprobante subido por el cliente. NO se confirma el
  // pago ni se despacha automáticamente: un administrador debe verificar el
  // comprobante y confirmar desde el panel (PATCH /api/admin/orders/[id]).
  // De lo contrario, cualquiera con el ID de un pedido podría marcarlo pago.
  const saved = await prisma.order.updateMany({
    where: { id, status: "pending_payment" },
    data: { payment_proof_url: parsed.data.payment_proof_url },
  });
  if (saved.count === 0) {
    return NextResponse.json({ error: "Este pedido ya fue procesado" }, { status: 409 });
  }

  after(() => notifyAdmin(
    `🧾 Comprobante del pedido #${id.slice(0, 8).toUpperCase()} (${order.customer_name}):\n${parsed.data.payment_proof_url}`
  ));

  return NextResponse.json({ ok: true });
}
