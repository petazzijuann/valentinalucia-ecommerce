import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Compara un secreto recibido con el esperado en tiempo constante. Si el
 * esperado no está configurado devuelve false: nunca se autoriza contra un
 * secreto vacío o "undefined".
 */
export function safeCompareSecret(provided: string | null | undefined, expected: string | null | undefined): boolean {
  if (!provided || !expected) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
