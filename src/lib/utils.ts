import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatARS(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
  }).format(amount);
}

export function calculateMargin(salePrice: number, costPrice: number): number {
  if (costPrice === 0) return 0;
  return Math.round(((salePrice - costPrice) / salePrice) * 100);
}

/** Para comparar textos sin importar mayúsculas ni tildes. */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** True si el texto contiene todas las palabras buscadas, en cualquier orden. */
export function matchesWords(text: string, query: string): boolean {
  const haystack = normalizeText(text);
  return normalizeText(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}

/**
 * Lee un monto escrito a mano: "25000", "$25.000", "25.000,50" o "25,000".
 * Tres cifras después de un punto o una coma son miles, no decimales.
 */
export function parsePrice(text: string): number | null {
  const raw = text.replace(/[^\d.,]/g, "");
  if (!/\d/.test(raw)) return null;
  const separators = raw.match(/[.,]/g) ?? [];
  const last = Math.max(raw.lastIndexOf("."), raw.lastIndexOf(","));
  const tail = last === -1 ? "" : raw.slice(last + 1);
  const mixed = new Set(separators).size > 1;
  const isDecimal = last !== -1 && tail.length !== 3 && (separators.length === 1 || mixed);
  const integer = (isDecimal ? raw.slice(0, last) : raw).replace(/[.,]/g, "");
  const value = Number(isDecimal ? `${integer || "0"}.${tail || "0"}` : integer);
  return Number.isFinite(value) && value > 0 ? value : null;
}
