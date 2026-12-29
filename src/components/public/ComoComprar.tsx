import { PICKUP_ADDRESS, whatsappLink } from "@/lib/site";

const STEPS = [
  { title: "Elegís", text: "Sumás al carrito la prenda, el color y el talle. Solo ves lo que hay en stock." },
  { title: "Transferís", text: "Al confirmar te mostramos el alias y el CBU para copiar, y te guardamos las prendas. Subís el comprobante ahí mismo." },
  { title: "Lo recibís", text: `Te lo enviamos a cualquier punto del país, o lo retirás gratis en ${PICKUP_ADDRESS}.` },
];

export default function ComoComprar() {
  const whatsapp = whatsappLink("¡Hola! Tengo una consulta sobre la tienda.");
  return (
    <section id="como-comprar" aria-labelledby="como-comprar-titulo" className="on-vino scroll-mt-20 bg-brand-green py-16 text-brand-cream md:py-28">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-6 lg:px-10">
        <h2 id="como-comprar-titulo" className="font-display text-4xl leading-none md:text-6xl">Comprar es <em>fácil</em></h2>
        <ol className="mt-10 grid gap-9 md:mt-16 md:grid-cols-3 md:gap-12">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[3.5rem_1fr] items-start gap-x-4 md:block">
              <span aria-hidden className="font-display text-7xl italic leading-[0.8] text-cream-dark md:text-8xl">{i + 1}</span>
              <div className="md:mt-7">
                <h3 className="font-display text-3xl leading-none">{s.title}</h3>
                <p className="mt-3 max-w-sm text-pretty text-lg leading-snug">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        {whatsapp && (
          <p className="mt-12 text-lg md:mt-16">
            ¿Dudas con un talle o un envío?{" "}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="underline decoration-1 underline-offset-[6px] hover:text-white">Escribinos por WhatsApp</a>
          </p>
        )}
      </div>
    </section>
  );
}
