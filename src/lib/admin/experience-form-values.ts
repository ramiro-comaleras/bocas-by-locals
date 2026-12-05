import type { GalleryItem } from "@/lib/content/experiences";
import { centsToInput } from "@/lib/pricing";
import type { Tables } from "@/lib/supabase/database.types";
import { panamaNow, shortTime } from "@/lib/time";

/** Valores del formulario de experiencia (cliente ↔ servidor). */
export type ExperienceFormValues = {
  id?: string;
  slug: string;
  type: "tour" | "experience";
  provider_id: string;
  category_id: string;
  status: "draft" | "published" | "archived";
  title_en: string;
  title_es: string;
  summary_en: string;
  summary_es: string;
  description_en: string;
  description_es: string;
  includes_en: string[];
  includes_es: string[];
  not_included_en: string[];
  not_included_es: string[];
  what_to_bring_en: string[];
  what_to_bring_es: string[];
  duration_minutes: number;
  languages: string[];
  meeting_point_en: string;
  meeting_point_es: string;
  meeting_point_map_url: string;
  pricing_mode: "per_person" | "per_group";
  price: string;
  min_people: number;
  max_people: number;
  capacity_per_departure: number;
  min_notice_hours: number;
  cancellation_policy_en: string;
  cancellation_policy_es: string;
  cover_image_url: string;
  gallery: GalleryItem[];
  video_url: string;
  featured: boolean;
  sort_order: number;
  seo_title_en: string;
  seo_title_es: string;
  seo_description_en: string;
  seo_description_es: string;
  schedules: { weekdays: number[]; start_time: string; valid_from: string; valid_to: string }[];
  blackouts: { date: string; reason: string }[];
};

export function emptyExperienceValues(providerId = ""): ExperienceFormValues {
  return {
    slug: "",
    type: "tour",
    provider_id: providerId,
    category_id: "",
    status: "draft",
    title_en: "",
    title_es: "",
    summary_en: "",
    summary_es: "",
    description_en: "",
    description_es: "",
    includes_en: [],
    includes_es: [],
    not_included_en: [],
    not_included_es: [],
    what_to_bring_en: [],
    what_to_bring_es: [],
    duration_minutes: 120,
    languages: ["es", "en"],
    meeting_point_en: "",
    meeting_point_es: "",
    meeting_point_map_url: "",
    pricing_mode: "per_person",
    price: "",
    min_people: 1,
    max_people: 8,
    capacity_per_departure: 8,
    min_notice_hours: 14,
    cancellation_policy_en: "",
    cancellation_policy_es: "",
    cover_image_url: "",
    gallery: [],
    video_url: "",
    featured: false,
    sort_order: 100,
    seo_title_en: "",
    seo_title_es: "",
    seo_description_en: "",
    seo_description_es: "",
    schedules: [],
    blackouts: [],
  };
}

export function toExperienceValues(
  row: Tables<"experiences">,
  schedules: Tables<"experience_schedules">[],
  blackouts: Tables<"experience_blackouts">[],
): ExperienceFormValues {
  const gallery = Array.isArray(row.gallery) ? (row.gallery as GalleryItem[]) : [];
  return {
    id: row.id,
    slug: row.slug,
    type: row.type === "experience" ? "experience" : "tour",
    provider_id: row.provider_id,
    category_id: row.category_id ?? "",
    status: row.status as ExperienceFormValues["status"],
    title_en: row.title_en,
    title_es: row.title_es,
    summary_en: row.summary_en,
    summary_es: row.summary_es,
    description_en: row.description_en,
    description_es: row.description_es,
    includes_en: row.includes_en,
    includes_es: row.includes_es,
    not_included_en: row.not_included_en,
    not_included_es: row.not_included_es,
    what_to_bring_en: row.what_to_bring_en,
    what_to_bring_es: row.what_to_bring_es,
    duration_minutes: row.duration_minutes,
    languages: row.languages,
    meeting_point_en: row.meeting_point_en,
    meeting_point_es: row.meeting_point_es,
    meeting_point_map_url: row.meeting_point_map_url ?? "",
    pricing_mode: row.pricing_mode === "per_group" ? "per_group" : "per_person",
    price: centsToInput(row.price_cents),
    min_people: row.min_people,
    max_people: row.max_people,
    capacity_per_departure: row.capacity_per_departure,
    min_notice_hours: row.min_notice_hours,
    cancellation_policy_en: row.cancellation_policy_en,
    cancellation_policy_es: row.cancellation_policy_es,
    cover_image_url: row.cover_image_url ?? "",
    gallery: [...gallery].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    video_url: row.video_url ?? "",
    featured: row.featured,
    sort_order: row.sort_order,
    seo_title_en: row.seo_title_en ?? "",
    seo_title_es: row.seo_title_es ?? "",
    seo_description_en: row.seo_description_en ?? "",
    seo_description_es: row.seo_description_es ?? "",
    schedules: schedules.map((s) => ({
      weekdays: s.weekdays,
      start_time: shortTime(s.start_time),
      valid_from: s.valid_from,
      valid_to: s.valid_to ?? "",
    })),
    blackouts: blackouts.map((b) => ({ date: b.date, reason: b.reason ?? "" })),
  };
}

export function defaultSchedule() {
  return { weekdays: [1, 2, 3, 4, 5, 6, 0], start_time: "09:00", valid_from: panamaNow().date, valid_to: "" };
}
