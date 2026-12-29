import { prisma } from "@/lib/prisma/client";
import { TX_OPTIONS, type Tx } from "@/lib/orders/fulfill";
import type { ColorVariant } from "@/types";

export type BotState =
  | "idle"
  | "upload_waiting_photo"
  | "upload_waiting_name"
  | "upload_waiting_category"
  // variantes de color
  | "upload_waiting_color_decision"
  | "upload_waiting_color_name"
  | "upload_waiting_color_photos"
  | "upload_waiting_color_stock"
  | "upload_color_asking_more"
  // flujo sin color (o después de resolver colores)
  | "upload_waiting_stock"
  | "upload_waiting_price_sale"
  | "upload_waiting_price_cost"
  | "upload_waiting_description"
  | "upload_waiting_weight"
  | "upload_waiting_tags"
  | "upload_confirming"
  // ventas
  | "sale_waiting_search"
  | "sale_waiting_color"
  | "sale_waiting_size"
  | "sale_waiting_quantity"
  | "sale_waiting_price"
  | "sale_waiting_payment"
  | "sale_confirming"
  // /addcolor
  | "addcolor_waiting_search"
  | "addcolor_waiting_original"
  | "addcolor_waiting_name"
  | "addcolor_waiting_photos"
  | "addcolor_waiting_stock"
  | "addcolor_confirming"
  // /addphotos
  | "addphotos_waiting_search"
  | "addphotos_waiting_color"
  | "addphotos_waiting_photos"
  | "addphotos_confirming";

export interface UploadData {
  photo_url?:      string;    // backward compat — primera foto (legacy)
  photo_urls?:     string[];  // todas las fotos iniciales del producto
  name?:           string;
  category?:       string;
  stock?:          Record<string, number>;
  price_sale?:     number;
  price_cost?:     number;
  description?:    string;
  weight_g?:       number;    // peso en gramos (opcional, se puede omitir)
  tags?:           string[];
  // campos para variantes de color
  has_colors?:     boolean;
  current_color?:  string;
  current_photos?: string[];
  color_variants?: ColorVariant[];
}

export interface SaleData {
  product_id?:      string;
  product_name?:    string;
  product_cost?:    number;
  suggested_price?: number;
  size?:            string;
  color_name?:      string | null;  // null = producto sin variantes de color
  quantity?:        number;
  sale_price?:      number;
  payment_method?:  string;
}

export interface AddColorData {
  product_id?:   string;
  product_name?: string;
  /** Color de lo que ya estaba cargado, cuando la prenda tenía uno solo. */
  original_name?: string;
  color_name?:   string;
  photos?:       string[];
  stock?:        Record<string, number>;
}

export interface AddPhotosData {
  product_id?:       string;
  product_name?:     string;
  product_slug?:     string;
  /** índice del color variant (-1 = producto sin color variants, usa product.images) */
  color_index?:      number;
  color_name?:       string;
  /** fotos nuevas a agregar */
  photos?:           string[];
}

export interface BotSessionData {
  state:           BotState;
  uploadData?:     UploadData;
  saleData?:       SaleData;
  addColorData?:   AddColorData;
  addPhotosData?:  AddPhotosData;
  /** Número de mensaje de cada foto, para conservar el orden de un álbum. */
  photoOrder?:     Record<string, number>;
}

export async function getSession(chatId: string): Promise<BotSessionData> {
  const row = await prisma.telegramSession.findUnique({ where: { chat_id: chatId } });
  if (!row) return { state: "idle" };
  return { state: row.state as BotState, ...(row.data as object) };
}

export async function setSession(chatId: string, data: BotSessionData): Promise<void> {
  await prisma.telegramSession.upsert({
    where:  { chat_id: chatId },
    update: { state: data.state, data: data as object },
    create: { chat_id: chatId, state: data.state, data: data as object },
  });
}

export async function clearSession(chatId: string): Promise<void> {
  await prisma.telegramSession.upsert({
    where:  { chat_id: chatId },
    update: { state: "idle", data: {} },
    create: { chat_id: chatId, state: "idle", data: {} },
  });
}

/**
 * Cambia la sesión de a un mensaje por vez. Hace falta cuando Telegram manda
 * varios juntos, como las fotos de un álbum. Si `change` devuelve null, no toca nada.
 */
export async function updateSession(
  chatId: string,
  change: (session: BotSessionData) => BotSessionData | null
): Promise<BotSessionData | null> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM telegram_sessions WHERE chat_id = ${chatId} FOR UPDATE`;
    const row = await tx.telegramSession.findUnique({ where: { chat_id: chatId } });
    if (!row) return null;
    const next = change({ ...(row.data as object), state: row.state as BotState });
    if (next) await tx.telegramSession.update({ where: { chat_id: chatId }, data: { state: next.state, data: next as object } });
    return next;
  }, TX_OPTIONS);
}

/**
 * Cierra el paso de confirmación dentro de la misma transacción que guarda los
 * datos. Devuelve false si ya se había confirmado: así tocar dos veces
 * "Confirmar" no registra dos ventas ni dos productos.
 */
export async function claimSession(tx: Tx, chatId: string, state: BotState): Promise<boolean> {
  const { count } = await tx.telegramSession.updateMany({
    where: { chat_id: chatId, state },
    data:  { state: "idle", data: {} },
  });
  return count === 1;
}
