"use client";

import { Armchair, CalendarCheck, FolderTree, Home, LayoutTemplate, LogOut, Map, Menu, Users, UtensilsCrossed, Wallet, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/site/logo";

const ITEMS = [
  { href: "/admin", label: "Inicio", icon: Home, exact: true },
  { href: "/admin/restaurantes", label: "Restaurantes", icon: UtensilsCrossed },
  { href: "/admin/mesas", label: "Mesas", icon: Armchair },
  { href: "/admin/reservas", label: "Reservas de tours", icon: CalendarCheck },
  { href: "/admin/experiencias", label: "Experiencias", icon: Map },
  { href: "/admin/proveedores", label: "Proveedores", icon: Users },
  { href: "/admin/categorias", label: "Categorías", icon: FolderTree },
  { href: "/admin/contenido", label: "Contenido del home", icon: LayoutTemplate },
  { href: "/admin/liquidaciones", label: "Liquidaciones", icon: Wallet },
];

export function AdminNav({ email, signOut }: { email: string; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <ul className="space-y-1">
      {ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`tap flex items-center gap-3 rounded-xl px-3 font-semibold transition-colors ${
                active ? "bg-mar text-white" : "text-mar hover:bg-arena-50"
              }`}
            >
              <item.icon aria-hidden="true" className="h-5 w-5" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const footer = (
    <div className="mt-auto border-t border-mar/10 pt-4">
      <p className="truncate text-xs text-mar/75" title={email}>
        {email}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/" target="_blank" className="tap inline-flex items-center rounded-xl px-2 text-sm font-semibold text-palmera hover:underline">
          Ver sitio
        </Link>
        <form action={signOut}>
          <button type="submit" className="tap inline-flex items-center gap-1.5 rounded-xl px-2 text-sm font-semibold hover:bg-arena-50">
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Salir
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Celular */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-mar/10 bg-white px-4 py-2 lg:hidden">
        <Link href="/admin" aria-label="Bocas by Locals, inicio del panel">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="admin-mobile-nav"
          className="tap inline-flex items-center justify-center rounded-xl hover:bg-arena-50"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
        >
          {open ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
        </button>
      </div>
      {open ? (
        <nav id="admin-mobile-nav" aria-label="Panel" className="flex flex-col gap-4 border-b border-mar/10 bg-white p-4 lg:hidden">
          {links}
          {footer}
        </nav>
      ) : null}

      {/* Escritorio */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-mar/10 bg-white p-5 lg:flex">
        <Link href="/admin" aria-label="Bocas by Locals, inicio del panel">
          <Logo />
        </Link>
        <nav aria-label="Panel">{links}</nav>
        {footer}
      </aside>
    </>
  );
}
