import "server-only";
import { getSiteSettings } from "@/lib/content/queries";
import type { JobResult } from "@/lib/cron/jobs";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, panamaNow } from "@/lib/time";
import { logRestaurantEvent } from "./events";
import { alertAdminsTable, notifyGuest } from "./notifications";
import { loadReservation } from "./context";
import { expireReservation, setAttendance } from "./service";

/**
 * Tareas programadas de las reservas de mesa. Corren junto con las de tours (mismos crons) y son
 * idempotentes: cada reserva se "reclama" con un UPDATE condicional antes de mandar un email.
 */
async function claim(id: string, column: "overdue_alert_sent_at" | "reminder_sent_at", now: Date) {
  const { data } = await createAdminClient()
    .from("table_reservations")
    .update(column === "reminder_sent_at" ? { reminder_sent_at: now.toISOString() } : { overdue_alert_sent_at: now.toISOString() })
    .eq("id", id)
    .is(column, null)
    .select("id");
  return data?.length ? loadReservation(id) : null;
}

/** Sin respuesta del restaurante hace más de 2 horas → una sola alerta a las admins. */
export async function alertOverdueTables(now = new Date()): Promise<JobResult> {
  const { data, error } = await createAdminClient()
    .from("table_reservations")
    .select("id")
    .eq("status", "pending")
    .is("overdue_alert_sent_at", null)
    .lt("created_at", new Date(now.getTime() - 2 * 3600_000).toISOString())
    .limit(100);
  if (error) throw new Error(error.message);
  const details: string[] = [];
  for (const { id } of data ?? []) {
    const ctx = await claim(id, "overdue_alert_sent_at", now);
    if (!ctx) continue;
    await alertAdminsTable(ctx, "overdue", "cron");
    await logRestaurantEvent({ restaurantId: ctx.restaurant.id, reservationId: id }, "overdue_alert", {}, "cron");
    details.push(ctx.reservation.code);
  }
  return { job: "tables-overdue", processed: details.length, details };
}

/** Recordatorio el día anterior, después de la hora configurada en el panel. */
export async function sendTableReminders(now = new Date()): Promise<JobResult> {
  const { date: today, hour } = panamaNow(now);
  if (hour < (await getSiteSettings()).reminder_hour) return { job: "tables-reminders", processed: 0 };
  const { data, error } = await createAdminClient()
    .from("table_reservations")
    .select("id")
    .eq("status", "confirmed")
    .eq("date", addDays(today, 1))
    .is("reminder_sent_at", null)
    .limit(200);
  if (error) throw new Error(error.message);
  const details: string[] = [];
  for (const { id } of data ?? []) {
    const ctx = await claim(id, "reminder_sent_at", now);
    if (!ctx) continue;
    await notifyGuest(ctx, "reminder", "cron");
    details.push(ctx.reservation.code);
  }
  return { job: "tables-reminders", processed: details.length, details };
}

/** Días pasados: confirmadas → realizadas; las que nadie respondió → vencidas. */
export async function closePastTables(now = new Date()): Promise<JobResult> {
  const { data, error } = await createAdminClient()
    .from("table_reservations")
    .select("id, code, status")
    .in("status", ["pending", "confirmed"])
    .lt("date", panamaNow(now).date)
    .limit(500);
  if (error) throw new Error(error.message);
  const details: string[] = [];
  for (const row of data ?? []) {
    const changed = row.status === "confirmed" ? await setAttendance(row.id, "completed", "cron") : await expireReservation(row.id);
    if (changed) details.push(row.code);
  }
  return { job: "tables-close", processed: details.length, details };
}
