import { ArrowLeft, Check, Clock, ExternalLink, Languages, MapPin, PlayCircle, Users, X } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingWidget } from "@/components/booking/booking-widget";
import { CheckoutCancelledNotice } from "@/components/site/checkout-cancelled-notice";
import { ExperienceCard } from "@/components/site/experience-card";
import { Gallery } from "@/components/site/gallery";
import { JsonLd } from "@/components/site/json-ld";
import { WhatsAppTopic } from "@/components/site/whatsapp";
import { Markdown } from "@/components/ui/markdown";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCatalog, pickRelated } from "@/lib/content/catalog";
import { formatDuration, languageName, localizeExperience } from "@/lib/content/experiences";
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

function isDirectVideo(url: string) {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url);
}

export default async function ExperiencePage({ params }: PageProps<"/[locale]/experiences/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const row = await getPublishedExperienceBySlug(slug);
  if (!row) notFound();

  const experience = localizeExperience(row, locale);
  const [t, tCommon, catalog, providerName] = await Promise.all([
    getTranslations({ locale, namespace: "experience" }),
    getTranslations({ locale, namespace: "common" }),
    getCatalog(locale),
    getProviderDisplayName(experience.providerId),
  ]);
  const related = pickRelated(catalog.experiences, experience);
  const categoryName = catalog.categoryName(experience.categoryId);

  const facts = [
    { icon: Clock, label: t("duration"), value: formatDuration(experience.durationMinutes, locale) },
    {
      icon: Users,
      label: t("groupSize"),
      value:
        experience.minPeople > 1
          ? t("groupRange", { min: experience.minPeople, max: experience.maxPeople })
          : t("groupUpTo", { max: experience.maxPeople }),
    },
    ...(experience.languages.length
      ? [{ icon: Languages, label: t("languages"), value: experience.languages.map((l) => languageName(l, locale)).join(", ") }]
      : []),
    ...(experience.meetingPoint ? [{ icon: MapPin, label: t("meetingPoint"), value: experience.meetingPoint }] : []),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: experience.title,
    description: experience.summary || experience.description.slice(0, 300),
    url: absoluteUrl(localizedPath(locale, `/experiences/${experience.slug}`)),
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
      url: absoluteUrl(localizedPath(locale, `/experiences/${experience.slug}`)),
      ...(experience.pricingMode === "per_person" ? { eligibleQuantity: { "@type": "QuantitativeValue", unitText: "person" } } : {}),
    },
  };

  const listBlock = (title: string, items: string[], tone: "yes" | "no" | "bring") =>
    items.length > 0 ? (
      <section className="rounded-card bg-arena-50 p-6">
        <h2 className="text-xl">{title}</h2>
        <ul className="mt-4 space-y-2.5">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-3">
              {tone === "no" ? (
                <X aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-terracota" />
              ) : (
                <Check aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-palmera" />
              )}
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <>
      <JsonLd data={jsonLd} />
      <WhatsAppTopic topic={{ kind: "experience", title: experience.title }} />
      <div className="container-page pt-6 pb-32 lg:pb-20">
        <Link
          href="/experiences"
          className="tap -ml-2 inline-flex items-center gap-2 rounded-pill px-2 text-sm font-semibold text-mar/80 hover:text-mar"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          {t("breadcrumb")}
        </Link>

        <Suspense fallback={null}>
          <CheckoutCancelledNotice message={t("checkoutCancelled")} />
        </Suspense>

        <header className="mt-2 mb-6 max-w-4xl">
          {categoryName ? (
            <p className="text-sm font-semibold tracking-wide text-terracota uppercase">{categoryName}</p>
          ) : null}
          <h1 className="mt-1 text-4xl md:text-5xl lg:text-6xl">{experience.title}</h1>
          {experience.summary ? <p className="mt-3 text-lg text-mar/80 md:text-xl">{experience.summary}</p> : null}
        </header>

        <Gallery images={experience.gallery} title={experience.title} />

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
          <div className="space-y-8">
            <dl className="grid gap-4 sm:grid-cols-2">
              {facts.map((fact) => (
                <div key={fact.label} className="flex items-start gap-3 rounded-2xl border border-mar/10 p-4">
                  <fact.icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-palmera" />
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-terracota uppercase">{fact.label}</dt>
                    <dd className="mt-0.5 font-medium">{fact.value}</dd>
                  </div>
                </div>
              ))}
            </dl>

            {experience.description ? (
              <section>
                <h2 className="text-2xl md:text-3xl">{t("about")}</h2>
                <Markdown className="mt-3 text-[1.05rem] text-mar/90">{experience.description}</Markdown>
              </section>
            ) : null}

            {experience.videoUrl ? (
              <section>
                <h2 className="text-2xl">{t("video")}</h2>
                {isDirectVideo(experience.videoUrl) ? (
                  <video
                    className="mt-3 aspect-video w-full rounded-card bg-mar"
                    src={experience.videoUrl}
                    controls
                    preload="none"
                    playsInline
                    poster={experience.cover?.url}
                  />
                ) : (
                  <a
                    href={experience.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap mt-3 inline-flex items-center gap-2 rounded-pill bg-arena-50 px-5 font-semibold hover:bg-arena"
                  >
                    <PlayCircle aria-hidden="true" className="h-5 w-5" />
                    {t("video")}
                    <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  </a>
                )}
              </section>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              {listBlock(t("includes"), experience.includes, "yes")}
              {listBlock(t("notIncluded"), experience.notIncluded, "no")}
            </div>
            {listBlock(t("whatToBring"), experience.whatToBring, "bring")}

            {experience.meetingPoint ? (
              <section>
                <h2 className="text-2xl">{t("meetingPoint")}</h2>
                <p className="mt-2">{experience.meetingPoint}</p>
                {experience.meetingPointMapUrl ? (
                  <a
                    href={experience.meetingPointMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap mt-2 inline-flex items-center gap-2 font-semibold text-palmera underline-offset-4 hover:underline"
                  >
                    <MapPin aria-hidden="true" className="h-4 w-4" />
                    {t("openMap")}
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </section>
            ) : null}

            {experience.cancellationPolicy ? (
              <section>
                <h2 className="text-2xl">{t("cancellation")}</h2>
                <Markdown className="mt-2 text-mar/90">{experience.cancellationPolicy}</Markdown>
              </section>
            ) : null}

            {providerName ? (
              <p className="rounded-2xl border border-mar/10 p-4">
                <span className="text-sm font-semibold tracking-wide text-terracota uppercase">{t("organizedBy")}: </span>
                <span className="font-semibold">{providerName}</span>
              </p>
            ) : null}
          </div>

          <BookingWidget
            slug={experience.slug}
            locale={locale}
            pricingMode={experience.pricingMode}
            priceCents={experience.priceCents}
            minPeople={experience.minPeople}
            maxPeople={experience.maxPeople}
            minNoticeHours={experience.minNoticeHours}
          />
        </div>

        {related.length > 0 ? (
          <section aria-labelledby="related-title" className="mt-20">
            <h2 id="related-title" className="text-3xl md:text-4xl">
              {t("related")}
            </h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.id}>
                  <ExperienceCard experience={item} categoryName={catalog.categoryName(item.categoryId)} locale={locale} />
                </li>
              ))}
            </ul>
            <Link
              href="/experiences"
              className="tap mt-6 inline-flex items-center font-semibold text-palmera underline-offset-4 hover:underline"
            >
              {tCommon("seeAll")}
            </Link>
          </section>
        ) : null}
      </div>
    </>
  );
}
