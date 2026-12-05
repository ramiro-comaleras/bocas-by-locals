import { ChevronDown, Download, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, inputClass, labelClass, PageTitle, StatusBadge } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { shortDate, time } from "@/lib/admin/format";
import { getLookups, listBookings, PAGE_SIZE, parseBookingFilters } from "@/lib/admin/queries";
import { BOOKING_STATUSES, STATUS_LABEL_ES } from "@/lib/booking-status";
import { formatMoney } from "@/lib/pricing";

export const metadata: Metadata = { title: "Reservas" };

export default async function BookingsPage({ searchParams }: PageProps<"/admin/reservas">) {
  await requireAdmin();
  const raw = await searchParams;
  const filters = parseBookingFilters(raw);
  const [{ rows, total }, lookups] = await Promise.all([listBookings(filters), getLookups()]);
  const page = filters.page ?? 1;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const query = new URLSearchParams(
    Object.entries(filters).filter(([k, v]) => v !== undefined && k !== "page").map(([k, v]) => [k, String(v)]),
  );
  const hasAdvanced = Boolean(filters.ref || filters.from || filters.to || filters.experience || filters.provider);
  const pageHref = (p: number) => `/admin/reservas?${new URLSearchParams({ ...Object.fromEntries(query), page: String(p) })}`;

  return (
    <>
      <PageTitle
        title="Reservas"
        description={`${total} ${total === 1 ? "reserva" : "reservas"} con estos filtros.`}
        actions={
          <a href={`/admin/reservas/export?${query}`} className={buttonClasses("outline", "sm")}>
            <Download aria-hidden="true" className="h-4 w-4" />
            Exportar CSV
          </a>
        }
      />

      <form method="get" className="mb-6 grid gap-3 rounded-2xl bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <label className="block lg:col-span-2">
          <span className={labelClass}>Buscar (código, email o nombre)</span>
          <span className="relative block">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 mt-0.5 h-4 w-4 -translate-y-1/2 text-mar/50" />
            <input name="q" defaultValue={filters.q ?? ""} className={`${inputClass} pl-9`} placeholder="BBL-7K3F" />
          </span>
        </label>
        <label className="block">
          <span className={labelClass}>Estado</span>
          <select name="status" defaultValue={filters.status ?? ""} className={inputClass}>
            <option value="">Todos</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL_ES[s]}
              </option>
            ))}
          </select>
        </label>
        <details open={hasAdvanced} className="group sm:col-span-2 lg:col-span-4">
          <summary className="tap inline-flex cursor-pointer items-center gap-1 font-semibold text-palmera">
            Más filtros
            <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className={labelClass}>Origen (?ref=)</span>
          <input name="ref" defaultValue={filters.ref ?? ""} className={inputClass} placeholder="casa-la-azul" />
        </label>
        <label className="block">
          <span className={labelClass}>Desde (fecha de la experiencia)</span>
          <input type="date" name="from" defaultValue={filters.from ?? ""} className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Hasta</span>
          <input type="date" name="to" defaultValue={filters.to ?? ""} className={inputClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Experiencia</span>
          <select name="experience" defaultValue={filters.experience ?? ""} className={inputClass}>
            <option value="">Todas</option>
            {lookups.experiences.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title_es}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>Proveedor</span>
          <select name="provider" defaultValue={filters.provider ?? ""} className={inputClass}>
            <option value="">Todos</option>
            {lookups.providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
          </div>
        </details>
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" className={buttonClasses("dark", "sm")}>
            Filtrar
          </button>
          <Link href="/admin/reservas" className={buttonClasses("ghost", "sm")}>
            Limpiar
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState>No hay reservas con estos filtros.</EmptyState>
      ) : (
        <>
        <ul className="space-y-3 lg:hidden">
          {rows.map((b) => (
            <li key={b.id}>
              <Link href={`/admin/reservas/${b.id}`} className="block rounded-2xl bg-white p-4 shadow-card ring-1 ring-mar/5 hover:ring-mar/20">
                <span className="flex items-start justify-between gap-3">
                  <span className="font-bold whitespace-nowrap">{b.code}</span>
                  <StatusBadge status={b.status} />
                </span>
                <span className="mt-1 block font-semibold">{lookups.experienceName(b.experience_id)}</span>
                <span className="mt-1 block text-sm text-mar/75">
                  {shortDate(b.date)} · {time(b.start_time)} · {b.people} {b.people === 1 ? "persona" : "personas"}
                </span>
                <span className="mt-2 flex items-end justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{b.customer_name}</span>
                  <span className="font-bold">{formatMoney(b.total_cents, "es")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div role="region" aria-label="Tabla de reservas" tabIndex={0} className="hidden overflow-x-auto rounded-2xl bg-white shadow-card lg:block">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-arena-50 text-xs tracking-wide text-terracota uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Código</th>
                <th scope="col" className="px-4 py-3">Fecha</th>
                <th scope="col" className="px-4 py-3">Experiencia</th>
                <th scope="col" className="px-4 py-3">Viajero</th>
                <th scope="col" className="px-4 py-3 text-right">Pers.</th>
                <th scope="col" className="px-4 py-3 text-right">Total</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3">Origen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mar/10">
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-arena-50/60">
                  <td className="px-4 py-3 font-semibold whitespace-nowrap">
                    <Link href={`/admin/reservas/${b.id}`} className="underline-offset-4 hover:underline">
                      {b.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {shortDate(b.date)} · {time(b.start_time)}
                  </td>
                  <td className="px-4 py-3">{lookups.experienceName(b.experience_id)}</td>
                  <td className="px-4 py-3">
                    {b.customer_name}
                    <span className="block text-xs text-mar/75">{b.customer_email}</span>
                  </td>
                  <td className="px-4 py-3 text-right">{b.people}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatMoney(b.total_cents, "es")}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-xs">{b.source_ref ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas" className="mt-4 flex items-center gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={buttonClasses("ghost", "sm")}>
              Anterior
            </Link>
          ) : null}
          <span className="text-sm">
            Página {page} de {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className={buttonClasses("ghost", "sm")}>
              Siguiente
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
