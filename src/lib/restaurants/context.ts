import "server-only";
import { bookingTokenSecret, serverEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";
import { addDays, panamaToUtc } from "@/lib/time";
import { createReservationToken, RESTAURANT_TOKEN_TTL_SECONDS } from "./token";

export type ReservationRow = Tables<"table_reservations">;
export type ReservationContext = { reservation: ReservationRow; restaurant: Tables<"restaurants"> };

export async function loadReservation(id: string): Promise<ReservationContext | null> {
  const supabase = createAdminClient();
  const { data: reservation } = await supabase.from("table_reservations").select("*").eq("id", id).maybeSingle();
  if (!reservation) return null;
  const { data: restaurant } = await supabase.from("restaurants").select("*").eq("id", reservation.restaurant_id).maybeSingle();
  return restaurant ? { reservation, restaurant } : null;
}

export function guestToken(reservation: ReservationRow) {
  return createReservationToken(
    { id: reservation.id, kind: "guest", expiresAt: panamaToUtc(addDays(reservation.date, 1), "23:59") },
    bookingTokenSecret(),
  );
}

export const guestUrl = (reservation: ReservationRow) =>
  `${serverEnv.siteUrl()}/${reservation.customer_locale === "es" ? "es" : "en"}/reservation/${guestToken(reservation)}`;

export function restaurantUrl(reservation: ReservationRow) {
  const expiresAt = new Date(Date.now() + RESTAURANT_TOKEN_TTL_SECONDS * 1000);
  return `${serverEnv.siteUrl()}/r/${createReservationToken({ id: reservation.id, kind: "restaurant", expiresAt }, bookingTokenSecret())}`;
}
