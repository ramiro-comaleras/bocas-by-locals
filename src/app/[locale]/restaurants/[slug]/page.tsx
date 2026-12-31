import { ArrowLeft, Clock, MapPin, Users } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { RestaurantCover } from "@/components/restaurants/restaurant-cover";
import { TableBar } from "@/components/restaurants/table-bar";
import { TableForm } from "@/components/restaurants/table-form";
import { JsonLd } from "@/components/site/json-ld";
import { WhatsAppTopic } from "@/components/site/whatsapp";
import { InstagramIcon } from "@/components/ui/brand-icons";
import { Markdown } from "@/components/ui/markdown";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { HoursRule } from "@/lib/restaurants/hours";
import { getPublishedRestaurant, getPublishedRestaurants, localizeRestaurant } from "@/lib/restaurants/queries";
import { localizedPath, pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";
import { capitalizeFirst, formatTime } from "@/lib/time";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const rows = await getPublishedRestaurants();
  return routing.locales.flatMap((locale) => rows.map((row) => ({ locale, slug: row.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/restaurants/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const row = await getPublishedRestaurant(slug);
  if (!row) return {};
  const restaurant = localizeRestaurant(row, locale);
  return pageMetadata({
    locale,
    path: `/restaurants/${slug}`,
    title: restaurant.name,
    description: restaurant.description.slice(0, 160),
    image: restaurant.cover,
    imageAlt: restaurant.name,
  });
}

/** "Lun, mar y vie" en el idioma del sitio; la semana arranca el lunes. */
function daysLabel(rule: HoursRule, locale: string, allDays: string) {
  if (rule.weekdays.length === 7) return allDays;
  const tag = locale === "es" ? "es-PA" : "en-US";
  const names = [...rule.weekdays]
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((day) => new Intl.DateTimeFormat(tag, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + day))).replace(".", ""));
  return capitalizeFirst(new Intl.ListFormat(tag, { type: "conjunction" }).format(names));
}

export default async function RestaurantPage({ params }: PageProps<"/[locale]/restaurants/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const row = await getPublishedRestaurant(slug);
  if (!row) notFound();
  const restaurant = localizeRestaurant(row, locale);
  const [t, tTable] = await Promise.all([getTranslations({ locale, namespace: "restaurants" }), getTranslations({ locale, namespace: "table" })]);
  const url = absoluteUrl(localizedPath(locale, `/restaurants/${slug}`));
  const icon = "absolute top-1 left-0 h-5 w-5 text-palmera";

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Restaurant",
          name: restaurant.name,
          description: restaurant.description,
          servesCuisine: restaurant.cuisine,
          address: `${restaurant.address}, Bocas del Toro, Panamá`,
          image: restaurant.cover ? [absoluteUrl(restaurant.cover)] : undefined,
          url,
          acceptsReservations: url,
        }}
      />
      <WhatsAppTopic topic={{ kind: "restaurant", title: restaurant.name }} />
      <div className="container-page pt-4 pb-28 md:pt-6 md:pb-20">
        <Link href="/restaurants" className="tap -ml-2 inline-flex items-center gap-2 rounded-pill px-2 text-sm font-semibold text-mar/80 hover:text-mar">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          {t("breadcrumb")}
        </Link>
        <div className="mt-2 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
          <div>
            <div className="relative -mx-5 aspect-[4/3] overflow-hidden md:mx-0 md:aspect-[16/10] md:rounded-card">
              <RestaurantCover src={restaurant.cover} name={restaurant.name} priority sizes="(min-width: 1024px) 60vw, 100vw" />
            </div>
            <h1 className="mt-6 text-4xl md:text-6xl">{restaurant.name}</h1>
            <p className="mt-2 text-lg text-mar/80">
              {restaurant.cuisine} · {restaurant.zone}
            </p>
            {restaurant.description ? (
              <section className="mt-8 max-w-2xl">
                <h2 className="text-2xl">{t("about")}</h2>
                <div className="mt-2 text-lg">
                  <Markdown>{restaurant.description}</Markdown>
                </div>
              </section>
            ) : null}
            <dl className="mt-8 grid gap-6 border-t border-mar/15 pt-8 sm:grid-cols-2">
              <div className="relative pl-9">
                <dt className="font-semibold">
                  <Clock aria-hidden="true" className={icon} />
                  {t("hours")}
                </dt>
                {restaurant.hours.map((rule, index) => (
                  <dd key={index} className="mt-1 text-mar/85">
                    {daysLabel(rule, locale, t("allDays"))}
                    <span className="block">{t("range", { from: formatTime(rule.from, locale), to: formatTime(rule.to, locale) })}</span>
                  </dd>
                ))}
              </div>
              <div className="relative pl-9">
                <dt className="font-semibold">
                  <MapPin aria-hidden="true" className={icon} />
                  {t("where")}
                </dt>
                <dd className="mt-1 text-mar/85">
                  {restaurant.address}
                  {restaurant.mapUrl ? (
                    <a href={restaurant.mapUrl} target="_blank" rel="noopener noreferrer" className="tap flex items-center font-semibold text-palmera underline underline-offset-4">
                      {t("openMap")}
                    </a>
                  ) : null}
                </dd>
              </div>
              <div className="relative pl-9">
                <dt className="font-semibold">
                  <Users aria-hidden="true" className={icon} />
                  {t("groups")}
                </dt>
                <dd className="mt-1 text-mar/85">{t("maxParty", { count: restaurant.maxParty })}</dd>
              </div>
              {restaurant.instagram ? (
                <div className="relative pl-9">
                  <dt className="font-semibold">
                    <InstagramIcon className={icon} />
                    Instagram
                  </dt>
                  <dd>
                    <a
                      href={`https://instagram.com/${restaurant.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tap flex items-center font-semibold text-palmera underline underline-offset-4"
                    >
                      @{restaurant.instagram}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          <section id="table" aria-labelledby="table-title" className="scroll-mt-20">
            <div className="rounded-card md:p-7 md:shadow-float md:ring-1 md:ring-mar/5">
              <h2 id="table-title" className="text-3xl">
                {tTable("title")}
              </h2>
              <p className="mt-1 mb-6 text-mar/80">{tTable("free")}</p>
              <TableForm slug={restaurant.slug} locale={locale} maxParty={restaurant.maxParty} />
            </div>
          </section>
        </div>
      </div>
      <TableBar label={t("book")} note={tTable("free")} />
    </>
  );
}
