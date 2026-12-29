"use client";

import Image from "next/image";
import Link from "next/link";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { colorHasStock, getPurchasableColors, productSizesInStock, productUnits } from "@/lib/stock";
import { sizeLabel } from "@/lib/sizes";
import { formatARS } from "@/lib/utils";
import type { ProductPublic } from "@/types";

const SIZES = "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw";

export default function ProductCard({ product, priority = false }: { product: ProductPublic; priority?: boolean }) {
  // Se muestra el primer color que se puede comprar, y solo talles con stock.
  const colors    = getPurchasableColors(product);
  const available = colors.filter(colorHasStock);
  const [front, back] = (available[0] ?? colors[0]).images;
  const sizes = productSizesInStock(product);
  const units = productUnits(product);

  return (
    <Link href={`/producto/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded bg-muted">
        {front && (
          <Image
            src={front}
            alt={product.name}
            fill
            loader={cloudinaryLoader}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            sizes={SIZES}
            className="object-cover"
          />
        )}
        {back && (
          <Image
            src={back}
            alt=""
            fill
            loader={cloudinaryLoader}
            sizes={SIZES}
            className="hidden object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 [@media(hover:hover)]:block"
          />
        )}
        {units === 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-cream px-3 py-1 text-sm leading-tight text-brand-green">
            Agotado
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-x-4 leading-snug sm:flex-row sm:justify-between">
        <h3 className="min-w-0 font-sans font-normal decoration-brand-green/40 underline-offset-4 group-hover:underline">{product.name}</h3>
        <p className="shrink-0 font-medium tabular-nums">{formatARS(product.price_sale)}</p>
      </div>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {sizes.map(sizeLabel).join(", ")}
        {available.length > 1 && ` · ${available.length} colores`}
        {units === 1 && <span className="text-brand-green"> · Última unidad</span>}
      </p>
    </Link>
  );
}
