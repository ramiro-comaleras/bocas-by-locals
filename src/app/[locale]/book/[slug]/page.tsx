import { ArrowLeft, CalendarDays, Clock, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/booking/booking-form";
import { WhatsAppTopic } from "@/components/site/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { MediaImage } from "@/components/ui/media-image";
import { Link } from "@/i18n/navigation";
import { getExperienceAvailability } from "@/lib/bookings/availability-service";
import { localizeExperience } from "@/lib/content/experiences";
import { calculateTotal, formatMoney } from "@/lib/pricing";
import { formatLongDate, formatTime, isIsoDate, isTime, shortTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/book/[slug]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "book" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function BookPage({ params, searchParams }: PageProps<"/[locale]/book/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "book" });

  const availability = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? await getExperienceAvailability(slug).catch(() => null) : null;
  if (!availability) notFound();
  const experience = localizeExperience(availability.experience, locale);

  const date = typeof query.date === "string" && isIsoDate(query.date) ? query.date : null;
  const time = typeof query.time === "string" && isTime(query.time) ? shortTime(query.time) : null;
  const people = typeof query.people === "string" ? Number.parseInt(query.people, 10) : NaN;

  const slot = date && time ? availability.days.find((d) => d.date === date)?.slots.find((s) => s.time === time) : undefined;
  const valid = !!slot && Number.isInteger(people) && people >= experience.minPeople && people <= slot.maxBookable;

  if (!valid || !date || !time) {
    return (
      <div className="container-page max-w-2xl py-16">
        <h1 className="text-3xl md:text-4xl">{t("title")}</h1>
        <p role="alert" className="mt-4 rounded-2xl bg-arena-50 p-5 text-lg">
          {t("invalidSelection")}
        </p>
        <Link href={`/experiences/${slug}`} className={buttonClasses("primary", "lg", "mt-6")}>
          {t("change")}
        </Link>
      </div>
    );
  }

  const { totalCents } = calculateTotal({ pricingMode: experience.pricingMode, priceCents: experience.priceCents, people });
  const totalLabel = formatMoney(totalCents, locale);

  return (
    <div className="container-page py-8 md:py-12">
      <WhatsAppTopic topic={{ kind: "booking" }} />
      <Link
        href={`/experiences/${slug}`}
        className="tap -ml-2 inline-flex items-center gap-2 rounded-pill px-2 text-sm font-semibold text-mar/80 hover:text-mar"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("change")}
      </Link>
      <h1 className="mt-2 text-4xl md:text-5xl">{t("title")}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="details-title" className="order-2 lg:order-1">
          <h2 id="details-title" className="mb-5 text-2xl">
            {t("yourDetails")}
          </h2>
          <BookingForm locale={locale} slug={slug} date={date} time={time} people={people} totalLabel={totalLabel} />
        </section>

        <aside aria-labelledby="summary-title" className="order-1 lg:order-2">
          <div className="overflow-hidden rounded-card bg-arena-50 lg:sticky lg:top-24">
            {experience.cover ? (
              <div className="relative aspect-[16/9]">
                <MediaImage src={experience.cover.url} alt={experience.cover.alt} fill sizes="400px" className="object-cover" />
              </div>
            ) : null}
            <div className="p-6">
              <h2 id="summary-title" className="text-sm font-semibold tracking-wide text-terracota uppercase">
                {t("summary")}
              </h2>
              <p className="mt-1 font-display text-2xl font-extrabold">{experience.title}</p>
              <dl className="mt-5 space-y-3">
                <div className="flex items-center gap-3">
                  <dt className="flex items-center">
                    <CalendarDays aria-hidden="true" className="h-5 w-5 text-palmera" />
                    <span className="sr-only">{t("date")}</span>
                  </dt>
                  <dd>{formatLongDate(date, locale)}</dd>
                </div>
                <div className="flex items-center gap-3">
                  <dt className="flex items-center">
                    <Clock aria-hidden="true" className="h-5 w-5 text-palmera" />
                    <span className="sr-only">{t("time")}</span>
                  </dt>
                  <dd>{formatTime(time, locale)}</dd>
                </div>
                <div className="flex items-center gap-3">
                  <dt className="flex items-center">
                    <Users aria-hidden="true" className="h-5 w-5 text-palmera" />
                    <span className="sr-only">{t("people")}</span>
                  </dt>
                  <dd>{people}</dd>
                </div>
              </dl>
              <div className="mt-5 flex items-center justify-between border-t border-mar/10 pt-4">
                <span className="font-semibold">{t("total")}</span>
                <span className="font-display text-3xl font-extrabold">{totalLabel}</span>
              </div>
              <p className="mt-4 flex items-start gap-2 text-sm text-mar/80">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-palmera" />
                {(await getTranslations({ locale, namespace: "widget" }))("confirmNote")}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
