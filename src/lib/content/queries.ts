import "server-only";
import { cache } from "react";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/lib/supabase/database.types";
import { parseSiteSettings, type SiteSettings } from "./site-settings";
import type { CategoryRow, ExperienceRow } from "./experiences";

/**
 * Lecturas públicas con la clave anónima (respetan RLS). Si Supabase no está
 * configurado o falla, devuelven valores vacíos para que el sitio no se caiga.
 * `cache` de React deduplica llamadas dentro de un mismo render.
 */

function logError(scope: string, error: unknown) {
  console.error(`[content:${scope}]`, error instanceof Error ? error.message : error);
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const supabase = createPublicClient();
  if (!supabase) return parseSiteSettings({});
  const { data, error } = await supabase.from("site_settings").select("data").eq("id", 1).maybeSingle();
  if (error) logError("site_settings", error);
  return parseSiteSettings(data?.data ?? {});
});

export const getCategories = cache(async (): Promise<CategoryRow[]> => {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("categories").select("*").order("sort_order").order("name_en");
  if (error) logError("categories", error);
  return data ?? [];
});

export const getPublishedExperiences = cache(async (): Promise<ExperienceRow[]> => {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .eq("status", "published")
    .order("sort_order")
    .order("created_at");
  if (error) logError("experiences", error);
  return data ?? [];
});

export const getPublishedExperienceBySlug = cache(async (slug: string): Promise<ExperienceRow | null> => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) logError("experience", error);
  return data ?? null;
});

export const getSchedules = cache(async (experienceId: string): Promise<Tables<"experience_schedules">[]> => {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("experience_schedules")
    .select("*")
    .eq("experience_id", experienceId)
    .order("start_time");
  if (error) logError("schedules", error);
  return data ?? [];
});

/** "Organiza: [proveedor]". Los proveedores no son públicos: solo se lee el nombre, en el servidor. */
export const getProviderDisplayName = cache(async (providerId: string): Promise<string | null> => {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createAdminClient().from("providers").select("name").eq("id", providerId).maybeSingle();
  if (error) logError("provider", error);
  return data?.name ?? null;
});
