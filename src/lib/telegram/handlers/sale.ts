import type { Context } from "telegraf";
import { prisma } from "@/lib/prisma/client";
import { getSession, setSession, clearSession, claimSession, type SaleData } from "../state";
import { searchProducts } from "../search";
import { invalidateCatalog } from "@/lib/catalog";
import { lockProducts, moveStock, TX_OPTIONS } from "@/lib/orders/fulfill";
import { availableUnits, type StockState } from "@/lib/orders/stock-ops";
import { getPurchasableColors, sizesInStock, colorHasStock } from "@/lib/stock";
import { sizeLabel, sortSizes, variantText } from "@/lib/sizes";
import { formatARS, parsePrice } from "@/lib/utils";
import type { StockMap } from "@/types";

const PAYMENT_KEYBOARD = {
  inline_keyboard: [
    [
      { text: "💵 Efectivo",      callback_data: "pay:efectivo" },
      { text: "🔁 Transferencia", callback_data: "pay:transferencia" },
    ],
    [
      { text: "💳 Débito",  callback_data: "pay:debito" },
      { text: "💳 Crédito", callback_data: "pay:credito" },
    ],
  ],
};

/** Botones de talle con stock, ordenados (XXS → XXXL) y en filas de 4 */
function sizeKeyboard(stock: StockMap) {
  const buttons = sortSizes(sizesInStock(stock)).map((size) => ({
    text: `${sizeLabel(size)} (${stock[size]})`,
    callback_data: `size:${size}`,
  }));
  const rows = [];
  for (let i = 0; i < buttons.length; i += 4) rows.push(buttons.slice(i, i + 4));
  return { inline_keyboard: rows };
}

/** Unidades que quedan de lo elegido, con la misma cuenta que usa la tienda. */
async function unitsLeft(d: SaleData | undefined): Promise<number> {
  if (!d?.product_id || !d.size) return 0;
  const product = await prisma.product.findUnique({
    where:  { id: d.product_id },
    select: { stock: true, color_variants: true },
  });
  return product ? availableUnits(product as unknown as StockState, d.size, d.color_name) ?? 0 : 0;
}

export async function handleVenta(ctx: Context) {
  const chatId = ctx.from!.id.toString();
  await clearSession(chatId);
  await setSession(chatId, { state: "sale_waiting_search" });
  await ctx.reply(
    "🛍 *Nueva venta offline*\n\nEscribí el nombre del producto:",
    { parse_mode: "Markdown" }
  );
}

export async function handleSaleText(ctx: Context) {
  const chatId = ctx.from!.id.toString();
  const session = await getSession(chatId);
  const text = (ctx.message as { text?: string })?.text?.trim() ?? "";

  switch (session.state) {
    case "sale_waiting_search": {
      const products = await searchProducts(text);

      if (products.length === 0) {
        await ctx.reply("❌ No encontré productos con ese nombre. Intentá de nuevo:");
        return;
      }

      const keyboard = products.map((p) => [
        { text: p.name, callback_data: `product:${p.id}` },
      ]);

      await ctx.reply("Seleccioná el producto:", {
        reply_markup: { inline_keyboard: keyboard },
      });
      break;
    }

    case "sale_waiting_quantity": {
      const qty = /^\d{1,4}$/.test(text) ? Number(text) : 0;
      if (qty <= 0) {
        await ctx.reply("❌ Cantidad inválida. Enviá un número, por ejemplo 1:");
        return;
      }
      const left = await unitsLeft(session.saleData);
      if (qty > left) {
        await ctx.reply(left === 0
          ? "❌ Ya no queda stock de ese talle. Empezá de nuevo con /venta."
          : `❌ Solo ${left === 1 ? "queda 1 unidad" : `quedan ${left} unidades`}. ¿Cuántas vendiste?`);
        return;
      }
      const suggested = session.saleData?.suggested_price ?? 0;
      await setSession(chatId, {
        ...session,
        state: "sale_waiting_price",
        saleData: { ...session.saleData, quantity: qty },
      });
      await ctx.reply(
        `📦 Cantidad: ${qty}\n\n` +
        `💰 ¿A cuánto vendiste cada una?\n` +
        `Precio actual: *${formatARS(suggested)}*\n\n` +
        `Enviá el monto o *ok* para usar el sugerido.`,
        { parse_mode: "Markdown" }
      );
      break;
    }

    case "sale_waiting_price": {
      const price = text.toLowerCase() === "ok" ? session.saleData?.suggested_price : parsePrice(text);
      if (!price || price <= 0) {
        await ctx.reply(
          "❌ Precio inválido. Enviá un número o *ok* para usar el sugerido.",
          { parse_mode: "Markdown" }
        );
        return;
      }
      await setSession(chatId, {
        ...session,
        state: "sale_waiting_payment",
        saleData: { ...session.saleData, sale_price: price },
      });
      await ctx.reply("💳 ¿Cómo pagó?", { reply_markup: PAYMENT_KEYBOARD });
      break;
    }

    default:
      break;
  }
}

