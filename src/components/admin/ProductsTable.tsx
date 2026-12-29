"use client";

import { useState } from "react";
import Image from "next/image";
import { Pencil, Search, Trash2, X } from "lucide-react";
import { adminFetcher } from "@/lib/admin/fetcher";
import useSWR from "swr";
import type { ProductAdmin } from "@/types";
import { adminRequest } from "@/lib/admin/fetcher";
import { cloudinarySrc } from "@/lib/cloudinary/url";
import { getPurchasableColors, productUnits } from "@/lib/stock";
import { formatARS, calculateMargin, matchesWords } from "@/lib/utils";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import EditProductSheet from "./EditProductSheet";

const fetcher = adminFetcher<ProductAdmin[]>;

function MarginBadge({ value }: { value: number }) {
  const cls =
    value >= 40
      ? "bg-green-600/10 text-green-600"
      : value >= 20
      ? "bg-yellow-500/10 text-yellow-600"
      : "bg-red-600/10 text-red-600";
  return (
    <span className={`label-tag text-xs px-2 py-0.5 ${cls}`}>{value}%</span>
  );
}

export default function ProductsTable() {
  const { data: products, error, isLoading, mutate } = useSWR<ProductAdmin[]>(
    "/api/admin/products",
    fetcher
  );
  const [search,      setSearch]      = useState("");
  const [toggling,    setToggling]    = useState<string | null>(null);
  const [editProduct, setEditProduct] = useState<ProductAdmin | null>(null);
  const [editOpen,    setEditOpen]    = useState(false);
  const [deleteProduct, setDeleteProduct] = useState<ProductAdmin | null>(null);
  const [deleteOpen,    setDeleteOpen]    = useState(false);
  const [deleting,      setDeleting]      = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  // Todas las palabras tienen que estar en el nombre, en cualquier orden.
  const visible = products?.filter((p) => matchesWords(p.name, search));

  function showToast(msg: string, type: "ok" | "err") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function togglePublished(id: string, current: boolean) {
    setToggling(id);
    const failed = await adminRequest(`/api/admin/products/${id}`, "PATCH", { is_published: !current });
    if (failed) showToast(failed, "err");
    await mutate();
    setToggling(null);
  }

  function openEdit(p: ProductAdmin) {
    setEditProduct(p);
    setEditOpen(true);
  }

  function openDelete(p: ProductAdmin) {
    setDeleteProduct(p);
    setDeleteOpen(true);
  }

  async function handleDelete() {
    if (!deleteProduct) return;
    setDeleting(true);
    const failed = await adminRequest(`/api/admin/products/${deleteProduct.id}`, "DELETE");
    setDeleting(false);
    setDeleteOpen(false);

    showToast(failed ?? "Producto eliminado", failed ? "err" : "ok");
    if (!failed) await mutate();
    setDeleteProduct(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">Productos</h1>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="relative w-full max-w-md">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre"
            aria-label="Buscar productos por nombre"
            className="w-full border border-border bg-card py-2.5 pl-10 pr-10 text-base outline-none transition-colors focus:border-brand-green [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label="Borrar búsqueda" className="absolute right-1 top-1/2 -translate-y-1/2 p-2">
              <X size={16} />
            </button>
          )}
        </div>
        {products && (
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {search.trim() ? `${visible?.length} de ${products.length} productos` : `${products.length} productos`}
          </p>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error.message}</p>}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 text-sm font-medium shadow-lg ${
            toast.type === "ok"
              ? "bg-green-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <ul className="divide-y divide-border border border-border bg-card">
        {isLoading && [...Array(6)].map((_, i) => (
          <li key={i} className="p-4"><div className="h-16 animate-pulse bg-muted" /></li>
        ))}
        {products && visible?.length === 0 && (
          <li className="px-4 py-8 text-center text-muted-foreground">
            {products.length === 0 ? "No hay productos cargados todavía." : `Ningún producto se llama “${search.trim()}”.`}
          </li>
        )}
        {visible?.map((p) => {
          const units = productUnits(p);
          const photo = getPurchasableColors(p)[0].images[0];
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 lg:flex-nowrap">
              <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-muted">
                {photo && <Image src={cloudinarySrc(photo, 128)} unoptimized alt="" fill className="object-cover" />}
              </div>

              <div className="min-w-0 flex-1 basis-0">
                <p className="font-medium leading-snug">{p.name}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  <span className="capitalize">{p.category}</span> ·{" "}
                  <span className={units === 0 ? "text-red-600" : undefined}>
                    {units === 0 ? "Sin stock" : units === 1 ? "1 unidad" : `${units} unidades`}
                  </span>
                  {!p.is_published && <span className="ml-2 bg-muted px-2 py-0.5 text-foreground">Borrador</span>}
                </p>
              </div>

              <div className="shrink-0 text-right tabular-nums lg:w-36">
                <p className="font-medium">{formatARS(p.price_sale)}</p>
                <p className="text-sm text-muted-foreground">Costo {formatARS(p.price_cost)}</p>
              </div>
              <div className="hidden shrink-0 lg:block lg:w-14"><MarginBadge value={calculateMargin(p.price_sale, p.price_cost)} /></div>

              <div className="flex w-full shrink-0 gap-2 text-sm lg:w-auto">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="flex flex-1 items-center justify-center gap-1.5 border border-brand-green px-4 py-2 text-brand-green transition-colors hover:bg-brand-green/10 lg:flex-none"
                >
                  <Pencil size={14} /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => togglePublished(p.id, p.is_published)}
                  disabled={toggling === p.id}
                  className="flex-1 border border-border px-4 py-2 transition-colors hover:border-brand-green disabled:opacity-50 lg:w-28 lg:flex-none"
                >
                  {toggling === p.id ? "…" : p.is_published ? "Despublicar" : "Publicar"}
                </button>
                <button
                  type="button"
                  onClick={() => openDelete(p)}
                  aria-label={`Eliminar ${p.name}`}
                  title="Eliminar"
                  className="border border-border px-3 py-2 text-red-600 transition-colors hover:border-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Edit Sheet */}
      <EditProductSheet
        key={editProduct ? `${editProduct.id}-${editProduct.updated_at}` : "ninguno"}
        product={editProduct}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={async () => {
          showToast("Producto actualizado", "ok");
          await mutate();
        }}
      />

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="¿Eliminar producto?"
        description={`Esta acción no se puede deshacer. El producto "${deleteProduct?.name}" será eliminado permanentemente.`}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
