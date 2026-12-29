import type { DashboardMetrics } from "@/types";
import { sizeLabel } from "@/lib/sizes";

export default function LowStockAlert({ items, soldOut }: { items: DashboardMetrics["low_stock"]; soldOut: string[] }) {
  return (
    <div className="border border-border bg-card p-6">
      <p className="label-tag mb-1 text-xs text-muted-foreground">QUEDA POCO STOCK</p>
      <p className="mb-4 text-sm text-muted-foreground">Prendas publicadas con 1 o 2 unidades en total.</p>

      {items.length === 0 ? (
        <p className="text-sm">Ninguna por ahora.</p>
      ) : (
        <ul className="max-h-80 divide-y divide-border overflow-y-auto">
          {items.map((item) => (
            <li key={item.name} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
              <span className="min-w-0">{item.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {Object.entries(item.stock).filter(([, q]) => q > 0).map(([size, q]) => `${sizeLabel(size)}: ${q}`).join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}

      {soldOut.length > 0 && (
        <details className="mt-4 border-t border-border pt-4 text-sm">
          <summary className="cursor-pointer">
            {soldOut.length} {soldOut.length === 1 ? "prenda publicada" : "prendas publicadas"} sin stock (no se ven en la tienda)
          </summary>
          <ul className="mt-3 max-h-60 space-y-1 overflow-y-auto text-muted-foreground">
            {soldOut.map((name, i) => <li key={`${name}-${i}`}>{name}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
