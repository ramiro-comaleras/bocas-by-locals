import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { ExperienceCard } from "@/components/site/experience-card";
import { ExperienceExplorer, type ExplorerItem } from "@/components/site/experience-explorer";
import { getCatalog } from "@/lib/content/catalog";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]/experiences">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({
    locale,
    path: "/experiences",
    title: t("experiencesTitle"),
    description: t("experiencesDescription"),
  });
}

export default async function ExperiencesPage({ params }: PageProps<"/[locale]/experiences">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, catalog] = await Promise.all([getTranslations({ locale, namespace: "experiences" }), getCatalog(locale)]);
  const slugById = new Map(catalog.categories.map((c) => [c.id, c.slug]));

  const items: ExplorerItem[] = catalog.experiences.map((e, index) => ({
    id: e.id,
    categorySlug: e.categoryId ? (slugById.get(e.categoryId) ?? null) : null,
    durationMinutes: e.durationMinutes,
    priceCents: e.priceCents,
    order: index,
  }));

  const cards = Object.fromEntries(
    catalog.experiences.map((experience, index) => [
      experience.id,
      <ExperienceCard
        key={experience.id}
        experience={experience}
        categoryName={catalog.categoryName(experience.categoryId)}
        locale={locale}
        priority={index < 2}
        headingLevel="h2"
      />,
    ]),
  );

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-4xl md:text-6xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-mar/75">{t("intro")}</p>
      <div className="mt-8">
        <Suspense
          fallback={
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {catalog.experiences.map((e) => (
                <li key={e.id}>{cards[e.id]}</li>
              ))}
            </ul>
          }
        >
          <ExperienceExplorer
            items={items}
            cards={cards}
            categories={catalog.categories.map((c) => ({ slug: c.slug, name: c.name }))}
          />
        </Suspense>
      </div>
    </div>
  );
}
