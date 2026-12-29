"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { adminFetcher } from "@/lib/admin/fetcher";
import useSWR from "swr";
import { adminRequest } from "@/lib/admin/fetcher";
import { cloudinarySrc } from "@/lib/cloudinary/url";
import { variantText } from "@/lib/sizes";
import { isPickup } from "@/lib/shipping";
import { formatARS, matchesWords } from "@/lib/utils";
import type { OrderItem } from "@/types";
import DeleteConfirmDialog from "./DeleteConfirmDialog";

type AdminOrderItem = OrderItem & { image?: string | null };

interface CustomerAddress {
  street:   string;
  city:     string;
  province: string;
  zip:      string;
}

interface AdminOrder {
  id: string;
  customer_name:    string;
  customer_email:   string;
  customer_phone:   string;
  customer_address: CustomerAddress;
  items: AdminOrderItem[];
  total_amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  shipping_method:      string | null;
  shipping_cost:        number | null;
  shipping_days_label:  string | null;
  carrier_tracking_id:  string | null;
  coupon_code:          string | null;
  discount_amount:      number | null;
  payment_proof_url:    string | null;
}

const fetcher = adminFetcher<AdminOrder[]>;

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  pending_payment:   { label: "PENDIENTE",  cls: "bg-yellow-500/10 text-yellow-600" },
  payment_confirmed: { label: "CONFIRMADO", cls: "bg-green-600/10 text-green-600" },
  cancelled:         { label: "RECHAZADO",  cls: "bg-red-600/10 text-red-600" },
  shipped:           { label: "ENVIADO",    cls: "bg-brand-green/10 text-brand-green" },
  delivered:         { label: "ENTREGADO",  cls: "bg-muted text-muted-foreground" },
};

const DELETABLE = ["pending_payment", "cancelled"];

const PAYMENT_LABEL: Record<string, string> = { transfer: "Transferencia", astropay: "AstroPay" };

type OrderAction = "confirm" | "reject" | "ship" | "deliver";

const DONE: Record<OrderAction, string> = {
  confirm: "Pago confirmado y venta registrada",
  reject:  "Pedido rechazado: el stock volvió a la tienda",
  ship:    "Listo: la clienta ya lo ve en la página de su pedido",
  deliver: "Pedido marcado como entregado",
};

