import { NextRequest, NextResponse } from "next/server";
import { bot } from "@/lib/telegram/bot";
import { safeCompareSecret } from "@/lib/security";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const secret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
  if (!safeCompareSecret(secret, process.env.TELEGRAM_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  // Siempre se responde OK: si no, Telegram reenvía el mismo mensaje una y
  // otra vez, y una venta podría registrarse dos veces.
  try {
    await bot.handleUpdate(body);
  } catch (err) {
    console.error("Bot de Telegram:", err instanceof Error ? err.message : err);
  }
  return NextResponse.json({ ok: true });
}
