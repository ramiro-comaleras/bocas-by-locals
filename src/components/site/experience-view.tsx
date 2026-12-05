import { ArrowLeft, Check, Clock, ExternalLink, Languages, MapPin, PlayCircle, Users, X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Markdown } from "@/components/ui/markdown";
import { Link } from "@/i18n/navigation";
import { formatDuration, languageName, type LocalizedExperience } from "@/lib/content/experiences";
import { ExperienceCard } from "./experience-card";
import { Gallery } from "./gallery";

function isDirectVideo(url: string) {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url);
}

/**
 * Ficha de una experiencia. La usan la página pública y la vista previa del panel
 * (así lo que se ve antes de publicar es exactamente lo que se publica).
 */
export async function ExperienceView({
  experience,
  locale,
  categoryName,
  providerName,
  related,
  relatedCategoryName,
  bookingSlot,
  notice,
}: {
  experience: LocalizedExperience;
  locale: string;
  categoryName?: string;
  providerName: string | null;
  related: LocalizedExperience[];
  relatedCategoryName: (id: string | null) => string | undefined;
  bookingSlot: ReactNode;
  notice?: ReactNode;
}) {
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "experience" }),
    getTranslations({ locale, namespace: "common" }),
  ]);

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

  const listBlock = (title: string, items: string[], tone: "yes" | "no") =>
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
    <div className="container-page pt-6 pb-32 lg:pb-20">
      <Link
        href="/experiences"
        className="tap -ml-2 inline-flex items-center gap-2 rounded-pill px-2 text-sm font-semibold text-mar/80 hover:text-mar"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("breadcrumb")}
      </Link>

      {notice}

      <header className="mt-2 mb-6 max-w-4xl">
        {categoryName ? <p className="text-sm font-semibold tracking-wide text-terracota uppercase">{categoryName}</p> : null}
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
          {listBlock(t("whatToBring"), experience.whatToBring, "yes")}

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

        {bookingSlot}
      </div>

      {related.length > 0 ? (
        <section aria-labelledby="related-title" className="mt-20">
          <h2 id="related-title" className="text-3xl md:text-4xl">
            {t("related")}
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.id}>
                <ExperienceCard experience={item} categoryName={relatedCategoryName(item.categoryId)} locale={locale} />
              </li>
            ))}
          </ul>
          <Link href="/experiences" className="tap mt-6 inline-flex items-center font-semibold text-palmera underline-offset-4 hover:underline">
            {tCommon("seeAll")}
          </Link>
        </section>
      ) : null}
    </div>
  );
}
