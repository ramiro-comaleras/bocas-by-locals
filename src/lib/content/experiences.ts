import { z } from "zod";
import type { PricingMode } from "@/lib/pricing";
import type { Tables } from "@/lib/supabase/database.types";

export type ExperienceRow = Tables<"experiences">;
export type CategoryRow = Tables<"categories">;

export const galleryItemSchema = z.object({
  url: z.string().min(1).max(1000),
  alt_en: z.string().max(300).default(""),
  alt_es: z.string().max(300).default(""),
  order: z.number().int().default(0),
});
export type GalleryItem = z.infer<typeof galleryItemSchema>;

export function parseGallery(raw: unknown): GalleryItem[] {
  const parsed = z.array(galleryItemSchema).safeParse(raw);
  if (!parsed.success) return [];
  return [...parsed.data].sort((a, b) => a.order - b.order);
}

export type LocalizedImage = { url: string; alt: string };

export type LocalizedExperience = {
  id: string;
  slug: string;
  type: string;
  status: string;
  providerId: string;
  categoryId: string | null;
  title: string;
  summary: string;
  description: string;
  includes: string[];
  notIncluded: string[];
  whatToBring: string[];
  durationMinutes: number;
  languages: string[];
  meetingPoint: string;
  meetingPointMapUrl: string | null;
  pricingMode: PricingMode;
  priceCents: number;
  minPeople: number;
  maxPeople: number;
  capacityPerDeparture: number;
  minNoticeHours: number;
  cancellationPolicy: string;
  cover: LocalizedImage | null;
  gallery: LocalizedImage[];
  videoUrl: string | null;
  featured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
};

export function localizeExperience(row: ExperienceRow, locale: string): LocalizedExperience {
  const es = locale === "es";
  const title = es ? row.title_es : row.title_en;
  const gallery = parseGallery(row.gallery).map((item) => ({
    url: item.url,
    alt: (es ? item.alt_es : item.alt_en) || title,
  }));
  const coverUrl = row.cover_image_url || gallery[0]?.url || null;
  const coverAlt = gallery.find((g) => g.url === coverUrl)?.alt ?? title;

  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    status: row.status,
    providerId: row.provider_id,
    categoryId: row.category_id,
    title,
    summary: es ? row.summary_es : row.summary_en,
    description: es ? row.description_es : row.description_en,
    includes: es ? row.includes_es : row.includes_en,
    notIncluded: es ? row.not_included_es : row.not_included_en,
    whatToBring: es ? row.what_to_bring_es : row.what_to_bring_en,
    durationMinutes: row.duration_minutes,
    languages: row.languages,
    meetingPoint: es ? row.meeting_point_es : row.meeting_point_en,
    meetingPointMapUrl: row.meeting_point_map_url,
    pricingMode: row.pricing_mode === "per_group" ? "per_group" : "per_person",
    priceCents: row.price_cents,
    minPeople: row.min_people,
    maxPeople: row.max_people,
    capacityPerDeparture: row.capacity_per_departure,
    minNoticeHours: row.min_notice_hours,
    cancellationPolicy: es ? row.cancellation_policy_es : row.cancellation_policy_en,
    cover: coverUrl ? { url: coverUrl, alt: coverAlt } : null,
    gallery: gallery.length > 0 ? gallery : coverUrl ? [{ url: coverUrl, alt: coverAlt }] : [],
    videoUrl: row.video_url,
    featured: row.featured,
    sortOrder: row.sort_order,
    seoTitle: (es ? row.seo_title_es : row.seo_title_en) || null,
    seoDescription: (es ? row.seo_description_es : row.seo_description_en) || null,
  };
}

export function localizeCategory(row: CategoryRow, locale: string) {
  return { id: row.id, slug: row.slug, name: locale === "es" ? row.name_es : row.name_en, sortOrder: row.sort_order };
}
export type LocalizedCategory = ReturnType<typeof localizeCategory>;

const LANGUAGE_NAMES: Record<string, { en: string; es: string }> = {
  en: { en: "English", es: "Inglés" },
  es: { en: "Spanish", es: "Español" },
  fr: { en: "French", es: "Francés" },
  de: { en: "German", es: "Alemán" },
  it: { en: "Italian", es: "Italiano" },
  pt: { en: "Portuguese", es: "Portugués" },
  nl: { en: "Dutch", es: "Neerlandés" },
};

export function languageName(code: string, locale: string): string {
  const entry = LANGUAGE_NAMES[code.toLowerCase()];
  if (!entry) return code.toUpperCase();
  return locale === "es" ? entry.es : entry.en;
}

/** Duración legible: 90 → "1 h 30 min", 120 → "2 h", 45 → "45 min". */
export function formatDuration(minutes: number, locale: string): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h >= 24 && m === 0 && h % 24 === 0) {
    const d = h / 24;
    return locale === "es" ? `${d} ${d === 1 ? "día" : "días"}` : `${d} ${d === 1 ? "day" : "days"}`;
  }
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function isRemoteMedia(url: string): boolean {
  return /^https?:\/\//.test(url);
}

/** next/image no optimiza SVG: los placeholders locales se sirven tal cual. */
export function shouldSkipOptimization(url: string): boolean {
  return url.toLowerCase().split("?")[0].endsWith(".svg");
}
