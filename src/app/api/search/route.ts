import { NextRequest, NextResponse } from "next/server";
import { queryCatalog } from "@/lib/catalog";

/** Buscador del menú: mismos resultados que /tienda?q= (solo con stock, sin importar tildes). */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ results: [], total: 0 });
  }
  if (q.length > 100) {
    return NextResponse.json({ error: "Query too long" }, { status: 400 });
  }

  const page = await queryCatalog({ q }, 0, 5);
  const results = page.items.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price_sale: p.price_sale,
    images: p.images.slice(0, 1),
    category: p.category,
  }));

  return NextResponse.json({ results, total: page.total });
}
