import { prisma } from "@/lib/prisma/client";
import { matchesWords } from "@/lib/utils";

/** Busca productos por nombre, sin importar tildes, mayúsculas ni el orden de las palabras. */
export async function searchProducts(text: string, limit = 8): Promise<{ id: string; name: string }[]> {
  if (!text.trim()) return [];
  const all = await prisma.product.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return all.filter((p) => matchesWords(p.name, text)).slice(0, limit);
}
