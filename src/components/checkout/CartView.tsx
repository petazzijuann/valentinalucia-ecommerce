"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { variantText } from "@/lib/sizes";
import { formatARS } from "@/lib/utils";
import EmptyCart from "@/components/checkout/EmptyCart";
import OrderSummary from "@/components/checkout/OrderSummary";
import QuantityStepper from "@/components/checkout/QuantityStepper";
import ShippingSelector from "@/components/checkout/ShippingSelector";
import { useCartSync } from "@/components/checkout/useCartSync";

const noop = () => () => {};

export default function CartView() {
  const { items, removeItem, updateQuantity } = useCartStore();
  const { notice } = useCartSync();
  // El carrito vive en el navegador: en el servidor todavía no se conoce.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  if (!mounted) return <div className="min-h-[70vh]" />;
  if (items.length === 0) return <EmptyCart />;

  const soldOut = items.some((i) => i.max === 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-16 lg:px-8">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:mb-12">
        <h1 className="font-display text-5xl leading-none text-brand-green md:text-6xl">Tu carrito</h1>
        <Link href="/tienda" className="link-linea">Seguir mirando</Link>
      </div>

      {notice && <p role="status" className="mb-8 rounded-xl bg-brand-cream px-5 py-4 text-brand-green">{notice}</p>}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_420px] lg:gap-16">
        <ul className="divide-y divide-border border-y border-border self-start">
          {items.map((item) => {
            const gone = item.max === 0;
            return (
              <li key={`${item.product_id}-${item.size}-${item.color ?? ""}`} className="flex gap-4 py-6 sm:gap-6">
                <Link
                  href={`/producto/${item.slug}`}
                  className={`relative aspect-[3/4] w-24 shrink-0 self-start overflow-hidden rounded bg-muted sm:w-32 ${gone ? "opacity-40" : ""}`}
                >
                  {item.image && (
                    <Image src={item.image} alt={item.name} fill loader={cloudinaryLoader} sizes="128px" className="object-cover" />
                  )}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="font-sans text-lg font-medium leading-snug">
                        <Link href={`/producto/${item.slug}`} className="hover:underline hover:underline-offset-4">{item.name}</Link>
                      </h2>
                      <p className="mt-0.5 text-muted-foreground">{variantText(item.size, item.color)}</p>
                      {gone ? (
                        <p className="mt-1 text-vl-error">Se agotó. Sacalo para seguir.</p>
                      ) : item.max !== undefined && item.max <= 2 && (
                        <p className="mt-1 text-sm text-brand-green">{item.max === 1 ? "Es la última unidad" : "Quedan 2 unidades"}</p>
                      )}
                    </div>
                    <p className="shrink-0 text-lg tabular-nums">{formatARS(item.price * item.quantity)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    {gone || item.max === 1 ? <span /> : (
                      <QuantityStepper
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
            );
          })}
        </ul>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="mb-4 font-display text-2xl">¿Cómo lo recibís?</h2>
          <ShippingSelector />
          <div className="mt-7"><OrderSummary coupon={null} showItems={false} /></div>
          {soldOut ? (
            <p className="mt-6 text-center text-vl-error">Sacá las prendas agotadas para continuar.</p>
          ) : (
            <Link href="/checkout" className="btn btn-vino mt-6 w-full">Continuar con la compra</Link>
          )}
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Pagás por transferencia al final. Si tenés un cupón, lo cargás en el próximo paso.
          </p>
        </aside>
      </div>
    </div>
  );
}
