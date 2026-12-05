import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/page-header";
import { WhatsAppIcon, waLink } from "@/components/site/whatsapp";
import { InstagramIcon } from "@/components/ui/brand-icons";
import { buttonClasses } from "@/components/ui/button";
import { getSiteSettings } from "@/lib/content/queries";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const [t, tc] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getTranslations({ locale, namespace: "contact" })]);
  return pageMetadata({ locale, path: "/contact", title: t("contactTitle"), description: tc("intro") });
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tWa, settings] = await Promise.all([
    getTranslations({ locale, namespace: "contact" }),
    getTranslations({ locale, namespace: "whatsapp" }),
    getSiteSettings(),
  ]);
  const number = settings.contact.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  const email = settings.contact.email;
  const instagram = settings.contact.instagram.replace(/^@/, "");

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="container-page grid gap-6 py-14 md:grid-cols-3">
        <section className="on-dark rounded-card bg-palmera p-7 text-white md:col-span-1">
          <WhatsAppIcon className="h-9 w-9" />
          <h2 className="mt-4 text-2xl">{t("whatsapp")}</h2>
          <p className="mt-1 text-white/90">{t("whatsappBody")}</p>
          {number ? (
            <>
              <p className="mt-4 font-display text-xl font-extrabold">+{number}</p>
              <a
                href={waLink(number, tWa("default"))}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("light", "md", "mt-5")}
              >
                {t("openWhatsapp")}
              </a>
            </>
          ) : (
            <p className="mt-4 font-semibold">{t("toDefine")}</p>
          )}
        </section>
        <section className="rounded-card bg-arena-50 p-7">
          <Mail aria-hidden="true" className="h-9 w-9 text-palmera" />
          <h2 className="mt-4 text-2xl">{t("email")}</h2>
          {email ? (
            <a href={`mailto:${email}`} className="tap mt-2 inline-flex items-center font-semibold break-all underline underline-offset-4">
              {email}
            </a>
          ) : (
            <p className="mt-2 font-semibold">{t("toDefine")}</p>
          )}
        </section>
        <section className="rounded-card bg-arena-50 p-7">
          <InstagramIcon className="h-9 w-9 text-palmera" />
          <h2 className="mt-4 text-2xl">{t("instagram")}</h2>
          {instagram ? (
            <a
              href={`https://instagram.com/${instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="tap mt-2 inline-flex items-center font-semibold underline underline-offset-4"
            >
              @{instagram}
            </a>
          ) : (
            <p className="mt-2 font-semibold">{t("toDefine")}</p>
          )}
        </section>
      </div>
    </>
  );
}
