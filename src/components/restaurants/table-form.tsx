"use client";

import { AlertCircle, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import { reserveTable, type TableFormState } from "@/app/[locale]/restaurants/[slug]/actions";
import { MonthCalendar } from "@/components/booking/month-calendar";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { AvailableDay } from "@/lib/availability";
import { formatTime } from "@/lib/time";
import { ErrorText, Honeypot, Stepper, TextField } from "./fields";

type Load = { status: "loading" } | { status: "error" } | { status: "ready"; days: AvailableDay[] };

/** Pedido de mesa en un solo paso: personas, día, hora y datos. Sin pago. */
export function TableForm({ slug, locale, maxParty }: { slug: string; locale: string; maxParty: number }) {
  const t = useTranslations("table");
  const tBook = useTranslations("book");
  const tWidget = useTranslations("widget");
  const [state, action, pending] = useActionState<TableFormState, FormData>(reserveTable, { status: "idle" });
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [people, setPeople] = useState(Math.min(2, maxParty));
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  // Se vuelve a pedir después de un error: puede que el horario se haya ocupado recién.
  useEffect(() => {
    let stale = false;
    fetch(`/api/tables/${slug}`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ days: AvailableDay[] }>;
      })
      .then(({ days }) => !stale && setLoad({ status: "ready", days }))
      .catch(() => !stale && setLoad({ status: "error" }));
    return () => {
      stale = true;
    };
  }, [slug, reload, state]);

  const days = (load.status === "ready" ? load.days : [])
    .map((day) => ({ ...day, slots: day.slots.filter((slot) => slot.maxBookable >= people) }))
    .filter((day) => day.slots.length > 0);
  const slots = days.find((day) => day.date === date)?.slots ?? [];
  const selectedTime = slots.some((slot) => slot.time === time) ? time : null;

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : {};
  const fieldError = (name: string) => {
    const code = errors[name];
    return code ? tBook(`errors.${code === "email" || code === "whatsapp" || code === "terms" ? code : "required"}`) : undefined;
  };
  const step = "text-lg font-sans font-semibold tracking-normal";

  if (load.status === "loading") {
    return <p role="status" className="min-h-96 rounded-2xl bg-arena-50 p-5">{t("loading")}</p>;
  }
  if (load.status === "error") {
    return (
      <div role="alert" className="rounded-2xl bg-arena-50 p-5">
        <p>{t("loadError")}</p>
        <button type="button" onClick={() => setReload((n) => n + 1)} className={buttonClasses("outline", "sm", "mt-3")}>
          {tWidget("retry")}
        </button>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-7">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="people" value={people} />
      <input type="hidden" name="date" value={date ?? ""} />
      <input type="hidden" name="time" value={selectedTime ?? ""} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className={step}>{t("people")}</h3>
        <Stepper value={people} max={maxParty} onChange={setPeople} label={t("people")} decrease={tWidget("decrease")} increase={tWidget("increase")} />
      </div>

      {days.length === 0 ? (
        <p className="rounded-2xl bg-arena-50 p-5">{t("noTables", { count: people })}</p>
      ) : (
        <>
          <div>
            <h3 className={`${step} mb-3`}>{t("date")}</h3>
            <MonthCalendar locale={locale} availableDates={days.map((day) => day.date)} selected={date} onSelect={setDate} />
          </div>
          <div>
            <h3 className={`${step} mb-3`}>{t("time")}</h3>
            {slots.length === 0 ? (
              <p className="text-mar/75">{t("pickDay")}</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    aria-pressed={slot.time === selectedTime}
                    onClick={() => setTime(slot.time)}
                    className={`tap rounded-2xl border px-2 text-sm font-semibold transition-colors ${
                      slot.time === selectedTime ? "border-mar bg-mar text-white" : "border-mar/25 hover:border-mar"
                    }`}
                  >
                    {formatTime(slot.time, locale)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h3 className={step}>{t("yourDetails")}</h3>
            <TextField name="name" label={tBook("name")} autoComplete="name" defaultValue={values.name} error={fieldError("name")} />
            <TextField name="email" type="email" inputMode="email" autoComplete="email" label={tBook("email")} hint={tBook("emailHint")} defaultValue={values.email} error={fieldError("email")} />
            <TextField name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" label={tBook("whatsapp")} hint={tBook("whatsappHint")} defaultValue={values.whatsapp} error={fieldError("whatsapp")} />
            <TextField name="notes" rows={2} maxLength={1000} label={t("notes")} hint={t("notesHint")} defaultValue={values.notes} />
            <Honeypot label={tBook("honeypot")} />
            <div>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  aria-invalid={!!errors.acceptTerms}
                  aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
                  className="mt-0.5 h-6 w-6 shrink-0 accent-palmera"
                />
                <span className="text-sm leading-relaxed">
                  {t.rich("acceptTerms", {
                    terms: (chunks) => (
                      <Link href="/terms" target="_blank" className="font-semibold underline underline-offset-2">
                        {chunks}
                      </Link>
                    ),
                  })}
                </span>
              </label>
              {errors.acceptTerms ? <ErrorText id="acceptTerms-error">{fieldError("acceptTerms")}</ErrorText> : null}
            </div>
          </div>

          {state.status === "error" && state.formError ? (
            <p role="alert" className="flex items-start gap-3 rounded-2xl bg-error-soft p-4 font-semibold text-error">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
              {t(`errors.${state.formError}`)}
            </p>
          ) : null}

          <div>
            <button type="submit" disabled={pending} className={buttonClasses("primary", "lg", "w-full")}>
              {pending ? t("submitting") : t("submit")}
            </button>
            <p className="mt-3 flex items-start gap-2 text-sm text-mar/80">
              <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-palmera" />
              {t("note")}
            </p>
          </div>
        </>
      )}
    </form>
  );
}
