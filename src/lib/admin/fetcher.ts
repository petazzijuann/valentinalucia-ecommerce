/** Para `useSWR` en el admin: si la respuesta es un error, lo avisa en vez de tratarlo como datos. */
export async function adminFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (res.status === 401) {
    window.location.href = "/login";
    throw new Error("Tu sesión venció. Volvé a entrar.");
  }
  if (!res.ok) throw new Error("No se pudieron cargar los datos. Actualizá la página.");
  return res.json() as Promise<T>;
}

/** Hace un pedido al admin y devuelve el mensaje de error, o null si salió bien. */
export async function adminRequest(url: string, method: string, body?: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method,
      ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => null) as { error?: unknown } | null;
    return typeof data?.error === "string" ? data.error : "No se pudo guardar. Intentá de nuevo.";
  } catch {
    return "Parece que no hay conexión. Intentá de nuevo.";
  }
}
