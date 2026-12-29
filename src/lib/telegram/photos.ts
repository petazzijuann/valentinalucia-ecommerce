import type { Context } from "telegraf";
import { uploadToCloudinary } from "@/lib/cloudinary/upload";
import { getSession, updateSession, type BotSessionData, type BotState } from "./state";

/** Dónde se guardan las fotos en cada paso que las pide. */
const PHOTO_STEPS: Partial<Record<BotState, {
  read:  (s: BotSessionData) => string[] | undefined;
  write: (s: BotSessionData, photos: string[]) => BotSessionData;
  next:  string;
}>> = {
  upload_waiting_photo: {
    read:  (s) => s.uploadData?.photo_urls,
    write: (s, photos) => ({ ...s, uploadData: { ...s.uploadData, photo_url: photos[0], photo_urls: photos } }),
    next:  "Mandá más fotos o escribí el *nombre del producto*.",
  },
  upload_waiting_color_photos: {
    read:  (s) => s.uploadData?.current_photos,
    write: (s, photos) => ({ ...s, uploadData: { ...s.uploadData, current_photos: photos } }),
    next:  "Mandá más fotos o escribí *LISTO*.",
  },
  addcolor_waiting_photos: {
    read:  (s) => s.addColorData?.photos,
    write: (s, photos) => ({ ...s, addColorData: { ...s.addColorData, photos } }),
    next:  "Mandá más fotos o escribí *LISTO*.",
  },
  addphotos_waiting_photos: {
    read:  (s) => s.addPhotosData?.photos,
    write: (s, photos) => ({ ...s, addPhotosData: { ...s.addPhotosData, photos } }),
    next:  "Mandá más fotos o escribí *LISTO*.",
  },
};

/**
 * Foto recibida en cualquier paso. Un álbum llega como varios mensajes a la
 * vez: por eso cada foto se suma con la sesión bloqueada (antes se pisaban y
 * se perdían), y quedan en el orden en que se mandaron.
 */
export async function handlePhoto(ctx: Context) {
  const chatId = ctx.from!.id.toString();
  const msg = ctx.message as { message_id: number; photo?: { file_id: string }[] } | undefined;
  if (!msg?.photo?.length) return;

  const { state } = await getSession(chatId);
  const step = PHOTO_STEPS[state];
  if (!step) {
    await ctx.reply("Para cargar fotos, empezá con /nuevo, /addcolor o /addphotos.");
    return;
  }

  let url: string;
  try {
    const fileLink = await ctx.telegram.getFileLink(msg.photo[msg.photo.length - 1].file_id);
    url = await uploadToCloudinary(fileLink.toString());
  } catch (err) {
    console.error("Foto del bot:", err instanceof Error ? err.message : err);
    await ctx.reply("❌ No se pudo subir una foto. Mandala de nuevo.");
    return;
  }

  const saved = await updateSession(chatId, (s) => {
    if (s.state !== state) return null;
    const order = { ...s.photoOrder, [url]: msg.message_id };
    const photos = [...(step.read(s) ?? []), url].sort((a, b) => (order[a] ?? 0) - (order[b] ?? 0));
    return { ...step.write(s, photos), photoOrder: order };
  });
  if (!saved) {
    await ctx.reply("❌ Una foto llegó tarde y no se guardó. La podés sumar después con /addphotos.");
    return;
  }

  const count = step.read(saved)!.length;
  await ctx.reply(`📷 ${count} foto${count === 1 ? "" : "s"}. ${step.next}`, { parse_mode: "Markdown" });
}
