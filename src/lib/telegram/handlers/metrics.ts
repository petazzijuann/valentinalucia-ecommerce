import type { Context } from "telegraf";
import { prisma } from "@/lib/prisma/client";
import { periodStart } from "@/lib/dates";
import { getPurchasableColors, mergedStock, productUnits } from "@/lib/stock";
import { sizeLabel, sortSizes } from "@/lib/sizes";
import { formatARS } from "@/lib/utils";
import type { StockMap } from "@/types";

/** Telegram corta los mensajes en 4096 caracteres. */
const MAX_MESSAGE = 3800;

async function replyInParts(ctx: Context, lines: string[]) {
  let part = "";
  for (const line of lines) {
    if (part && part.length + line.length + 1 > MAX_MESSAGE) {
      await ctx.reply(part);
      part = "";
    }
    part += (part ? "\n" : "") + line;
  }
  if (part) await ctx.reply(part);
}

/** "S:1 M:2", solo los talles que tienen unidades. */
function sizesText(stock: StockMap): string {
  return sortSizes(Object.keys(stock)).filter((s) => stock[s] > 0).map((s) => `${sizeLabel(s)}:${stock[s]}`).join(" ");
}

type SaleRow = { sale_price: unknown; cost_price: unknown; quantity: number };

function summarize(sales: SaleRow[]) {
  const revenue = sales.reduce((s, v) => s + Number(v.sale_price) * v.quantity, 0);
  const cost    = sales.reduce((s, v) => s + Number(v.cost_price) * v.quantity, 0);
  const margin  = revenue > 0 ? Math.round(((revenue - cost) / revenue) * 100) : 0;
  return { count: sales.length, revenue, profit: revenue - cost, margin };
}

export async function handleMetricas(ctx: Context) {
  // Una semana puede empezar en el mes anterior: se trae desde lo más viejo.
  const [day, week, month] = [periodStart("today"), periodStart("week"), periodStart("month")];
  const since = week < month ? week : month;

  const [sales, products] = await Promise.all([
    prisma.sale.findMany({
      where:  { created_at: { gte: since } },
      select: { sale_price: true, cost_price: true, quantity: true, product_name: true, created_at: true },
    }),
    prisma.product.findMany({
      where:   { is_published: true },
      select:  { name: true, stock: true, color_variants: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const from = (start: Date) => sales.filter((s) => s.created_at >= start);
  const d = summarize(from(day));
  const w = summarize(from(week));
  const m = summarize(from(month));

  const units = new Map<string, number>();
  for (const s of from(month)) units.set(s.product_name, (units.get(s.product_name) ?? 0) + s.quantity);
  const top = [...units].sort((a, b) => b[1] - a[1])[0];

  const low = products.filter((p) => { const n = productUnits(p); return n > 0 && n <= 2; });
  const soldOut = products.filter((p) => productUnits(p) === 0).length;

  await replyInParts(ctx, [
    "📊 Métricas de Valentina Lucia",
    "",
    "Hoy",
    `${d.count} ventas · ${formatARS(d.revenue)} · margen ${d.margin}%`,
    "",
    "Esta semana",
    `${w.count} ventas · ${formatARS(w.revenue)} · ganancia ${formatARS(w.profit)}`,
    "",
    "Este mes",
    `${m.count} ventas · ${formatARS(m.revenue)}`,
    `Ganancia: ${formatARS(m.profit)} · margen ${m.margin}%`,
    ...(top ? ["", `🥇 Lo más vendido del mes: ${top[0]} (${top[1]} u.)`] : []),
    ...(low.length ? [
      "",
      `⚠️ Quedan 1 o 2 unidades (${low.length}):`,
      ...low.slice(0, 10).map((p) => `• ${p.name}: ${sizesText(mergedStock(p))}`),
      ...(low.length > 10 ? [`y ${low.length - 10} más. Miralas con /stock`] : []),
    ] : []),
    ...(soldOut ? ["", `🚫 Publicadas sin stock: ${soldOut}`] : []),
  ]);
}

export async function handleStock(ctx: Context) {
  const products = await prisma.product.findMany({
    where:   { is_published: true },
    select:  { name: true, stock: true, color_variants: true },
    orderBy: { name: "asc" },
  });
  if (products.length === 0) {
    await ctx.reply("No hay productos publicados.");
    return;
  }

  const withStock = products.filter((p) => productUnits(p) > 0);
  const soldOut   = products.filter((p) => productUnits(p) === 0);

  await replyInParts(ctx, [
    `📦 Stock actual: ${withStock.length} prendas`,
    "",
    ...withStock.map((p) => {
      const detail = getPurchasableColors(p)
        .map((c) => ({ name: c.name, sizes: sizesText(c.stock) }))
        .filter((c) => c.sizes)
        .map((c) => (c.name ? `${c.name} ${c.sizes}` : c.sizes))
        .join(" | ");
      return `• ${p.name} (${productUnits(p)} u.): ${detail}`;
    }),
    ...(soldOut.length ? ["", `🚫 Sin stock (${soldOut.length}):`, ...soldOut.map((p) => `• ${p.name}`)] : []),
  ]);
}
