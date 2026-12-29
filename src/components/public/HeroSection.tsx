import Image from "next/image";
import Link from "next/link";
import main from "../../../public/publicidades/carrusel/imagen-4.jpeg";
import second from "../../../public/publicidades/carrusel/imagen-5.jpeg";

/**
 * Celular: foto a pantalla casi completa que se funde con el vino, y abajo el
 * título con el botón. Compu: título grande sobre rosa y las dos fotos al lado.
 */
export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-brand-green md:bg-brand-cream">
      <div className="mx-auto max-w-[1500px] md:grid md:min-h-[min(calc(100svh-120px),820px)] md:grid-cols-[1.05fr_1fr] md:items-center md:gap-8 md:px-6 lg:px-10">
        <div className="relative h-[calc(100svh-108px)] max-h-[780px] min-h-[520px] md:order-2 md:h-auto md:max-h-none md:min-h-0 md:py-12">
          <div className="absolute inset-0 overflow-hidden md:static md:ml-auto md:aspect-[3/4] md:max-h-[720px] md:w-[78%] md:animate-[reveal_1s_cubic-bezier(.22,1,.36,1)_both]">
            <Image
              src={main}
              alt="Look con sweater bordó, camisa celeste y pantalón gris de vestir"
              preload
              placeholder="blur"
              sizes="(max-width: 768px) 100vw, 40vw"
              className="h-full w-full object-cover object-[55%_20%] motion-safe:animate-[settle_1.6s_cubic-bezier(.22,1,.36,1)_both]"
            />
          </div>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-brand-green from-25% via-brand-green/70 via-50% to-transparent md:hidden" />
          <div className="absolute bottom-24 left-0 hidden aspect-[3/4] w-[36%] overflow-hidden border-[10px] border-brand-cream md:block md:animate-[reveal_1s_.35s_cubic-bezier(.22,1,.36,1)_both]">
            <Image src={second} alt="Camisa roja y pantalón a cuadros, de espaldas" placeholder="blur" sizes="18vw" className="h-full w-full object-cover" />
          </div>
        </div>

        <div className="on-vino absolute inset-x-0 bottom-0 px-5 pb-9 text-brand-cream md:static md:p-0 md:text-brand-green">
          <h1 className="font-display text-[clamp(3.6rem,18vw,5.5rem)] font-medium leading-[0.86] tracking-[-0.02em] md:text-[clamp(4.5rem,9.4vw,9.25rem)]">
            Vestite <em className="block font-normal">para vos</em>
          </h1>
          <p className="mt-5 max-w-md text-pretty text-lg leading-snug md:mt-8 md:text-xl">
            Ropa de mujer para todos los días y para salir. Te la enviamos a cualquier punto del país o la retirás gratis en Rosario.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4 md:mt-9">
            <Link href="/tienda" className="btn btn-rosa px-9 text-lg md:bg-brand-green md:text-brand-cream md:hover:bg-green-dark">Ver la tienda</Link>
            <Link href="#novedades" className="py-2 text-lg underline decoration-1 underline-offset-[6px]">Lo último que entró</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
