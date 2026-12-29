"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCartStore } from "@/store/cart";
import Logo from "@/components/public/Logo";
import SearchPanel from "@/components/public/SearchPanel";
import { shopHref } from "@/lib/site";
import type { NavCategory } from "@/lib/catalog";

const noop = () => () => {};

export default function Navbar({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname();
  const openCart = useCartStore((s) => s.openCart);
  const count = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  // El carrito vive en el navegador: en el servidor todavía no se conoce.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [open, setOpen] = useState<"menu" | "search" | null>(null);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (open !== "menu") return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const link = "whitespace-nowrap py-2 text-[17px] transition-colors hover:text-white";

  return (
    <header className="on-vino sticky top-0 z-40 bg-brand-green text-brand-cream">
      <div className="mx-auto grid h-[72px] max-w-[1500px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-3 sm:px-6 lg:h-[84px] lg:px-10">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setOpen(open === "menu" ? null : "menu")}
            aria-expanded={open === "menu"}
            aria-controls="menu-celular"
            aria-label={open === "menu" ? "Cerrar menú" : "Abrir menú"}
            className="p-3 lg:hidden"
          >
            {open === "menu" ? <X size={24} strokeWidth={1.5} /> : <Menu size={24} strokeWidth={1.5} />}
          </button>
          <nav aria-label="Principal" className="hidden items-center gap-4 lg:flex xl:gap-8">
            <Link href="/tienda" className={link} aria-current={pathname === "/tienda" ? "page" : undefined}>Tienda</Link>
            {categories.slice(0, 4).map((c) => (
              <Link key={c.value} href={shopHref({ categoria: c.value })} className={link}>{c.label}</Link>
            ))}
          </nav>
        </div>

        <Link href="/" aria-label="Valentina Lucia, ir al inicio" className="block">
          <Logo eager className="w-[116px] lg:w-[140px]" />
        </Link>

        <div className="flex items-center justify-end lg:gap-2">
          <Link href="/contacto" className={`${link} hidden pr-4 lg:block`}>Contacto</Link>
          <button
            type="button"
            // El panel se cierra al tocar afuera: sin esto, este botón lo cerraría y lo volvería a abrir.
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setOpen(open === "search" ? null : "search")}
            aria-expanded={open === "search"}
            aria-label={open === "search" ? "Cerrar buscador" : "Buscar"}
            className="p-3 transition-colors hover:text-white"
          >
            <Search size={22} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => { close(); openCart(); }}
            aria-label={mounted && count > 0 ? `Carrito, ${count} ${count === 1 ? "prenda" : "prendas"}` : "Carrito"}
            className="relative p-3 transition-colors hover:text-white"
          >
            <ShoppingBag size={22} strokeWidth={1.5} />
            {mounted && count > 0 && (
              <span aria-hidden className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-cream px-1 text-[11px] font-semibold text-brand-green">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {open === "search" && <SearchPanel onClose={close} />}

      <nav
        id="menu-celular"
        aria-label="Menú"
        inert={open !== "menu"}
        className={`absolute inset-x-0 top-full h-[calc(100dvh-72px)] overflow-y-auto bg-brand-green px-6 pb-10 pt-4 transition-[opacity,visibility] duration-200 lg:hidden ${
          open === "menu" ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <ul>
          {[{ href: "/tienda", label: "Toda la tienda" }, ...categories.map((c) => ({ href: shopHref({ categoria: c.value }), label: c.label }))].map((l) => (
            <li key={l.href} className="border-b border-brand-cream/20">
              <Link href={l.href} onClick={close} className="block py-3.5 font-display text-3xl">{l.label}</Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex gap-6 text-lg">
          <Link href="/contacto" onClick={close}>Contacto</Link>
          <Link href="/#como-comprar" onClick={close}>Cómo comprar</Link>
        </div>
      </nav>
    </header>
  );
}
