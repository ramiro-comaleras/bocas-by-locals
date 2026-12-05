"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";

function SwitcherLink({ tone }: { tone: "light" | "dark" }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const other = locale === "en" ? "es" : "en";
  const query = Object.fromEntries(searchParams.entries());

  return (
    <Link
      href={{ pathname, query }}
      locale={other}
      hrefLang={other}
      lang={other}
      className={`tap inline-flex items-center justify-center gap-1 rounded-pill px-3 text-sm font-semibold uppercase tracking-wide transition-colors ${
        tone === "light" ? "text-white hover:bg-white/15" : "text-mar hover:bg-arena-50"
      }`}
    >
      <span aria-hidden="true" className="opacity-75">
        {locale}
      </span>
      <span aria-hidden="true" className="opacity-75">
        /
      </span>
      {/* El nombre accesible empieza con el texto visible ("ES"), así funciona también con control por voz */}
      <span>{other}</span>
      <span className="sr-only">, {t("switchTo")}</span>
    </Link>
  );
}

export function LanguageSwitcher({ tone = "dark" }: { tone?: "light" | "dark" }) {
  return (
    <Suspense fallback={<span className="tap inline-block w-[72px]" />}>
      <SwitcherLink tone={tone} />
    </Suspense>
  );
}
