import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";

export type BookingRow = Tables<"bookings">;
export type ProviderRow = Tables<"providers">;
export type ExperienceFull = Tables<"experiences">;

/** Reserva + experiencia + proveedor: todo lo que necesitan los emails y el panel. */
export type BookingContext = { booking: BookingRow; experience: ExperienceFull; provider: ProviderRow };

export async function loadBookingContext(bookingId: string): Promise<BookingContext | null> {
  const supabase = createAdminClient();
  const { data: booking } = await supabase.from("bookings").select("*").eq("id", bookingId).maybeSingle();
  if (!booking) return null;
  const [{ data: experience }, { data: provider }] = await Promise.all([
    supabase.from("experiences").select("*").eq("id", booking.experience_id).single(),
    supabase.from("providers").select("*").eq("id", booking.provider_id).single(),
  ]);
  if (!experience || !provider) return null;
  return { booking, experience, provider };
}
