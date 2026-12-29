"use client";

import { useEffect, useState } from "react";
import { useCartStore } from "@/store/cart";

/**
 * Al entrar al carrito o al checkout, actualiza precios y stock con la base.
 * El carrito queda guardado en el navegador: sin esto, alguien que vuelve
 * días después recién se enteraba al confirmar de que algo se agotó.
 */
export function useCartSync(): { notice: string } {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const { items, syncItems } = useCartStore.getState();
    if (items.length === 0) return;
    const controller = new AbortController();

    fetch("/api/cart", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        items: items.map((i) => ({ product_id: i.product_id, size: i.size, color: i.color ?? null })),
      }),
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const current = new Map(items.map((i) => [i.product_id, i]));
        const changed = syncItems(
          data.items.map((u: { product_id: string; size: string; color: string | null; name: string | null; price: number | null; max: number }) => ({
            ...u,
            name:  u.name  ?? current.get(u.product_id)?.name  ?? "",
            price: u.price ?? current.get(u.product_id)?.price ?? 0,
          }))
        );
        if (changed) setNotice("Actualizamos tu carrito: cambió el precio o el stock de alguna prenda.");
      })
      .catch(() => {}); // sin conexión: el servidor valida igual al confirmar

    return () => controller.abort();
  }, []);

  return { notice };
}