export async function handleSaleCallback(ctx: Context) {
  const chatId = ctx.from!.id.toString();
  const session = await getSession(chatId);
  const data = (ctx as { callbackQuery?: { data?: string } }).callbackQuery?.data ?? "";

  await ctx.answerCbQuery();

  // ── Producto seleccionado ────────────────────────────────────
  if (data.startsWith("product:")) {
    const productId = data.replace("product:", "");
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, price_sale: true, price_cost: true, stock: true, color_variants: true },
    });
    if (!product) return;

    const colors     = getPurchasableColors(product);
    const multiColor = colors[0].name !== null;

    if (!colors.some(colorHasStock)) {
      await ctx.reply("❌ Este producto no tiene stock disponible.");
      await clearSession(chatId);
      return;
    }

    await setSession(chatId, {
      state: multiColor ? "sale_waiting_color" : "sale_waiting_size",
      saleData: {
        product_id:      product.id,
        product_name:    product.name,
        product_cost:    Number(product.price_cost),
        suggested_price: Number(product.price_sale),
        color_name:      null,
      },
    });

    await ctx.reply(`Producto: *${product.name}*\n\n${multiColor ? "🎨 ¿Qué color?" : "📐 ¿Qué talle?"}`, {
      parse_mode:   "Markdown",
      reply_markup: multiColor
        ? {
            inline_keyboard: colors.flatMap((c, i) =>
              colorHasStock(c) ? [[{ text: `🎨 ${c.name!.toUpperCase()}`, callback_data: `salecolor:${i}` }]] : []),
          }
        : sizeKeyboard(colors[0].stock),
    });
    return;
  }

  // ── Color seleccionado ───────────────────────────────────────
  if (data.startsWith("salecolor:")) {
    if (session.state !== "sale_waiting_color") return;
    const colorIdx = parseInt(data.replace("salecolor:", ""), 10);

    const product = await prisma.product.findUnique({
      where:  { id: session.saleData!.product_id! },
      select: { stock: true, color_variants: true },
    });
    if (!product) return;

    const variant = getPurchasableColors(product)[colorIdx];
    if (!variant?.name) return;

    if (!colorHasStock(variant)) {
      await ctx.reply("❌ No hay stock en este color. Elegí otro.");
      return;
    }

    await setSession(chatId, {
      ...session,
      state: "sale_waiting_size",
      saleData: {
        ...session.saleData,
        color_name: variant.name,
      },
    });

    await ctx.reply(
      `🎨 Color: *${variant.name.toUpperCase()}*\n\n📐 ¿Qué talle?`,
      { parse_mode: "Markdown", reply_markup: sizeKeyboard(variant.stock) }
    );
    return;
  }

  // ── Talle seleccionado ───────────────────────────────────────
  if (data.startsWith("size:")) {
    if (session.state !== "sale_waiting_size") return;
    const size = data.replace("size:", "");
    await setSession(chatId, {
      ...session,
      state: "sale_waiting_quantity",
      saleData: { ...session.saleData, size },
    });

    const colorLine = session.saleData?.color_name
      ? ` · Color: ${session.saleData.color_name.toUpperCase()}`
      : "";
    await ctx.reply(`Talle: *${size}*${colorLine}\n\n📦 ¿Cuántas unidades?`, {
      parse_mode: "Markdown",
    });
    return;
  }

  // ── Método de pago ───────────────────────────────────────────
  if (data.startsWith("pay:")) {
    if (session.state !== "sale_waiting_payment") return;
    const payment_method = data.replace("pay:", "");
    const d = { ...session.saleData, payment_method };
    const margin = d.sale_price && d.product_cost
      ? Math.round(((d.sale_price - d.product_cost) / d.sale_price) * 100)
      : 0;

    await setSession(chatId, { state: "sale_confirming", saleData: d });

    const colorLine = d.color_name ? `\n🎨 Color: ${d.color_name.toUpperCase()}` : "";

    await ctx.reply(
      `*Vista previa de venta:*\n\n` +
      `📌 ${d.product_name}` + colorLine + `\n` +
      `📐 Talle: ${d.size} × ${d.quantity} u.\n` +
      `💰 Precio: ${formatARS(d.sale_price!)}\n` +
      `💵 Total: ${formatARS(d.sale_price! * d.quantity!)}\n` +
      `📊 Margen: ${margin}%\n` +
      `💳 Pago: ${payment_method}`,
      {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[
            { text: "✅ Confirmar", callback_data: "sale:confirm" },
            { text: "❌ Cancelar",  callback_data: "sale:cancel" },
          ]],
        },
      }
    );
    return;
  }

  // ── Confirmar venta ──────────────────────────────────────────
  if (data === "sale:confirm") {
    if (session.state !== "sale_confirming") return;
    const d = session.saleData!;

    // Mismo bloqueo que usan las compras de la web: si alguien está comprando
    // esa prenda en este momento, se atiende de a uno.
    const result = await prisma.$transaction(async (tx) => {
      if (!(await claimSession(tx, chatId, "sale_confirming"))) return "repeated" as const;
      await lockProducts(tx, [d.product_id!]);

      const product = await tx.product.findUnique({
        where:  { id: d.product_id! },
        select: { price_cost: true, stock: true, color_variants: true },
      });
      if (!product) return 0;

      const left = availableUnits(product as unknown as StockState, d.size!, d.color_name) ?? 0;
      if (left < d.quantity!) return left;

      await tx.sale.create({
        data: {
          product_id:     d.product_id!,
          product_name:   d.product_name!,
          size:           d.size!,
          quantity:       d.quantity!,
          sale_price:     d.sale_price!,
          cost_price:     product.price_cost,
          channel:        "offline",
          payment_method: d.payment_method!,
        },
      });
      await moveStock(tx, [{ product_id: d.product_id!, size: d.size!, color: d.color_name ?? undefined, qty: d.quantity! }], -1);
      return "ok" as const;
    }, TX_OPTIONS);

    if (result === "repeated") return;
    if (result !== "ok") {
      await ctx.reply(
        `❌ No se registró: ${result === 0 ? "ya no queda stock" : `solo quedan ${result}`} de ` +
        `${d.product_name} (${variantText(d.size!, d.color_name)}).`
      );
      return;
    }
    invalidateCatalog();

    const colorLine = d.color_name ? ` · ${d.color_name.toUpperCase()}` : "";
    await ctx.reply(
      `✅ *Venta registrada*\n\n` +
      `${d.product_name} — ${d.size}${colorLine} × ${d.quantity}\n` +
      `Total: *${formatARS(d.sale_price! * d.quantity!)}*\n` +
      `Pago: ${d.payment_method}`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  if (data === "sale:cancel") {
    await clearSession(chatId);
    await ctx.reply("❌ Venta cancelada.");
  }
}
