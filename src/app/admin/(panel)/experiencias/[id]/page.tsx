import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/admin/buttons";
import { ExperienceForm } from "@/components/admin/experience-form";
import { Flash, PageTitle, StatusBadge } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { toExperienceValues } from "@/lib/admin/experience-form-values";
import { getExperienceForEdit, getLookups } from "@/lib/admin/queries";
import { duplicateExperience, setExperienceStatus } from "../actions";

export const metadata: Metadata = { title: "Editar experiencia" };

export default async function EditExperiencePage({ params, searchParams }: PageProps<"/admin/experiencias/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [data, lookups] = await Promise.all([getExperienceForEdit(id), getLookups()]);
  if (!data) notFound();
  const { experience } = data;
  const providers = lookups.providers.filter((p) => p.active || p.id === experience.provider_id);

  return (
    <>
      <Link href="/admin/experiencias" className="tap -ml-2 mb-2 inline-flex items-center gap-2 rounded-lg px-2 text-sm font-semibold text-mar/75 hover:text-mar">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Experiencias
      </Link>
      <PageTitle
        title={experience.title_es}
        description={<StatusBadge status={experience.status} />}
        actions={
          <>
            {experience.status === "published" ? (
              <a href={`/es/experiences/${experience.slug}`} target="_blank" rel="noopener noreferrer" className={buttonClasses("ghost", "sm", "ring-1 ring-mar/15")}>
                Ver en el sitio <ExternalLink aria-hidden="true" className="h-4 w-4" />
              </a>
            ) : null}
            <form action={duplicateExperience}>
              <input type="hidden" name="id" value={experience.id} />
              <SubmitButton variant="ghost" size="sm" className="ring-1 ring-mar/15" pendingText="Duplicando…">
                Duplicar
              </SubmitButton>
            </form>
            <form action={setExperienceStatus}>
              <input type="hidden" name="id" value={experience.id} />
              <input type="hidden" name="back" value={`/admin/experiencias/${experience.id}`} />
              <input type="hidden" name="status" value={experience.status === "published" ? "archived" : "published"} />
              <SubmitButton variant={experience.status === "published" ? "ghost" : "dark"} size="sm" className="ring-1 ring-mar/15" pendingText="…">
                {experience.status === "published" ? "Archivar" : "Publicar"}
              </SubmitButton>
            </form>
          </>
        }
      />
      <Flash ok={ok} error={error} />
      <ExperienceForm
        key={experience.updated_at}
        initial={toExperienceValues(experience, data.schedules, data.blackouts)}
        providers={providers.map((p) => ({ id: p.id, name: p.name }))}
        categories={lookups.categories.map((c) => ({ id: c.id, name: c.name_es }))}
      />
    </>
  );
}
