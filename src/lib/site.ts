/** Dirección pública de la tienda, sin barra al final. */
export const SITE_URL = (process.env.NEXT_PUBLIC_BASE_URL || "https://valentinalucia-ecommerce.vercel.app").replace(/\/$/, "");

/**
 * Datos de contacto públicos. Se usan en el servidor y en el navegador.
 * Si falta el email o el WhatsApp quedan vacíos y no se muestran: es mejor que
 * mostrar un contacto que no existe.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
export const INSTAGRAM     = process.env.NEXT_PUBLIC_CONTACT_INSTAGRAM || "valentinalucia.ind";
export const INSTAGRAM_URL = `https://instagram.com/${INSTAGRAM}`;
export const WHATSAPP      = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || "";

/** Dónde se retiran los pedidos. */
export const PICKUP_ADDRESS = "San Martín 1332, Rosario";

/** Link a WhatsApp con el mensaje ya escrito, o null si no hay número cargado. */
export function whatsappLink(message?: string): string | null {
  if (!WHATSAPP) return null;
  const base = `https://wa.me/${WHATSAPP.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const CATEGORIES = [
  { value: "remeras",    label: "Remeras" },
  { value: "pantalones", label: "Pantalones" },
  { value: "buzos",      label: "Buzos" },
  { value: "vestidos",   label: "Vestidos" },
  { value: "accesorios", label: "Accesorios" },
  { value: "calzado",    label: "Calzado" },
] as const;

export function categoryLabel(value: string | undefined): string | null {
  return CATEGORIES.find((c) => c.value === value)?.label ?? null;
}

export interface ShopFilters {
  categoria?: string;
  talle?: string;
  q?: string;
  orden?: string;
}

/** Link a la tienda con esos filtros (los vacíos no se agregan). */
export function shopHref(filters: ShopFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  const qs = params.toString();
  return qs ? `/tienda?${qs}` : "/tienda";
}
