"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { slugify } from "@/lib/admin/experience-schema";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { createAdminClient } from "@/lib/supabase/admin";

function done(params: Record<string, string>): never {
  revalidatePath("/admin/categorias");
  revalidatePublicSite();
  redirect(`/admin/categorias?${new URLSearchParams(params)}`);
}

const fields = z.object({
  name_es: z.string().trim().min(1, "Falta el nombre en español").max(120),
  name_en: z.string().trim().min(1, "Falta el nombre en inglés").max(120),
  slug: z.string().trim().max(80),
});

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().optional().parse(formData.get("id") || undefined);
  const parsed = fields.safeParse({ name_es: formData.get("name_es"), name_en: formData.get("name_en"), slug: formData.get("slug") ?? "" });
  if (!parsed.success) done({ error: parsed.error.issues[0]?.message ?? "Datos inválidos" });
  const slug = slugify(parsed.data.slug || parsed.data.name_en);
  if (!slug) done({ error: "El slug no puede quedar vacío" });
  const supabase = createAdminClient();
  if (id) {
    const { error } = await supabase.from("categories").update({ ...parsed.data, slug }).eq("id", id);
    if (error) done({ error: error.code === "23505" ? "Ese slug ya existe" : error.message });
  } else {
    const { data: last } = await supabase.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("categories").insert({ ...parsed.data, slug, sort_order: (last?.sort_order ?? 0) + 1 });
    if (error) done({ error: error.code === "23505" ? "Ese slug ya existe" : error.message });
  }
  done({ ok: "Categoría guardada." });
}

export async function moveCategory(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const direction = z.enum(["up", "down"]).parse(formData.get("direction"));
  const supabase = createAdminClient();
  const { data: all } = await supabase.from("categories").select("id,sort_order").order("sort_order").order("name_es");
  const list = all ?? [];
  const index = list.findIndex((c) => c.id === id);
  const swap = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swap < 0 || swap >= list.length) done({});
  const reordered = [...list];
  [reordered[index], reordered[swap]] = [reordered[swap], reordered[index]];
  await Promise.all(reordered.map((c, i) => supabase.from("categories").update({ sort_order: i + 1 }).eq("id", c.id)));
  done({});
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const { error } = await createAdminClient().from("categories").delete().eq("id", id);
  if (error) done({ error: error.message });
  done({ ok: "Categoría borrada. Las experiencias que la usaban quedaron sin categoría." });
}
