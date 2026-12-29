import { Telegraf } from "telegraf";
import { getSession } from "./state";
import {
  handleNuevo,
  handleText as handleUploadText,
  handleCallback as handleUploadCallback,
} from "./handlers/upload-product";
import { handlePhoto } from "./photos";
import { handleVenta, handleSaleText, handleSaleCallback } from "./handlers/sale";
import { handleMetricas, handleStock } from "./handlers/metrics";
import {
  handleAddColor,
  handleAddColorText,
  handleAddColorCallback,
} from "./handlers/add-color";
import {
  handleAddPhotos,
  handleAddPhotosText,
  handleAddPhotosCallback,
} from "./handlers/add-photos";

const globalForBot = globalThis as unknown as { telegramBot: Telegraf };

// Si TELEGRAM_BOT_TOKEN no está configurado usamos un placeholder para no crashear
// al importar el módulo. El bot fallará en las llamadas a la API de Telegram,
// pero no romperá el resto de la app.
const token = process.env.TELEGRAM_BOT_TOKEN ?? "placeholder-token-not-configured";

export const bot: Telegraf =
  globalForBot.telegramBot ?? new Telegraf(token);

if (process.env.NODE_ENV !== "production") globalForBot.telegramBot = bot;

// ── Auth guard — rechaza cualquier sender que no sea el admin ────────────────
bot.use(async (ctx, next) => {
  if (ctx.from?.id.toString() !== process.env.TELEGRAM_ADMIN_CHAT_ID) {
    await ctx.reply("⛔ No autorizado.");
    return;
  }

  // Un nombre con "*" o "_" rompe el formato y Telegram rechaza el mensaje:
  // en ese caso se manda igual, sin formato.
  const reply = ctx.reply.bind(ctx);
  ctx.reply = async (text, extra) => {
    try {
      return await reply(text, extra);
    } catch (err) {
      if (!extra?.parse_mode || !String(err).includes("can't parse entities")) throw err;
      return reply(String(text).replace(/[*_`]/g, ""), { ...extra, parse_mode: undefined });
    }
  };
  return next();
});

bot.catch(async (err, ctx) => {
  console.error("Bot de Telegram:", err instanceof Error ? err.message : err);
  await ctx.reply("❌ Algo falló y no se completó. Probá de nuevo en un momento.").catch(() => {});
});

// ── Commands ─────────────────────────────────────────────────────────────────
bot.command("nuevo",     handleNuevo);
bot.command("venta",     handleVenta);
bot.command("metricas",  handleMetricas);
bot.command("stock",     handleStock);
bot.command("addcolor",  handleAddColor);
bot.command("addphotos", handleAddPhotos);
bot.command("ayuda", async (ctx) => {
  await ctx.reply(
    "*Comandos disponibles:*\n\n" +
    "/nuevo — Cargar nuevo producto\n" +
    "/addcolor — Agregar color a producto existente\n" +
    "/addphotos — Agregar fotos a un producto o color\n" +
    "/venta — Registrar venta offline\n" +
    "/metricas — Ver ventas y márgenes\n" +
    "/stock — Ver stock actual\n" +
    "/ayuda — Este mensaje",
    { parse_mode: "Markdown" }
  );
});

// ── Fotos ─────────────────────────────────────────────────────────────────────
bot.on("photo", handlePhoto);

// ── Texto: dispatch por prefijo de estado de sesión ──────────────────────────
bot.on("text", async (ctx) => {
  const chatId  = ctx.from!.id.toString();
  const session = await getSession(chatId);

  if (session.state.startsWith("upload_"))    return handleUploadText(ctx);
  if (session.state.startsWith("sale_"))      return handleSaleText(ctx);
  if (session.state.startsWith("addcolor_"))  return handleAddColorText(ctx);
  if (session.state.startsWith("addphotos_")) return handleAddPhotosText(ctx);

  await ctx.reply("No entendí. Con /ayuda te muestro todo lo que puedo hacer.");
});

// ── Callbacks: dispatch por prefijo de data ──────────────────────────────────
bot.on("callback_query", async (ctx) => {
  const data = (ctx.callbackQuery as { data?: string })?.data ?? "";

  if (data.startsWith("cat:") || data.startsWith("upload:")) {
    return handleUploadCallback(ctx);
  }
  if (
    data.startsWith("product:")   ||
    data.startsWith("salecolor:") ||
    data.startsWith("size:")      ||
    data.startsWith("pay:")       ||
    data.startsWith("sale:")
  ) {
    return handleSaleCallback(ctx);
  }
  if (data.startsWith("addcolor:"))   return handleAddColorCallback(ctx);
  if (data.startsWith("addphotos:"))  return handleAddPhotosCallback(ctx);

  await ctx.answerCbQuery();
});
