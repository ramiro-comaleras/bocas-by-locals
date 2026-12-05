"use client";

import { AlertCircle, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { createBooking, type BookingFormState } from "@/app/[locale]/book/[slug]/actions";
import { Link } from "@/i18n/navigation";

type Props = {
  locale: string;
  slug: string;
  date: string;
  time: string;
  people: number;
  totalLabel: string;
};

const inputClass =
  "mt-1.5 block w-full rounded-2xl border border-mar/25 bg-white px-4 py-3 text-base text-mar placeholder:text-mar/45 focus:border-mar aria-[invalid=true]:border-error";

export function BookingForm(props: Props) {
  const t = useTranslations("book");
  const [state, formAction, pending] = useActionState<BookingFormState, FormData>(createBooking, { status: "idle" });
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? state.values : {};

  const fieldError = (name: keyof typeof errors) => {
    const code = errors[name];
    if (!code) return null;
    const key = code === "email" ? "email" : code === "whatsapp" ? "whatsapp" : code === "terms" ? "terms" : "required";
    return (
      <p id={`${name}-error`} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-error">
        <AlertCircle aria-hidden="true" className="h-4 w-4" />
        {t(`errors.${key}`)}
      </p>
    );
  };

  return (
    <form action={formAction} noValidate className="space-y-5">
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="slug" value={props.slug} />
      <input type="hidden" name="date" value={props.date} />
      <input type="hidden" name="time" value={props.time} />
      <input type="hidden" name="people" value={props.people} />

      {state.status === "error" && state.formError ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-[#FDECEA] p-4 text-error">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">{t(`errors.${state.formError}`)}</p>
            {["NO_CAPACITY", "MIN_NOTICE", "NO_SCHEDULE", "BLACKOUT", "TOO_FAR", "INVALID_PEOPLE"].includes(state.formError) ? (
              <Link href={`/experiences/${props.slug}`} className="mt-1 inline-block font-semibold underline underline-offset-4">
                {t("change")}
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <div>
        <label htmlFor="name" className="text-sm font-semibold">
          {t("name")}
        </label>
        <input
          id="name"
          name="name"
          required
          autoComplete="name"
          defaultValue={values.name}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          className={inputClass}
        />
        {fieldError("name")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="text-sm font-semibold">
            {t("email")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            defaultValue={values.email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error email-hint" : "email-hint"}
            className={inputClass}
          />
          <p id="email-hint" className="mt-1 text-xs text-mar/70">
            {t("emailHint")}
          </p>
          {fieldError("email")}
        </div>
        <div>
          <label htmlFor="whatsapp" className="text-sm font-semibold">
            {t("whatsapp")}
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            required
            autoComplete="tel"
            inputMode="tel"
            placeholder="+"
            defaultValue={values.whatsapp}
            aria-invalid={!!errors.whatsapp}
            aria-describedby={errors.whatsapp ? "whatsapp-error whatsapp-hint" : "whatsapp-hint"}
            className={inputClass}
          />
          <p id="whatsapp-hint" className="mt-1 text-xs text-mar/70">
            {t("whatsappHint")}
          </p>
          {fieldError("whatsapp")}
        </div>
      </div>

      <div>
        <label htmlFor="stayingAt" className="text-sm font-semibold">
          {t("stayingAt")}
        </label>
        <input id="stayingAt" name="stayingAt" maxLength={200} defaultValue={values.stayingAt} className={inputClass} />
      </div>

      <div>
        <label htmlFor="notes" className="text-sm font-semibold">
          {t("notes")}
        </label>
        <textarea id="notes" name="notes" rows={3} maxLength={2000} defaultValue={values.notes} className={inputClass} />
      </div>

      {/* Campo trampa contra bots: oculto para personas y lectores de pantalla */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">{t("honeypot")}</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="acceptTerms"
            required
            aria-invalid={!!errors.acceptTerms}
            aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
            className="mt-0.5 h-6 w-6 shrink-0 rounded-md border-mar/40 accent-[#1F7A5C]"
          />
          <span className="text-sm leading-relaxed">
            {t.rich("acceptTerms", {
              terms: (chunks) => (
                <Link href="/terms" target="_blank" className="font-semibold underline underline-offset-2">
                  {chunks}
                </Link>
              ),
              policy: (chunks) => (
                <Link href="/cancellation-policy" target="_blank" className="font-semibold underline underline-offset-2">
                  {chunks}
                </Link>
              ),
            })}
          </span>
        </label>
        {fieldError("acceptTerms")}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-pill bg-coral px-8 text-lg font-semibold text-mar shadow-[0_6px_18px_-8px_rgb(255_138_91/0.9)] transition-colors hover:bg-coral-600 disabled:cursor-wait disabled:opacity-70"
      >
        <Lock aria-hidden="true" className="h-5 w-5" />
        {pending ? t("paying") : t("pay", { amount: props.totalLabel })}
      </button>
      <p className="text-center text-sm text-mar/75">{t("payingNote")}</p>
    </form>
  );
}
