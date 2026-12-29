"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { formatARS } from "@/lib/utils";
import { isNational, isPickup } from "@/lib/shipping";
import { PROVINCES } from "@/data/argentina";
import EmptyCart from "@/components/checkout/EmptyCart";
import OrderSummary, { useTotals } from "@/components/checkout/OrderSummary";
import ShippingSelector from "@/components/checkout/ShippingSelector";
import { useCartSync } from "@/components/checkout/useCartSync";
import type { CouponPublic, CreateOrderResponse, OrderErrorBody } from "@/types";

const DRAFT_KEY = "vl-checkout";
const EMPTY = { name: "", email: "", phone: "", street: "", city: "", province: "", zip: "" };
type Form = typeof EMPTY;

function Field({
  label, className = "", children,
}: { label: string; className?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block">{label}</label>
      {children(id)}
    </div>
  );
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-5 font-display text-3xl leading-none">{title}</h2>
      {children}
    </section>
  );
}

const noop = () => () => {};

export default function CheckoutForm() {
  const router = useRouter();
  const { items, clearCart, shippingType, shippingCp, syncItems } = useCartStore();
  const { notice } = useCartSync();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  const [form, setForm] = useState<Form>(EMPTY);
  const [placed, setPlaced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [coupon, setCoupon] = useState<CouponPublic | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  const { subtotal, shipping, total } = useTotals(coupon);
  const pickup = isPickup(shippingType);
  const national = isNational(shippingType);
  const zip = national ? shippingCp : form.zip;

  // Lo escrito se guarda mientras dure la pestaña: recargar no borra el formulario.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = sessionStorage.getItem(DRAFT_KEY);
        if (saved) setForm({ ...EMPTY, ...JSON.parse(saved) });
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function setField(key: keyof Form, value: string) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  if (!mounted || placed) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center" role="status">
        {placed && <p className="font-display text-3xl text-brand-green">Preparando tu pedido…</p>}
      </div>
    );
  }
  if (items.length === 0) return <EmptyCart />;

  const soldOut = items.some((i) => i.max === 0);
  const couponShort = !!coupon?.min_purchase && subtotal < coupon.min_purchase;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (!shipping) {
      setError("Elegí cómo querés recibir tu pedido.");
      document.getElementById("entrega")?.scrollIntoView({ block: "center" });
      return;
    }

    setLoading(true);
    try {
      const rosario = shippingType === "rosario";
      const res = await fetch("/api/orders", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          customer_name:  form.name,
          customer_email: form.email,
          customer_phone: form.phone,
          customer_address: pickup
            ? { street: "", city: "", province: "", zip: "" }
            : {
                street:   form.street,
                city:     rosario ? "Rosario" : form.city,
                province: rosario ? "Santa Fe" : form.province,
                zip:      rosario ? form.zip || "2000" : zip,
              },
          items: items.map((i) => ({
            product_id: i.product_id,
            size:       i.size,
            color:      i.color ?? null,
            qty:        i.quantity,
          })),
          payment_method:  "transfer",
          shipping_method: shippingType,
          coupon_code:     coupon?.code ?? null,
          expected_total:  total,
        }),
      });

      const data = await res.json().catch(() => null) as (CreateOrderResponse & OrderErrorBody) | null;
      if (!res.ok || !data?.order_id) {
        setError(data?.message ?? "No pudimos crear el pedido. Intentá de nuevo.");
        if (data?.error === "coupon") setCoupon(null);
        if (data?.error === "stock") {
          syncItems(items
            .filter((i) => i.product_id === data.product_id && i.size === data.size && (i.color ?? null) === (data.color ?? null))
            .map((i) => ({ ...i, max: data.available ?? 0 })));
        }
        if (data?.error === "unavailable") {
          syncItems(items.filter((i) => i.product_id === data.product_id).map((i) => ({ ...i, max: 0 })));
        }
        if (data?.prices) {
          const { prices } = data;
          syncItems(items.map((i) => ({ ...i, max: i.max ?? i.quantity, price: prices[i.product_id] ?? i.price })));
        }
        setLoading(false);
        return;
      }

      setPlaced(true);
      try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
      clearCart();
      if (data.payment_url) window.location.href = data.payment_url;
      else router.push(`/pedido/${data.order_id}`);
    } catch {
      setError("Parece que no hay conexión. Tu carrito sigue guardado: intentá de nuevo.");
      setLoading(false);
    }
  }

  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code || couponLoading) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (res.ok) {
        setCoupon(data as CouponPublic);
        setCouponInput("");
      } else {
        setCouponError(
          data.error === "not_found"    ? "No encontramos ese cupón. Revisá que esté bien escrito." :
          data.error === "min_purchase" ? `Este cupón es para compras desde ${formatARS(data.min)}.` :
          data.error === "rate_limit"   ? "Probaste muchos códigos seguidos. Esperá unos minutos." :
          ["inactive", "out_of_stock", "expired"].includes(data.error) ? "Este cupón ya no está disponible." :
                                          "No pudimos validar el cupón. Intentá de nuevo."
        );
      }
    } catch {
      setCouponError("No pudimos validar el cupón. Intentá de nuevo.");
    } finally {
      setCouponLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-16 lg:px-8">
      <h1 className="mb-8 font-display text-5xl leading-none text-brand-green md:mb-12 md:text-6xl">Finalizar compra</h1>

      {notice && <p role="status" className="mb-8 rounded-xl bg-brand-cream px-5 py-4 text-brand-green">{notice}</p>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">
        <div className="flex flex-col gap-12">
          <Step title="Tus datos">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nombre y apellido" className="sm:col-span-2">
                {(id) => <input id={id} required minLength={2} autoComplete="name" value={form.name} onChange={(e) => setField("name", e.target.value)} className="campo" />}
              </Field>
              <Field label="Email">
                {(id) => <input id={id} required type="email" autoComplete="email" value={form.email} onChange={(e) => setField("email", e.target.value)} className="campo" placeholder="vos@email.com" />}
              </Field>
              <Field label="Teléfono (WhatsApp)">
                {(id) => <input id={id} required type="tel" minLength={6} autoComplete="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} className="campo" placeholder="341 555 5555" />}
              </Field>
            </div>
          </Step>

          <Step title="Entrega">
            <div id="entrega">
              <ShippingSelector />
            </div>

            {!pickup && shippingType && (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Calle, número y piso" className="sm:col-span-2">
                  {(id) => <input id={id} required minLength={3} autoComplete="street-address" value={form.street} onChange={(e) => setField("street", e.target.value)} className="campo" />}
                </Field>
                {national && (
                  <>
                    <Field label="Ciudad">
                      {(id) => <input id={id} required minLength={2} autoComplete="address-level2" value={form.city} onChange={(e) => setField("city", e.target.value)} className="campo" />}
                    </Field>
                    <Field label="Provincia">
                      {(id) => (
                        <select id={id} required autoComplete="address-level1" value={form.province} onChange={(e) => setField("province", e.target.value)} className="campo">
                          <option value="">Elegí tu provincia</option>
                          {PROVINCES.map((p) => <option key={p.code} value={p.name}>{p.name}</option>)}
                        </select>
                      )}
                    </Field>
                  </>
                )}
              </div>
            )}
          </Step>

          <Step title="Pago">
            <div className="rounded-xl bg-brand-cream/60 px-5 py-4">
              <p className="font-medium">Transferencia bancaria</p>
              <p className="mt-1 text-pretty">
                Al confirmar te mostramos el alias y el CBU para copiar, y te guardamos las prendas mientras transferís.
              </p>
            </div>
          </Step>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-border bg-white p-5 sm:p-7">
            <h2 className="mb-5 font-display text-2xl">Tu pedido</h2>
            <OrderSummary coupon={coupon} />

            <div className="mt-5 border-t border-border pt-5">
              {coupon ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-brand-green">
                    <Check size={16} /> Cupón {coupon.code} {coupon.type === "free_shipping" ? "· envío gratis" : "aplicado"}
                  </span>
                  <button type="button" onClick={() => setCoupon(null)} className="link-linea text-muted-foreground">
                    Quitar
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor="cupon" className="mb-2 block">¿Tenés un cupón?</label>
                  <div className="flex gap-2">
                    <input
                      id="cupon"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      // Enter aplica el cupón en vez de mandar el pedido
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }}
                      autoComplete="off"
                      className="campo min-w-0 flex-1 py-2.5 uppercase"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                      className="btn btn-linea shrink-0 px-5 py-2"
                    >
                      {couponLoading ? "…" : "Aplicar"}
                    </button>
                  </div>
                </>
              )}
              {couponError && <p role="alert" className="mt-2 text-vl-error">{couponError}</p>}
              {couponShort && (
                <p role="alert" className="mt-2 text-vl-error">
                  Este cupón es para compras desde {formatARS(coupon!.min_purchase!)}.
                </p>
              )}
            </div>

            {error && <p role="alert" className="mt-5 rounded-lg bg-vl-error/10 px-4 py-3 text-vl-error">{error}</p>}
            {soldOut && (
              <p className="mt-4">
                Hay prendas agotadas en tu carrito. <Link href="/carrito" className="link-linea">Ir al carrito</Link>
              </p>
            )}

            <button
              type="submit"
              disabled={loading || soldOut || couponShort}
              className="btn btn-vino mt-6 w-full"
            >
              {loading ? "Confirmando…" : `Confirmar pedido por ${formatARS(total)}`}
            </button>
            <p className="mt-3 text-center text-sm text-muted-foreground">Transferís después de confirmar.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
