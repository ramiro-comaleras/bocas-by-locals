"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { experienceInputSchema } from "@/lib/admin/experience-schema";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { parseMoneyToCents } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TablesInsert } from "@/lib/supabase/database.types";

export type SaveExperienceState = { status: "idle" } | { status: "error"; message: string; fieldErrors: Record<string, string> };

/** Guarda una experiencia (crear o editar) con sus horarios y fechas bloqueadas. */
export async function saveExperience(_prev: SaveExperienceState, formData: FormData): Promise<SaveExperienceState> {
  await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { status: "error", message: "Datos inválidos.", fieldErrors: {} };
  }
  const parsed = experienceInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { status: "error", message: "Revisá los campos marcados.", fieldErrors };
  }
  const input = parsed.data;
  const supabase = createAdminClient();

  const row: TablesInsert<"experiences"> = {
    slug: input.slug,
    type: input.type,
    provider_id: input.provider_id,
    category_id: input.category_id || null,
    status: input.status,
    title_en: input.title_en,
    title_es: input.title_es,
    summary_en: input.summary_en,
    summary_es: input.summary_es,
    description_en: input.description_en,
    description_es: input.description_es,
    includes_en: input.includes_en,
    includes_es: input.includes_es,
    not_included_en: input.not_included_en,
    not_included_es: input.not_included_es,
    what_to_bring_en: input.what_to_bring_en,
    what_to_bring_es: input.what_to_bring_es,
    duration_minutes: input.duration_minutes,
    languages: input.languages,
    meeting_point_en: input.meeting_point_en,
    meeting_point_es: input.meeting_point_es,
    meeting_point_map_url: input.meeting_point_map_url || null,
    pricing_mode: input.pricing_mode,
    price_cents: parseMoneyToCents(input.price) ?? 0,
    min_people: input.min_people,
    max_people: input.max_people,
    capacity_per_departure: input.capacity_per_departure,
    min_notice_hours: input.min_notice_hours,
    cancellation_policy_en: input.cancellation_policy_en,
    cancellation_policy_es: input.cancellation_policy_es,
    cover_image_url: input.cover_image_url || input.gallery[0]?.url || null,
    gallery: input.gallery.map((g, order) => ({ ...g, order })),
    video_url: input.video_url || null,
    featured: input.featured,
    sort_order: input.sort_order,
    seo_title_en: input.seo_title_en || null,
    seo_title_es: input.seo_title_es || null,
    seo_description_en: input.seo_description_en || null,
    seo_description_es: input.seo_description_es || null,
  };

  let id = input.id;
  if (id) {
    const { error } = await supabase.from("experiences").update(row).eq("id", id);
    if (error) return dbError(error);
  } else {
    const { data, error } = await supabase.from("experiences").insert(row).select("id").single();
    if (error || !data) return dbError(error);
    id = data.id;
  }

  // Horarios: primero se insertan los nuevos y después se borran los viejos (si algo falla, quedan los anteriores).
  const { data: oldSchedules } = await supabase.from("experience_schedules").select("id").eq("experience_id", id);
  if (input.schedules.length > 0) {
    const { error } = await supabase.from("experience_schedules").insert(
      input.schedules.map((s) => ({
        experience_id: id,
        weekdays: [...new Set(s.weekdays)].sort(),
        start_time: s.start_time,
        valid_from: s.valid_from,
        valid_to: s.valid_to || null,
      })),
    );
    if (error) return dbError(error);
  }
  if (oldSchedules?.length) {
    await supabase.from("experience_schedules").delete().in("id", oldSchedules.map((s) => s.id));
  }

  // Bloqueos: upsert por fecha y borrar los que ya no están.
  if (input.blackouts.length > 0) {
    const { error } = await supabase
      .from("experience_blackouts")
      .upsert(input.blackouts.map((b) => ({ experience_id: id, date: b.date, reason: b.reason || null })), { onConflict: "experience_id,date" });
    if (error) return dbError(error);
  }
  const keep = input.blackouts.map((b) => b.date);
  const { data: oldBlackouts } = await supabase.from("experience_blackouts").select("id,date").eq("experience_id", id);
  const toDelete = (oldBlackouts ?? []).filter((b) => !keep.includes(b.date)).map((b) => b.id);
  if (toDelete.length) await supabase.from("experience_blackouts").delete().in("id", toDelete);

  revalidatePublicSite();
  revalidatePath("/admin/experiencias");
  redirect(`/admin/experiencias/${id}?ok=${encodeURIComponent("Experiencia guardada.")}`);
}

function dbError(error: { code?: string; message?: string } | null): SaveExperienceState {
  if (error?.code === "23505") return { status: "error", message: "Ese slug ya lo usa otra experiencia.", fieldErrors: { slug: "Ya existe" } };
  return { status: "error", message: `No se pudo guardar: ${error?.message ?? "error desconocido"}`, fieldErrors: {} };
}

const idSchema = z.string().uuid();

export async function setExperienceStatus(formData: FormData) {
  await requireAdmin();
  const id = idSchema.parse(formData.get("id"));
  const status = z.enum(["draft", "published", "archived"]).parse(formData.get("status"));
  const supabase = createAdminClient();
  if (status === "published") {
    const { count } = await supabase.from("experience_schedules").select("id", { count: "exact", head: true }).eq("experience_id", id);
    if (!count) redirect(`/admin/experiencias/${id}?error=${encodeURIComponent("Para publicar hace falta al menos un horario.")}`);
  }
  const { error } = await supabase.from("experiences").update({ status }).eq("id", id);
  if (error) redirect(`/admin/experiencias?error=${encodeURIComponent(error.message)}`);
  revalidatePublicSite();
  revalidatePath("/admin/experiencias");
  const label = status === "published" ? "Publicada" : status === "archived" ? "Archivada" : "Pasada a borrador";
  const back = z.string().startsWith("/admin").catch("/admin/experiencias").parse(formData.get("back") ?? "/admin/experiencias");
  redirect(`${back}?ok=${encodeURIComponent(`${label}.`)}`);
}

export async function duplicateExperience(formData: FormData) {
  await requireAdmin();
  const id = idSchema.parse(formData.get("id"));
  const supabase = createAdminClient();
  const { data: source } = await supabase.from("experiences").select("*").eq("id", id).single();
  if (!source) redirect(`/admin/experiencias?error=${encodeURIComponent("No existe.")}`);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- se descartan columnas que no se copian
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = source;
  const suffix = Math.random().toString(36).slice(2, 6);
  const { data: copy, error } = await supabase
    .from("experiences")
    .insert({
      ...rest,
      slug: `${source.slug}-copia-${suffix}`.slice(0, 120),
      title_es: `(Copia) ${source.title_es}`.slice(0, 160),
      title_en: `(Copy) ${source.title_en}`.slice(0, 160),
      status: "draft",
      featured: false,
    })
    .select("id")
    .single();
  if (error || !copy) redirect(`/admin/experiencias?error=${encodeURIComponent(error?.message ?? "No se pudo duplicar")}`);
  const { data: schedules } = await supabase.from("experience_schedules").select("weekdays,start_time,valid_from,valid_to").eq("experience_id", id);
  if (schedules?.length) await supabase.from("experience_schedules").insert(schedules.map((s) => ({ ...s, experience_id: copy.id })));
  revalidatePath("/admin/experiencias");
  redirect(`/admin/experiencias/${copy.id}?ok=${encodeURIComponent("Copia creada como borrador.")}`);
}
