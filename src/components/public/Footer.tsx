import Link from "next/link";
import Logo from "@/components/public/Logo";
import NewsletterForm from "@/components/public/NewsletterForm";
import { CONTACT_EMAIL, INSTAGRAM, INSTAGRAM_URL, PICKUP_ADDRESS, shopHref, whatsappLink } from "@/lib/site";
import type { NavCategory } from "@/lib/catalog";

export default function Footer({ categories }: { categories: NavCategory[] }) {
  const whatsapp = whatsappLink("¡Hola! Te escribo desde la tienda.");
  const link = "transition-colors hover:text-white";

  return (
    <footer className="on-vino bg-green-dark text-brand-cream">
      <div className="mx-auto max-w-[1500px] px-5 pb-10 pt-14 sm:px-6 md:pt-20 lg:px-10">
        <div className="grid gap-8 border-b border-brand-cream/20 pb-12 md:grid-cols-2 md:items-end md:pb-16">
          <p className="max-w-lg text-balance font-display text-3xl leading-[1.1] md:text-[2.75rem]">
            Entran pocas unidades de cada prenda. <em>Enterate primero.</em>
          </p>
          <div className="md:justify-self-end md:pb-1.5"><NewsletterForm /></div>
        </div>

        <div className="grid gap-10 pt-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo className="-ml-1 w-44" />
            <p className="mt-4">Ropa de mujer. Rosario, Santa Fe. Desde 2026.</p>
          </div>
          <nav aria-label="Tienda" className="flex flex-col items-start gap-2.5">
            <Link href="/tienda" className={link}>Toda la tienda</Link>
            {categories.map((c) => (
              <Link key={c.value} href={shopHref({ categoria: c.value })} className={link}>{c.label}</Link>
            ))}
          </nav>
          <nav aria-label="Ayuda" className="flex flex-col items-start gap-2.5">
            <Link href="/#como-comprar" className={link}>Cómo comprar</Link>
            <Link href="/contacto" className={link}>Contacto</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={link}>@{INSTAGRAM}</a>
            {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp</a>}
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className={`${link} break-all`}>{CONTACT_EMAIL}</a>}
          </nav>
          <div className="flex flex-col gap-2.5">
            <p>Pagás por transferencia bancaria.</p>
            <p>Envíos a todo el país.</p>
            <p>Retiro gratis en {PICKUP_ADDRESS}, con día y horario a coordinar.</p>
          </div>
        </div>

        <p className="mt-14 text-sm text-brand-cream/75">© {new Date().getFullYear()} Valentina Lucia</p>
      </div>
    </footer>
  );
}
