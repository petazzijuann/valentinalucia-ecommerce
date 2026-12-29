import type { Context } from "telegraf";
import { prisma } from "@/lib/prisma/client";
import { getSession, setSession, clearSession, claimSession } from "../state";
import { searchProducts } from "../search";
import { invalidateCatalog } from "@/lib/catalog";
import { lockProducts, TX_OPTIONS } from "@/lib/orders/fulfill";
import { normalizeStock } from "@/lib/orders/stock-ops";
import { isMultiColor } from "@/lib/stock";
import { normalizeText } from "@/lib/utils";
import { parseStock } from "./upload-product";
import { withLetterSizes } from "@/lib/sizes";
import type { ColorVariant } from "@/types";

function stockSummary(stock: Record<string, number>): string {
  return Object.entries(stock).map(([s, q]) => `${s}:${q}`).join(" ");
}

// ── /addcolor ────────────────────────────────────────────────
export async function handleAddColor(ctx: Context) {
  const chatId = ctx.from!.id.toString();
  await clearSession(chatId);
  await setSession(chatId, { state: "addcolor_waiting_search" });
  await ctx.reply(
    "🔎 ¿A qué producto querés agregar un color?\nEscribí el nombre (o parte):"
  );
}

// ── Texto para estados addcolor_ ─────────────────────────────
export async function handleAddColorText(ctx: Context) {
  const chatId  = ctx.from!.id.toString();
  const session = await getSession(chatId);
  const text    = (ctx.message as { text?: string })?.text?.trim() ?? "";

  switch (session.state) {

    case "addcolor_waiting_search": {
      const matches = await searchProducts(text);

      if (matches.length === 0) {
        await ctx.reply("❌ No encontré productos con ese nombre. Intentá de nuevo:");
        break;
      }

      await ctx.reply("Elegí el producto:", {
        reply_markup: {
          inline_keyboard: matches.map((p) => [{
            text:          p.name,
            callback_data: `addcolor:product:${p.id}`,
          }]),
        },
      });
      break;
    }

    case "addcolor_waiting_original": {
      const originalName = text.toLowerCase().trim();
      if (!originalName) break;
      await setSession(chatId, {
        ...session,
        state: "addcolor_waiting_name",
        addColorData: { ...session.addColorData, original_name: originalName },
      });
      await ctx.reply("Perfecto. ¿Y cómo se llama el color nuevo?");
      break;
    }

    case "addcolor_waiting_name": {
      const colorName = text.toLowerCase().trim();
      if (!colorName) break;
      const product = await prisma.product.findUnique({
        where:  { id: session.addColorData!.product_id! },
        select: { color_variants: true },
      });
      const taken = [
        session.addColorData?.original_name,
        ...((product?.color_variants as ColorVariant[] | null) ?? []).map((v) => v.name),
      ];
      if (taken.some((name) => name && normalizeText(name) === normalizeText(colorName))) {
        await ctx.reply("❌ Ese color ya está cargado. Escribí otro.\nPara sumarle fotos usá /addphotos; el stock se cambia en el panel.");
        break;
      }
      await setSession(chatId, {
        ...session,
        state: "addcolor_waiting_photos",
        addColorData: { ...session.addColorData, color_name: colorName, photos: [] },
      });
      await ctx.reply(
        `🎨 Color: *${colorName.toUpperCase()}*\n\nEnviá las fotos. Cuando termines escribí *LISTO*.`,
        { parse_mode: "Markdown" }
      );
      break;
    }

    case "addcolor_waiting_photos": {
      if (text.toUpperCase() !== "LISTO") {
        await ctx.reply("Enviá fotos o escribí *LISTO* cuando termines.", { parse_mode: "Markdown" });
        break;
      }
      const photos = session.addColorData?.photos ?? [];
      if (photos.length === 0) {
        await ctx.reply("❌ Necesitás enviar al menos una foto antes de LISTO.");
        break;
      }
      await setSession(chatId, { ...session, state: "addcolor_waiting_stock" });
      await ctx.reply(
        `✅ ${photos.length} foto${photos.length === 1 ? "" : "s"} guardada${photos.length === 1 ? "" : "s"}.\n\n📦 Stock para *${session.addColorData?.color_name?.toUpperCase()}*:\n_Ej: XXS:0 XS:1 S:2 M:3 L:5 XL:2 XXL:1 XXXL:0_\nLos talles que no pongas quedan en 0.`,
        { parse_mode: "Markdown" }
      );
      break;
    }

    case "addcolor_waiting_stock": {
      const stock = parseStock(text);
      if (!stock) {
        await ctx.reply("❌ Formato incorrecto. Usá:\n`S:2 M:3 L:5`", { parse_mode: "Markdown" });
        break;
      }

      const ad = session.addColorData!;
      await setSession(chatId, {
        ...session,
        state: "addcolor_confirming",
        addColorData: { ...ad, stock },
      });

      await ctx.reply(
        `*Vista previa:*\n\n` +
        `Agregar color *${ad.color_name?.toUpperCase()}* a "${ad.product_name}"\n` +
        `📷 ${ad.photos?.length ?? 0} foto${(ad.photos?.length ?? 0) === 1 ? "" : "s"}\n` +
        `📦 Stock: ${stockSummary(stock)}`,
        {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[
              { text: "✅ Confirmar", callback_data: "addcolor:confirm" },
              { text: "❌ Cancelar", callback_data: "addcolor:cancel" },
            ]],
          },
        }
      );
      break;
    }

    default:
      break;
  }
}

