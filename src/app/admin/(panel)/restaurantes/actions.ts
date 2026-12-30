"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { logRestaurantEvent } from "@/lib/restaurants/events";
import { notifyRestaurantPublished } from "@/lib/restaurants/notifications";
import { RESTAURANT_LABEL_ES } from "@/lib/restaurants/status";
import { fieldErrorsOf, parseJsonField, restaurantAdminSchema } from "@/lib/restaurants/validation";
import { createAdminClient } from "@/lib/supabase/admin";

export type RestaurantFormState = { status: "idle" } | { status: "error"; message: string; fieldErrors: Record<string, string> };

const idSchema = z.string().uuid();

/** Guarda la ficha. No cambia el estado: publicar o pausar es otra acción. */
export async function saveRestaurant(_prev: RestaurantFormState, formData: FormData): Promise<RestaurantFormState> {
  const { actor } = await requireAdmin();
  const id = idSchema.parse(formData.get("id"));
  const parsed = restaurantAdminSchema.safeParse({
    ...Object.fromEntries(formData),
    hours: parseJsonField(formData.get("hours")),
    blackout_dates: String(formData.get("blackout_dates") ?? "").split(/[\s,]+/).filter(Boolean),
  });
  if (!parsed.success) return { status: "error", message: "Revisá los campos marcados.", fieldErrors: fieldErrorsOf(parsed.error) };
  const input = parsed.data;
  const { error } = await createAdminClient()
    .from("restaurants")
    .update({
      ...input,
      instagram: input.instagram || null,
      map_url: input.map_url || null,
      cover_image_url: input.cover_image_url || null,
      internal_notes: input.internal_notes || null,
    })
    .eq("id", id);
  if (error) {
    return error.code === "23505"
      ? { status: "error", message: "Ya hay otro restaurante con esa dirección web.", fieldErrors: { slug: "slug" } }
      : { status: "error", message: `No se pudo guardar: ${error.message}`, fieldErrors: {} };
  }
  await logRestaurantEvent({ restaurantId: id }, "edited", {}, actor);
  revalidatePublicSite();
  revalidatePath("/admin/restaurantes");
  redirect(`/admin/restaurantes/${id}?ok=${encodeURIComponent("Cambios guardados.")}`);
}

export async function setRestaurantStatus(formData: FormData) {
  const { actor } = await requireAdmin();
  const id = idSchema.parse(formData.get("id"));
  const status = z.enum(["published", "paused", "rejected"]).parse(formData.get("status"));
  const back = (params: Record<string, string>): never => redirect(`/admin/restaurantes/${id}?${new URLSearchParams(params)}`);

  const supabase = createAdminClient();
  const { data: before } = await supabase.from("restaurants").select("status, published_at").eq("id", id).maybeSingle();
  if (!before) redirect("/admin/restaurantes");
  if (before.status === status) back({ ok: `Ya estaba ${RESTAURANT_LABEL_ES[status].toLowerCase()}.` });

  const firstTime = status === "published" && !before.published_at;
  const { data, error } = await supabase
    .from("restaurants")
    .update({ status, ...(firstTime ? { published_at: new Date().toISOString() } : {}) })
    .eq("id", id)
    .eq("status", before.status)
    .select("*")
    .maybeSingle();
  if (error || !data) back({ error: error ? `No se pudo cambiar: ${error.message}` : "Otra persona lo cambió recién. Probá de nuevo." });
  await logRestaurantEvent({ restaurantId: id }, status, { from: before.status }, actor);
  if (firstTime && data) await notifyRestaurantPublished(data, actor);
  revalidatePublicSite();
  revalidatePath("/admin/restaurantes");
  back({ ok: firstTime ? "Publicado. Le avisamos al restaurante por email." : `Quedó ${RESTAURANT_LABEL_ES[status].toLowerCase()}.` });
}
