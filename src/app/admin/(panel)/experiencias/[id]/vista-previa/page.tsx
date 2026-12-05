import { Eye } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { ExperienceView } from "@/components/site/experience-view";
import { StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getExperienceForEdit, getLookups } from "@/lib/admin/queries";
import { localizeExperience } from "@/lib/content/experiences";
import { formatMoney } from "@/lib/pricing";

export const metadata: Metadata = { title: "Vista previa" };

/** Vista previa de la ficha tal como se verá publicada (también para borradores). */
export default async function ExperiencePreviewPage({ params, searchParams }: PageProps<"/admin/experiencias/[id]/vista-previa">) {
  await requireAdmin();
  const { id } = await params;
  const { lang } = await searchParams;
  const locale = lang === "en" ? "en" : "es";
  const [data, lookups, messages] = await Promise.all([getExperienceForEdit(id), getLookups(), getMessages({ locale })]);
  if (!data) notFound();
  const experience = localizeExperience(data.experience, locale);
  const category = lookups.categories.find((c) => c.id === experience.categoryId);

  return (
    <div className="-mx-4 -my-6 bg-white md:-mx-8 md:-my-8">
      <div className="flex flex-wrap items-center gap-3 border-b border-mar/10 bg-arena px-4 py-3 md:px-8">
        <Eye aria-hidden="true" className="h-5 w-5" />
        <p className="font-semibold">Vista previa (lo guardado)</p>
        <StatusBadge status={data.experience.status} />
        <div className="ml-auto flex gap-2">
          <Link href={`?lang=es`} className={`tap inline-flex items-center rounded-pill px-3 text-sm font-semibold ${locale === "es" ? "bg-mar text-white" : "bg-white"}`}>
            ES
          </Link>
          <Link href={`?lang=en`} className={`tap inline-flex items-center rounded-pill px-3 text-sm font-semibold ${locale === "en" ? "bg-mar text-white" : "bg-white"}`}>
            EN
          </Link>
          <Link href={`/admin/experiencias/${id}`} className="tap inline-flex items-center rounded-pill bg-white px-3 text-sm font-semibold">
            Volver a editar
          </Link>
        </div>
      </div>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <ExperienceView
          experience={experience}
          locale={locale}
          categoryName={category ? (locale === "es" ? category.name_es : category.name_en) : undefined}
          providerName={lookups.providerName(experience.providerId)}
          related={[]}
          relatedCategoryName={() => undefined}
          bookingSlot={
            <aside className="h-fit rounded-card bg-arena-50 p-6">
              <p className="font-display text-2xl font-extrabold">{formatMoney(experience.priceCents, locale)}</p>
              <p className="mt-2 text-sm text-mar/75">
                Acá aparece el calendario de reserva con las fechas disponibles según los horarios, las fechas bloqueadas y el cupo.
              </p>
            </aside>
          }
        />
      </NextIntlClientProvider>
    </div>
  );
}
