import { NextResponse } from "next/server";
import { adminOrNull } from "@/lib/admin/auth";
import { getPayoutCandidates, parsePayoutPeriod } from "@/lib/admin/queries";
import { STATUS_LABEL_ES, isBookingStatus } from "@/lib/booking-status";
import { centsToDecimal, csvResponse, toCsv } from "@/lib/csv";
import { shortTime } from "@/lib/time";

export const dynamic = "force-dynamic";

/** CSV de liquidaciones pendientes del período: una fila por reserva, agrupable por proveedor en la planilla. */
export async function GET(request: Request) {
  if (!(await adminOrNull())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const { from, to } = parsePayoutPeriod(Object.fromEntries(url.searchParams));
  const { groups } = await getPayoutCandidates(from, to);
  const rows = groups.flatMap((g) => g.bookings.map((b) => ({ provider: g.provider, booking: b })));
  const csv = toCsv(rows, [
    { header: "Proveedor", value: (r) => r.provider.name },
    { header: "Datos de pago", value: (r) => r.provider.payout_notes },
    { header: "Reserva", value: (r) => r.booking.code },
    { header: "Estado", value: (r) => (isBookingStatus(r.booking.status) ? STATUS_LABEL_ES[r.booking.status] : r.booking.status) },
    { header: "Fecha", value: (r) => r.booking.date },
    { header: "Hora", value: (r) => shortTime(r.booking.start_time) },
    { header: "Personas", value: (r) => r.booking.people },
    { header: "Total USD", value: (r) => centsToDecimal(r.booking.total_cents) },
    { header: "Comisión %", value: (r) => r.booking.commission_pct },
    { header: "Comisión USD", value: (r) => centsToDecimal(r.booking.commission_cents) },
    { header: "A pagar USD", value: (r) => centsToDecimal(r.booking.provider_amount_cents) },
  ]);
  return csvResponse(csv, `liquidaciones-${from}-a-${to}.csv`);
}
