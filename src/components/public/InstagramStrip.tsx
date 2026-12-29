import Image from "next/image";
import { INSTAGRAM, INSTAGRAM_URL } from "@/lib/site";
import i1 from "../../../public/publicidades/carrusel/imagen-1.jpeg";
import i2 from "../../../public/publicidades/carrusel/imagen-2.jpeg";
import i3 from "../../../public/publicidades/carrusel/imagen-3.jpeg";
import i6 from "../../../public/publicidades/carrusel/imagen-6.jpeg";
import i7 from "../../../public/publicidades/carrusel/imagen-7.jpeg";
import i8 from "../../../public/publicidades/carrusel/imagen-8.jpeg";
import i9 from "../../../public/publicidades/carrusel/imagen-9.jpeg";

const PHOTOS = [
  { src: i9, alt: "Buzo a rayas con sol de mayo y gorra beige" },
  { src: i1, alt: "Sweater bordó ajustado y pantalón marrón" },
  { src: i7, alt: "Remera crema con gorra gris" },
  { src: i6, alt: "Remera blanca manga larga y pantalón azul de vestir" },
  { src: i3, alt: "Remera blanca y jean azul" },
  { src: i2, alt: "Remera negra manga larga y jean" },
  { src: i8, alt: "Remera blanca manga larga y jean ancho" },
];

export default function InstagramStrip() {
  return (
    <section aria-labelledby="instagram" className="overflow-hidden py-16 md:py-28">
      <div className="mx-auto mb-7 flex max-w-[1500px] flex-wrap items-baseline justify-between gap-x-6 gap-y-3 px-4 sm:px-6 md:mb-10 lg:px-10">
        <h2 id="instagram" className="max-w-2xl text-balance font-display text-4xl leading-none text-brand-green md:text-5xl">
          Mirá cómo <em>quedan puestas</em>
        </h2>
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="link-linea">Seguinos en @{INSTAGRAM}</a>
      </div>
      <ul tabIndex={0} aria-label="Fotos de looks" className="flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 scrollbar-none sm:scroll-px-6 sm:px-6 md:gap-3 lg:scroll-px-10 lg:px-10">
        {PHOTOS.map((p) => (
          <li key={p.alt} className="aspect-[3/4] w-[62vw] max-w-[330px] shrink-0 snap-start overflow-hidden rounded md:w-[24vw]">
            <Image src={p.src} alt={p.alt} placeholder="blur" sizes="(max-width: 768px) 62vw, 330px" className="h-full w-full object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}
