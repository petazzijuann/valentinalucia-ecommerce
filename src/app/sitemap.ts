import type { MetadataRoute } from "next";
import { duringBuild, getCatalog } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await duringBuild(getCatalog, []);
  const newest   = products[0] ? new Date(products[0].updated_at) : undefined;
  const categories = [...new Set(products.map((p) => p.category))];

  return [
    { url: SITE_URL,               changeFrequency: "daily",   priority: 1.0, lastModified: newest },
    { url: `${SITE_URL}/tienda`,   changeFrequency: "daily",   priority: 0.9, lastModified: newest },
    ...categories.map((c) => ({
      url: `${SITE_URL}/tienda?categoria=${c}`, changeFrequency: "weekly" as const, priority: 0.7,
    })),
    { url: `${SITE_URL}/contacto`, changeFrequency: "yearly",  priority: 0.4 },
    ...products.map((p) => ({
      url:             `${SITE_URL}/producto/${p.slug}`,
      lastModified:    new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority:        0.8,
      images:          p.images.slice(0, 1),
    })),
  ];
}
