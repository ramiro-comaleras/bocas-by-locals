import { useTranslations } from "next-intl";
import { IslandIllustration } from "@/components/illustrations/island";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <section className="bg-arena-50">
      <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
        <IslandIllustration className="h-44 w-auto md:h-56" />
        <p className="mt-6 font-display text-6xl font-extrabold text-turquesa md:text-7xl" aria-hidden="true">
          404
        </p>
        <h1 className="mt-2 max-w-xl text-3xl md:text-4xl">{t("title")}</h1>
        <p className="mt-4 max-w-md text-lg text-mar/80">{t("body")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClasses("primary", "lg")}>
            {t("cta")}
          </Link>
          <Link href="/experiences" className={buttonClasses("outline", "lg")}>
            {t("secondary")}
          </Link>
        </div>
      </div>
    </section>
  );
}
