import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { shopHref } from "@/lib/site";
import basic1 from "../../../public/publicidades/basic/imagen-1.jpeg";
import basic2 from "../../../public/publicidades/basic/imagen-2.jpeg";
import night1 from "../../../public/publicidades/night/imagen-1.jpeg";
import night2 from "../../../public/publicidades/night/imagen-2.jpeg";
import acc1 from "../../../public/publicidades/accesorios/imagen-1.jpeg";
import acc2 from "../../../public/publicidades/accesorios/imagen-2.jpeg";

interface Collection {
  name: string;
  text: string;
  category: string;
  images: [{ src: StaticImageData; alt: string }, { src: StaticImageData; alt: string }];
}

const COLLECTIONS: Collection[] = [
  {
    name: "Basic", text: "Lo que combina con todo lo que ya tenés.", category: "remeras",
    images: [{ src: basic1, alt: "Camisa celeste con pantalón gris de vestir" }, { src: basic2, alt: "Camisa blanca corta" }],
  },
  {
    name: "Night", text: "Para cuando cae el sol.", category: "pantalones",
    images: [{ src: night1, alt: "Short negro con tachas" }, { src: night2, alt: "Chalecos de cuerina negro y marrón" }],
  },
  {
    name: "Accesorios", text: "El detalle que cambia el look.", category: "accesorios",
    images: [{ src: acc1, alt: "Bufandas a cuadros en varios colores" }, { src: acc2, alt: "Cintos de cuero con hebillas trabajadas" }],
  },
];

export default function Colecciones({ categories }: { categories: string[] }) {
  return (
    <section aria-label="Colecciones" className="mx-auto grid max-w-[1500px] gap-14 px-4 py-16 sm:px-6 md:grid-cols-3 md:gap-8 md:py-28 lg:gap-12 lg:px-10">
      {COLLECTIONS.map((c, i) => (
        <Link
          key={c.name}
          // Si esa categoría hoy no tiene stock, lleva a la tienda completa.
          href={shopHref({ categoria: categories.includes(c.category) ? c.category : undefined })}
          className={`group block ${i === 1 ? "md:mt-16" : ""}`}
        >
          <span className="grid grid-cols-2 gap-1.5">
            {c.images.map((img) => (
              <span key={img.alt} className="block aspect-[3/4] overflow-hidden rounded">
                <Image
                  src={img.src}
                  alt={img.alt}
                  placeholder="blur"
                  sizes="(max-width: 768px) 50vw, 17vw"
                  className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04]"
                />
              </span>
            ))}
          </span>
          <h2 className="mt-4 font-display text-4xl italic leading-tight text-brand-green">{c.name}</h2>
          <p className="mt-1 text-lg">{c.text}</p>
        </Link>
      ))}
    </section>
  );
}
