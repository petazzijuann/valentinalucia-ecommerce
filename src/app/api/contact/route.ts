import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { notifyAdmin } from "@/lib/telegram/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  nombre:  z.string().trim().min(2, "Nombre demasiado corto").max(120),
  email:   z.string().trim().toLowerCase().email("Email inválido").max(200),
  asunto:  z.string().trim().max(100).optional(),
  mensaje: z.string().trim().min(10, "Mensaje demasiado corto").max(1000, "El mensaje es demasiado largo"),
});

const TOO_MANY = { error: "Demasiados mensajes. Intentá de nuevo en una hora." };

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first.message, field: String(first.path[0]) }, { status: 400 });
  }
  if (!rateLimit(`contact:${clientIp(request)}`, 5, 60 * 60_000)) {
    return NextResponse.json(TOO_MANY, { status: 429 });
  }

  const { nombre, email, asunto, mensaje } = parsed.data;

  try {
    // Además, máximo 3 mensajes por email en la última hora.
    const recentCount = await prisma.contactMessage.count({
      where: { email, created_at: { gte: new Date(Date.now() - 3_600_000) } },
    });
    if (recentCount >= 3) return NextResponse.json(TOO_MANY, { status: 429 });

    await prisma.contactMessage.create({ data: { nombre, email, asunto, mensaje } });
  } catch (err) {
    console.error("Contacto:", err);
    return NextResponse.json({ error: "No pudimos enviar tu mensaje. Probá de nuevo." }, { status: 500 });
  }

  after(() => notifyAdmin(
    `📩 Nuevo mensaje de contacto\n\nNombre: ${nombre}\nEmail: ${email}\n` +
    (asunto ? `Asunto: ${asunto}\n` : "") +
    `\n${mensaje}`
  ));

  return NextResponse.json({ ok: true });
}
