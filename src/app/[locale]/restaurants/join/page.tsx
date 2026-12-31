import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JoinForm } from "@/components/restaurants/join-form";
import { PageHeader } from "@/components/site/page-header";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/restaurants/join">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/restaurants/join", title: t("joinTitle"), description: t("joinDescription") });
}

export default async function JoinPage({ params }: PageProps<"/[locale]/restaurants/join">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "join" });
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="container-page grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20">
        <aside className="lg:order-2">
          <div className="lg:sticky lg:top-24">
            <h2 className="text-2xl">{t("stepsTitle")}</h2>
            <ol className="mt-4 space-y-4">
              {[t("step1"), t("step2"), t("step3")].map((step, index) => (
                <li key={step} className="flex gap-4">
                  <span aria-hidden="true" className="w-5 shrink-0 font-display text-3xl leading-none font-extrabold text-palmera">
                    {index + 1}
                  </span>
                  <span className="text-mar/85">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
        <JoinForm locale={locale} />
      </div>
    </>
  );
}
