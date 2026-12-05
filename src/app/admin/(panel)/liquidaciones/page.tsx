import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/buttons";
import { Card, EmptyState, Flash, PageTitle, Stat, StatusBadge, hintClass, inputClass, labelClass } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { dateTime, shortDate, time } from "@/lib/admin/format";
import { getPayoutCandidates, parsePayoutPeriod } from "@/lib/admin/queries";
import { formatMoney } from "@/lib/pricing";
import { markPayoutPaid } from "./actions";

export const metadata: Metadata = { title: "Liquidaciones" };

const money = (cents: number) => formatMoney(cents, "es");

export default async function PayoutsPage({ searchParams }: PageProps<"/admin/liquidaciones">) {
  await requireAdmin();
  const params = await searchParams;
  const { from, to } = parsePayoutPeriod(params);
  const { groups, payouts, providers } = await getPayoutCandidates(from, to);
  const providerName = (id: string) => providers.find((p) => p.id === id)?.name ?? "Proveedor borrado";
  const totals = groups.reduce(
    (acc, g) => ({ total: acc.total + g.totalCents, commission: acc.commission + g.commissionCents, payable: acc.payable + g.payableCents }),
    { total: 0, commission: 0, payable: 0 },
  );
  const query = new URLSearchParams({ from, to }).toString();

  return (
    <>
      <PageTitle
        title="Liquidaciones"
        description="Lo que hay que pagarle a cada proveedor por los tours del período que ya se realizaron y todavía no se liquidaron. Los tours que aún no ocurrieron aparecen cuando pasan."
        actions={
          <a href={`/admin/liquidaciones/export?${query}`} className={buttonClasses("ghost", "sm", "ring-1 ring-mar/15")}>
            <Download aria-hidden="true" className="h-4 w-4" /> Descargar CSV
          </a>
        }
      />
      <Flash ok={params.ok} error={params.error} />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-mar/5">
        <label>
          <span className={labelClass}>Desde (fecha del tour)</span>
          <input type="date" name="from" defaultValue={from} className={inputClass} />
        </label>
        <label>
          <span className={labelClass}>Hasta</span>
          <input type="date" name="to" defaultValue={to} className={inputClass} />
        </label>
        <button type="submit" className={buttonClasses("dark", "md")}>
          Ver período
        </button>
        <Link href="/admin/liquidaciones" className="tap inline-flex items-center px-2 font-semibold underline underline-offset-4">
          Mes actual
        </Link>
      </form>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Total vendido" value={money(totals.total)} hint={`${shortDate(from)} – ${shortDate(to)}`} />
        <Stat label="Comisión Bocas by Locals" value={money(totals.commission)} />
        <Stat label="A pagar a proveedores" value={money(totals.payable)} />
      </div>

      {groups.length === 0 ? (
        <EmptyState>No hay reservas pendientes de liquidar en este período.</EmptyState>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <Card key={group.provider.id} title={group.provider.name}>
              <div role="region" aria-label={`Reservas a liquidar de ${group.provider.name}`} tabIndex={0} className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="text-xs tracking-wide text-mar/75 uppercase">
                    <tr>
                      <th scope="col" className="py-2 pr-3">Reserva</th>
                      <th scope="col" className="py-2 pr-3">Fecha</th>
                      <th scope="col" className="py-2 pr-3">Estado</th>
                      <th scope="col" className="py-2 pr-3 text-right">Total</th>
                      <th scope="col" className="py-2 pr-3 text-right">Comisión</th>
                      <th scope="col" className="py-2 text-right">A pagar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mar/10">
                    {group.bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2 pr-3">
                          <Link href={`/admin/reservas/${b.id}`} className="font-semibold underline underline-offset-4">
                            {b.code}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 whitespace-nowrap">
                          {shortDate(b.date)} · {time(b.start_time)}
                        </td>
                        <td className="py-2 pr-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{money(b.total_cents)}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {money(b.commission_cents)} <span className="text-mar/75">({b.commission_pct}%)</span>
                        </td>
                        <td className="py-2 text-right font-semibold tabular-nums">{money(b.provider_amount_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-mar/20 font-bold">
                    <tr>
                      <td colSpan={3} className="py-2 pr-3">
                        {group.bookings.length} {group.bookings.length === 1 ? "reserva" : "reservas"}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{money(group.totalCents)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{money(group.commissionCents)}</td>
                      <td className="py-2 text-right tabular-nums">{money(group.payableCents)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {group.provider.payout_notes ? (
                <p className="mt-4 rounded-xl bg-arena-50 p-3 text-sm whitespace-pre-line">
                  <span className="font-bold">Datos de pago: </span>
                  {group.provider.payout_notes}
                </p>
              ) : (
                <p className={`${hintClass} mt-4`}>
                  Este proveedor no tiene datos de pago cargados.{" "}
                  <Link href={`/admin/proveedores/${group.provider.id}`} className="font-semibold underline">
                    Completarlos
                  </Link>
                </p>
              )}

              <form action={markPayoutPaid} className="mt-4 grid gap-3 border-t border-mar/10 pt-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                <input type="hidden" name="provider_id" value={group.provider.id} />
                <input type="hidden" name="from" value={from} />
                <input type="hidden" name="to" value={to} />
                {group.bookings.map((b) => (
                  <input key={b.id} type="hidden" name="booking_ids" value={b.id} />
                ))}
                <label>
                  <span className={labelClass}>Referencia del pago</span>
                  <input name="reference" maxLength={200} placeholder="Ej.: transferencia 123456, Yappy…" className={inputClass} />
                </label>
                <label>
                  <span className={labelClass}>Nota interna (opcional)</span>
                  <input name="notes" maxLength={1000} className={inputClass} />
                </label>
                <ConfirmSubmit
                  variant="primary"
                  title={`¿Registrar el pago a ${group.provider.name}?`}
                  description={`Se marcan ${group.bookings.length} ${group.bookings.length === 1 ? "reserva" : "reservas"} como liquidadas por ${money(group.payableCents)}. Hacelo solo después de haber transferido el dinero.`}
                  confirmText="Sí, ya pagué"
                >
                  Marcar como pagado ({money(group.payableCents)})
                </ConfirmSubmit>
              </form>
            </Card>
          ))}
        </div>
      )}

      <Card title="Pagos registrados" className="mt-8">
        {payouts.length === 0 ? (
          <EmptyState>Todavía no registraste pagos a proveedores.</EmptyState>
        ) : (
          <div role="region" aria-label="Pagos registrados" tabIndex={0} className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs tracking-wide text-mar/75 uppercase">
                <tr>
                  <th scope="col" className="py-2 pr-3">Proveedor</th>
                  <th scope="col" className="py-2 pr-3">Período</th>
                  <th scope="col" className="py-2 pr-3 text-right">Monto</th>
                  <th scope="col" className="py-2 pr-3">Estado</th>
                  <th scope="col" className="py-2 pr-3">Pagado</th>
                  <th scope="col" className="py-2">Referencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mar/10">
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-semibold">{providerName(p.provider_id)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {shortDate(p.period_start)} – {shortDate(p.period_end)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{money(p.amount_cents)}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">{dateTime(p.paid_at)}</td>
                    <td className="py-2">
                      {p.reference ?? "—"}
                      {p.notes ? <span className="block text-xs text-mar/75">{p.notes}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
