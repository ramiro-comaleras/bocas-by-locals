import { Clock, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { MediaImage } from "@/components/ui/media-image";
import { Link } from "@/i18n/navigation";
import { formatDuration, type LocalizedExperience } from "@/lib/content/experiences";
import { formatMoney } from "@/lib/pricing";

export async function ExperienceCard({
  experience,
  categoryName,
  locale,
  priority = false,
  headingLevel = "h3",
}: {
  experience: LocalizedExperience;
  categoryName?: string;
  locale: string;
  priority?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const t = await getTranslations({ locale, namespace: "common" });
  const Heading = headingLevel;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card bg-white shadow-card ring-1 ring-mar/5 transition-shadow duration-300 hover:shadow-float">
      <div className="relative aspect-[4/3] overflow-hidden bg-laguna">
        {experience.cover ? (
          <MediaImage
            src={experience.cover.url}
            alt={experience.cover.alt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 ease-(--ease-soft) group-hover:scale-[1.04]"
          />
        ) : null}
        {categoryName ? (
          <span className="absolute top-3 left-3 rounded-pill bg-white/95 px-3 py-1 text-xs font-semibold text-mar shadow-sm">
            {categoryName}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Heading className="text-lg leading-snug md:text-xl">
          <Link
            href={`/experiences/${experience.slug}`}
            className="rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {experience.title}
          </Link>
        </Heading>
        {experience.summary ? <p className="mt-2 line-clamp-2 text-sm text-mar/75">{experience.summary}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mar/75">
            <li className="inline-flex items-center gap-1.5">
              <Clock aria-hidden="true" className="h-4 w-4 text-palmera" />
              {formatDuration(experience.durationMinutes, locale)}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Users aria-hidden="true" className="h-4 w-4 text-palmera" />
              <span aria-hidden="true">
                {experience.minPeople === experience.maxPeople
                  ? experience.maxPeople
                  : `${experience.minPeople}–${experience.maxPeople}`}
              </span>
              <span className="sr-only">{t("people", { count: experience.maxPeople })}</span>
            </li>
          </ul>
          <p className="text-right leading-tight">
            <span className="block text-xs text-mar/70">{t("from")}</span>
            <span className="font-display text-xl font-extrabold">{formatMoney(experience.priceCents, locale)}</span>
            <span className="block text-xs text-mar/70">
              {experience.pricingMode === "per_group" ? t("perGroup") : t("perPerson")}
            </span>
          </p>
        </div>
      </div>
    </article>
  );
}