// ── Callbacks addcolor_ ───────────────────────────────────────
export async function handleAddColorCallback(ctx: Context) {
  const chatId  = ctx.from!.id.toString();
  const session = await getSession(chatId);
  const data    = (ctx as { callbackQuery?: { data?: string } }).callbackQuery?.data ?? "";

  await ctx.answerCbQuery();

  // Selección de producto
  if (data.startsWith("addcolor:product:")) {
    const productId = data.replace("addcolor:product:", "");
    const product   = await prisma.product.findUnique({
      where:  { id: productId },
      select: { id: true, name: true, color_variants: true },
    });
    if (!product) {
      await ctx.reply("❌ Producto no encontrado.");
      return;
    }

    // Con un solo color cargado hay que ponerle nombre: si no, al agregar otro,
    // las fotos y el stock que ya tenía dejaban de verse en la tienda.
    const multi = isMultiColor(product.color_variants as ColorVariant[] | null);
    await setSession(chatId, {
      state: multi ? "addcolor_waiting_name" : "addcolor_waiting_original",
      addColorData: { product_id: product.id, product_name: product.name },
    });
    await ctx.reply(
      `Producto: *${product.name}*\n\n` + (multi
        ? "¿Cómo se llama el nuevo color?"
        : "Hoy tiene un solo color. ¿De qué color es el que ya está cargado? (ej: negro)"),
      { parse_mode: "Markdown" }
    );
    return;
  }

  // Confirmar
  if (data === "addcolor:confirm") {
    if (session.state !== "addcolor_confirming") return;
    const ad = session.addColorData!;

    const total = await prisma.$transaction(async (tx) => {
      if (!(await claimSession(tx, chatId, "addcolor_confirming"))) return null;
      await lockProducts(tx, [ad.product_id!]);
      const product = await tx.product.findUnique({
        where:  { id: ad.product_id! },
        select: { stock: true, images: true, color_variants: true, category: true },
      });
      if (!product) return 0;

      const current = (product.color_variants as ColorVariant[] | null) ?? [];
      const stock   = product.stock as Record<string, number>;
      const kept: ColorVariant[] = isMultiColor(current)
        ? current
        : [{ name: ad.original_name ?? "original", images: product.images, stock }];

      const next = normalizeStock({
        stock,
        color_variants: [...kept, {
          name:   ad.color_name!,
          images: ad.photos ?? [],
          stock:  withLetterSizes(ad.stock!, product.category),
        }],
      });
      await tx.product.update({
        where: { id: ad.product_id! },
        data:  { stock: next.stock, color_variants: next.color_variants as unknown as object[] },
      });
      return next.color_variants.length;
    }, TX_OPTIONS);

    if (total === null) return;
    if (total === 0) { await ctx.reply("❌ Producto no encontrado."); return; }
    invalidateCatalog();

    await ctx.reply(
      `✅ Color *${ad.color_name!.toUpperCase()}* agregado a "${ad.product_name}".\n\n` +
      `El producto ahora tiene ${total} colores.`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  // Cancelar
  if (data === "addcolor:cancel") {
    await clearSession(chatId);
    await ctx.reply("❌ Cancelado.");
    return;
  }
}
