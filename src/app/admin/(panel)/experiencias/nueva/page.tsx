import type { Metadata } from "next";
import Link from "next/link";
import { ExperienceForm } from "@/components/admin/experience-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { emptyExperienceValues } from "@/lib/admin/experience-form-values";
import { getLookups } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Nueva experiencia" };

export default async function NewExperiencePage() {
  await requireAdmin();
  const lookups = await getLookups();
  const activeProviders = lookups.providers.filter((p) => p.active);
  return (
    <>
      <PageTitle title="Nueva experiencia" description="Se guarda como borrador. Publicala cuando esté lista." />
      {activeProviders.length === 0 ? (
        <p className="mb-4 rounded-2xl bg-arena p-4 font-semibold">
          Primero cargá un proveedor en <Link href="/admin/proveedores/nuevo" className="underline">Proveedores</Link>.
        </p>
      ) : null}
      <ExperienceForm
        initial={emptyExperienceValues(activeProviders.length === 1 ? activeProviders[0].id : "")}
        providers={activeProviders.map((p) => ({ id: p.id, name: p.name }))}
        categories={lookups.categories.map((c) => ({ id: c.id, name: c.name_es }))}
      />
    </>
  );
}
