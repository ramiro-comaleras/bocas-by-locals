import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

export type RestaurantEventTarget = { restaurantId: string; reservationId?: string };

/** Historial de restaurantes y reservas de mesa: cambios de estado, emails y acciones del panel. */
export async function logRestaurantEvent(target: RestaurantEventTarget, type: string, payload: Record<string, unknown> = {}, actor = "system") {
  const { error } = await createAdminClient().from("restaurant_events").insert({
    restaurant_id: target.restaurantId,
    reservation_id: target.reservationId ?? null,
    type,
    payload: payload as NonNullable<Json>,
    actor,
  });
  if (error) console.error("[restaurant_events]", type, error.message);
}
