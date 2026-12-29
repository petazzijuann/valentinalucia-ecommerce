import { buscarTarifa } from "@/data/envio-nacional";
import { PICKUP_ADDRESS } from "@/lib/site";
import type { ShippingOption } from "@/types";

/**
 * Formas de entrega y su costo. Se cobra UN envío por pedido.
 * La usan el carrito, el checkout y la API de pedidos: lo que se cobra
 * siempre lo calcula el servidor con esto, nunca el navegador.
 */
export const FIXED_OPTIONS: ShippingOption[] = [
  { type: "retiro_local", label: "Retiro gratis en Rosario", days_label: `${PICKUP_ADDRESS} · Coordinamos por WhatsApp`, cost: 0 },
  { type: "rosario",      label: "Envío en Rosario",         days_label: "Coordinamos la fecha de entrega",              cost: 3000 },
];

export type NationalKind = "sucursal" | "domicilio";

export function isNational(type: string | null | undefined): boolean {
  return type === "nacional_sucursal" || type === "nacional_domicilio";
}

export function isPickup(type: string | null | undefined): boolean {
  return type === "retiro_local";
}

export function nationalOption(kind: NationalKind, cp: string): ShippingOption | null {
  const tarifa = buscarTarifa(cp);
  if (!tarifa) return null;
  return {
    type:       `nacional_${kind}`,
    label:      kind === "sucursal" ? "Envío nacional a sucursal" : "Envío nacional a domicilio",
    days_label: kind === "sucursal" ? "Retirás en la sucursal del correo" : "Lo recibís en tu casa",
    cost:       tarifa[kind],
  };
}

/** La opción con su costo para ese código postal, o null si no existe. */
export function quoteShipping(type: string | null | undefined, cp: string | null | undefined): ShippingOption | null {
  if (type === "nacional_sucursal")  return nationalOption("sucursal", cp ?? "");
  if (type === "nacional_domicilio") return nationalOption("domicilio", cp ?? "");
  return FIXED_OPTIONS.find((o) => o.type === type) ?? null;
}
