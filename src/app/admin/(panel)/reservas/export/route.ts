import { NextResponse } from "next/server";
import { adminOrNull } from "@/lib/admin/auth";
import { getLookups, listBookings, parseBookingFilters } from "@/lib/admin/queries";
import { STATUS_LABEL_ES, isBookingStatus } from "@/lib/booking-status";
import { centsToDecimal, csvResponse, toCsv } from "@/lib/csv";
import { panamaNow, shortTime } from "@/lib/time";

export const dynamic = "force-dynamic";

/** CSV de reservas con los mismos filtros del listado. */
export async function GET(request: Request) {
  if (!(await adminOrNull())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const filters = parseBookingFilters(Object.fromEntries(url.searchParams));
  const [{ rows }, lookups] = await Promise.all([listBookings(filters, { all: true }), getLookups()]);
  const csv = toCsv(rows, [
    { header: "Código", value: (b) => b.code },
    { header: "Estado", value: (b) => (isBookingStatus(b.status) ? STATUS_LABEL_ES[b.status] : b.status) },
    { header: "Fecha", value: (b) => b.date },
    { header: "Hora", value: (b) => shortTime(b.start_time) },
    { header: "Experiencia", value: (b) => lookups.experienceName(b.experience_id) },
    { header: "Proveedor", value: (b) => lookups.providerName(b.provider_id) },
    { header: "Personas", value: (b) => b.people },
    { header: "Total USD", value: (b) => centsToDecimal(b.total_cents) },
    { header: "Comisión %", value: (b) => b.commission_pct },
    { header: "Comisión USD", value: (b) => centsToDecimal(b.commission_cents) },
    { header: "Proveedor USD", value: (b) => centsToDecimal(b.provider_amount_cents) },
    { header: "Viajero", value: (b) => b.customer_name },
    { header: "Email", value: (b) => b.customer_email },
    { header: "WhatsApp", value: (b) => b.customer_whatsapp },
    { header: "Idioma", value: (b) => b.customer_locale },
    { header: "Se aloja en", value: (b) => b.staying_at },
    { header: "Origen", value: (b) => b.source_ref },
    { header: "Pagada", value: (b) => b.paid_at },
    { header: "Confirmada", value: (b) => b.confirmed_at },
    { header: "Liquidación", value: (b) => b.payout_id },
    { header: "Creada", value: (b) => b.created_at },
  ]);
  return csvResponse(csv, `reservas-${panamaNow().date}.csv`);
}
