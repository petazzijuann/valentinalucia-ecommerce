import { NextRequest, NextResponse } from "next/server";
import { queryCatalog, PAGE_SIZE } from "@/lib/catalog";

/**
 * Página siguiente del catálogo para el scroll infinito de /tienda.
 * GET /api/catalog?categoria=&talle=&q=&orden=&offset=
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const offset = Number.parseInt(sp.get("offset") ?? "0", 10);

  const page = await queryCatalog(
    {
      category: sp.get("categoria") ?? undefined,
      size: sp.get("talle") ?? undefined,
      q: sp.get("q") ?? undefined,
      sort: sp.get("orden") ?? undefined,
    },
    Number.isFinite(offset) ? offset : 0,
    PAGE_SIZE
  );

  return NextResponse.json(page, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
  });
}
