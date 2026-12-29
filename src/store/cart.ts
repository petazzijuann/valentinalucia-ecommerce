"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { quoteShipping } from "@/lib/shipping";
import { normalizeText } from "@/lib/utils";
import type { CartItem, ShippingOption } from "@/types";

type ItemKey = Pick<CartItem, "product_id" | "size" | "color">;

/** Datos frescos de un renglón del carrito (de /api/cart). */
export type CartItemUpdate = ItemKey & Pick<CartItem, "price" | "name"> & { max: number };

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  /** Forma de entrega elegida; el costo se calcula siempre en el momento. */
  shippingType: string | null;
  shippingCp: string;

  addItem: (item: CartItem) => void;
  removeItem: (productId: string, size: string, color: string | null) => void;
  updateQuantity: (productId: string, size: string, color: string | null, quantity: number) => void;
  syncItems: (updates: CartItemUpdate[]) => boolean;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  setShipping: (type: string | null, cp?: string) => void;
  totalItems: () => number;
  totalPrice: () => number;
  shipping: () => ShippingOption | null;
  totalWithShipping: () => number;
}

const same = (a: ItemKey, b: ItemKey) =>
  a.product_id === b.product_id && a.size === b.size && (a.color ?? null) === (b.color ?? null);

const cap = (quantity: number, max?: number) => (max && max > 0 ? Math.min(quantity, max) : quantity);

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      shippingType: null,
      shippingCp: "",

      addItem: (newItem) => {
        set((state) => {
          const existing = state.items.find((i) => same(i, newItem));
          if (existing) {
            return {
              items: state.items.map((i) =>
                same(i, newItem)
                  ? { ...i, ...newItem, quantity: cap(i.quantity + newItem.quantity, newItem.max) }
                  : i
              ),
              isOpen: true,
            };
          }
          return { items: [...state.items, newItem], isOpen: true };
        });
      },

      removeItem: (productId, size, color) => {
        set((state) => ({
          items: state.items.filter((i) => !same(i, { product_id: productId, size, color })),
        }));
      },

      updateQuantity: (productId, size, color, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId, size, color);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            same(i, { product_id: productId, size, color }) ? { ...i, quantity: cap(quantity, i.max) } : i
          ),
        }));
      },

      // Actualiza precio y stock. Devuelve true si cambió algo que la clienta
      // tiene que saber (precio, cantidad o prenda agotada).
      syncItems: (updates) => {
        let changed = false;
        const items = get().items.map((i) => {
          const u = updates.find((x) => same(x, i));
          if (!u) return i;
          const quantity = cap(i.quantity, u.max);
          if (u.price !== i.price || quantity !== i.quantity || (u.max === 0 && i.max !== 0)) changed = true;
          return { ...i, name: u.name, price: u.price, max: u.max, quantity };
        });
        set({ items });
        return changed;
      },

      clearCart:   () => set({ items: [], shippingType: null, shippingCp: "" }),
      openCart:    () => set({ isOpen: true }),
      closeCart:   () => set({ isOpen: false }),
      toggleCart:  () => set((state) => ({ isOpen: !state.isOpen })),
      setShipping: (type, cp) => set((s) => ({ shippingType: type, shippingCp: cp ?? s.shippingCp })),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      shipping:   () => quoteShipping(get().shippingType, get().shippingCp),
      totalWithShipping: () => get().totalPrice() + (get().shipping()?.cost ?? 0),
    }),
    {
      name: "vl-cart",
      version: 1,
      // Carritos guardados con la versión anterior: el color "Único" ahora es
      // null y el envío se vuelve a elegir (cambió cómo se calcula).
      migrate: (saved) => {
        const old = (saved ?? {}) as { items?: CartItem[] };
        return {
          items: (old.items ?? []).map((i) => ({
            product_id: i.product_id, slug: i.slug, name: i.name, image: i.image,
            size: i.size, price: i.price, quantity: i.quantity,
            color: i.color && normalizeText(i.color) !== "unico" ? i.color : null,
          })),
          shippingType: null,
          shippingCp: "",
        } as unknown as CartStore;
      },
      partialize: (state) => ({
        items: state.items,
        shippingType: state.shippingType,
        shippingCp: state.shippingCp,
      }),
    }
  )
);
