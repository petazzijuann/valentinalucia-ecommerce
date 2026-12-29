"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { shopHref, CATEGORIES, type ShopFilters } from "@/lib/site";
import { sizeLabel } from "@/lib/sizes";
import type { FilterOption } from "@/lib/catalog";

/** Categorías, talles y orden. Solo ofrece lo que hoy tiene stock. */
export default function FiltrosBarra({ filters, options }: { filters: ShopFilters; options: FilterOption[] }) {
  const router = useRouter();
  const { categoria, talle, orden } = filters;
  const find   = (value?: string) => options.find((o) => o.category === (value ?? "todos"));
  const sizes  = find(categoria)?.sizes ?? [];
  const tabs   = [
    { value: undefined, label: "Todo" },
    ...CATEGORIES.filter((c) => c.value === categoria || find(c.value)),
  ];

  // Un talle que no existe en la otra categoría se saca solo.
  const categoryHref = (value?: string) =>
    shopHref({ ...filters, categoria: value, talle: talle && find(value)?.sizes.includes(talle) ? talle : undefined });

  const chip = (on: boolean) =>
    `flex h-11 shrink-0 items-center justify-center rounded-full border px-4 transition-colors ${
      on ? "border-brand-green bg-brand-green text-brand-cream" : "border-border bg-white hover:border-brand-green"
    }`;

  return (
    <>
      <nav aria-label="Categorías" className="sticky top-[72px] z-30 -mx-4 border-b border-border bg-background px-4 sm:-mx-6 sm:px-6 lg:top-[84px] lg:-mx-10 lg:px-10">
        <ul className="-mb-px flex gap-6 overflow-x-auto scrollbar-none md:gap-8">
          {tabs.map((t) => {
            const on = categoria === t.value;
            return (
              <li key={t.label} className="shrink-0">
                <Link
                  href={categoryHref(t.value)}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={`block border-b-2 py-3.5 text-lg transition-colors ${
                    on ? "border-brand-green text-brand-green" : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {sizes.length > 0 ? (
          <div role="group" aria-label="Talles" className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
            <span className="shrink-0 pr-1">Tu talle</span>
            {sizes.map((size) => {
              const on = talle === size;
              return (
                <Link
                  key={size}
                  href={shopHref({ ...filters, talle: on ? undefined : size })}
                  scroll={false}
                  aria-label={`Talle ${sizeLabel(size)}${on ? ", quitar filtro" : ""}`}
                  className={`${chip(on)} min-w-11 px-3.5`}
                >
                  {sizeLabel(size)}
                </Link>
              );
            })}
          </div>
        ) : <span />}
        <label className="flex shrink-0 items-center gap-2.5">
          <span>Ordenar por</span>
          <select
            value={orden ?? ""}
            onChange={(e) => router.push(shopHref({ ...filters, orden: e.target.value || undefined }), { scroll: false })}
            className="h-11 flex-1 rounded-full border border-border bg-white px-4 focus:border-brand-green focus:outline-none md:flex-none"
          >
            <option value="">Lo último que entró</option>
            <option value="precio-asc">Menor precio</option>
            <option value="precio-desc">Mayor precio</option>
          </select>
        </label>
      </div>
    </>
  );
}
