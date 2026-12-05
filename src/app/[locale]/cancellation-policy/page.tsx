import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPage } from "@/components/site/legal-page";
import { cancellationBase } from "@/lib/content/legal";
import { getSiteSettings } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]/cancellation-policy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/cancellation-policy", title: t("cancellationTitle") });
}

export default async function CancellationPolicyPage({ params }: PageProps<"/[locale]/cancellation-policy">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getSiteSettings()]);
  // La política general se edita desde el panel (Contenido del home).
  const general = locale === "es" ? settings.cancellation_policy_es : settings.cancellation_policy_en;
  return <LegalPage title={t("cancellationTitle")} markdown={`${cancellationBase(locale)}\n\n${general}`} locale={locale} />;
}
