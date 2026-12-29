import Image from "next/image";
import Link from "next/link";
import { cloudinarySrc } from "@/lib/cloudinary/url";
import { shopHref } from "@/lib/site";

export interface CategoryTile { value: string; label: string; count: number; image: string }

/** Una foto real de cada categoría que hoy tiene stock. */
export default function CategoriasSection({ tiles }: { tiles: CategoryTile[] }) {
  if (tiles.length === 0) return null;
  const odd = tiles.length % 2 === 1;
  return (
    <section aria-labelledby="categorias" className="bg-brand-cream py-16 md:py-24">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
        <h2 id="categorias" className="mb-7 max-w-xl text-balance font-display text-4xl leading-none text-brand-green md:mb-10 md:text-5xl">
          ¿Qué estás <em>buscando?</em>
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:flex md:gap-5">
          {tiles.map((t, i) => (
            <li key={t.value} className={`md:min-w-0 md:flex-1 ${odd && i === 0 ? "col-span-2" : ""}`}>
              <Link href={shopHref({ categoria: t.value })} className="group block text-brand-green">
                <span className={`relative block overflow-hidden rounded bg-white md:aspect-[3/4] ${odd && i === 0 ? "aspect-[4/3]" : "aspect-[3/4]"}`}>
                  <Image
                    src={cloudinarySrc(t.image, 640)}
                    unoptimized
                    alt=""
                    fill
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04]"
                  />
                </span>
                <span className="mt-3 flex items-baseline justify-between gap-3">
                  <span className="font-display text-2xl leading-tight group-hover:italic">{t.label}</span>
                  <span className="tabular-nums">{t.count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
