import { Copy, Eye, Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/admin/buttons";
import { EmptyState, Flash, PageTitle, StatusBadge } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { formatMoney } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { duplicateExperience, setExperienceStatus } from "./actions";

export const metadata: Metadata = { title: "Experiencias" };

export default async function ExperiencesAdminPage({ searchParams }: PageProps<"/admin/experiencias">) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const supabase = createAdminClient();
  const [{ data: experiences }, { data: providers }, { data: categories }] = await Promise.all([
    supabase.from("experiences").select("id,slug,title_es,status,price_cents,pricing_mode,provider_id,category_id,featured,sort_order,cover_image_url").order("status").order("sort_order").order("title_es"),
    supabase.from("providers").select("id,name"),
    supabase.from("categories").select("id,name_es"),
  ]);
  const providerName = (id: string) => providers?.find((p) => p.id === id)?.name ?? "—";
  const categoryName = (id: string | null) => categories?.find((c) => c.id === id)?.name_es ?? "—";

  return (
    <>
      <PageTitle
        title="Experiencias"
        description="Creá, editá, publicá y archivá. Lo publicado aparece en el sitio en menos de un minuto."
        actions={
          <Link href="/admin/experiencias/nueva" className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Nueva experiencia
          </Link>
        }
      />
      <Flash ok={ok} error={error} />
      {!experiences?.length ? (
        <EmptyState>Todavía no hay experiencias.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {experiences.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-3 shadow-card ring-1 ring-mar/5">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-laguna">
                {e.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- miniatura del panel
                  <img src={e.cover_image_url} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  <Link href={`/admin/experiencias/${e.id}`} className="underline-offset-4 hover:underline">
                    {e.title_es}
                  </Link>
                  {e.featured ? <span className="ml-2 rounded-pill bg-coral/30 px-2 py-0.5 text-xs font-bold">Destacada</span> : null}
                </p>
                <p className="text-sm text-mar/70">
                  {providerName(e.provider_id)} · {categoryName(e.category_id)} · {formatMoney(e.price_cents, "es")}{" "}
                  {e.pricing_mode === "per_group" ? "por grupo" : "por persona"}
                </p>
              </div>
              <StatusBadge status={e.status} />
              <div className="flex flex-wrap gap-1">
                <Link href={`/admin/experiencias/${e.id}`} className={buttonClasses("ghost", "sm")} aria-label={`Editar ${e.title_es}`}>
                  <Pencil aria-hidden="true" className="h-4 w-4" /> Editar
                </Link>
                <Link href={`/admin/experiencias/${e.id}/vista-previa`} className={buttonClasses("ghost", "sm")} aria-label={`Vista previa de ${e.title_es}`}>
                  <Eye aria-hidden="true" className="h-4 w-4" />
                </Link>
                <form action={duplicateExperience}>
                  <input type="hidden" name="id" value={e.id} />
                  <SubmitButton variant="ghost" size="sm" pendingText="…">
                    <Copy aria-hidden="true" className="h-4 w-4" />
                    <span className="sr-only">Duplicar {e.title_es}</span>
                  </SubmitButton>
                </form>
                <form action={setExperienceStatus}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="status" value={e.status === "published" ? "archived" : "published"} />
                  <SubmitButton variant={e.status === "published" ? "ghost" : "dark"} size="sm" pendingText="…">
                    {e.status === "published" ? "Archivar" : "Publicar"}
                  </SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
