import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { Link } from "@/i18n/navigation";
import { getSiteSettings } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const [t, settings] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getSiteSettings()]);
  return pageMetadata({
    locale,
    path: "/about",
    title: t("aboutTitle"),
    description: locale === "es" ? settings.about.teaser_es : settings.about.teaser_en,
  });
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [settings, tHome] = await Promise.all([getSiteSettings(), getTranslations({ locale, namespace: "home" })]);
  const es = locale === "es";

  return (
    <>
      <PageHeader title={es ? settings.about.title_es : settings.about.title_en} intro={es ? settings.about.teaser_es : settings.about.teaser_en} />
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Markdown className="max-w-2xl text-lg text-mar/90">{es ? settings.about.body_es : settings.about.body_en}</Markdown>
        <aside className="space-y-4">
          {[
            [tHome("why1Title"), tHome("why1Body")],
            [tHome("why2Title"), tHome("why2Body")],
            [tHome("why3Title"), tHome("why3Body")],
          ].map(([title, body]) => (
            <div key={title} className="rounded-card bg-laguna/50 p-6">
              <h2 className="text-xl">{title}</h2>
              <p className="mt-1 text-mar/85">{body}</p>
            </div>
          ))}
          <Link href="/experiences" className={buttonClasses("primary", "lg", "w-full")}>
            {tHome("finalCta")}
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </Link>
        </aside>
      </div>
    </>
  );
}
