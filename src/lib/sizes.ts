// Talles con letras (orden de menor a mayor) — todas las categorías salvo pantalones
export const LETTER_SIZES   = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const;
// Talles numéricos — pantalones
export const PANTALON_SIZES = ["36", "38", "40", "42", "44", "46"] as const;

/**
 * Completa con 0 los talles con letras que falten en el stock.
 * No toca pantalones (numéricos) ni productos de talle único.
 */
export function withLetterSizes(stock: Record<string, number>, category?: string): Record<string, number> {
  if (category === "pantalones") return stock;
  const isUnicoOnly = Object.keys(stock).every((s) => s === "ÚNICO");
  if (isUnicoOnly) return stock;
  // Ordenado: talles con letras primero (de menor a mayor), después cualquier otro
  const filled: Record<string, number> = {};
  for (const size of LETTER_SIZES) filled[size] = stock[size] ?? 0;
  for (const [size, qty] of Object.entries(stock)) filled[size] ??= qty;
  return filled;
}

const SIZE_ORDER = [...LETTER_SIZES, "ÚNICO", ...PANTALON_SIZES] as string[];

/** Ordena talles: letras de menor a mayor, único y números. */
export function sortSizes(sizes: string[]): string[] {
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s.toUpperCase());
    if (i !== -1) return i;
    const n = Number(s);
    return Number.isFinite(n) ? 100 + n : 1000;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Cómo se le muestra el talle a la clienta. */
export function sizeLabel(size: string): string {
  return size.toUpperCase() === "ÚNICO" ? "Único" : size;
}

/** "Talle M · Negro", para carrito y pedidos. */
export function variantText(size: string, color?: string | null): string {
  const talle = size.toUpperCase() === "ÚNICO" ? "Talle único" : `Talle ${size}`;
  return color && color.toLowerCase() !== "único" ? `${talle} · ${color}` : talle;
}
