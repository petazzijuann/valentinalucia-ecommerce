"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3, Inbox, LayoutDashboard, LogOut, Mail, Menu, Package, Receipt, ShoppingCart, Store, Tag, Trophy, X,
} from "lucide-react";
import Logo from "@/components/public/Logo";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/admin",              label: "Resumen",      icon: LayoutDashboard },
  { href: "/admin/pedidos",      label: "Pedidos",      icon: Inbox },
  { href: "/admin/productos",    label: "Productos",    icon: Package },
  { href: "/admin/ventas",       label: "Ventas",       icon: ShoppingCart },
  { href: "/admin/reportes",     label: "Reportes",     icon: BarChart3 },
  { href: "/admin/gastos",       label: "Gastos",       icon: Receipt },
  { href: "/admin/cupones",      label: "Cupones",      icon: Tag },
  { href: "/admin/suscriptores", label: "Suscriptores", icon: Mail },
  { href: "/admin/prode",        label: "Prode",        icon: Trophy },
];

/** Menú del panel: columna fija en compu, barra que se despliega en el celular. */
export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const item = "flex w-full items-center gap-3 px-6 py-3 text-left transition-colors hover:bg-green-mid";

  return (
    <aside className="on-vino sticky top-0 z-40 shrink-0 bg-brand-green text-brand-cream lg:h-screen lg:w-60 lg:overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 lg:px-6 lg:py-6">
        <Link href="/admin" onClick={() => setOpen(false)} aria-label="Resumen del panel">
          <Logo eager className="w-24 lg:w-36" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="menu-admin"
          className="flex items-center gap-2 p-3 lg:hidden"
        >
          {open ? <X size={22} /> : <Menu size={22} />} Menú
        </button>
      </div>

      <nav
        id="menu-admin"
        aria-label="Panel"
        className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-80px)] overflow-y-auto bg-brand-green pb-4 shadow-xl lg:static lg:block lg:max-h-none lg:shadow-none`}
      >
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={pathname === href ? "page" : undefined}
            className={`${item} ${pathname === href ? "bg-green-dark" : ""}`}
          >
            <Icon size={18} strokeWidth={1.75} /> {label}
          </Link>
        ))}
        <div className="mt-3 border-t border-brand-cream/20 pt-3">
          <a href="/" target="_blank" className={item}><Store size={18} strokeWidth={1.75} /> Ver la tienda</a>
          <button type="button" onClick={handleSignOut} className={item}><LogOut size={18} strokeWidth={1.75} /> Cerrar sesión</button>
        </div>
      </nav>
    </aside>
  );
}
