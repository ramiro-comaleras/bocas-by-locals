"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { signUpRestaurant, type JoinState } from "@/app/[locale]/restaurants/join/actions";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { HoursRule } from "@/lib/restaurants/hours";
import { ErrorText, Honeypot, TextField } from "./fields";
import { HoursEditor } from "./hours-editor";

export function JoinForm({ locale }: { locale: string }) {
  const t = useTranslations("join");
  const tBook = useTranslations("book");
  const [state, action, pending] = useActionState<JoinState, FormData>(signUpRestaurant, { status: "idle" });
  const [hours, setHours] = useState<HoursRule[]>([{ weekdays: [], from: "", to: "" }]);

  if (state.status === "done") {
    return (
      <div role="status" className="rounded-card bg-arena-50 p-8 md:p-10">
        <CheckCircle2 aria-hidden="true" className="h-12 w-12 text-palmera" />
        <h2 className="mt-4 text-3xl">{t("doneTitle")}</h2>
        <p className="mt-3 text-lg text-mar/85">{t("doneBody")}</p>
        <Link href="/" className={buttonClasses("dark", "md", "mt-6")}>
          {t("doneCta")}
        </Link>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : {};
  const field = (name: string) => ({
    name,
    defaultValue: values[name],
    error: errors[name] ? t(`errors.${errors[name]}` as "errors.required") : undefined,
  });
  const section = "space-y-5 border-t border-mar/15 pt-8 lg:first-of-type:border-0 lg:first-of-type:pt-0";

  return (
    <form action={action} noValidate className="space-y-10">
      <input type="hidden" name="locale" value={locale} />
      <section className={section}>
        <h2 className="text-2xl md:text-3xl">{t("place")}</h2>
        <TextField {...field("name")} label={t("name")} maxLength={160} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...field("cuisine")} label={t("cuisine")} hint={t("cuisineHint")} maxLength={80} />
          <TextField {...field("zone")} label={t("zone")} hint={t("zoneHint")} maxLength={80} />
        </div>
        <TextField {...field("address")} label={t("address")} maxLength={300} />
        <TextField {...field("description")} label={t("description")} hint={t("descriptionHint")} rows={4} maxLength={3000} />
        <TextField {...field("instagram")} label={t("instagram")} placeholder="@" />
      </section>

      <section className={section}>
        <h2 className="text-2xl md:text-3xl">{t("bookings")}</h2>
        <div>
          <h3 className="font-sans text-base font-semibold tracking-normal">{t("hours")}</h3>
          <p className="mt-1 mb-4 text-sm text-mar/75">{t("hoursHint")}</p>
          <HoursEditor
            value={hours}
            onChange={setHours}
            locale={locale}
            labels={{ from: t("from"), to: t("to"), addShift: t("addShift"), removeShift: t("removeShift"), shift: (n) => t("shift", { n }) }}
          />
          {field("hours").error ? <ErrorText>{field("hours").error}</ErrorText> : null}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...field("seats_per_slot")} type="number" inputMode="numeric" min={1} label={t("seats")} hint={t("seatsHint")} />
          <TextField {...field("max_party")} type="number" inputMode="numeric" min={1} label={t("maxParty")} hint={t("maxPartyHint")} />
        </div>
      </section>

      <section className={section}>
        <div>
          <h2 className="text-2xl md:text-3xl">{t("contact")}</h2>
          <p className="mt-1 text-mar/75">{t("contactHint")}</p>
        </div>
        <TextField {...field("contact_name")} label={t("contactName")} autoComplete="name" />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...field("email")} type="email" inputMode="email" autoComplete="email" label={t("email")} hint={t("emailHint")} />
          <TextField {...field("whatsapp")} type="tel" inputMode="tel" autoComplete="tel" label={tBook("whatsapp")} hint={tBook("whatsappHint")} />
        </div>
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
          {errors.acceptTerms ? <ErrorText id="acceptTerms-error">{t("errors.terms")}</ErrorText> : null}
        </div>
      </section>

      <div>
        {state.status === "error" ? (
          <p role="alert" className="mb-4 flex items-start gap-3 rounded-2xl bg-error-soft p-4 font-semibold text-error">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            {state.formError ? t(`errors.${state.formError}`) : t("formError")}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className={buttonClasses("primary", "lg", "w-full sm:w-auto")}>
          {pending ? t("submitting") : t("submit")}
        </button>
      </div>
    </form>
  );
}
