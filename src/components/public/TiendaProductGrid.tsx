"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import ProductCardSkeleton from "./ProductCardSkeleton";
import type { ShopFilters } from "@/lib/site";
import type { ProductPublic } from "@/types";

interface Props {
  initialProducts: ProductPublic[];
  initialNextOffset: number | null;
  filters: ShopFilters;
}

/**
 * Grilla de la tienda: el servidor manda las primeras 12 prendas y, al
 * acercarse al final, se piden las siguientes a /api/catalog.
 */
export default function TiendaProductGrid({ initialProducts, initialNextOffset, filters }: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [nextOffset, setNextOffset] = useState(initialNextOffset);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || nextOffset === null) return;
    loadingRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ offset: String(nextOffset) });
      if (filters.categoria) params.set("categoria", filters.categoria);
      if (filters.talle) params.set("talle", filters.talle);
      if (filters.q) params.set("q", filters.q);
      if (filters.orden) params.set("orden", filters.orden);
      const res = await fetch(`/api/catalog?${params}`);
      if (!res.ok) throw new Error(String(res.status));
      const page: { items: ProductPublic[]; nextOffset: number | null } = await res.json();
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setNextOffset(page.nextOffset);
    } catch {
      setError(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [nextOffset, filters.categoria, filters.talle, filters.q, filters.orden]);

  // Pide la página siguiente un poco antes de llegar al final.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || nextOffset === null || error) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "600px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, nextOffset, error]);

  if (products.length === 0) {
    return (
      <div className="py-20 text-center md:py-28">
        <p className="font-display text-4xl text-brand-green">No encontramos nada con esos filtros</p>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted-foreground">
          Mostramos solo lo que hay en stock. Probá con otro talle o mirá toda la tienda.
        </p>
        <Link href="/tienda" className="btn btn-vino mt-8">Ver todo</Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 md:gap-y-12 xl:grid-cols-4">
        {products.map((product, i) => <ProductCard key={product.id} product={product} priority={i < 2} />)}
        {loading && Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={`sk-${i}`} />)}
      </div>

      <div ref={sentinelRef} aria-hidden className="h-px" />

      {error && (
        <div className="mt-12 text-center">
          <p className="mb-4">No pudimos cargar más prendas.</p>
          <button type="button" onClick={loadMore} className="btn btn-linea">Reintentar</button>
        </div>
      )}
    </>
  );
}
