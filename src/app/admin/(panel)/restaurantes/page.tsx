import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, Flash, PageTitle, StatusBadge } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { RESTAURANT_LABEL_ES, RESTAURANT_STATUSES, type RestaurantStatus } from "@/lib/restaurants/status";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Restaurantes" };

export default async function RestaurantsAdminPage({ searchParams }: PageProps<"/admin/restaurantes">) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const { data } = await createAdminClient()
    .from("restaurants")
    .select("id, name, status, cuisine, zone, contact_name, whatsapp, cover_image_url, created_at")
    .order("created_at", { ascending: false });
  // Primero lo que espera revisión.
  const rows = [...(data ?? [])].sort(
    (a, b) => RESTAURANT_STATUSES.indexOf(a.status as RestaurantStatus) - RESTAURANT_STATUSES.indexOf(b.status as RestaurantStatus),
  );

  return (
    <>
      <PageTitle
        title="Restaurantes"
        description="Se inscriben solos desde el sitio y quedan por revisar hasta que los publicás."
        actions={
          <Link href="/es/restaurants/join" target="_blank" className={buttonClasses("outline", "sm")}>
            Abrir el formulario de inscripción
          </Link>
        }
      />
      <Flash ok={ok} error={error} />
      {rows.length === 0 ? (
        <EmptyState>Todavía no se inscribió ningún restaurante.</EmptyState>
      ) : (
        <div role="region" aria-label="Tabla de restaurantes" tabIndex={0} className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-arena-50 text-xs tracking-wide text-terracota uppercase">
              <tr>
                {["Restaurante", "Estado", "Cocina y zona", "Contacto", "Foto"].map((head) => (
                  <th key={head} scope="col" className="px-4 py-3">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mar/10">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-semibold">
                    <Link href={`/admin/restaurantes/${row.id}`} className="underline-offset-4 hover:underline">
                      {row.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} label={RESTAURANT_LABEL_ES[row.status as RestaurantStatus]} />
                  </td>
                  <td className="px-4 py-3">
                    {row.cuisine} · {row.zone}
                  </td>
                  <td className="px-4 py-3">
                    {row.contact_name} · {row.whatsapp}
                  </td>
                  <td className="px-4 py-3">{row.cover_image_url ? "Sí" : <span className="text-error">Falta</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
