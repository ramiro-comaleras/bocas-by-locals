import "server-only";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Historial de cada reserva. Todo cambio de estado, email enviado o acción de admin queda acá.
 * actor: system | customer | provider | stripe | cron | admin:<email>
 */
export async function logBookingEvent(bookingId: string, type: string, payload: Record<string, unknown> = {}, actor = "system") {
  const { error } = await createAdminClient()
    .from("booking_events")
    .insert({ booking_id: bookingId, type, payload: payload as NonNullable<Json>, actor });
  if (error) console.error("[booking_events]", type, error.message);
}
