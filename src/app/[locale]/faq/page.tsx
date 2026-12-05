import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/site/json-ld";
import { PageHeader } from "@/components/site/page-header";
import { WhatsAppIcon, waLink } from "@/components/site/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getSiteSettings } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]/faq">): Promise<Metadata> {
  const { locale } = await params;
  const [t, tf] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getTranslations({ locale, namespace: "faq" })]);
  return pageMetadata({ locale, path: "/faq", title: t("faqTitle"), description: tf("intro") });
}

export default async function FaqPage({ params }: PageProps<"/[locale]/faq">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tWa, tNav, settings] = await Promise.all([
    getTranslations({ locale, namespace: "faq" }),
    getTranslations({ locale, namespace: "whatsapp" }),
    getTranslations({ locale, namespace: "nav" }),
    getSiteSettings(),
  ]);
  const es = locale === "es";
  const number = settings.contact.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  const items = settings.faq.map((item) => ({ q: es ? item.q_es : item.q_en, a: es ? item.a_es : item.a_en }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }}
      />
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="max-w-3xl divide-y divide-mar/10 border-y border-mar/10">
          {items.map((item, index) => (
            <details key={index} className="group" open={index === 0}>
              <summary className="tap flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                <h2 className="font-sans text-lg font-semibold tracking-normal">{item.q}</h2>
                <span aria-hidden="true" className="text-2xl text-palmera transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-6 text-mar/85 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
        <aside className="h-fit rounded-card bg-arena-50 p-6">
          <h2 className="text-2xl">{t("stillQuestions")}</h2>
          <p className="mt-2 text-mar/85">{t("stillBody")}</p>
          {number ? (
            <a
              href={waLink(number, tWa("default"))}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("dark", "md", "mt-5 w-full")}
            >
              <WhatsAppIcon className="h-5 w-5" />
              {t("writeUs")}
            </a>
          ) : (
            <Link href="/contact" className={buttonClasses("dark", "md", "mt-5 w-full")}>
              {tNav("contact")}
            </Link>
          )}
        </aside>
      </div>
    </>
  );
}
