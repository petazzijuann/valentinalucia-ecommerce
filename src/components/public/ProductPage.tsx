import Link from "next/link";
import ProductRow from "@/components/public/ProductRow";
import ProductView from "@/components/public/ProductView";
import { categoryLabel, shopHref } from "@/lib/site";
import type { ProductPublic } from "@/types";

// Va en `components` y no en la página porque Tailwind no detecta clases
// nuevas dentro de carpetas con corchetes ([id], [slug]).
export default function ProductPage({
  product, outfit, similar,
}: { product: ProductPublic; outfit: ProductPublic[]; similar: ProductPublic[] }) {
  const label = categoryLabel(product.category) ?? "Tienda";
  const categoryHref = shopHref({ categoria: product.category });
  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-24 sm:px-6 md:pb-32 lg:px-10">
      <nav aria-label="Dónde estás" className="flex gap-2.5 py-4 text-muted-foreground md:py-6">
        <Link href="/tienda" className="py-1 hover:text-foreground hover:underline hover:underline-offset-4">Tienda</Link>
        <span aria-hidden className="py-1">/</span>
        <Link href={categoryHref} className="py-1 hover:text-foreground hover:underline hover:underline-offset-4">{label}</Link>
      </nav>

      <ProductView product={product} />

      <div className="mt-20 flex flex-col gap-20 md:mt-32 md:gap-28">
        <ProductRow title={<>Combinalo <em>con</em></>} href="/tienda" linkLabel="Ver toda la tienda" products={outfit} />
        <ProductRow title={<>Más <em>{label.toLowerCase()}</em></>} href={categoryHref} linkLabel={`Ver ${label.toLowerCase()}`} products={similar} />
      </div>
    </div>
  );
}
