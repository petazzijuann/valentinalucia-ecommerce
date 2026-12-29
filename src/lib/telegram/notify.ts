/**
 * Aviso al Telegram de la administradora. Va en texto plano: el contenido puede
 * venir de una clienta y un símbolo suelto haría fallar el envío con formato.
 * Nunca tira error. Llamarlo dentro de `after()` para que la función no se
 * corte antes de mandarlo.
 */
export async function notifyAdmin(text: string): Promise<void> {
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const token  = process.env.TELEGRAM_BOT_TOKEN;
  if (!chatId || !token) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ chat_id: chatId, text: text.slice(0, 4000), disable_web_page_preview: true }),
      signal:  AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Aviso de Telegram:", res.status);
  } catch (err) {
    console.error("Aviso de Telegram:", err instanceof Error ? err.name : "error");
  }
}
