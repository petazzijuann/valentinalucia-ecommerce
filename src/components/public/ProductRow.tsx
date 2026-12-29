import Link from "next/link";
import ProductCard from "@/components/public/ProductCard";
import type { ProductPublic } from "@/types";

/** Fila de prendas: grilla en compu, se desliza con el dedo en el celular. */
export default function ProductRow({
  title, href, linkLabel, products,
}: { title: React.ReactNode; href: string; linkLabel: string; products: ProductPublic[] }) {
  if (products.length === 0) return null;
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:mb-9">
        <h2 className="font-display text-4xl leading-none text-brand-green md:text-5xl">{title}</h2>
        <Link href={href} className="link-linea">{linkLabel}</Link>
      </div>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 scrollbar-none sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
        {products.map((p) => (
          <li key={p.id} className="w-[60vw] max-w-72 shrink-0 snap-start md:w-auto md:max-w-none">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
