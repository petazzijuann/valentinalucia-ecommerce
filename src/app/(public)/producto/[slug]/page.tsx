import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductPage from "@/components/public/ProductPage";
import { getProduct, getRelatedProducts } from "@/lib/catalog";
import { shareImage } from "@/lib/cloudinary/url";
import { colorHasStock, getPurchasableColors, productHasStock } from "@/lib/stock";
import { SITE_URL } from "@/lib/site";
import { formatARS } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export const revalidate = 300;

// Las fichas se generan con la primera visita y quedan guardadas.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};

  const url         = `/producto/${product.slug}`;
  const description = product.description.trim().slice(0, 200) || `${product.name}. Envíos a todo el país y retiro gratis en Rosario.`;
  const colors      = getPurchasableColors(product);
  const photo       = (colors.find(colorHasStock) ?? colors[0]).images[0];
  const share       = `${product.name}, ${formatARS(product.price_sale)}`;
  const images      = photo ? [{ url: shareImage(photo), width: 1200, height: 1200, alt: product.name }] : undefined;

  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: { title: share, description, type: "website", url, siteName: "Valentina Lucia", locale: "es_AR", images },
    twitter: { card: "summary_large_image", title: share, description, images: images?.map((i) => i.url) },
  };
}

export default async function ProductoPage({ params }: { params: Params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const { outfit, similar } = await getRelatedProducts(product);

  const url = `${SITE_URL}/producto/${product.slug}`;
  const jsonLd = [
    {
      "@context":  "https://schema.org",
      "@type":     "Product",
      name:        product.name,
      description: product.description,
      image:       product.images,
      category:    product.category,
      brand:       { "@type": "Brand", name: "Valentina Lucia" },
      offers: {
        "@type":       "Offer",
        priceCurrency: "ARS",
        price:         product.price_sale.toFixed(2),
        itemCondition: "https://schema.org/NewCondition",
        availability:  `https://schema.org/${productHasStock(product) ? "InStock" : "OutOfStock"}`,
        url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type":    "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Tienda", item: `${SITE_URL}/tienda` },
        { "@type": "ListItem", position: 2, name: product.category, item: `${SITE_URL}/tienda?categoria=${product.category}` },
        { "@type": "ListItem", position: 3, name: product.name, item: url },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductPage product={product} outfit={outfit} similar={similar} />
    </>
  );
}
