"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import AddToCartSection from "@/components/public/AddToCartSection";
import ImageGallery from "@/components/public/ImageGallery";
import { colorHasStock, getPurchasableColors } from "@/lib/stock";
import { INSTAGRAM_URL, PICKUP_ADDRESS, SITE_URL, whatsappLink } from "@/lib/site";
import { formatARS } from "@/lib/utils";
import type { ProductPublic } from "@/types";

function Detail({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-border">
      <summary className="flex list-none items-center justify-between py-4 text-lg [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={20} strokeWidth={1.5} className="transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="max-w-prose space-y-3 pb-6 text-pretty">{children}</div>
    </details>
  );
}

export default function ProductView({ product }: { product: ProductPublic }) {
  const colors = getPurchasableColors(product);
  const firstAvailable = colors.find(colorHasStock);
  // Arranca en el primer color que se puede comprar.
  const [colorName, setColorName] = useState((firstAvailable ?? colors[0]).name);
  const color = colors.find((c) => c.name === colorName) ?? firstAvailable ?? colors[0];

  const ask = whatsappLink(`¡Hola! Tengo una consulta sobre esta prenda: ${product.name}\n${SITE_URL}/producto/${product.slug}`);
  const contact = (
    <a href={ask ?? INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="link-linea text-brand-green">
      Escribinos por {ask ? "WhatsApp" : "Instagram"}
    </a>
  );

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.15fr_1fr] md:gap-12 lg:gap-20">
      <div className="-mx-4 sm:mx-0">
        <ImageGallery key={color.name ?? "unico"} images={color.images} name={product.name} />
      </div>

      <div className="flex flex-col gap-8 md:sticky md:top-[120px] md:self-start">
        <div>
          <h1 className="text-balance font-display text-4xl leading-[1.02] text-brand-green md:text-5xl lg:text-6xl">{product.name}</h1>
          <p className="mt-4 text-2xl font-medium tabular-nums">{formatARS(product.price_sale)}</p>
        </div>

        {firstAvailable ? (
          <AddToCartSection product={product} colors={colors} color={color} onColorChange={setColorName} />
        ) : (
          <div className="rounded-xl bg-brand-cream px-6 py-5 text-brand-green">
            <p className="text-lg font-medium">Se agotó</p>
            <p className="mt-1">Más abajo te dejamos prendas parecidas que sí tenemos.</p>
          </div>
        )}

        <div className="border-t border-border">
          {product.description && <Detail title="Descripción" open><p className="whitespace-pre-line">{product.description}</p></Detail>}
          <Detail title="¿Qué talle me conviene?">
            <p>
              Apoyá sobre la mesa una prenda parecida que te quede bien y medí el ancho de axila a axila y el largo.
              En pantalones, la cintura y el largo de pierna.
            </p>
            <p>Mandanos esas medidas y te decimos qué talle elegir. {contact}</p>
          </Detail>
          <Detail title="Envíos y pago">
            <p>Enviamos a todo el país: el costo lo ves en el carrito con tu código postal, y pagás un solo envío por pedido.</p>
            <p>En Rosario te lo llevamos, o lo retirás gratis en {PICKUP_ADDRESS}.</p>
            <p>Pagás por transferencia. Al confirmar te mostramos los datos y te guardamos la prenda.</p>
          </Detail>
        </div>
      </div>
    </div>
  );
}
