import "server-only";
import { BOOKING_HORIZON_DAYS, computeAvailability, type AvailableDay } from "@/lib/availability";
import type { ExperienceRow } from "@/lib/content/experiences";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { addDays, panamaNow } from "@/lib/time";

/** Disponibilidad real de una experiencia publicada para los próximos 120 días. */
export async function getExperienceAvailability(slug: string): Promise<{ experience: ExperienceRow; days: AvailableDay[] } | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createAdminClient();
  const { data: experience } = await supabase
    .from("experiences")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!experience) return null;

  const today = panamaNow().date;
  const until = addDays(today, BOOKING_HORIZON_DAYS);
  const [schedules, blackouts, booked] = await Promise.all([
    supabase.from("experience_schedules").select("weekdays,start_time,valid_from,valid_to").eq("experience_id", experience.id),
    supabase.from("experience_blackouts").select("date").eq("experience_id", experience.id).gte("date", today).lte("date", until),
    supabase.rpc("get_booked_seats", { p_experience_id: experience.id, p_from: today, p_to: until }),
  ]);
  if (schedules.error || blackouts.error || booked.error) {
    throw new Error(schedules.error?.message ?? blackouts.error?.message ?? booked.error?.message);
  }

  const days = computeAvailability({
    schedules: schedules.data ?? [],
    blackouts: (blackouts.data ?? []).map((b) => b.date),
    booked: booked.data ?? [],
    capacityPerDeparture: experience.capacity_per_departure,
    minNoticeHours: experience.min_notice_hours,
    minPeople: experience.min_people,
    maxPeople: experience.max_people,
  });
  return { experience, days };
}
