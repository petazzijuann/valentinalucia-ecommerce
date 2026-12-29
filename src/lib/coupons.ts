/** Reglas de cupones, compartidas por la validación y la creación del pedido. */

export interface CouponRow {
  type: string;
  value: unknown;
  stock: number;
  is_active: boolean;
  expires_at: Date | null;
  min_purchase: unknown;
}

export type CouponProblem = "inactive" | "out_of_stock" | "expired" | "min_purchase";

export function couponProblem(c: CouponRow, subtotal: number, now = new Date()): CouponProblem | null {
  if (!c.is_active) return "inactive";
  if (c.stock <= 0) return "out_of_stock";
  if (c.expires_at && c.expires_at < now) return "expired";
  if (c.min_purchase && subtotal < Number(c.min_purchase)) return "min_purchase";
  return null;
}

/** Descuento en pesos. El envío gratis no descuenta acá: pone el envío en $0. */
export function couponDiscount(c: { type: string; value: unknown }, subtotal: number): number {
  if (c.type === "percent") return Math.floor((subtotal * Number(c.value)) / 100);
  if (c.type === "fixed") return Math.min(Number(c.value), subtotal);
  return 0;
}
