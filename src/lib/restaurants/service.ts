import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadReservation, type ReservationContext } from "./context";
import { logRestaurantEvent } from "./events";
import { alertAdminsTable, notifyGuest, notifyRestaurantCancelled } from "./notifications";
import { reservationAllowedFrom, type ReservationStatus } from "./status";

/** UPDATE condicional: si dos personas tocan a la vez, solo una cambia el estado (y manda emails). */
async function transition(id: string, to: ReservationStatus, actor: string, payload: Record<string, unknown> = {}): Promise<ReservationContext | null> {
  const now = new Date().toISOString();
  const { data, error } = await createAdminClient()
    .from("table_reservations")
    .update({
      status: to,
      ...(to === "confirmed" ? { confirmed_at: now } : {}),
      ...(to === "declined" ? { declined_at: now } : {}),
      ...(to === "cancelled" ? { cancelled_at: now } : {}),
    })
    .eq("id", id)
    .in("status", reservationAllowedFrom(to))
    .select("id, restaurant_id");
  if (error) throw new Error(error.message);
  if (!data?.length) return null;
  await logRestaurantEvent({ restaurantId: data[0].restaurant_id, reservationId: id }, to, payload, actor);
  return loadReservation(id);
}

export async function confirmReservation(id: string, actor: string): Promise<boolean> {
  const ctx = await transition(id, "confirmed", actor);
  if (ctx) await notifyGuest(ctx, "confirmed", actor);
  return !!ctx;
}

export async function declineReservation(id: string, actor: string, reason?: string): Promise<boolean> {
  const ctx = await transition(id, "declined", actor, reason ? { reason } : {});
  if (!ctx) return false;
  await notifyGuest(ctx, "declined", actor);
  await alertAdminsTable(ctx, "declined", actor);
  return true;
}

export async function cancelReservation(id: string, actor: string): Promise<boolean> {
  const ctx = await transition(id, "cancelled", actor);
  if (!ctx) return false;
  await notifyRestaurantCancelled(ctx, actor);
  await notifyGuest(ctx, "cancelled", actor);
  return true;
}

export const setAttendance = async (id: string, status: "completed" | "no_show", actor: string) => !!(await transition(id, status, actor));
export const expireReservation = async (id: string) => !!(await transition(id, "expired", "cron"));
