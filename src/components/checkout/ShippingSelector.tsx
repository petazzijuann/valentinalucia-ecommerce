"use client";

import { useState } from "react";
import { useCartStore } from "@/store/cart";
import { FIXED_OPTIONS, isNational, nationalOption } from "@/lib/shipping";
import { whatsappLink } from "@/lib/site";
import { formatARS } from "@/lib/utils";

const price = (cost: number) => (cost === 0 ? "Gratis" : formatARS(cost));

function Dot({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-brand-green" : "border-muted-foreground/50"}`}>
      <span className={`h-2.5 w-2.5 rounded-full bg-brand-green transition-transform duration-200 ${on ? "scale-100" : "scale-0"}`} />
    </span>
  );
}

/** Forma de entrega. La usan el carrito y el checkout, con el mismo estado. */
export default function ShippingSelector() {
  const { shippingType, shippingCp, setShipping } = useCartStore();
  const national = isNational(shippingType);
  const [open, setOpen] = useState(national);

  const quotes = [nationalOption("domicilio", shippingCp), nationalOption("sucursal", shippingCp)];
  const complete = shippingCp.length === 4;
  const whatsapp = whatsappLink(`¡Hola! Quiero saber el costo de envío al código postal ${shippingCp}.`);
  const row = (on: boolean) => `flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors ${on ? "bg-brand-cream/45" : "hover:bg-muted"}`;

  return (
    <div role="radiogroup" aria-label="Forma de entrega" className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
      {FIXED_OPTIONS.map((opt) => {
        const on = shippingType === opt.type;
        return (
          <button
            key={opt.type}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => { setShipping(opt.type); setOpen(false); }}
            className={row(on)}
          >
            <Dot on={on} />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block">{opt.label}</span>
              <span className="block text-sm text-muted-foreground">{opt.days_label}</span>
            </span>
            <span className="shrink-0 font-medium">{price(opt.cost)}</span>
          </button>
        );
      })}

      <div>
        <button
          type="button"
          role="radio"
          aria-checked={national}
          onClick={() => { setOpen(true); if (!national) setShipping(quotes[0] ? "nacional_domicilio" : null); }}
          className={row(national || open)}
        >
          <Dot on={national || open} />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block">Envío a todo el país</span>
            <span className="block text-sm text-muted-foreground">Un solo envío, lleves las prendas que lleves</span>
          </span>
        </button>

        {open && (
          <div className="space-y-3 bg-brand-cream/45 px-4 pb-4">
            <label className="flex items-center gap-3">
              <span className="shrink-0 text-sm">Tu código postal</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                value={shippingCp}
                onChange={(e) => {
                  const cp = e.target.value.replace(/\D/g, "").slice(0, 4);
                  const valid = !!nationalOption("domicilio", cp);
                  setShipping(!valid ? null : national ? shippingType : "nacional_domicilio", cp);
                }}
                placeholder="2000"
                maxLength={8}
                className="campo max-w-28 py-2.5 tabular-nums"
              />
            </label>

            {quotes.map((q) => q && (
              <button
                key={q.type}
                type="button"
                role="radio"
                aria-checked={shippingType === q.type}
                onClick={() => setShipping(q.type)}
                className={`flex w-full items-center gap-3 rounded-lg border bg-white px-4 py-3 text-left transition-colors ${
                  shippingType === q.type ? "border-brand-green" : "border-border hover:border-brand-green/60"
                }`}
              >
                <Dot on={shippingType === q.type} />
                <span className="flex-1">{q.type === "nacional_sucursal" ? "Retiro en sucursal del correo" : "A tu domicilio"}</span>
                <span className="font-medium">{price(q.cost)}</span>
              </button>
            ))}

            {!quotes[0] && (
              <p role={complete ? "alert" : undefined} className={`text-sm ${complete ? "text-vl-error" : "text-muted-foreground"}`}>
                {complete ? (
                  <>
                    No tenemos tarifa para ese código postal.{" "}
                    {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Consultanos por WhatsApp</a>}
                  </>
                ) : "Escribí los 4 números para ver cuánto sale."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
