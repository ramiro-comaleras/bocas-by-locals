import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingWidget } from "@/components/booking/booking-widget";
import { CheckoutCancelledNotice } from "@/components/site/checkout-cancelled-notice";
import { ExperienceView } from "@/components/site/experience-view";
import { JsonLd } from "@/components/site/json-ld";
import { WhatsAppTopic } from "@/components/site/whatsapp";
import { routing } from "@/i18n/routing";
import { getCatalog, pickRelated } from "@/lib/content/catalog";
import { localizeExperience } from "@/lib/content/experiences";
import { getProviderDisplayName, getPublishedExperienceBySlug, getPublishedExperiences } from "@/lib/content/queries";
import { localizedPath, pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const rows = await getPublishedExperiences();
  return routing.locales.flatMap((locale) => rows.map((row) => ({ locale, slug: row.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/experiences/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const row = await getPublishedExperienceBySlug(slug);
  if (!row) return {};
  const experience = localizeExperience(row, locale);
  return pageMetadata({
    locale,
    path: `/experiences/${slug}`,
    title: experience.seoTitle ?? experience.title,
    description: experience.seoDescription ?? experience.summary,
    image: experience.cover?.url,
    imageAlt: experience.cover?.alt,
  });
}

export default async function ExperiencePage({ params }: PageProps<"/[locale]/experiences/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const row = await getPublishedExperienceBySlug(slug);
  if (!row) notFound();

  const experience = localizeExperience(row, locale);
  const [t, catalog, providerName] = await Promise.all([
    getTranslations({ locale, namespace: "experience" }),
    getCatalog(locale),
    getProviderDisplayName(experience.providerId),
  ]);
  const categoryName = catalog.categoryName(experience.categoryId);
  const url = absoluteUrl(localizedPath(locale, `/experiences/${experience.slug}`));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: experience.title,
    description: experience.summary || experience.description.slice(0, 300),
    url,
    image: experience.gallery.map((g) => absoluteUrl(g.url)),
    inLanguage: locale,
    touristType: categoryName,
    provider: { "@type": "Organization", name: "Bocas by Locals", url: absoluteUrl(`/${locale}`) },
    itinerary: experience.meetingPoint ? { "@type": "Place", name: experience.meetingPoint, address: "Bocas del Toro, Panamá" } : undefined,
    offers: {
      "@type": "Offer",
      price: (experience.priceCents / 100).toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <WhatsAppTopic topic={{ kind: "experience", title: experience.title }} />
      <ExperienceView
        experience={experience}
        locale={locale}
        categoryName={categoryName}
        providerName={providerName}
        related={pickRelated(catalog.experiences, experience)}
        relatedCategoryName={catalog.categoryName}
        notice={
          <Suspense fallback={null}>
            <CheckoutCancelledNotice message={t("checkoutCancelled")} />
          </Suspense>
        }
        bookingSlot={
          <BookingWidget
            slug={experience.slug}
            locale={locale}
            pricingMode={experience.pricingMode}
            priceCents={experience.priceCents}
            minPeople={experience.minPeople}
            maxPeople={experience.maxPeople}
            minNoticeHours={experience.minNoticeHours}
          />
        }
      />
    </>
  );
}
