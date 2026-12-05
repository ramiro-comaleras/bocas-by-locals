import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { MediaImage } from "@/components/ui/media-image";
import { Wave } from "@/components/ui/wave";
import { Link } from "@/i18n/navigation";
import type { LocalizedHero } from "@/lib/content/site-settings";
import { HeroVideo } from "./hero-video";

export function Hero({ hero, playLabel, pauseLabel }: { hero: LocalizedHero; playLabel: string; pauseLabel: string }) {
  const external = /^https?:\/\//.test(hero.ctaHref);
  return (
    <section className="on-dark relative isolate flex min-h-[92svh] items-end overflow-hidden bg-mar text-white md:min-h-[100svh]">
      <div className="absolute inset-0 -z-10">
        {hero.mediaType === "video" && hero.mediaUrl ? (
          <HeroVideo
            src={hero.mediaUrl}
            poster={hero.videoPosterUrl || undefined}
            label={hero.mediaAlt}
            playLabel={playLabel}
            pauseLabel={pauseLabel}
          />
        ) : hero.mediaUrl ? (
          <MediaImage
            src={hero.mediaUrl}
            alt={hero.mediaAlt}
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            quality={75}
            className="object-cover"
          />
        ) : null}
        {/* Degradado para que el texto blanco tenga contraste sobre cualquier foto */}
        <div className="absolute inset-0 bg-gradient-to-t from-mar-900/90 via-mar-900/45 to-mar-900/20" />
      </div>

      <div className="container-page pt-32 pb-24 md:pb-32">
        <div className="max-w-3xl animate-rise">
          <h1 className="text-[2.6rem] leading-[1.02] font-extrabold sm:text-6xl md:text-7xl">{hero.title}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/90 md:text-xl">{hero.subtitle}</p>
          <div className="mt-8">
            {external ? (
              <a href={hero.ctaHref} className={buttonClasses("primary", "lg")}>
                {hero.ctaLabel}
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </a>
            ) : (
              <Link href={hero.ctaHref} className={buttonClasses("primary", "lg")}>
                {hero.ctaLabel}
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </Link>
            )}
          </div>
        </div>
      </div>
      <Wave className="absolute inset-x-0 bottom-0 text-white" />
    </section>
  );
}
