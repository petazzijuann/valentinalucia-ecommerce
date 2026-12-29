import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { availableUnits, type StockState } from "@/lib/orders/stock-ops";

const schema = z.object({
  items: z.array(z.object({
    product_id: z.string().min(1).max(64),
    size:       z.string().min(1).max(20),
    color:      z.string().max(60).nullable(),
  })).min(1).max(50),
});

/** Precio y stock actuales de lo que hay en el carrito (max = 0 → agotado). */
export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const { items } = parsed.data;
  const products = await prisma.product.findMany({
    where:  { id: { in: items.map((i) => i.product_id) }, is_published: true },
    select: { id: true, name: true, price_sale: true, stock: true, color_variants: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  return NextResponse.json({
    items: items.map((i) => {
      const p = byId.get(i.product_id);
      return {
        ...i,
        name:  p?.name ?? null,
        price: p ? Number(p.price_sale) : null,
        max:   p ? availableUnits(p as unknown as StockState, i.size, i.color) ?? 0 : 0,
      };
    }),
  });
}
