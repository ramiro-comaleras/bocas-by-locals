import { ArrowDown, ArrowUp } from "lucide-react";
import type { Metadata } from "next";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/buttons";
import { Card, Flash, inputClass, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteCategory, moveCategory, saveCategory } from "./actions";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriesPage({ searchParams }: PageProps<"/admin/categorias">) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const supabase = createAdminClient();
  const [{ data: categories }, { data: usage }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name_es"),
    supabase.from("experiences").select("category_id"),
  ]);
  const count = (id: string) => usage?.filter((u) => u.category_id === id).length ?? 0;
  const list = categories ?? [];

  return (
    <>
      <PageTitle title="Categorías" description="El orden de acá es el orden de los chips del home y de los filtros." />
      <Flash ok={ok} error={error} />
      <ul className="space-y-3">
        {list.map((c, index) => (
          <li key={c.id} className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-mar/5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex gap-1">
                <form action={moveCategory}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button type="submit" disabled={index === 0} className="tap inline-flex items-center justify-center rounded-lg hover:bg-arena-50 disabled:opacity-30" aria-label={`Subir ${c.name_es}`}>
                    <ArrowUp aria-hidden="true" className="h-4 w-4" />
                  </button>
                </form>
                <form action={moveCategory}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button type="submit" disabled={index === list.length - 1} className="tap inline-flex items-center justify-center rounded-lg hover:bg-arena-50 disabled:opacity-30" aria-label={`Bajar ${c.name_es}`}>
                    <ArrowDown aria-hidden="true" className="h-4 w-4" />
                  </button>
                </form>
              </div>
              <form action={saveCategory} className="flex flex-1 flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={c.id} />
                <label className="block min-w-48 flex-1">
                  <span className="text-xs font-semibold">Español</span>
                  <input name="name_es" defaultValue={c.name_es} required className={inputClass} />
                </label>
                <label className="block min-w-48 flex-1">
                  <span className="text-xs font-semibold">English</span>
                  <input name="name_en" defaultValue={c.name_en} required className={inputClass} />
                </label>
                <label className="block w-56">
                  <span className="text-xs font-semibold">Slug (en la URL de filtros)</span>
                  <input name="slug" defaultValue={c.slug} className={inputClass} />
                </label>
                <SubmitButton size="sm">Guardar</SubmitButton>
              </form>
              <form action={deleteCategory}>
                <input type="hidden" name="id" value={c.id} />
                <ConfirmSubmit
                  size="sm"
                  variant="ghost"
                  className="text-error"
                  title={`¿Borrar “${c.name_es}”?`}
                  description={`${count(c.id)} experiencia(s) la usan y van a quedar sin categoría.`}
                  confirmText="Borrar"
                >
                  Borrar
                </ConfirmSubmit>
              </form>
            </div>
            <p className="mt-2 text-xs text-mar/60">{count(c.id)} experiencia(s)</p>
          </li>
        ))}
      </ul>

      <Card title="Nueva categoría" className="mt-6">
        <form action={saveCategory} className="flex flex-wrap items-end gap-3">
          <label className="block min-w-48 flex-1">
            <span className="text-xs font-semibold">Español</span>
            <input name="name_es" required className={inputClass} />
          </label>
          <label className="block min-w-48 flex-1">
            <span className="text-xs font-semibold">English</span>
            <input name="name_en" required className={inputClass} />
          </label>
          <label className="block w-56">
            <span className="text-xs font-semibold">Slug (opcional)</span>
            <input name="slug" className={inputClass} placeholder="se genera del inglés" />
          </label>
          <SubmitButton size="sm" variant="primary">
            Agregar
          </SubmitButton>
        </form>
      </Card>
    </>
  );
}
