import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { EmptyState, PageTitle, StatusBadge, inputClass, labelClass } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { shortDate, time } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/auth";
import { RESERVATION_LABEL_ES, RESERVATION_STATUSES, isReservationStatus, type ReservationStatus } from "@/lib/restaurants/status";
import { createAdminClient } from "@/lib/supabase/admin";
import { panamaNow } from "@/lib/time";

export const metadata: Metadata = { title: "Mesas" };

const LIMIT = 200;

export default async function TablesAdminPage({ searchParams }: PageProps<"/admin/mesas">) {
  await requireAdmin();
  const query = await searchParams;
  const status = isReservationStatus(query.status) ? query.status : "";
  const restaurant = z.string().uuid().safeParse(query.restaurant).data ?? "";
  const past = query.past === "1";

  const supabase = createAdminClient();
  const today = panamaNow().date;
  let request = supabase.from("table_reservations").select("*").limit(LIMIT);
  request = past
    ? request.lt("date", today).order("date", { ascending: false }).order("time", { ascending: false })
    : request.gte("date", today).order("date").order("time");
  if (status) request = request.eq("status", status);
  if (restaurant) request = request.eq("restaurant_id", restaurant);
  const [{ data: rows }, { data: restaurants }] = await Promise.all([request, supabase.from("restaurants").select("id, name").order("name")]);
  const names = new Map((restaurants ?? []).map((r) => [r.id, r.name]));

  return (
    <>
      <PageTitle title="Mesas" description="Reservas en restaurantes. No tienen pago: el restaurante confirma o avisa que no hay lugar." />
      <form className="mb-6 flex flex-wrap items-end gap-3">
        <label className={labelClass}>
          Restaurante
          <select name="restaurant" defaultValue={restaurant} className={inputClass}>
            <option value="">Todos</option>
            {(restaurants ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Estado
          <select name="status" defaultValue={status} className={inputClass}>
            <option value="">Todos</option>
            {RESERVATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {RESERVATION_LABEL_ES[s]}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Fechas
          <select name="past" defaultValue={past ? "1" : ""} className={inputClass}>
            <option value="">De hoy en adelante</option>
            <option value="1">Pasadas</option>
          </select>
        </label>
        <button type="submit" className={buttonClasses("dark", "sm")}>
          Filtrar
        </button>
      </form>
      {!rows?.length ? (
        <EmptyState>No hay reservas de mesa con estos filtros.</EmptyState>
      ) : (
        <ul className="divide-y divide-mar/10 rounded-2xl bg-white px-5 shadow-card">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/mesas/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:underline">
                <span>
                  <span className="font-semibold">
                    {shortDate(r.date)}, {time(r.time)}
                  </span>{" "}
                  · {names.get(r.restaurant_id)}
                  <span className="block text-sm text-mar/75">
                    {r.customer_name} · {r.people} {r.people === 1 ? "persona" : "personas"} · {r.code}
                  </span>
                </span>
                <StatusBadge status={`table_${r.status}`} label={RESERVATION_LABEL_ES[r.status as ReservationStatus]} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {rows?.length === LIMIT ? <p className="mt-3 text-sm text-mar/75">Se muestran las primeras {LIMIT}. Filtrá para ver el resto.</p> : null}
    </>
  );
}
