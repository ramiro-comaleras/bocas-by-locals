"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { capitalizeFirst, formatLongDate } from "@/lib/time";

const pad = (n: number) => String(n).padStart(2, "0");

function monthMatrix(month: string, weekStartsOn: 0 | 1) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (first.getUTCDay() - weekStartsOn + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(`${month}-${pad(d)}`);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

/** Calendario mensual: solo se pueden tocar los días con lugar. Lo usan los tours y las mesas. */
export function MonthCalendar({
  locale,
  availableDates,
  selected,
  onSelect,
}: {
  locale: string;
  availableDates: string[];
  selected: string | null;
  onSelect: (date: string) => void;
}) {
  const t = useTranslations("widget");
  const available = useMemo(() => new Set(availableDates), [availableDates]);
  const [monthInput, setMonthInput] = useState<string | null>(null);
  const firstMonth = availableDates[0]?.slice(0, 7);
  const lastMonth = availableDates.at(-1)?.slice(0, 7);
  const month = monthInput ?? firstMonth ?? null;
  const weekStartsOn = locale === "es" ? 1 : 0;
  const weekdayNames = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", { weekday: "narrow", timeZone: "UTC" });
    // 2026-11-01 fue domingo
    return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(Date.UTC(2026, 10, 1 + ((i + weekStartsOn) % 7)))));
  }, [locale, weekStartsOn]);
  const monthLabel = month
    ? capitalizeFirst(new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${month}-15T12:00:00Z`),
      ))
    : "";


  return (
    <div className="rounded-2xl border border-mar/10 p-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => month && setMonthInput(shiftMonth(month, -1))}
          disabled={!month || !firstMonth || month <= firstMonth}
          className="tap inline-flex items-center justify-center rounded-full hover:bg-arena-50 disabled:opacity-30"
          aria-label={t("prevMonth")}
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </button>
        <p className="font-semibold" aria-live="polite">
          {monthLabel}
        </p>
        <button
          type="button"
          onClick={() => month && setMonthInput(shiftMonth(month, 1))}
          disabled={!month || !lastMonth || month >= lastMonth}
          className="tap inline-flex items-center justify-center rounded-full hover:bg-arena-50 disabled:opacity-30"
          aria-label={t("nextMonth")}
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs font-semibold text-mar/75" aria-hidden="true">
        {weekdayNames.map((name, i) => (
          <span key={i} className="py-1">
            {name}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {month
          ? monthMatrix(month, weekStartsOn).map((cell, i) => {
              if (!cell) return <span key={`e${i}`} />;
              const isAvailable = available.has(cell);
              const isSelected = cell === selected;
              return (
                <button
                  key={cell}
                  type="button"
                  disabled={!isAvailable}
                  aria-pressed={isSelected}
                  aria-label={`${formatLongDate(cell, locale)}${isAvailable ? `, ${t("available")}` : ""}`}
                  onClick={() => onSelect(cell)}
                  className={`aspect-square min-h-[40px] rounded-xl text-sm font-semibold transition-colors ${
                    isSelected
                      ? "bg-mar text-white"
                      : isAvailable
                        ? "bg-laguna/60 text-mar hover:bg-turquesa"
                        : "text-mar/40"
                  }`}
                >
                  {Number(cell.slice(8))}
                </button>
              );
            })
          : null}
      </div>
    </div>
  );
}
