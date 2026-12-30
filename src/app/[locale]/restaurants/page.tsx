import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { Link } from "@/i18n/navigation";
import { getPublishedRestaurants, localizeRestaurant } from "@/lib/restaurants/queries";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[locale]/restaurants">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/restaurants", title: t("restaurantsTitle"), description: t("restaurantsDescription") });
}

export default async function RestaurantsPage({ params }: PageProps<"/[locale]/restaurants">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rows] = await Promise.all([getTranslations({ locale, namespace: "restaurants" }), getPublishedRestaurants()]);

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-4xl md:text-6xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-mar/80">{t("intro")}</p>
      {rows.length > 0 ? (
        <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((row, index) => (
            <li key={row.id}>
              <RestaurantCard restaurant={localizeRestaurant(row, locale)} cta={t("book")} priority={index < 2} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 rounded-card bg-arena-50 p-8 text-lg">{t("empty")}</p>
      )}
      <p className="mt-16 flex flex-wrap items-center gap-x-2 border-t border-mar/15 pt-6 text-lg">
        <strong>{t("ownerTitle")}</strong> {t("ownerBody")}
        <Link href="/restaurants/join" className="tap inline-flex items-center gap-2 font-semibold text-palmera underline underline-offset-4">
          {t("ownerCta")}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </p>
    </div>
  );
}
