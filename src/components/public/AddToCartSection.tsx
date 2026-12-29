"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useCartStore } from "@/store/cart";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { colorHasStock, sizesInStock, type PurchasableColor } from "@/lib/stock";
import { sizeLabel, sortSizes } from "@/lib/sizes";
import { formatARS } from "@/lib/utils";
import QuantityStepper from "@/components/checkout/QuantityStepper";
import type { ProductPublic } from "@/types";

interface Props {
  product: ProductPublic;
  colors: PurchasableColor[];
  color: PurchasableColor;
  onColorChange: (name: string | null) => void;
}

function stockMessage(units: number): string | null {
  if (units === 1) return "Es la última unidad en este talle.";
  if (units <= 3) return `Quedan ${units} unidades en este talle.`;
  return null;
}

export default function AddToCartSection({ product, colors, color, onColorChange }: Props) {
  // Solo se ofrecen los talles y colores que se pueden comprar.
  const sizes     = sortSizes(sizesInStock(color.stock));
  const available = colors.filter(colorHasStock);

  const [picked, setPicked]     = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [askSize, setAskSize]   = useState(false);
  const [showBar, setShowBar]   = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sizesRef  = useRef<HTMLFieldSetElement>(null);

  const { addItem, openCart } = useCartStore();
  const cartItems = useCartStore((s) => s.items);

  // Si hay un solo talle, ya queda elegido.
  const size  = picked && sizes.includes(picked) ? picked : sizes.length === 1 ? sizes[0] : null;
  const units = size ? Number(color.stock[size] ?? 0) : 0;
  const inCart = cartItems.find(
    (i) => i.product_id === product.id && i.size === size && (i.color ?? null) === color.name
  )?.quantity ?? 0;
  const allInCart = !!size && inCart >= units;

  // Barra fija del celular: aparece cuando el botón principal quedó arriba.
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    const observer = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  function handleAdd() {
    if (!size) {
      setAskSize(true);
      sizesRef.current?.scrollIntoView({ block: "center" });
      return;
    }
    if (allInCart) { openCart(); return; }
    addItem({
      product_id: product.id,
      slug:       product.slug,
      name:       product.name,
      image:      color.images[0] ?? "",
      size,
      color:      color.name,
      price:      product.price_sale,
      quantity:   Math.min(quantity, units - inCart),
      max:        units,
    });
    setQuantity(1);
  }

  const label = allInCart ? "Ya está en tu carrito" : "Agregar al carrito";

  return (
    <div className="flex flex-col gap-7">
      {available.length > 0 && available[0].name !== null && (
        <fieldset>
          <legend className="mb-3">Color <span className="font-medium">{color.name}</span></legend>
          <div className="flex flex-wrap gap-3">
            {available.map((c) => {
              const on = c.name === color.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Color ${c.name}`}
                  title={c.name ?? undefined}
                  onClick={() => { onColorChange(c.name); setQuantity(1); setAskSize(false); }}
                  className={`relative h-[84px] w-[63px] overflow-hidden rounded bg-muted outline-offset-2 ${
                    on ? "outline-2 outline-brand-green" : "outline-1 outline-border hover:outline-brand-green/60"
                  } outline`}
                >
                  {c.images[0]
                    ? <Image src={c.images[0]} alt="" fill loader={cloudinaryLoader} sizes="63px" className="object-cover" />
                    : <span className="px-1 text-xs">{c.name}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset ref={sizesRef} className="scroll-mt-28">
        <legend className="mb-3">Talle {size ? <span className="font-medium">{sizeLabel(size)}</span> : ""}</legend>
        <div className="flex flex-wrap gap-2.5">
          {sizes.map((s) => {
            const on = size === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => { setPicked(s); setQuantity(1); setAskSize(false); }}
                className={`h-[52px] min-w-[52px] rounded-full border px-4 text-lg transition-colors ${
                  on
                    ? "border-brand-green bg-brand-green text-brand-cream"
                    : askSize
                    ? "border-vl-error bg-white hover:border-brand-green"
                    : "border-border bg-white hover:border-brand-green"
                }`}
              >
                {sizeLabel(s)}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className={`mt-3 min-h-6 ${askSize && !size ? "text-vl-error" : "text-brand-green"}`}>
          {askSize && !size ? "Elegí un talle para agregarlo." : size ? stockMessage(units) : null}
        </p>
      </fieldset>

      <div className="flex gap-3">
        {units > 1 && !allInCart && (
          <QuantityStepper value={Math.min(quantity, units - inCart)} max={units - inCart} label="Cantidad" onChange={(q) => setQuantity(Math.max(1, q))} />
        )}
        <button ref={buttonRef} type="button" onClick={handleAdd} className="btn btn-vino min-h-14 flex-1 text-lg">{label}</button>
      </div>

      {/* Va directo en el body para que ningún contenedor la recorte. */}
      {showBar && createPortal(
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-border bg-white px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate">{product.name}</p>
            <p className="font-medium tabular-nums">{formatARS(product.price_sale)}</p>
          </div>
          <button type="button" onClick={handleAdd} className="btn btn-vino shrink-0 px-6">
            {allInCart ? "Ver carrito" : size ? "Agregar" : "Elegir talle"}
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
