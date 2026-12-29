import type { Metadata } from "next";
import ContactForm from "@/components/public/ContactForm";
import { CONTACT_EMAIL, INSTAGRAM, INSTAGRAM_URL, PICKUP_ADDRESS, WHATSAPP, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escribile a Valentina Lucia por WhatsApp, Instagram o email: talles, envíos y retiros en Rosario.",
  alternates: { canonical: "/contacto" },
};

/** "+5493412784026" → "341 278-4026" */
function localPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^549?/, "");
  return digits.length === 10 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6)}` : phone;
}

export default function ContactoPage() {
  const whatsapp = whatsappLink("¡Hola! Tengo una consulta sobre la tienda.");
  const channels = [
    ...(whatsapp ? [{ label: "WhatsApp", value: localPhone(WHATSAPP), href: whatsapp }] : []),
    { label: "Instagram", value: `@${INSTAGRAM}`, href: INSTAGRAM_URL },
    ...(CONTACT_EMAIL ? [{ label: "Email", value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }] : []),
  ];

  return (
    <div className="mx-auto grid max-w-[1500px] gap-14 px-4 pb-24 pt-10 sm:px-6 md:grid-cols-2 md:gap-20 md:pb-32 md:pt-20 lg:px-10">
      <div>
        <h1 className="font-display text-6xl leading-[0.92] text-brand-green md:text-8xl">
          Escribinos <em className="block">cuando quieras</em>
        </h1>
        <p className="mt-7 max-w-md text-pretty text-lg">
          Te ayudamos con el talle, el envío o un pedido que ya hiciste. Por WhatsApp es lo más rápido.
        </p>
        <dl className="mt-10 max-w-lg divide-y divide-border border-y border-border">
          {channels.map((c) => (
            <div key={c.label} className="flex items-baseline justify-between gap-6 py-4">
              <dt className="text-muted-foreground">{c.label}</dt>
              <dd className="min-w-0 text-right text-lg">
                <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="link-linea break-all">{c.value}</a>
              </dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-6 py-4">
            <dt className="text-muted-foreground">Retiros</dt>
            <dd className="text-right text-lg">{PICKUP_ADDRESS}<span className="block text-base text-muted-foreground">Con día y horario a coordinar</span></dd>
          </div>
        </dl>
      </div>
      <div className="rounded-2xl bg-brand-cream p-6 sm:p-10 md:self-start">
        <h2 className="mb-6 font-display text-3xl text-brand-green">O dejanos un mensaje</h2>
        <ContactForm />
      </div>
    </div>
  );
}