export default function OrdersTable() {
  const { data: orders, error, isLoading, mutate } = useSWR<AdminOrder[]>("/api/admin/orders", fetcher);
  const [acting,      setActing]      = useState<string | null>(null);
  const [deleteOrder, setDeleteOrder] = useState<AdminOrder | null>(null);
  const [deleteOpen,  setDeleteOpen]  = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const visible = orders?.filter((o) => matchesWords(
    [o.id.slice(0, 8), o.customer_name, o.customer_email, o.customer_phone, ...o.items.map((i) => i.name)].join(" "),
    search.replace("#", "")
  ));

  useEffect(() => {
    if (!lightbox) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightbox(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox]);

  function showToast(msg: string, type: "ok" | "err") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  }

  async function handleAction(id: string, action: OrderAction) {
    setActing(id + action);
    const failed = await adminRequest(`/api/admin/orders/${id}`, "PATCH", { action });
    showToast(failed ?? DONE[action], failed ? "err" : "ok");
    await mutate();
    setActing(null);
  }

  function openDelete(order: AdminOrder) {
    setDeleteOrder(order);
    setDeleteOpen(true);
  }

  async function handleDelete() {
    if (!deleteOrder) return;
    setDeleting(true);
    const failed = await adminRequest(`/api/admin/orders/${deleteOrder.id}`, "DELETE");
    setDeleting(false);
    setDeleteOpen(false);

    showToast(failed ?? "Pedido eliminado", failed ? "err" : "ok");
    await mutate();
    setDeleteOrder(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">Pedidos</h1>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar por clienta, prenda o número de pedido"
        aria-label="Buscar pedidos"
        className="w-full max-w-md border border-border bg-card px-4 py-2.5 text-base outline-none transition-colors focus:border-brand-green"
      />

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 text-sm font-medium shadow-lg ${
          toast.type === "ok" ? "bg-green-600 text-white" : "bg-red-600 text-white"
        }`}>
          {toast.msg}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="border border-border p-4">
              <div className="h-4 bg-muted animate-pulse w-48 mb-2" />
              <div className="h-4 bg-muted animate-pulse w-32" />
            </div>
          ))
        ) : error ? (
          <p role="alert" className="py-8 text-center text-sm text-red-600">{error.message}</p>
        ) : orders?.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">No hay pedidos todavía.</p>
        ) : (
          visible?.map((order) => {
            const status = STATUS_LABEL[order.status] ?? { label: order.status, cls: "bg-muted text-muted-foreground" };
            const isPending = order.status === "pending_payment";
            const isDeletable = DELETABLE.includes(order.status);
            const items = order.items;

            return (
              <div key={order.id} className="border border-border p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium">{order.customer_name}</span>
                      <span className={`label-tag text-xs px-2 py-0.5 ${status.cls}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      #{order.id.slice(0, 8).toUpperCase()} ·{" "}
                      {new Date(order.created_at).toLocaleDateString("es-AR", {
                        day: "2-digit", month: "2-digit", year: "2-digit",
                        hour: "2-digit", minute: "2-digit",
                        timeZone: "America/Argentina/Buenos_Aires",
                      })} · {PAYMENT_LABEL[order.payment_method] ?? order.payment_method}
                    </p>
                    {/* Datos de contacto */}
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1.5">
                      <a href={`mailto:${order.customer_email}`} className="text-sm text-brand-green hover:underline">
                        {order.customer_email}
                      </a>
                      <a href={`tel:${order.customer_phone}`} className="text-sm text-muted-foreground hover:text-foreground">
                        {order.customer_phone}
                      </a>
                    </div>
                    {/* Dirección */}
                    {order.customer_address?.street && !isPickup(order.shipping_method) && (
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {order.customer_address.street}, {order.customer_address.city}, {order.customer_address.province} ({order.customer_address.zip})
                      </p>
                    )}
                  </div>
                  <p className="price-text text-lg shrink-0">{formatARS(order.total_amount)}</p>
                </div>

                <ul className="flex flex-col gap-2">
                  {items.map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm">
                      {/* Thumbnail / placeholder */}
                      {item.image ? (
                        <button
                          type="button"
                          onClick={() => setLightbox(item.image!)}
                          className="relative w-12 h-14 shrink-0 overflow-hidden border border-border bg-muted hover:opacity-80 transition-opacity cursor-zoom-in"
                          title="Ver foto"
                        >
                          <Image src={cloudinarySrc(item.image, 128)} unoptimized alt={item.name} fill className="object-cover" />
                        </button>
                      ) : (
                        <span className="w-12 h-14 shrink-0 grid place-items-center border border-border bg-muted text-muted-foreground label-tag text-[8px] text-center leading-tight">
                          SIN<br />FOTO
                        </span>
                      )}

                      {/* Detalle */}
                      <div className="min-w-0">
                        {item.slug ? (
                          <Link
                            href={`/producto/${item.slug}`}
                            target="_blank"
                            className="font-medium text-foreground hover:text-brand-green hover:underline"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-foreground">{item.name}</span>
                        )}
                        <p className="text-muted-foreground text-xs mt-0.5">
                          {variantText(item.size, item.color)} · ×{item.qty} — {formatARS(item.price * item.qty)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Cupón */}
                {order.coupon_code && (
                  <p className="label-tag text-xs text-muted-foreground">
                    🏷 {order.coupon_code}
                    {order.discount_amount ? ` (−${formatARS(order.discount_amount)})` : ""}
                  </p>
                )}

                {/* Envío y tracking */}
                {order.shipping_method && (
                  <div className="text-sm text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                    <span>
                      {order.shipping_method === "rosario"           ? "Envío en Rosario"        :
                       order.shipping_method === "retiro_local"      ? "Retiro en local"          :
                       order.shipping_method === "nacional_sucursal" ? "Envío nacional · Sucursal" :
                       order.shipping_method === "nacional_domicilio"? "Envío nacional · Domicilio":
                       order.shipping_method}
                      {order.shipping_days_label ? ` · ${order.shipping_days_label}` : ""}
                      {order.shipping_cost ? ` · ${formatARS(order.shipping_cost)}` : ""}
                    </span>
                    {order.carrier_tracking_id && <span className="text-brand-green">Seguimiento: {order.carrier_tracking_id}</span>}
                  </div>
                )}

                {order.payment_proof_url && order.status !== "cancelled" ? (
                  <a
                    href={order.payment_proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start border border-brand-green px-4 py-2 text-sm text-brand-green transition-colors hover:bg-brand-green hover:text-brand-cream"
                  >
                    Ver comprobante
                  </a>
                ) : isPending && (
                  <p className="text-sm text-muted-foreground">Todavía no subió el comprobante.</p>
                )}

                {(order.status === "payment_confirmed" || order.status === "shipped") && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {order.status === "payment_confirmed" && (
                      <button
                        onClick={() => handleAction(order.id, "ship")}
                        disabled={!!acting}
                        className="label-tag text-xs px-5 py-2 bg-brand-green text-brand-cream hover:bg-green-dark transition-colors disabled:opacity-40"
                      >
                        {isPickup(order.shipping_method) ? "LISTO PARA RETIRAR" : "MARCAR COMO ENVIADO"}
                      </button>
                    )}
                    <button
                      onClick={() => handleAction(order.id, "deliver")}
                      disabled={!!acting}
                      className="label-tag text-xs px-5 py-2 border border-brand-green text-brand-green hover:bg-brand-green/10 transition-colors disabled:opacity-40"
                    >
                      ENTREGADO
                    </button>
                  </div>
                )}

                {(isPending || isDeletable) && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {isPending && (
                      <>
                        <button
                          onClick={() => handleAction(order.id, "confirm")}
                          disabled={!!acting}
                          className="label-tag text-xs px-5 py-2 bg-green-600 text-white hover:opacity-90 transition-opacity disabled:opacity-40"
                        >
                          {acting === order.id + "confirm" ? "..." : "CONFIRMAR PAGO"}
                        </button>
                        <button
                          onClick={() => handleAction(order.id, "reject")}
                          disabled={!!acting}
                          className="label-tag text-xs px-5 py-2 border border-red-500 text-red-600 hover:bg-red-600/10 transition-colors disabled:opacity-40"
                        >
                          {acting === order.id + "reject" ? "..." : "RECHAZAR"}
                        </button>
                      </>
                    )}
                    {isDeletable && (
                      <button
                        onClick={() => openDelete(order)}
                        disabled={!!acting}
                        className="label-tag text-xs px-5 py-2 border border-red-500/50 text-red-600 hover:bg-red-600/10 transition-colors disabled:opacity-40"
                      >
                        ELIMINAR PEDIDO
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Cerrar"
            className="absolute top-4 right-5 text-white/80 hover:text-white text-3xl leading-none"
          >
            ✕
          </button>
          <Image
            src={cloudinarySrc(lightbox, 1200)}
            unoptimized
            alt="Foto del producto"
            width={1200}
            height={1200}
            onClick={(e) => e.stopPropagation()}
            className="h-auto w-auto max-h-[85vh] max-w-[90vw] object-contain"
          />
        </div>
      )}

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="¿Eliminar pedido?"
        description={`El pedido #${deleteOrder?.id.slice(0, 8).toUpperCase()} de ${deleteOrder?.customer_name} será eliminado. Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
