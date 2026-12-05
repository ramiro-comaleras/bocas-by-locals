"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Clock, Minus, Plus, ShieldCheck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { AvailableDay } from "@/lib/availability";
import { calculateTotal, formatMoney, type PricingMode } from "@/lib/pricing";
import { capitalizeFirst, formatLongDate, formatTime } from "@/lib/time";

type Props = {
  slug: string;
  locale: string;
  pricingMode: PricingMode;
  priceCents: number;
  minPeople: number;
  maxPeople: number;
  minNoticeHours: number;
};

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; days: AvailableDay[] };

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

export function BookingWidget(props: Props) {
  const t = useTranslations("widget");
  const tCommon = useTranslations("common");
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [peopleInput, setPeople] = useState(props.minPeople);
  const [month, setMonth] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/availability/${props.slug}`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ days: AvailableDay[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        setState({ status: "ready", days: data.days });
        setMonth((current) => current ?? data.days[0]?.date.slice(0, 7) ?? null);
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [props.slug, reloadKey]);

  const retry = () => {
    setState({ status: "loading" });
    setReloadKey((k) => k + 1);
  };

  const days = useMemo(() => (state.status === "ready" ? state.days : []), [state]);
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const selectedDay = date ? byDate.get(date) : undefined;
  const selectedSlot = selectedDay?.slots.find((s) => s.time === time);
  const maxForSlot = selectedSlot ? selectedSlot.maxBookable : props.maxPeople;

  // La cantidad elegida se ajusta al rango permitido por la salida seleccionada.
  const people = Math.min(Math.max(peopleInput, props.minPeople), Math.max(props.minPeople, maxForSlot));

  const { totalCents } = calculateTotal({ pricingMode: props.pricingMode, priceCents: props.priceCents, people });
  const ready = !!(date && time && selectedSlot);
  const firstMonth = days[0]?.date.slice(0, 7);
  const lastMonth = days.at(-1)?.date.slice(0, 7);
  const weekStartsOn = props.locale === "es" ? 1 : 0;
  const weekdayNames = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(props.locale === "es" ? "es-PA" : "en-US", { weekday: "narrow", timeZone: "UTC" });
    // 2026-11-01 fue domingo
    return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(Date.UTC(2026, 10, 1 + ((i + weekStartsOn) % 7)))));
  }, [props.locale, weekStartsOn]);
  const monthLabel = month
    ? capitalizeFirst(new Intl.DateTimeFormat(props.locale === "es" ? "es-PA" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${month}-15T12:00:00Z`),
      ))
    : "";

  const priceLabel = (
    <p className="leading-tight">
      <span className="text-sm text-mar/70">{tCommon("from")} </span>
      <span className="font-display text-2xl font-extrabold">{formatMoney(props.priceCents, props.locale)}</span>
      <span className="text-sm text-mar/70"> {props.pricingMode === "per_group" ? tCommon("perGroup") : tCommon("perPerson")}</span>
    </p>
  );

  const selector = (
    <div className="space-y-5">
      {state.status === "loading" ? (
        <p className="rounded-2xl bg-arena-50 p-4 text-sm" role="status">
          {t("loading")}
        </p>
      ) : state.status === "error" ? (
        <div className="rounded-2xl bg-arena-50 p-4 text-sm" role="alert">
          <p>{t("error")}</p>
          <button type="button" onClick={retry} className={buttonClasses("outline", "sm", "mt-3")}>
            {t("retry")}
          </button>
        </div>
      ) : days.length === 0 ? (
        <p className="rounded-2xl bg-arena-50 p-4 text-sm">{t("noAvailability")}</p>
      ) : (
        <>
          <fieldset>
            <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <CalendarDays aria-hidden="true" className="h-4 w-4 text-palmera" />
              {t("selectDate")}
            </legend>
            <div className="rounded-2xl border border-mar/10 p-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => month && setMonth(shiftMonth(month, -1))}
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
                  onClick={() => month && setMonth(shiftMonth(month, 1))}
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
                      const available = byDate.has(cell);
                      const selected = cell === date;
                      return (
                        <button
                          key={cell}
                          type="button"
                          disabled={!available}
                          aria-pressed={selected}
                          aria-label={`${formatLongDate(cell, props.locale)}${available ? `, ${t("available")}` : ""}`}
                          onClick={() => {
                            setDate(cell);
                            const day = byDate.get(cell);
                            setTime(day && day.slots.length === 1 ? day.slots[0].time : null);
                          }}
                          className={`aspect-square min-h-[40px] rounded-xl text-sm font-semibold transition-colors ${
                            selected
                              ? "bg-mar text-white"
                              : available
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
            <p className="mt-2 text-xs text-mar/70">{t("minNotice", { hours: props.minNoticeHours })}</p>
          </fieldset>

          {selectedDay ? (
            <fieldset>
              <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Clock aria-hidden="true" className="h-4 w-4 text-palmera" />
                {t("selectTime")}
              </legend>
              <div className="flex flex-wrap gap-2">
                {selectedDay.slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    aria-pressed={time === slot.time}
                    onClick={() => setTime(slot.time)}
                    className={`tap flex flex-col items-start rounded-2xl border px-4 py-2 text-left transition-colors ${
                      time === slot.time ? "border-mar bg-mar text-white" : "border-mar/20 hover:border-mar"
                    }`}
                  >
                    <span className="font-semibold">{formatTime(slot.time, props.locale)}</span>
                    <span className={`text-xs ${time === slot.time ? "text-white/85" : "text-mar/70"}`}>
                      {t("spotsLeft", { count: slot.remaining })}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div>
            <p id={`people-${props.slug}`} className="mb-2 text-sm font-semibold">
              {t("people")}
            </p>
            <div className="flex items-center gap-3" role="group" aria-labelledby={`people-${props.slug}`}>
              <button
                type="button"
                onClick={() => setPeople(Math.max(props.minPeople, people - 1))}
                disabled={people <= props.minPeople}
                className="tap inline-flex items-center justify-center rounded-full border border-mar/20 hover:border-mar disabled:opacity-30"
                aria-label={t("decrease")}
              >
                <Minus aria-hidden="true" className="h-5 w-5" />
              </button>
              <output aria-live="polite" className="min-w-16 text-center font-display text-2xl font-extrabold">
                {people}
              </output>
              <button
                type="button"
                onClick={() => setPeople(Math.min(maxForSlot, people + 1))}
                disabled={people >= maxForSlot}
                className="tap inline-flex items-center justify-center rounded-full border border-mar/20 hover:border-mar disabled:opacity-30"
                aria-label={t("increase")}
              >
                <Plus aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-mar/10 pt-4">
            <span className="font-semibold">{t("total")}</span>
            <span className="font-display text-2xl font-extrabold" aria-live="polite">
              {formatMoney(totalCents, props.locale)}
            </span>
          </div>

          {ready ? (
            <Link
              href={{ pathname: `/book/${props.slug}`, query: { date: date!, time: time!, people: String(people) } }}
              className={buttonClasses("primary", "lg", "w-full")}
            >
              {t("continue")}
            </Link>
          ) : (
            <div>
              <button type="button" disabled className={buttonClasses("primary", "lg", "w-full")} aria-describedby={`hint-${props.slug}`}>
                {t("continue")}
              </button>
              <p id={`hint-${props.slug}`} className="mt-2 text-center text-xs text-mar/70">
                {t("selectFirst")}
              </p>
            </div>
          )}
          <p className="flex items-start gap-2 text-sm text-mar/80">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-palmera" />
            {t("confirmNote")}
          </p>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Escritorio: tarjeta fija al costado */}
      <div className="hidden lg:block">
        <div className="sticky top-24 rounded-card bg-white p-6 shadow-float ring-1 ring-mar/5">
          {priceLabel}
          <h2 className="mt-4 mb-4 text-xl">{t("title")}</h2>
          {!sheetOpen ? selector : null}
        </div>
      </div>

      {/* Celular: barra inferior + hoja con el mismo selector */}
      <Dialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mar/10 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_-12px_rgb(11_60_73/0.35)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            {priceLabel}
            <Dialog.Trigger className={buttonClasses("primary", "md")}>{t("checkAvailability")}</Dialog.Trigger>
          </div>
        </div>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-mar-900/50 lg:hidden" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-8 focus:outline-none lg:hidden">
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="font-display text-xl font-extrabold">{t("title")}</Dialog.Title>
              <Dialog.Close className="tap inline-flex items-center justify-center rounded-full hover:bg-arena-50" aria-label={tCommon("close")}>
                <X aria-hidden="true" className="h-6 w-6" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">{t("selectDate")}</Dialog.Description>
            {sheetOpen ? selector : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
