import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma/client";
import { productHasSizeInStock, productHasStock, productSizesInStock } from "@/lib/stock";
import { sortSizes } from "@/lib/sizes";
import { CATEGORIES } from "@/lib/site";
import { matchesWords } from "@/lib/utils";
import type { ColorVariant, ProductPublic, StockMap } from "@/types";

/**
 * Catálogo público guardado en memoria caché: son pocas decenas de prendas, así
 * que se trae todo de una vez y se filtra acá. La tienda queda rápida y la base
 * recibe una consulta cada varios minutos en vez de una por visita.
 *
 * Se renueva al instante con `invalidateCatalog()` cuando cambia un producto o
 * su stock, y sola cada 5 minutos. Si la base no responde, sigue mostrando lo
 * último que se guardó.
 */
const CATALOG_TAG = "catalog";
export const PAGE_SIZE = 12;

const getPublished = unstable_cache(
  async (): Promise<ProductPublic[]> => {
    const products = await prisma.product.findMany({
      where: { is_published: true },
      // price_cost no va: esto llega al navegador.
      select: {
        id: true, name: true, slug: true, description: true,
        category: true, images: true, tags: true,
        price_sale: true, stock: true, color_variants: true,
        weight_g: true, length_cm: true, width_cm: true, height_cm: true,
        is_published: true, created_at: true, updated_at: true,
      },
      orderBy: { created_at: "desc" },
    });
    return products.map((p) => ({
      ...p,
      category:       p.category as ProductPublic["category"],
      price_sale:     Number(p.price_sale),
      stock:          (p.stock ?? {}) as StockMap,
      color_variants: (p.color_variants ?? []) as unknown as ColorVariant[],
      created_at:     p.created_at.toISOString(),
      updated_at:     p.updated_at.toISOString(),
    }));
  },
  ["public-catalog-v1"],
  { tags: [CATALOG_TAG], revalidate: 300 }
);

/** Todos los publicados, incluidos los agotados. */
export async function getAllProducts(): Promise<ProductPublic[]> {
  return getPublished();
}

/** Solo lo que se puede comprar hoy, lo último primero. */
export async function getCatalog(): Promise<ProductPublic[]> {
  return (await getPublished()).filter(productHasStock);
}

export async function getProduct(slug: string): Promise<ProductPublic | null> {
  return (await getPublished()).find((p) => p.slug === slug) ?? null;
}

/**
 * Durante la publicación la base puede no estar disponible: ahí se usa el
 * valor de reserva. Con la web andando, el error se deja pasar para que Next
 * siga mostrando la última versión buena de la página.
 */
export async function duringBuild<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (err) {
    if (process.env.NEXT_PHASE === "phase-production-build") return fallback;
    throw err;
  }
}

export interface CatalogFilters {
  category?: string;
  size?: string;
  q?: string;
  /** "precio-asc" | "precio-desc"; sin valor, lo último que entró. */
  sort?: string;
}

export interface CatalogPage {
  items: ProductPublic[];
  total: number;
  nextOffset: number | null;
}

function matchesQuery(p: ProductPublic, q: string | undefined): boolean {
  const text = q?.trim() ?? "";
  if (text.length < 2) return true;
  const colors = p.color_variants.map((v) => v.name).join(" ");
  return matchesWords(`${p.name} ${p.category} ${colors} ${p.tags.join(" ")} ${p.description}`, text);
}

export async function queryCatalog(filters: CatalogFilters, offset = 0, limit = PAGE_SIZE): Promise<CatalogPage> {
  const { category, size, q, sort } = filters;
  const found = (await getCatalog()).filter((p) =>
    (!category || category === "todos" || p.category === category) &&
    (!size || productHasSizeInStock(p, size)) &&
    matchesQuery(p, q)
  );
  if (sort === "precio-asc")  found.sort((a, b) => a.price_sale - b.price_sale);
  if (sort === "precio-desc") found.sort((a, b) => b.price_sale - a.price_sale);

  const from  = Math.max(0, offset);
  const items = found.slice(from, from + Math.min(Math.max(1, limit), 48));
  const next  = from + items.length;
  return { items, total: found.length, nextOffset: next < found.length ? next : null };
}

export interface FilterOption {
  category: string;
  count: number;
  sizes: string[];
}

/** Categorías con stock y los talles que hay en cada una ("todos" las junta). */
export async function getFilterOptions(q?: string): Promise<FilterOption[]> {
  const items = (await getCatalog()).filter((p) => matchesQuery(p, q));
  const option = (category: string, list: ProductPublic[]): FilterOption => ({
    category,
    count: list.length,
    sizes: sortSizes([...new Set(list.flatMap(productSizesInStock))]),
  });
  return [
    option("todos", items),
    ...CATEGORIES
      .map(({ value }) => option(value, items.filter((p) => p.category === value)))
      .filter((o) => o.count > 0),
  ];
}

export interface NavCategory { value: string; label: string }

/** Categorías con stock para el menú. Si la base falla, se muestran todas. */
export async function getNavCategories(): Promise<NavCategory[]> {
  const all = CATEGORIES.map(({ value, label }) => ({ value, label }));
  try {
    const items = await getCatalog();
    const withStock = all.filter((c) => items.some((p) => p.category === c.value));
    return withStock.length > 0 ? withStock : all;
  } catch {
    return all;
  }
}

/** Con qué combina cada categoría. */
const COMPLEMENTS: Record<string, string[]> = {
  remeras:    ["pantalones", "accesorios", "buzos"],
  buzos:      ["pantalones", "remeras", "accesorios"],
  pantalones: ["remeras", "buzos", "accesorios"],
  vestidos:   ["accesorios", "calzado", "buzos"],
  accesorios: ["remeras", "vestidos", "pantalones"],
  calzado:    ["pantalones", "vestidos", "remeras"],
};

/** Para seguir mirando desde una ficha: prendas que combinan y parecidas. */
export async function getRelatedProducts(
  product: { id: string; category: string },
  limit = 4
): Promise<{ outfit: ProductPublic[]; similar: ProductPublic[] }> {
  const all = (await getCatalog()).filter((p) => p.id !== product.id);
  // Cada prenda arranca en un punto distinto: así no se recomiendan siempre las mismas.
  const seed = [...product.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rotated = (list: ProductPublic[]) => {
    const start = list.length ? seed % list.length : 0;
    return [...list.slice(start), ...list.slice(0, start)];
  };
  const pools = (COMPLEMENTS[product.category] ?? ["remeras", "pantalones"])
    .map((c) => rotated(all.filter((p) => p.category === c)));

  const outfit: ProductPublic[] = [];
  for (let i = 0; outfit.length < limit && pools.some((pool) => i < pool.length); i++) {
    for (const pool of pools) if (pool[i] && outfit.length < limit) outfit.push(pool[i]);
  }
  return { outfit, similar: rotated(all.filter((p) => p.category === product.category)).slice(0, limit) };
}

/**
 * Renueva la tienda. Llamar después de crear, editar o borrar productos, o de
 * mover stock. Nunca tira error: fuera de un pedido web no hace nada.
 */
export function invalidateCatalog(): void {
  try {
    revalidateTag(CATALOG_TAG, { expire: 0 });
    revalidatePath("/", "page");
    revalidatePath("/producto/[slug]", "page");
  } catch (err) {
    console.warn("invalidateCatalog:", err instanceof Error ? err.message : err);
  }
}
