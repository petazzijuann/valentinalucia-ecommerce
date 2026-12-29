/**
 * Quién puede entrar al admin. ADMIN_EMAILS es una lista de emails separados
 * por coma. Si no está cargada, entra cualquier cuenta con sesión válida: por
 * eso conviene cargarla y cerrar los registros nuevos en Supabase.
 */
export function isAllowedAdmin(email: string | null | undefined): boolean {
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return true;
  return !!email && allowed.includes(email.toLowerCase());
}
