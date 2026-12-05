import "server-only";
import { z } from "zod";
import { BOOKING_STATUSES } from "@/lib/booking-status";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";
import { addDays, firstDayOfMonth, isIsoDate, lastDayOfMonth, panamaNow } from "@/lib/time";

/** Lecturas del panel (service role). Llamar SIEMPRE después de requireAdmin(). */

export type BookingRow = Tables<"bookings">;

export const bookingFiltersSchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional().catch(undefined),
  from: z.string().refine(isIsoDate).optional().catch(undefined),
  to: z.string().refine(isIsoDate).optional().catch(undefined),
  experience: z.string().uuid().optional().catch(undefined),
  provider: z.string().uuid().optional().catch(undefined),
  ref: z.string().max(64).optional().catch(undefined),
  q: z.string().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).optional().catch(undefined),
});
export type BookingFilters = z.infer<typeof bookingFiltersSchema>;

export function parseBookingFilters(raw: Record<string, string | string[] | undefined>): BookingFilters {
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v || undefined]));
  return bookingFiltersSchema.parse(flat);
}

export const PAGE_SIZE = 50;

export async function listBookings(filters: BookingFilters, options: { all?: boolean } = {}) {
  const supabase = createAdminClient();
  let query = supabase.from("bookings").select("*", { count: "exact" });
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.from) query = query.gte("date", filters.from);
  if (filters.to) query = query.lte("date", filters.to);
  if (filters.experience) query = query.eq("experience_id", filters.experience);
  if (filters.provider) query = query.eq("provider_id", filters.provider);
  if (filters.ref) query = query.eq("source_ref", filters.ref.toLowerCase());
  if (filters.q) {
    // Solo caracteres seguros para el filtro "or" de PostgREST.
    const term = filters.q.replace(/[^A-Za-z0-9@._+-]/g, "");
    if (term) query = query.or(`code.ilike.*${term}*,customer_email.ilike.*${term}*,customer_name.ilike.*${term}*`);
  }
  query = query.order("date", { ascending: false }).order("start_time", { ascending: false }).order("created_at", { ascending: false });
  if (!options.all) {
    const page = filters.page ?? 1;
    query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  } else {
    query = query.limit(5000);
  }
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getLookups() {
  const supabase = createAdminClient();
  const [experiences, providers, categories] = await Promise.all([
    supabase.from("experiences").select("id,title_es,title_en,slug,status,provider_id,category_id").order("sort_order").order("title_es"),
    supabase.from("providers").select("id,name,active,commission_pct,whatsapp,email").order("name"),
    supabase.from("categories").select("*").order("sort_order").order("name_es"),
  ]);
  return {
    experiences: experiences.data ?? [],
    providers: providers.data ?? [],
    categories: categories.data ?? [],
    experienceName: (id: string) => experiences.data?.find((e) => e.id === id)?.title_es ?? "—",
    providerName: (id: string) => providers.data?.find((p) => p.id === id)?.name ?? "—",
  };
}

