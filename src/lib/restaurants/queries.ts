import "server-only";
import { cache } from "react";
import { computeAvailability, type AvailableDay } from "@/lib/availability";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";
import { addDays, panamaNow } from "@/lib/time";
import { expandHours, parseHours, type HoursRule } from "./hours";

export const TABLE_HORIZON_DAYS = 60;

export type RestaurantRow = Tables<"restaurants">;

/** Únicas columnas que anon puede leer: contacto y notas internas quedan afuera. */
const PUBLIC_COLUMNS =
  "id,slug,name,cuisine,zone,address,map_url,description_en,description_es,instagram,cover_image_url,hours,blackout_dates,slot_minutes,seats_per_slot,max_party,min_notice_hours,updated_at" as const;

type PublicRow = Pick<
  RestaurantRow,
  | "id" | "slug" | "name" | "cuisine" | "zone" | "address" | "map_url" | "description_en" | "description_es" | "instagram"
  | "cover_image_url" | "hours" | "blackout_dates" | "slot_minutes" | "seats_per_slot" | "max_party" | "min_notice_hours" | "updated_at"
>;

export type PublicRestaurant = {
  id: string;
  slug: string;
  name: string;
  cuisine: string;
  zone: string;
  address: string;
  mapUrl: string | null;
  description: string;
  instagram: string | null;
  cover: string | null;
  hours: HoursRule[];
  maxParty: number;
  minNoticeHours: number;
  updatedAt: string;
};

export function localizeRestaurant(row: PublicRow, locale: string): PublicRestaurant {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    cuisine: row.cuisine,
    zone: row.zone,
    address: row.address,
    mapUrl: row.map_url,
    // El restaurante escribe en un solo idioma: si falta la traducción, se muestra el otro.
    description: (locale === "es" ? row.description_es || row.description_en : row.description_en || row.description_es) ?? "",
    instagram: row.instagram,
    cover: row.cover_image_url,
    hours: parseHours(row.hours),
    maxParty: row.max_party,
    minNoticeHours: row.min_notice_hours,
    updatedAt: row.updated_at,
  };
}

export const getPublishedRestaurants = cache(async (): Promise<PublicRow[]> => {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("restaurants")
    .select(PUBLIC_COLUMNS)
    .eq("status", "published")
    .order("sort_order")
    .order("name");
  if (error) console.error("[restaurants]", error.message);
  return data ?? [];
});

export const getPublishedRestaurant = cache(async (slug: string): Promise<PublicRow | null> => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("restaurants")
    .select(PUBLIC_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) console.error("[restaurant]", error.message);
  return data ?? null;
});

/** Horarios con lugar para los próximos 60 días (sin datos personales). */
export async function getTableAvailability(slug: string): Promise<AvailableDay[] | null> {
  if (!isSupabaseConfigured()) return null;
  const row = await getPublishedRestaurant(slug);
  if (!row) return null;
  const today = panamaNow().date;
  const { data, error } = await createAdminClient().rpc("get_reserved_covers", {
    p_restaurant_id: row.id,
    p_from: today,
    p_to: addDays(today, TABLE_HORIZON_DAYS),
  });
  if (error) throw new Error(error.message);
  return computeAvailability({
    schedules: expandHours(parseHours(row.hours), row.slot_minutes),
    blackouts: row.blackout_dates,
    booked: data ?? [],
    capacityPerDeparture: row.seats_per_slot,
    minNoticeHours: row.min_notice_hours,
    minPeople: 1,
    maxPeople: row.max_party,
    horizonDays: TABLE_HORIZON_DAYS,
  });
}
