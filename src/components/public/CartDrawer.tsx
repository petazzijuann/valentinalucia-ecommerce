"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { variantText } from "@/lib/sizes";
import { formatARS } from "@/lib/utils";
import QuantityStepper from "@/components/checkout/QuantityStepper";

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity } = useCartStore();
  const closeRef = useRef<HTMLButtonElement>(null);
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeCart(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [isOpen, closeCart]);

  return (
    <>
      <div
        aria-hidden
        onClick={closeCart}
        className={`fixed inset-0 z-50 bg-green-dark/50 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Carrito"
        inert={!isOpen}
        className={`fixed right-0 top-0 z-50 flex h-dvh w-full flex-col bg-background transition-[transform,visibility] duration-[400ms] ease-[cubic-bezier(.22,1,.36,1)] sm:max-w-[440px] ${
          isOpen ? "visible translate-x-0 shadow-2xl" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 pb-3 pt-5 sm:px-7">
          <p className="font-display text-3xl text-brand-green">Tu carrito</p>
          <button ref={closeRef} type="button" onClick={closeCart} aria-label="Cerrar carrito" className="-mr-2 p-2">
            <X size={24} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-7">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-6 pb-16 text-center">
              <p className="text-lg">Todavía no agregaste nada.</p>
              <Link href="/tienda" onClick={closeCart} className="btn btn-vino">Ver la tienda</Link>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={`${item.product_id}-${item.size}-${item.color ?? ""}`} className="flex gap-4 py-5">
                  <Link href={`/producto/${item.slug}`} onClick={closeCart} className="relative h-32 w-24 shrink-0 overflow-hidden rounded bg-muted">
                    {item.image && <Image src={item.image} alt={item.name} fill loader={cloudinaryLoader} sizes="96px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="leading-snug">
                      <div className="flex justify-between gap-3">
                        <p className="min-w-0">{item.name}</p>
                        <p className="shrink-0 tabular-nums">{formatARS(item.price * item.quantity)}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">{variantText(item.size, item.color)}</p>
                      {item.max === 1 && <p className="text-sm text-brand-green">Es la última unidad</p>}
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      {item.max === 1 || item.max === 0 ? <span /> : (
                        <QuantityStepper
                          size="sm"
                          value={item.quantity}
                          max={item.max}
                          label={`Cantidad de ${item.name}`}
                          onChange={(q) => updateQuantity(item.product_id, item.size, item.color, q)}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.product_id, item.size, item.color)}
                        aria-label={`Sacar ${item.name} del carrito`}
                        className="link-linea py-2 text-sm text-muted-foreground"
                      >
                        Sacar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-border bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 sm:px-7">
            <div className="flex items-baseline justify-between text-xl font-medium">
              <p>Subtotal</p>
              <p className="tabular-nums">{formatARS(subtotal)}</p>
            </div>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">El envío lo elegís en el próximo paso. Retirar en Rosario es gratis.</p>
            <Link href="/checkout" onClick={closeCart} className="btn btn-vino w-full">Finalizar compra</Link>
            <Link href="/carrito" onClick={closeCart} className="mt-1 block py-3 text-center">Ver el carrito completo</Link>
          </div>
        )}
      </div>
    </>
  );
}
