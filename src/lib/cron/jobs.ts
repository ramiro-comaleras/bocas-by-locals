import "server-only";
import { loadBookingContext } from "@/lib/bookings/context";
import { logBookingEvent } from "@/lib/bookings/events";
import { completeBooking, markBookingExpired } from "@/lib/bookings/service";
import { getSiteSettings } from "@/lib/content/queries";
import { alertAdminsOverdue, notifyCustomerReminder } from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, panamaNow } from "@/lib/time";

/**
 * Tareas programadas (una vez por hora). Todas son idempotentes:
 * se "reclama" cada reserva con un UPDATE condicional antes de mandar nada,
 * así una alerta o un recordatorio nunca salen dos veces.
 */

export type JobResult = { job: string; processed: number; details?: string[] };

/** Reservas pagadas sin respuesta del proveedor hace más de 2 horas → una sola alerta a las admins. */
export async function alertOverdueConfirmations(now = new Date()): Promise<JobResult> {
  const supabase = createAdminClient();
  const cutoff = new Date(now.getTime() - 2 * 3600_000).toISOString();
  const { data: rows, error } = await supabase
    .from("bookings")
    .select("id, code")
    .eq("status", "paid_pending_confirmation")
    .is("overdue_alert_sent_at", null)
    .lt("paid_at", cutoff)
    .limit(100);
  if (error) throw new Error(error.message);

  const details: string[] = [];
  for (const row of rows ?? []) {
    const { data: claimed } = await supabase
      .from("bookings")
      .update({ overdue_alert_sent_at: now.toISOString() })
      .eq("id", row.id)
      .is("overdue_alert_sent_at", null)
      .select("id");
    if (!claimed?.length) continue;
    const ctx = await loadBookingContext(row.id);
    if (ctx) await alertAdminsOverdue(ctx, "cron");
    await logBookingEvent(row.id, "overdue_alert", {}, "cron");
    details.push(row.code);
  }
  return { job: "provider-overdue", processed: details.length, details };
}

/** Recordatorio al viajero el día anterior, una sola vez, después de la hora configurada en el panel. */
export async function sendDayBeforeReminders(now = new Date()): Promise<JobResult> {
  const settings = await getSiteSettings();
  const { date: today, hour } = panamaNow(now);
  if (hour < settings.reminder_hour) {
    return { job: "reminders", processed: 0, details: [`antes de las ${settings.reminder_hour}:00 (hora de Panamá)`] };
  }
  const tomorrow = addDays(today, 1);
  const supabase = createAdminClient();
  const { data: rows, error } = await supabase
    .from("bookings")
    .select("id, code")
    .eq("status", "confirmed")
    .eq("date", tomorrow)
    .is("reminder_sent_at", null)
    .limit(200);
  if (error) throw new Error(error.message);

  const details: string[] = [];
  for (const row of rows ?? []) {
    const { data: claimed } = await supabase
      .from("bookings")
      .update({ reminder_sent_at: now.toISOString() })
      .eq("id", row.id)
      .is("reminder_sent_at", null)
      .select("id");
    if (!claimed?.length) continue;
    const ctx = await loadBookingContext(row.id);
    if (ctx) await notifyCustomerReminder(ctx, "cron");
    details.push(row.code);
  }
  return { job: "reminders", processed: details.length, details };
}

/** Reservas confirmadas cuya fecha ya pasó → completed. */
export async function completePastBookings(now = new Date()): Promise<JobResult> {
  const { date: today } = panamaNow(now);
  const { data: rows, error } = await createAdminClient()
    .from("bookings")
    .select("id, code")
    .eq("status", "confirmed")
    .lt("date", today)
    .limit(500);
  if (error) throw new Error(error.message);
  const details: string[] = [];
  for (const row of rows ?? []) {
    const result = await completeBooking(row.id, "cron");
    if (result.changed) details.push(row.code);
  }
  return { job: "complete", processed: details.length, details };
}

/**
 * Limpia reservas pending_payment vencidas que no recibieron el evento de Stripe
 * (margen de 15 minutos para que el webhook llegue primero).
 */
export async function expireStalePending(now = new Date()): Promise<JobResult> {
  const cutoff = new Date(now.getTime() - 15 * 60_000).toISOString();
  const { data: rows, error } = await createAdminClient()
    .from("bookings")
    .select("id, code")
    .eq("status", "pending_payment")
    .lt("expires_at", cutoff)
    .limit(500);
  if (error) throw new Error(error.message);
  const details: string[] = [];
  for (const row of rows ?? []) {
    const result = await markBookingExpired(row.id, "cron", "sin_evento_de_stripe");
    if (result.changed) details.push(row.code);
  }
  return { job: "expire-pending", processed: details.length, details };
}
