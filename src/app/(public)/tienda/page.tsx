import type { Metadata } from "next";
import Link from "next/link";
import FiltrosBarra from "@/components/public/FiltrosBarra";
import TiendaProductGrid from "@/components/public/TiendaProductGrid";
import { getFilterOptions, queryCatalog } from "@/lib/catalog";
import { categoryLabel, shopHref, type ShopFilters } from "@/lib/site";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Toma de la dirección solo los filtros conocidos, uno de cada uno. */
function readFilters(params: Record<string, string | string[] | undefined>): ShopFilters {
  const one = (key: string) => {
    const v = params[key];
    return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 80) || undefined;
  };
  const categoria = one("categoria");
  return {
    categoria: categoryLabel(categoria) ? categoria : undefined,
    talle: one("talle"),
    q: one("q"),
    orden: one("orden"),
  };
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { categoria, q } = readFilters(await searchParams);
  const label = categoryLabel(categoria);
  const title = label ? `${label} de mujer` : "Tienda";
  const description = label
    ? `${label} de mujer con stock real. Envíos a todo el país y retiro gratis en Rosario.`
    : "Toda la ropa de Valentina Lucia que hay en stock: remeras, pantalones, buzos, vestidos y accesorios de mujer.";
  const url = shopHref({ categoria });
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} | Valentina Lucia`, description, url, images: ["/publicidades/carrusel/imagen-4.jpeg"] },
    // Los resultados de búsqueda no aportan nada en Google.
    ...(q && { robots: { index: false, follow: true } }),
  };
}

export default async function TiendaPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = readFilters(await searchParams);
  const { categoria, talle, q, orden } = filters;
  const [page, options] = await Promise.all([
    queryCatalog({ category: categoria, size: talle, q, sort: orden }),
    getFilterOptions(q),
  ]);

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-24 pt-9 sm:px-6 md:pt-14 lg:px-10">
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:mb-6">
        <h1 className="break-words font-display text-5xl leading-none text-brand-green md:text-7xl">
          {q ? <>“{q}”</> : categoryLabel(categoria) ?? "Toda la tienda"}
        </h1>
        <p className="flex items-baseline gap-5 text-muted-foreground">
          {page.total} {page.total === 1 ? "prenda" : "prendas"}
          {q && <Link href={shopHref({ ...filters, q: undefined })} className="link-linea text-foreground">Borrar búsqueda</Link>}
        </p>
      </header>
      <FiltrosBarra filters={filters} options={options} />
      <div className="pt-7 md:pt-9">
        <TiendaProductGrid
          key={[categoria, talle, q, orden].join("|")}
          initialProducts={page.items}
          initialNextOffset={page.nextOffset}
          filters={filters}
        />
      </div>
    </div>
  );
}
