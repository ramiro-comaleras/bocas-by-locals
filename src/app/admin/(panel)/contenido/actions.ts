"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { siteSettingsSchema } from "@/lib/content/site-settings";
import { createAdminClient } from "@/lib/supabase/admin";

export type ContentFormState = { status: "idle" } | { status: "error"; message: string; fieldErrors: Record<string, string> };

export async function saveSiteContent(_prev: ContentFormState, formData: FormData): Promise<ContentFormState> {
  await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { status: "error", message: "Datos inválidos.", fieldErrors: {} };
  }
  const parsed = siteSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { status: "error", message: "Revisá los campos marcados.", fieldErrors };
  }
  const { error } = await createAdminClient().from("site_settings").upsert({ id: 1, data: parsed.data });
  if (error) return { status: "error", message: `No se pudo guardar: ${error.message}`, fieldErrors: {} };
  revalidatePublicSite();
  revalidatePath("/admin/contenido");
  redirect(`/admin/contenido?ok=${encodeURIComponent("Contenido guardado. El sitio se actualiza en unos segundos.")}`);
}
