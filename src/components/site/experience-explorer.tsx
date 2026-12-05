"use client";

import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { IslandIllustration } from "@/components/illustrations/island";
import { usePathname, useRouter } from "@/i18n/navigation";

export type ExplorerItem = {
  id: string;
  categorySlug: string | null;
  durationMinutes: number;
  priceCents: number;
  order: number;
};

type Props = {
  items: ExplorerItem[];
  cards: Record<string, ReactNode>;
  categories: { slug: string; name: string }[];
};

const DURATIONS = {
  short: (m: number) => m <= 120,
  half: (m: number) => m > 120 && m <= 240,
  long: (m: number) => m > 240,
} as const;

const PRICES = {
  under50: (c: number) => c < 5000,
  "50to100": (c: number) => c >= 5000 && c <= 10000,
  "100to200": (c: number) => c > 10000 && c <= 20000,
  over200: (c: number) => c > 20000,
} as const;

const SORTS = ["recommended", "price-asc", "price-desc", "duration"] as const;

export function ExperienceExplorer({ items, cards, categories }: Props) {
  const t = useTranslations("experiences");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const category = searchParams.get("category") ?? "";
  const duration = (searchParams.get("duration") ?? "") as keyof typeof DURATIONS | "";
  const price = (searchParams.get("price") ?? "") as keyof typeof PRICES | "";
  const sortParam = searchParams.get("sort") ?? "recommended";
  const sort = (SORTS as readonly string[]).includes(sortParam) ? sortParam : "recommended";

  const visible = useMemo(() => {
    const filtered = items.filter(
      (item) =>
        (!category || item.categorySlug === category) &&
        (!duration || !(duration in DURATIONS) || DURATIONS[duration](item.durationMinutes)) &&
        (!price || !(price in PRICES) || PRICES[price](item.priceCents)),
    );
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.priceCents - b.priceCents);
    else if (sort === "price-desc") sorted.sort((a, b) => b.priceCents - a.priceCents);
    else if (sort === "duration") sorted.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else sorted.sort((a, b) => a.order - b.order);
    return sorted;
  }, [items, category, duration, price, sort]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace({ pathname, query: Object.fromEntries(next.entries()) }, { scroll: false });
  }

  const hasFilters = !!(category || duration || price);
  const usedCategories = new Set(items.map((i) => i.categorySlug));
  const selectClass =
    "tap w-full appearance-none rounded-2xl border border-mar/20 bg-white py-2.5 pr-10 pl-4 text-[0.95rem] font-medium text-mar";

  return (
    <div>
      <section aria-label={t("filters")} className="rounded-card bg-arena-50 p-4 md:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
          {t("filters")}
        </div>
        <div role="group" aria-label={t("category")} className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin] md:flex-wrap">
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => update("category", "")}
            className={`tap shrink-0 rounded-pill px-4 text-sm font-semibold transition-colors ${
              !category ? "bg-mar text-white" : "bg-white text-mar ring-1 ring-mar/15 hover:ring-mar/40"
            }`}
          >
            {t("all")}
          </button>
          {categories
            .filter((c) => usedCategories.has(c.slug) || c.slug === category)
            .map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={category === c.slug}
                onClick={() => update("category", category === c.slug ? "" : c.slug)}
                className={`tap shrink-0 rounded-pill px-4 text-sm font-semibold transition-colors ${
                  category === c.slug ? "bg-mar text-white" : "bg-white text-mar ring-1 ring-mar/15 hover:ring-mar/40"
                }`}
              >
                {c.name}
              </button>
            ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold tracking-wide text-terracota uppercase">{t("duration")}</span>
            <span className="relative block">
              <select className={selectClass} value={duration} onChange={(e) => update("duration", e.target.value)}>
              <option value="">{t("durationAny")}</option>
              <option value="short">{t("durationShort")}</option>
              <option value="half">{t("durationHalf")}</option>
              <option value="long">{t("durationLong")}</option>
            </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2" />
              </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold tracking-wide text-terracota uppercase">{t("price")}</span>
            <span className="relative block">
              <select className={selectClass} value={price} onChange={(e) => update("price", e.target.value)}>
              <option value="">{t("priceAny")}</option>
              <option value="under50">{t("priceUnder50")}</option>
              <option value="50to100">{t("price50to100")}</option>
              <option value="100to200">{t("price100to200")}</option>
              <option value="over200">{t("priceOver200")}</option>
            </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2" />
              </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold tracking-wide text-terracota uppercase">{t("sort")}</span>
            <span className="relative block">
              <select className={selectClass} value={sort} onChange={(e) => update("sort", e.target.value === "recommended" ? "" : e.target.value)}>
              <option value="recommended">{t("sortRecommended")}</option>
              <option value="price-asc">{t("sortPriceAsc")}</option>
              <option value="price-desc">{t("sortPriceDesc")}</option>
              <option value="duration">{t("sortDuration")}</option>
            </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2" />
              </span>
          </label>
        </div>
      </section>

      <div className="mt-6 flex min-h-[44px] items-center justify-between gap-4">
        <p aria-live="polite" className="font-semibold">
          {t("results", { count: visible.length })}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => router.replace({ pathname, query: sort !== "recommended" ? { sort } : {} }, { scroll: false })}
            className="tap inline-flex items-center gap-1.5 rounded-pill px-3 text-sm font-semibold text-palmera hover:bg-arena-50"
          >
            <X aria-hidden="true" className="h-4 w-4" />
            {t("clear")}
          </button>
        ) : null}
      </div>

      {visible.length > 0 ? (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id}>{cards[item.id]}</li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-card bg-arena-50 px-6 py-14 text-center">
          <IslandIllustration className="h-32 w-auto" />
          <p className="mt-4 text-lg">{items.length === 0 ? t("emptyAll") : t("empty")}</p>
        </div>
      )}
    </div>
  );
}
