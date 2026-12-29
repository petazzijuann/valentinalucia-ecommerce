import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { productHasSizeInStock } from "@/lib/stock";

/** Productos publicados con stock. GET /api/products?category=&size=&limit= */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const category = searchParams.get("category");
  const size     = searchParams.get("size");
  const asked    = Number.parseInt(searchParams.get("limit") ?? "", 10);
  const limit    = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), 100) : 100;

  const products = (await getCatalog()).filter((p) =>
    (!category || p.category === category) && (!size || productHasSizeInStock(p, size))
  );
  return NextResponse.json(products.slice(0, limit));
}
