import Image from "next/image";
import Link from "next/link";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { variantText } from "@/lib/sizes";
import { isPickup } from "@/lib/shipping";
import { INSTAGRAM_URL, whatsappLink } from "@/lib/site";
import { formatARS } from "@/lib/utils";
import CopyRow from "@/components/pedido/CopyRow";
import ProofUpload from "@/components/pedido/ProofUpload";
import type { CustomerAddress, OrderItem } from "@/types";

// Va en `components` y no en la página porque Tailwind no detecta clases
// nuevas dentro de carpetas con corchetes ([id], [slug]).

const HEADLINE: Record<string, { title: string; text: string }> = {
  pending_payment:   { title: "¡Gracias por tu compra!", text: "Te guardamos las prendas. Solo falta la transferencia." },
  payment_confirmed: { title: "Recibimos tu pago", text: "Estamos preparando tu pedido. Te escribimos para coordinar la entrega." },
  shipped:           { title: "Tu pedido va en camino", text: "Ya lo despachamos." },
  delivered:         { title: "Pedido entregado", text: "Ojalá lo uses mucho. Si subís una foto, etiquetanos." },
  cancelled:         { title: "Pedido cancelado", text: "Las prendas volvieron a la tienda. Si es un error, escribinos y lo vemos." },
};

const STEPS = ["pending_payment", "payment_confirmed", "shipped", "delivered"];

export interface OrderViewProps {
  order: {
    id: string;
    status: string;
    payment_method: string;
    customer_name: string;
    customer_phone: string;
    address: CustomerAddress;
    items: (OrderItem & { image: string | null })[];
    total: number;
    discount: number;
    coupon_code: string | null;
    shipping_method: string | null;
    shipping_label: string | null;
    shipping_days: string | null;
    shippingCost: number;
    hasProof: boolean;
  };
  /** null si faltan los datos bancarios: se pide que escriban. */
  bank: { alias: string; cbu: string; holder: string } | null;
}

export default function OrderView({ order, bank }: OrderViewProps) {
  const { items, address, total, discount, shippingCost } = order;
  const code     = order.id.slice(0, 8).toUpperCase();
  const pickup   = isPickup(order.shipping_method);
  const paying   = order.status === "pending_payment" && order.payment_method === "transfer";
  const head     = HEADLINE[order.status] ?? HEADLINE.pending_payment;
  const step     = STEPS.indexOf(order.status);
  const labels   = ["Pedido recibido", "Pago confirmado", pickup ? "Listo para retirar" : "En camino", "Entregado"];
  const whatsapp = whatsappLink(`¡Hola! Te escribo por mi pedido #${code} (${formatARS(total)}).`);
  const contact  = whatsapp ?? INSTAGRAM_URL;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20 lg:px-8">
      <header className="mb-10 max-w-3xl md:mb-14">
        <h1 className="text-balance font-display text-5xl leading-[0.98] text-brand-green md:text-7xl">{head.title}</h1>
        <p className="mt-4 text-lg md:text-xl">{head.text}</p>
        <p className="mt-2 text-muted-foreground">Pedido #{code}. Guardá el link de esta página para volver a verlo.</p>
      </header>

      {step >= 0 && (
        <ol className="mb-12 grid grid-cols-4 gap-1.5 sm:gap-3" aria-label="Estado del pedido">
          {labels.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-brand-green" : "bg-brand-cream"}`} />
              <span className={`mt-2.5 block text-sm leading-tight sm:text-base ${i <= step ? "" : "text-muted-foreground"}`}>{label}</span>
            </li>
          ))}
        </ol>
      )}

      <div className={`grid grid-cols-1 gap-8 ${paying ? "lg:grid-cols-[1.1fr_1fr] lg:gap-12" : "max-w-2xl"}`}>
        {paying && (
          <section className="on-vino self-start rounded-2xl bg-brand-green p-6 text-brand-cream sm:p-9">
            <h2 className="font-display text-3xl leading-tight sm:text-4xl">Transferí {formatARS(total)}</h2>
            {bank ? (
              <>
                <p className="mb-3 mt-2">Tocá cada dato para copiarlo y pegalo en tu banco o billetera.</p>
                {bank.alias && <CopyRow label="Alias" value={bank.alias} />}
                {bank.cbu && <CopyRow label="CBU" value={bank.cbu} />}
                <CopyRow label="Monto exacto" value={formatARS(total)} copy={String(total)} />
                {bank.holder && <p className="py-3.5">La cuenta está a nombre de {bank.holder}.</p>}
              </>
            ) : (
              <p className="my-4">Escribinos y te pasamos los datos para transferir.</p>
            )}
            <div className="mt-4">
              <ProofUpload orderId={order.id} uploaded={order.hasProof} />
            </div>
            <p className="mt-5">
              ¿Tenés alguna duda?{" "}
              <a href={contact} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                Escribinos por {whatsapp ? "WhatsApp" : "Instagram"}
              </a>
            </p>
          </section>
        )}

        <section className="self-start rounded-2xl border border-border bg-white p-6 sm:p-9">
          <h2 className="mb-6 font-display text-2xl leading-none">Tu pedido</h2>
          <ul className="mb-6 flex flex-col gap-4">
            {items.map((item, i) => (
              <li key={i} className="flex items-center gap-4">
                <div className="relative h-24 w-[72px] shrink-0 overflow-hidden rounded bg-muted">
                  {item.image && <Image src={item.image} alt="" fill loader={cloudinaryLoader} sizes="72px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1 leading-snug">
                  <p>{item.name}</p>
                  <p className="text-muted-foreground">{variantText(item.size, item.color)}{item.qty > 1 && ` · ${item.qty} unidades`}</p>
                </div>
                <span className="tabular-nums">{formatARS(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-2.5 border-t border-border pt-5 tabular-nums">
            {discount > 0 && (
              <div className="flex justify-between text-brand-green"><dt>Cupón {order.coupon_code}</dt><dd>−{formatARS(discount)}</dd></div>
            )}
            {order.shipping_method && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{order.shipping_label ?? "Envío"}</dt>
                <dd className="shrink-0">{shippingCost > 0 ? formatARS(shippingCost) : "Gratis"}</dd>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-border pt-4 text-xl font-medium">
              <dt>Total</dt><dd>{formatARS(total)}</dd>
            </div>
          </dl>
          <div className="mt-6 border-t border-border pt-5">
            <p>{order.customer_name}, {order.customer_phone}</p>
            <p className="text-muted-foreground">
              {pickup
                ? order.shipping_days
                : [address.street, address.city, address.province, address.zip && `CP ${address.zip}`].filter(Boolean).join(", ")}
            </p>
          </div>
        </section>
      </div>

      <Link href="/tienda" className="link-linea mt-14 inline-block text-lg">Seguir mirando la tienda</Link>
    </div>
  );
}
