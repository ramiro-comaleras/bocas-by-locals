"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { normalizeWhatsApp } from "@/lib/bookings/validation";
import { createAdminClient } from "@/lib/supabase/admin";

export type ProviderFormState = { status: "idle" } | { status: "error"; message: string; fieldErrors: Record<string, string> };

const schema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Obligatorio").max(200),
  contact_name: z.string().trim().max(200),
  whatsapp: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || normalizeWhatsApp(v) !== null, "Con código de país, ej. +507 6123 4567"),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Email inválido").max(320)]),
  commission_pct: z.coerce.number().min(0, "Entre 0 y 100").max(100, "Entre 0 y 100"),
  payout_notes: z.string().trim().max(5000),
  active: z.boolean(),
});

export async function saveProvider(_prev: ProviderFormState, formData: FormData): Promise<ProviderFormState> {
  await requireAdmin();
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name") ?? "",
    contact_name: formData.get("contact_name") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
    email: formData.get("email") ?? "",
    commission_pct: formData.get("commission_pct") ?? "18",
    payout_notes: formData.get("payout_notes") ?? "",
    active: formData.get("active") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Revisá los campos marcados.", fieldErrors };
  }
  const { id, ...input } = parsed.data;
  const row = {
    name: input.name,
    contact_name: input.contact_name || null,
    whatsapp: input.whatsapp ? normalizeWhatsApp(input.whatsapp) : null,
    email: input.email || null,
    commission_pct: input.commission_pct,
    payout_notes: input.payout_notes || null,
    active: input.active,
  };
  const supabase = createAdminClient();
  const result = id
    ? await supabase.from("providers").update(row).eq("id", id).select("id").single()
    : await supabase.from("providers").insert(row).select("id").single();
  if (result.error || !result.data) return { status: "error", message: `No se pudo guardar: ${result.error?.message}`, fieldErrors: {} };
  revalidatePath("/admin/proveedores");
  revalidatePublicSite();
  redirect(`/admin/proveedores?ok=${encodeURIComponent(`Proveedor "${row.name}" guardado.`)}`);
}
