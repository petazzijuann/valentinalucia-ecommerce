import type { ColorVariant, StockMap } from "@/types";
import { isMultiColor } from "@/lib/stock";
import { normalizeText } from "@/lib/utils";

/** Cuentas de stock puras (sin base de datos). Misma regla que `lib/stock.ts`. */

export interface StockState {
  stock: StockMap;
  color_variants: ColorVariant[];
}

/** Índice del color pedido, o -1. Con un solo color cargado, el nombre es opcional. */
function colorIndex(variants: ColorVariant[], color: string | null | undefined): number {
  if (!color) return variants.length === 1 ? 0 : -1;
  const wanted = normalizeText(color).trim();
  return variants.findIndex((v) => normalizeText(v.name ?? "").trim() === wanted);
}

/** Unidades disponibles de ese talle y color. null = ese color no existe. */
export function availableUnits(p: StockState, size: string, color?: string | null): number | null {
  if (isMultiColor(p.color_variants)) {
    const i = colorIndex(p.color_variants, color);
    if (i === -1) return null;
    return Math.max(0, Number(p.color_variants[i].stock?.[size] ?? 0));
  }
  return Math.max(0, Number(p.stock?.[size] ?? 0));
}

/** Suma (delta > 0) o resta (delta < 0) unidades. Nunca baja de 0. */
export function applyDelta(p: StockState, size: string, color: string | null | undefined, delta: number): StockState {
  const move = (map: StockMap): StockMap => ({ ...map, [size]: Math.max(0, Number(map?.[size] ?? 0) + delta) });

  if (isMultiColor(p.color_variants)) {
    const i = colorIndex(p.color_variants, color);
    if (i === -1) return p;
    const color_variants = p.color_variants.map((v, k) => (k === i ? { ...v, stock: move(v.stock) } : v));
    // El stock general es siempre la copia del primer color.
    return { stock: { ...color_variants[0].stock }, color_variants };
  }

  const stock = move(p.stock);
  // Si hay una variante "Único", se mantiene igual al stock general.
  return { stock, color_variants: (p.color_variants ?? []).map((v) => ({ ...v, stock: { ...stock } })) };
}

/** Deja las dos copias del stock de acuerdo con la regla común, antes de guardar un producto. */
export function normalizeStock(p: StockState): StockState {
  if (isMultiColor(p.color_variants)) {
    return { stock: { ...p.color_variants[0].stock }, color_variants: p.color_variants };
  }
  return { stock: p.stock, color_variants: p.color_variants.map((v) => ({ ...v, stock: { ...p.stock } })) };
}
