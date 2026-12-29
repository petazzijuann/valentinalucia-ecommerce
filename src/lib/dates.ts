/**
 * Fechas en horario argentino (UTC-3, sin horario de verano). El servidor
 * corre en UTC: sin esto, las ventas después de las 21 h caían en el día
 * siguiente y "este mes" arrancaba tres horas antes.
 */
const OFFSET_MS = 3 * 60 * 60 * 1000;

export type Period = "today" | "week" | "month";

/** Fecha argentina "AAAA-MM-DD" de un instante. */
export function arDay(date: Date = new Date()): string {
  return new Date(date.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** Primer día (AAAA-MM-DD, hora argentina) del período actual. La semana empieza el lunes. */
export function periodStartDay(unit: Period, now = new Date()): string {
  const d = new Date(now.getTime() - OFFSET_MS);
  if (unit === "week") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  if (unit === "month") d.setUTCDate(1);
  return d.toISOString().slice(0, 10);
}

/** Medianoche argentina de ese día, como instante. */
export function arMidnight(day: string): Date {
  return new Date(`${day}T00:00:00-03:00`);
}

/** Desde cuándo contar ventas para ese período. */
export function periodStart(unit: Period, now = new Date()): Date {
  return arMidnight(periodStartDay(unit, now));
}

/** "2026-12-31" → el último instante de ese día en Argentina. Otros formatos se respetan. */
export function endOfArDay(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T23:59:59.999-03:00`) : new Date(value);
}
