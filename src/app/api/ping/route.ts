import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Para saber si la web responde. No muestra nada de la configuración. */
export function GET() {
  return NextResponse.json({ ok: true, time: new Date().toISOString() });
}
