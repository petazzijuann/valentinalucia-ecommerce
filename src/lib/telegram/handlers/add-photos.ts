import type { Context } from "telegraf";
import { prisma } from "@/lib/prisma/client";
import { getSession, setSession, clearSession, claimSession } from "../state";
import { searchProducts } from "../search";
import { invalidateCatalog } from "@/lib/catalog";
import { lockProducts, TX_OPTIONS } from "@/lib/orders/fulfill";
import { isMultiColor } from "@/lib/stock";
import type { ColorVariant } from "@/types";

// ── /addphotos ────────────────────────────────────────────────
export async function handleAddPhotos(ctx: Context) {
  const chatId = ctx.from!.id.toString();
  await clearSession(chatId);
  await setSession(chatId, { state: "addphotos_waiting_search" });
  await ctx.reply(
    "🖼 *Agregar fotos a un producto*\n\n¿A qué producto querés agregar fotos?\nEscribí el nombre (o parte):",
    { parse_mode: "Markdown" }
  );
}

// ── Texto para estados addphotos_ ─────────────────────────────
export async function handleAddPhotosText(ctx: Context) {
  const chatId  = ctx.from!.id.toString();
  const session = await getSession(chatId);
  const text    = (ctx.message as { text?: string })?.text?.trim() ?? "";

  switch (session.state) {

    case "addphotos_waiting_search": {
      const matches = await searchProducts(text);

      if (matches.length === 0) {
        await ctx.reply("❌ No encontré productos con ese nombre. Intentá de nuevo:");
        break;
      }

      await ctx.reply("Elegí el producto:", {
        reply_markup: {
          inline_keyboard: matches.map((p) => [{
            text:          p.name,
            callback_data: `addphotos:product:${p.id}`,
          }]),
        },
      });
      break;
    }

    case "addphotos_waiting_photos": {
      if (text.toUpperCase() !== "LISTO") {
        await ctx.reply("Enviá fotos o escribí *LISTO* cuando termines.", { parse_mode: "Markdown" });
        break;
      }
      const photos = session.addPhotosData?.photos ?? [];
      if (photos.length === 0) {
        await ctx.reply("❌ Necesitás enviar al menos una foto antes de LISTO.");
        break;
      }

      const ap          = session.addPhotosData!;
      const colorLabel  = ap.color_index === -1
        ? "producto (sin color)"
        : `color *${ap.color_name?.toUpperCase()}*`;

      await setSession(chatId, { ...session, state: "addphotos_confirming" });
      await ctx.reply(
        `*Vista previa:*\n\n` +
        `Agregar *${photos.length} foto${photos.length === 1 ? "" : "s"}* al ${colorLabel} de "${ap.product_name}"`,
        {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[
              { text: "✅ Confirmar", callback_data: "addphotos:confirm" },
              { text: "❌ Cancelar", callback_data: "addphotos:cancel" },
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

// ── Callbacks addphotos_ ──────────────────────────────────────
export async function handleAddPhotosCallback(ctx: Context) {
  const chatId  = ctx.from!.id.toString();
  const session = await getSession(chatId);
  const data    = (ctx as { callbackQuery?: { data?: string } }).callbackQuery?.data ?? "";

  await ctx.answerCbQuery();

  // ── Producto seleccionado ─────────────────────────────────────
  if (data.startsWith("addphotos:product:")) {
    const productId = data.replace("addphotos:product:", "");
    const product   = await prisma.product.findUnique({
      where:  { id: productId },
      select: { id: true, name: true, slug: true, images: true, color_variants: true },
    });
    if (!product) { await ctx.reply("❌ Producto no encontrado."); return; }

    const variants = (product.color_variants as ColorVariant[] | null) ?? [];

    if (!isMultiColor(variants)) {
      // Sin variantes de color reales → agregar directo a product.images
      const existing = variants.length === 1 ? variants[0].images : product.images;
      await setSession(chatId, {
        ...session,
        state: "addphotos_waiting_photos",
        addPhotosData: {
          product_id:   product.id,
          product_name: product.name,
          product_slug: product.slug,
          color_index:  -1,
          color_name:   undefined,
          photos:       [],
        },
      });
      await ctx.reply(
        `📦 Producto: *${product.name}*\n` +
        `Fotos actuales: ${existing.length}\n\n` +
        `Enviá las nuevas fotos. Escribí *LISTO* cuando termines.`,
        { parse_mode: "Markdown" }
      );
      return;
    }

    // Con variantes de color → mostrar botones por color
    await setSession(chatId, {
      ...session,
      state: "addphotos_waiting_color",
      addPhotosData: {
        product_id:   product.id,
        product_name: product.name,
        product_slug: product.slug,
        photos:       [],
      },
    });
    await ctx.reply(
      `🎨 *${product.name}* tiene varios colores.\n¿A cuál querés agregar fotos?`,
      {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: variants.map((cv, idx) => [{
            text:          `${cv.name.toUpperCase()} (${cv.images.length} foto${cv.images.length === 1 ? "" : "s"})`,
            callback_data: `addphotos:color:${idx}`,
          }]),
        },
      }
    );
    return;
  }

  // ── Color seleccionado ────────────────────────────────────────
  if (data.startsWith("addphotos:color:")) {
    if (session.state !== "addphotos_waiting_color") return;
    const colorIdx = parseInt(data.replace("addphotos:color:", ""));

    const product = await prisma.product.findUnique({
      where:  { id: session.addPhotosData!.product_id! },
      select: { color_variants: true },
    });
    const variants   = (product?.color_variants as ColorVariant[] | null) ?? [];
    const chosenColor = variants[colorIdx];
    if (!chosenColor) { await ctx.reply("❌ Color no encontrado."); return; }

    await setSession(chatId, {
      ...session,
      state: "addphotos_waiting_photos",
      addPhotosData: {
        ...session.addPhotosData,
        color_index: colorIdx,
        color_name:  chosenColor.name,
        photos:      [],
      },
    });
    await ctx.reply(
      `🎨 Color: *${chosenColor.name.toUpperCase()}*\n` +
      `Fotos actuales: ${chosenColor.images.length}\n\n` +
      `Enviá las nuevas fotos. Escribí *LISTO* cuando termines.`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  // ── Confirmar ─────────────────────────────────────────────────
  if (data === "addphotos:confirm") {
    if (session.state !== "addphotos_confirming") return;
    const ap       = session.addPhotosData!;
    const newPhotos = ap.photos ?? [];

    const saved = await prisma.$transaction(async (tx) => {
      if (!(await claimSession(tx, chatId, "addphotos_confirming"))) return null;
      await lockProducts(tx, [ap.product_id!]);
      const product = await tx.product.findUnique({
        where:  { id: ap.product_id! },
        select: { images: true, color_variants: true },
      });
      if (!product) return false;

      const variants = (product.color_variants as ColorVariant[] | null) ?? [];
      const index    = Math.max(0, ap.color_index ?? 0);
      const updated  = variants.map((cv, i) => (i === index ? { ...cv, images: [...(cv.images ?? []), ...newPhotos] } : cv));

      await tx.product.update({
        where: { id: ap.product_id! },
        data:  {
          // Las fotos generales son las del primer color.
          ...(index === 0 && { images: [...product.images, ...newPhotos] }),
          ...(updated.length > 0 && { color_variants: updated as unknown as object[] }),
        },
      });
      return true;
    }, TX_OPTIONS);

    if (saved === null) return;
    if (!saved) { await ctx.reply("❌ Producto no encontrado."); return; }
    invalidateCatalog();

    await ctx.reply(
      `✅ *${newPhotos.length} foto${newPhotos.length === 1 ? "" : "s"} agregada${newPhotos.length === 1 ? "" : "s"}* a "${ap.product_name}"` +
      (ap.color_index !== -1 ? ` (color ${ap.color_name?.toUpperCase()})` : "") +
      `.\n\nLos cambios ya están disponibles en la tienda.`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  // ── Cancelar ──────────────────────────────────────────────────
  if (data === "addphotos:cancel") {
    await clearSession(chatId);
    await ctx.reply("❌ Cancelado.");
    return;
  }
}
