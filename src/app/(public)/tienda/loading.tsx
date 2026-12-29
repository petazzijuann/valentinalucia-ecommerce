import ProductCardSkeleton from "@/components/public/ProductCardSkeleton";

export default function TiendaLoading() {
  return (
    <div role="status" aria-label="Cargando la tienda" className="mx-auto max-w-[1500px] px-4 pb-24 pt-9 sm:px-6 md:pt-14 lg:px-10">
      <div className="mb-6 h-12 w-64 animate-pulse rounded bg-muted md:h-[72px] md:w-96" />
      <div className="mb-9 h-14 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-9 md:grid-cols-3 md:gap-x-5 md:gap-y-12 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </div>
  );
}
