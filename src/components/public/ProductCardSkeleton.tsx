export default function ProductCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="aspect-[3/4] animate-pulse rounded bg-muted" />
      <div className="mt-3 h-5 w-3/4 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-muted" />
    </div>
  );
}