export async function getBookingDetail(id: string) {
  if (!z.string().uuid().safeParse(id).success) return null;
  const supabase = createAdminClient();
  const { data: booking } = await supabase.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!booking) return null;
  const [experience, provider, events, payout] = await Promise.all([
    supabase.from("experiences").select("*").eq("id", booking.experience_id).single(),
    supabase.from("providers").select("*").eq("id", booking.provider_id).single(),
    supabase.from("booking_events").select("*").eq("booking_id", id).order("created_at", { ascending: false }).limit(300),
    booking.payout_id ? supabase.from("payouts").select("*").eq("id", booking.payout_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  return { booking, experience: experience.data, provider: provider.data, events: events.data ?? [], payout: payout.data };
}

/** Datos del inicio: hoy y mañana, confirmaciones pendientes y ventas del mes. */
export async function getDashboard() {
  const supabase = createAdminClient();
  const { date: today } = panamaNow();
  const tomorrow = addDays(today, 1);
  const monthStart = firstDayOfMonth(today);
  const monthEnd = lastDayOfMonth(today);
  // Inicio y fin de mes en hora de Panamá, expresados en UTC (UTC-5).
  const monthStartUtc = new Date(`${monthStart}T05:00:00Z`).toISOString();
  const monthEndUtc = new Date(new Date(`${addDays(monthEnd, 1)}T05:00:00Z`).getTime()).toISOString();

  const [upcoming, pending, month] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .in("date", [today, tomorrow])
      .in("status", ["paid_pending_confirmation", "confirmed", "completed"])
      .order("date")
      .order("start_time"),
    supabase.from("bookings").select("*").eq("status", "paid_pending_confirmation").order("paid_at", { ascending: true }),
    supabase
      .from("bookings")
      .select("total_cents, commission_cents, provider_amount_cents, status")
      .gte("paid_at", monthStartUtc)
      .lt("paid_at", monthEndUtc)
      .in("status", ["paid_pending_confirmation", "confirmed", "completed"]),
  ]);

  const monthRows = month.data ?? [];
  return {
    today,
    tomorrow,
    upcoming: upcoming.data ?? [],
    pending: pending.data ?? [],
    month: {
      label: new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${monthStart}T12:00:00Z`)),
      count: monthRows.length,
      salesCents: monthRows.reduce((s, r) => s + r.total_cents, 0),
      commissionCents: monthRows.reduce((s, r) => s + r.commission_cents, 0),
      providerCents: monthRows.reduce((s, r) => s + r.provider_amount_cents, 0),
    },
  };
}

export async function getExperienceForEdit(id: string) {
  if (!z.string().uuid().safeParse(id).success) return null;
  const supabase = createAdminClient();
  const { data: experience } = await supabase.from("experiences").select("*").eq("id", id).maybeSingle();
  if (!experience) return null;
  const [schedules, blackouts] = await Promise.all([
    supabase.from("experience_schedules").select("*").eq("experience_id", id).order("start_time"),
    supabase.from("experience_blackouts").select("*").eq("experience_id", id).order("date"),
  ]);
  return { experience, schedules: schedules.data ?? [], blackouts: blackouts.data ?? [] };
}

/** Liquidaciones: reservas confirmadas/completadas sin liquidar en el período (por fecha de la experiencia). */
/** Período de liquidación desde la URL (?from=&to=). Por defecto, el mes en curso (hora de Panamá). */
export function parsePayoutPeriod(raw: Record<string, string | string[] | undefined>): { from: string; to: string } {
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const today = panamaNow().date;
  let from = isIsoDate(pick(raw.from)) ? pick(raw.from) : firstDayOfMonth(today);
  let to = isIsoDate(pick(raw.to)) ? pick(raw.to) : lastDayOfMonth(today);
  if (from > to) [from, to] = [to, from];
  return { from, to };
}

/**
 * Reservas a liquidar: del período, sin liquidar y cuyo tour ya ocurrió
 * (completadas, o confirmadas de días anteriores si la tarea programada no corrió).
 * Un tour que todavía no pasó puede terminar reembolsado, así que no se paga antes.
 */
export async function getPayoutCandidates(from: string, to: string) {
  const supabase = createAdminClient();
  const today = panamaNow().date;
  const [bookings, providers, payouts] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .in("status", ["confirmed", "completed"])
      .is("payout_id", null)
      .gte("date", from)
      .lte("date", to < today ? to : today)
      .order("date")
      .order("start_time"),
    supabase.from("providers").select("*").order("name"),
    supabase.from("payouts").select("*").order("created_at", { ascending: false }).limit(50),
  ]);
  const rows = (bookings.data ?? []).filter((b) => b.status === "completed" || b.date < today);
  const groups = (providers.data ?? [])
    .map((provider) => {
      const items = rows.filter((b) => b.provider_id === provider.id);
      return {
        provider,
        bookings: items,
        totalCents: items.reduce((s, b) => s + b.total_cents, 0),
        commissionCents: items.reduce((s, b) => s + b.commission_cents, 0),
        payableCents: items.reduce((s, b) => s + b.provider_amount_cents, 0),
      };
    })
    .filter((g) => g.bookings.length > 0);
  return { groups, payouts: payouts.data ?? [], providers: providers.data ?? [] };
}
