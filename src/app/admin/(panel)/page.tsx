import { AlertTriangle, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, PageTitle, Stat, StatusBadge } from "@/components/admin/ui";
import { elapsedSince, shortDate, time } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/auth";
import { getDashboard, getLookups, type BookingRow } from "@/lib/admin/queries";
import { formatMoney } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Inicio" };

function BookingList({ rows, experienceName }: { rows: BookingRow[]; experienceName: (id: string) => string }) {
  if (rows.length === 0) return <EmptyState>No hay reservas.</EmptyState>;
  return (
    <ul className="divide-y divide-mar/10">
      {rows.map((b) => (
        <li key={b.id}>
          <Link href={`/admin/reservas/${b.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg py-3 hover:bg-arena-50">
            <span>
              <span className="font-semibold">{time(b.start_time)}</span> · {experienceName(b.experience_id)}
              <span className="block text-sm text-mar/70">
                {b.customer_name} · {b.people} {b.people === 1 ? "persona" : "personas"} · {b.code}
              </span>
            </span>
            <StatusBadge status={b.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminHome() {
  await requireAdmin();
  const [data, lookups] = await Promise.all([getDashboard(), getLookups()]);
  const supabase = createAdminClient();
  const [{ data: newRestaurants }, { data: pendingTables }] = await Promise.all([
    supabase.from("restaurants").select("id, name, zone").eq("status", "pending").order("created_at"),
    supabase.from("table_reservations").select("id, code, date, time, people, created_at, restaurants(name)").eq("status", "pending").order("created_at"),
  ]);
  const todayRows = data.upcoming.filter((b) => b.date === data.today);
  const tomorrowRows = data.upcoming.filter((b) => b.date === data.tomorrow);
  const now = new Date();

  return (
    <>
      <PageTitle title="Inicio" description={`Hoy es ${shortDate(data.today)} (hora de Panamá).`} />

      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Card title={`Restaurantes por revisar (${newRestaurants?.length ?? 0})`}>
          {!newRestaurants?.length ? (
            <EmptyState>No hay inscripciones nuevas.</EmptyState>
          ) : (
            <ul className="divide-y divide-mar/10">
              {newRestaurants.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/restaurantes/${r.id}`} className="block rounded-lg py-3 hover:bg-arena-50">
                    <span className="font-semibold">{r.name}</span> · {r.zone}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={`Mesas sin respuesta (${pendingTables?.length ?? 0})`}>
          {!pendingTables?.length ? (
            <EmptyState>Ninguna mesa espera respuesta.</EmptyState>
          ) : (
            <ul className="divide-y divide-mar/10">
              {pendingTables.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/mesas/${r.id}`} className="block rounded-lg py-3 hover:bg-arena-50">
                    <span className="font-semibold">{r.restaurants.name}</span> · {shortDate(r.date)} {time(r.time)}
                    <span className="block text-sm text-mar/75">
                      {r.people} {r.people === 1 ? "persona" : "personas"} · {r.code} · hace {elapsedSince(r.created_at, now).label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title={`Tours: confirmaciones pendientes (${data.pending.length})`}
        className="mb-6"
        actions={
          <Link href="/admin/reservas?status=paid_pending_confirmation" className="text-sm font-semibold text-palmera hover:underline">
            Ver todas
          </Link>
        }
      >
        {data.pending.length === 0 ? (
          <EmptyState>Ninguna reserva espera respuesta del proveedor.</EmptyState>
        ) : (
          <ul className="divide-y divide-mar/10">
            {data.pending.map((b) => {
              const elapsed = elapsedSince(b.paid_at, now);
              const late = elapsed.minutes >= 120;
              return (
                <li key={b.id}>
                  <Link href={`/admin/reservas/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg py-3 hover:bg-arena-50">
                    <span>
                      <span className="font-semibold">{b.code}</span> · {lookups.experienceName(b.experience_id)}
                      <span className="block text-sm text-mar/70">
                        {shortDate(b.date)} {time(b.start_time)} · {lookups.providerName(b.provider_id)}
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-sm font-bold ${
                        late ? "bg-error-soft text-error" : "bg-arena-50 text-mar"
                      }`}
                    >
                      {late ? <AlertTriangle aria-hidden="true" className="h-4 w-4" /> : null}
                      {late ? "Atrasada: " : "Hace "}
                      {elapsed.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Card title={`Hoy · ${shortDate(data.today)}`}>
          <BookingList rows={todayRows} experienceName={lookups.experienceName} />
        </Card>
        <Card title={`Mañana · ${shortDate(data.tomorrow)}`}>
          <BookingList rows={tomorrowRows} experienceName={lookups.experienceName} />
        </Card>
      </div>

      <h2 className="mb-3 text-xl font-extrabold">Este mes ({data.month.label})</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Reservas pagadas" value={data.month.count} hint="Pagadas este mes, sin contar reembolsadas" />
        <Stat label="Ventas" value={formatMoney(data.month.salesCents, "es")} />
        <Stat label="Comisiones" value={formatMoney(data.month.commissionCents, "es")} />
        <Stat label="A pagar a proveedores" value={formatMoney(data.month.providerCents, "es")} />
      </div>
      <p className="mt-6">
        <Link href="/admin/reservas" className="inline-flex items-center gap-2 font-semibold text-palmera hover:underline">
          Ir a todas las reservas <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </p>
    </>
  );
}
