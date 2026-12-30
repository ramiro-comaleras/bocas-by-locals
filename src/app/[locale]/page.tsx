import { ArrowRight, Hand, MapPinned, MessageCircle, Send, ShieldCheck, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { IslandIllustration } from "@/components/illustrations/island";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { ExperienceCard } from "@/components/site/experience-card";
import { Hero } from "@/components/site/hero";
import { Reviews } from "@/components/site/reviews";
import { buttonClasses } from "@/components/ui/button";
import { Wave } from "@/components/ui/wave";
import { Link } from "@/i18n/navigation";
import { getCatalog, pickFeatured } from "@/lib/content/catalog";
import { getSiteSettings } from "@/lib/content/queries";
import { localizeHero } from "@/lib/content/site-settings";
import { getPublishedRestaurants, localizeRestaurant } from "@/lib/restaurants/queries";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const [t, settings] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getSiteSettings()]);
  return pageMetadata({
    locale,
    path: "/",
    title: t("defaultTitle"),
    absoluteTitle: true,
    description: t("defaultDescription"),
    image: settings.hero.media_type === "image" ? settings.hero.media_url : settings.hero.video_poster_url,
  });
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tCommon, tRestaurants, settings, catalog, restaurantRows] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "restaurants" }),
    getSiteSettings(),
    getCatalog(locale),
    getPublishedRestaurants(),
  ]);
  const es = locale === "es";
  const featured = pickFeatured(catalog.experiences, settings.featured_experience_ids);
  const restaurants = restaurantRows.map((row) => localizeRestaurant(row, locale));
  const faqPreview = settings.faq.slice(0, 4);

  const steps = [
    { icon: Hand, title: t("howStep1Title"), body: t("howStep1Body") },
    { icon: Send, title: t("howStep2Title"), body: t("howStep2Body") },
    { icon: ShieldCheck, title: t("howStep3Title"), body: t("howStep3Body") },
  ];
  const reasons = [
    { icon: MapPinned, title: t("why1Title"), body: t("why1Body") },
    { icon: Wallet, title: t("why2Title"), body: t("why2Body") },
    { icon: MessageCircle, title: t("why3Title"), body: t("why3Body") },
  ];

  return (
    <>
      <Hero hero={localizeHero(settings, locale)} playLabel={t("videoPlay")} pauseLabel={t("videoPause")} />

      <section aria-labelledby="restaurants-title" className="py-14 md:py-20">
        <div className="container-page">
          <h2 id="restaurants-title" className="text-4xl md:text-6xl">
            {t("restaurantsTitle")}
          </h2>
          <p className="mt-3 max-w-xl text-lg text-mar/80">{t("restaurantsSubtitle")}</p>
          {restaurants.length > 0 ? (
            <>
              <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {restaurants.slice(0, 6).map((restaurant) => (
                  <li key={restaurant.id}>
                    <RestaurantCard restaurant={restaurant} cta={tRestaurants("book")} />
                  </li>
                ))}
              </ul>
              <Link href="/restaurants" className={buttonClasses("outline", "md", "mt-10")}>
                {t("restaurantsAll")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <p className="mt-8 rounded-card bg-arena-50 p-8 text-lg">{t("restaurantsEmpty")}</p>
          )}
        </div>
      </section>

      <section aria-labelledby="how-title" className="relative bg-arena">
        <Wave className="text-white" flip />
        <div className="container-page py-16 md:py-20">
          <h2 id="how-title" className="text-3xl md:text-5xl">
            {t("howTitle")}
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="relative rounded-card bg-white p-7 shadow-card">
                <span
                  aria-hidden="true"
                  className="font-display text-6xl leading-none font-extrabold text-palmera"
                >
                  {index + 1}
                </span>
                <step.icon aria-hidden="true" className="absolute top-7 right-7 h-7 w-7 text-palmera" />
                <h3 className="mt-4 text-xl md:text-2xl">{step.title}</h3>
                <p className="mt-2 text-mar/80">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
        <Wave className="text-white" />
      </section>

      <section aria-labelledby="join-title" className="on-dark bg-palmera text-white">
        <div className="container-page flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between md:py-20">
          <div className="max-w-2xl">
            <h2 id="join-title" className="text-3xl md:text-5xl">
              {t("joinTitle")}
            </h2>
            <p className="mt-3 text-lg text-white/90">{t("joinBody")}</p>
          </div>
          <Link href="/restaurants/join" className={buttonClasses("light", "lg", "shrink-0")}>
            {t("joinCta")}
          </Link>
        </div>
      </section>

      <section aria-labelledby="featured-title" className="py-14 md:py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="featured-title" className="text-3xl md:text-5xl">
                {t("featuredTitle")}
              </h2>
              <p className="mt-3 max-w-xl text-lg text-mar/75">{t("featuredSubtitle")}</p>
            </div>
            {featured.length > 0 ? (
              <Link
                href="/experiences"
                className="tap inline-flex items-center gap-2 rounded-pill px-2 font-semibold text-palmera underline-offset-4 hover:underline"
              >
                {tCommon("seeAll")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
          {featured.length > 0 ? (
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((experience) => (
                <li key={experience.id}>
                  <ExperienceCard
                    experience={experience}
                    categoryName={catalog.categoryName(experience.categoryId)}
                    locale={locale}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-10 flex flex-col items-center rounded-card bg-arena-50 px-6 py-14 text-center">
              <IslandIllustration className="h-32 w-auto" />
              <p className="mt-4 text-lg">{t("featuredEmpty")}</p>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="why-title" className="pb-16 md:pb-24">
        <div className="container-page">
          <h2 id="why-title" className="text-3xl md:text-5xl">
            {t("whyTitle")}
          </h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {reasons.map((reason) => (
              <li key={reason.title}>
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-laguna">
                  <reason.icon aria-hidden="true" className="h-7 w-7 text-mar" />
                </span>
                <h3 className="mt-5 text-xl md:text-2xl">{reason.title}</h3>
                <p className="mt-2 text-mar/80">{reason.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <div className="on-dark flex flex-col rounded-card bg-mar p-8 text-white md:p-10">
            <h2 className="text-3xl md:text-4xl">{es ? settings.about.title_es : settings.about.title_en}</h2>
            <p className="mt-4 text-lg leading-relaxed text-white/90">
              {es ? settings.about.teaser_es : settings.about.teaser_en}
            </p>
            <Link href="/about" className={buttonClasses("light", "md", "mt-8 self-start")}>
              {t("aboutCta")}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-card bg-arena-50 p-8 md:p-10">
            <h2 className="text-3xl md:text-4xl">{t("faqTitle")}</h2>
            <div className="mt-5 divide-y divide-mar/10">
              {faqPreview.map((item) => (
                <details key={item.q_en} className="group py-1">
                  <summary className="tap flex cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                    {es ? item.q_es : item.q_en}
                    <span aria-hidden="true" className="text-xl text-palmera transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="pb-4 text-mar/80">{es ? item.a_es : item.a_en}</p>
                </details>
              ))}
            </div>
            <Link
              href="/faq"
              className="tap mt-4 inline-flex items-center gap-2 font-semibold text-palmera underline-offset-4 hover:underline"
            >
              {t("faqCta")}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <Reviews reviews={[]} title={t("reviewsTitle")} />

      <section className="pb-20">
        <div className="container-page">
          <div className="on-dark relative flex flex-col items-start gap-6 overflow-hidden rounded-card bg-mar px-8 py-12 text-white md:flex-row md:items-center md:justify-between md:px-14 md:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -bottom-24 h-64 w-64 rounded-full bg-coral/25 blur-2xl"
            />
            <div className="relative max-w-xl">
              <h2 className="text-3xl md:text-5xl">{t("finalTitle")}</h2>
              <p className="mt-3 text-lg text-white/85">{t("finalBody")}</p>
            </div>
            <Link href="/restaurants" className={buttonClasses("primary", "lg", "relative")}>
              {t("finalCta")}
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
