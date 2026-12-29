import type { ColorVariant, StockMap } from "@/types";
import { sortSizes } from "@/lib/sizes";
import { normalizeText } from "@/lib/utils";

/**
 * Stock real de un producto. Es la ÚNICA regla, y la usan la tienda, el
 * carrito, los pedidos, el admin, los reportes y el bot:
 *  - Con colores: manda el stock de cada color. El `stock` general es solo una
 *    copia del primer color.
 *  - Sin colores (o con una sola variante "Único"): manda el `stock` general.
 */

type ProductStock = { stock: unknown; color_variants?: unknown; images?: string[] };

export interface PurchasableColor {
  /** null = el producto no tiene colores. */
  name: string | null;
  images: string[];
  stock: StockMap;
}

function qty(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** ¿Tiene colores de verdad? (una única variante "Único" no cuenta) */
export function isMultiColor(variants: ColorVariant[] | null | undefined): boolean {
  if (!Array.isArray(variants) || variants.length === 0) return false;
  return variants.length > 1 || normalizeText(variants[0].name ?? "").trim() !== "unico";
}

export function getPurchasableColors(product: ProductStock): PurchasableColor[] {
  const variants = (product.color_variants ?? []) as ColorVariant[];
  const images = product.images ?? [];
  if (isMultiColor(variants)) {
    return variants.map((v) => ({
      name:   v.name,
      images: v.images?.length ? v.images : images,
      stock:  (v.stock ?? {}) as StockMap,
    }));
  }
  return [{
    name:   null,
    images: images.length ? images : (variants[0]?.images ?? []),
    stock:  (product.stock ?? {}) as StockMap,
  }];
}

export function sizesInStock(stock: StockMap | null | undefined): string[] {
  return Object.entries(stock ?? {}).filter(([, q]) => qty(q) > 0).map(([size]) => size);
}

export function colorHasStock(color: PurchasableColor): boolean {
  return sizesInStock(color.stock).length > 0;
}

export function productHasStock(product: ProductStock): boolean {
  return getPurchasableColors(product).some(colorHasStock);
}

export function productHasSizeInStock(product: ProductStock, size: string): boolean {
  return getPurchasableColors(product).some((c) => qty(c.stock[size]) > 0);
}

/** Unidades por talle, sumando todos los colores. */
export function mergedStock(product: ProductStock): StockMap {
  const total: StockMap = {};
  for (const color of getPurchasableColors(product)) {
    for (const [size, q] of Object.entries(color.stock)) total[size] = (total[size] ?? 0) + qty(q);
  }
  return Object.fromEntries(sortSizes(Object.keys(total)).map((size) => [size, total[size]]));
}

/** Unidades en total, sumando colores y talles. */
export function productUnits(product: ProductStock): number {
  return Object.values(mergedStock(product)).reduce((sum, q) => sum + q, 0);
}

/** Talles con stock en cualquier color, ordenados. */
export function productSizesInStock(product: ProductStock): string[] {
  return sizesInStock(mergedStock(product));
}
