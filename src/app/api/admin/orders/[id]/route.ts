import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireAdmin } from "@/lib/auth/admin";
import { cancelOrder, fulfillOrder } from "@/lib/orders/fulfill";

const schema = z.object({
  action: z.enum(["confirm", "reject", "ship", "deliver"]),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id }, select: { payment_method: true } });
  if (!order) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  // Cada paso solo vale desde el anterior: un doble clic no hace nada.
  const advance = async (from: string[], status: string) =>
    (await prisma.order.updateMany({ where: { id, status: { in: from } }, data: { status } })).count === 1;

  const { action } = parsed.data;
  const done =
    action === "confirm" ? await fulfillOrder(id, order.payment_method) :
    action === "reject"  ? await cancelOrder(id) :
    action === "ship"    ? await advance(["payment_confirmed"], "shipped") :
                           await advance(["payment_confirmed", "shipped"], "delivered");
  if (!done) {
    return NextResponse.json(
      { error: "Este pedido ya había cambiado de estado. Actualizamos la lista." },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const deletable = ["pending_payment", "cancelled"];
  if (!deletable.includes(order.status)) {
    return NextResponse.json(
      { error: "Solo se pueden eliminar pedidos pendientes o cancelados" },
      { status: 409 }
    );
  }

  // Si estaba pendiente, primero se cancela: así vuelven el stock y el cupón.
  if (order.status === "pending_payment") await cancelOrder(id);

  // El filtro evita borrar un pedido que se haya confirmado en este instante.
  const deleted = await prisma.order.deleteMany({ where: { id, status: "cancelled" } });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "El pedido se confirmó recién y ya no se puede eliminar" }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
