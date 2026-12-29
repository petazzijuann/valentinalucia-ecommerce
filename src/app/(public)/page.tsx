import type { Metadata } from "next";
import HeroSection from "@/components/public/HeroSection";
import ProductRow from "@/components/public/ProductRow";
import CategoriasSection, { type CategoryTile } from "@/components/public/CategoriasSection";
import Colecciones from "@/components/public/Colecciones";
import ComoComprar from "@/components/public/ComoComprar";
import InstagramStrip from "@/components/public/InstagramStrip";
import { duringBuild, getCatalog } from "@/lib/catalog";
import { colorHasStock, getPurchasableColors } from "@/lib/stock";
import { CATEGORIES, INSTAGRAM_URL, PICKUP_ADDRESS, SITE_URL, WHATSAPP } from "@/lib/site";
import type { ProductPublic } from "@/types";

export const revalidate = 300;

export const metadata: Metadata = { alternates: { canonical: "/" } };

const NOVEDADES = 8;

/** Una foto por categoría, sin repetir las prendas que ya se ven en Novedades. */
function categoryTiles(products: ProductPublic[]): CategoryTile[] {
  const shown = new Set(products.slice(0, NOVEDADES).map((p) => p.id));
  return CATEGORIES.flatMap(({ value, label }) => {
    const items = products.filter((p) => p.category === value);
    const pick  = items.find((p) => !shown.has(p.id)) ?? items[0];
    const image = pick && getPurchasableColors(pick).find(colorHasStock)?.images[0];
    return image ? [{ value, label, count: items.length, image }] : [];
  });
}

export default async function HomePage() {
  const products = await duringBuild(getCatalog, []);
  const tiles = categoryTiles(products);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type":    "ClothingStore",
    name:       "Valentina Lucia",
    url:        SITE_URL,
    logo:       `${SITE_URL}/icon.png`,
    image:      `${SITE_URL}/publicidades/carrusel/imagen-4.jpeg`,
    address: {
      "@type": "PostalAddress",
      streetAddress: PICKUP_ADDRESS.split(",")[0],
      addressLocality: "Rosario", addressRegion: "Santa Fe", addressCountry: "AR",
    },
    sameAs: [INSTAGRAM_URL],
    ...(WHATSAPP && { telephone: WHATSAPP }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HeroSection />
      <div id="novedades" className="mx-auto max-w-[1500px] scroll-mt-20 px-4 py-16 sm:px-6 md:py-28 lg:px-10">
        <ProductRow title={<>Recién <em>llegado</em></>} href="/tienda" linkLabel="Ver toda la tienda" products={products.slice(0, NOVEDADES)} />
      </div>
      <CategoriasSection tiles={tiles} />
      <Colecciones categories={tiles.map((t) => t.value)} />
      <ComoComprar />
      <InstagramStrip />
    </>
  );
}
