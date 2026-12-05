import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, Flash, PageTitle } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Proveedores" };

export default async function ProvidersPage({ searchParams }: PageProps<"/admin/proveedores">) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const { data: providers } = await createAdminClient().from("providers").select("*").order("active", { ascending: false }).order("name");

  return (
    <>
      <PageTitle
        title="Proveedores"
        description="Operadores, guías y experiencias locales. La comisión por defecto es 18%."
        actions={
          <Link href="/admin/proveedores/nuevo" className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="h-4 w-4" /> Nuevo proveedor
          </Link>
        }
      />
      <Flash ok={ok} error={error} />
      {!providers?.length ? (
        <EmptyState>Todavía no hay proveedores.</EmptyState>
      ) : (
        <div role="region" aria-label="Tabla de proveedores" tabIndex={0} className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-arena-50 text-xs tracking-wide text-terracota uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Nombre</th>
                <th scope="col" className="px-4 py-3">Contacto</th>
                <th scope="col" className="px-4 py-3">WhatsApp</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3 text-right">Comisión</th>
                <th scope="col" className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mar/10">
              {providers.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">
                    <Link href={`/admin/proveedores/${p.id}`} className="underline-offset-4 hover:underline">
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{p.contact_name ?? "—"}</td>
                  <td className="px-4 py-3">{p.whatsapp ?? <span className="text-error">Falta</span>}</td>
                  <td className="px-4 py-3">{p.email ?? <span className="text-error">Falta</span>}</td>
                  <td className="px-4 py-3 text-right">{p.commission_pct}%</td>
                  <td className="px-4 py-3">{p.active ? "Activo" : "Inactivo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
