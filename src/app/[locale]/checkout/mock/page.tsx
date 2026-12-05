import { CreditCard, FlaskConical } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getPaymentsMode } from "@/lib/env";
import { checkoutUrls } from "@/lib/payments";
import { formatMoney } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatLongDate, formatTime } from "@/lib/time";
import { mockPay } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Página de pago SIMULADO. Solo existe con PAYMENTS_MODE=mock y nunca en producción. */
export default async function MockCheckoutPage({ params, searchParams }: PageProps<"/[locale]/checkout/mock">) {
  if (getPaymentsMode() !== "mock") notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const sessionId = typeof query.session_id === "string" ? query.session_id : "";
  const t = await getTranslations({ locale, namespace: "checkout" });
  const tBook = await getTranslations({ locale, namespace: "book" });

  const { data: booking } = await createAdminClient()
    .from("bookings")
    .select("*")
    .eq("stripe_checkout_session_id", sessionId)
    .maybeSingle();
  if (!booking) notFound();
  const { data: experience } = await createAdminClient()
    .from("experiences")
    .select("title_en,title_es,slug")
    .eq("id", booking.experience_id)
    .single();

  const expired = booking.status !== "pending_payment" || (booking.expires_at && new Date(booking.expires_at) < new Date());

  return (
    <div className="container-page max-w-xl py-14">
      <p className="inline-flex items-center gap-2 rounded-pill bg-arena px-4 py-1.5 text-sm font-semibold text-terracota">
        <FlaskConical aria-hidden="true" className="h-4 w-4" />
        {t("mockBadge")}
      </p>
      <h1 className="mt-4 text-4xl">{t("mockTitle")}</h1>
      <p className="mt-3 text-mar/80">{t("mockBody")}</p>

      <div className="mt-8 rounded-card bg-arena-50 p-6">
        <p className="font-display text-xl font-extrabold">{experience ? (locale === "es" ? experience.title_es : experience.title_en) : ""}</p>
        <p className="mt-1">
          {formatLongDate(booking.date, locale)} · {formatTime(booking.start_time, locale)} · {booking.people}
        </p>
        <p className="mt-4 flex items-center justify-between border-t border-mar/10 pt-4">
          <span className="font-semibold">{tBook("total")}</span>
          <span className="font-display text-3xl font-extrabold">{formatMoney(booking.total_cents, locale)}</span>
        </p>
        <p className="mt-2 text-sm text-mar/70">{booking.customer_email}</p>
      </div>

      {expired ? (
        <div className="mt-8">
          <p role="alert" className="rounded-2xl bg-error-soft p-4 font-semibold text-error">
            {t("mockExpired")}
          </p>
          <Link href={experience ? `/experiences/${experience.slug}` : "/experiences"} className={buttonClasses("primary", "lg", "mt-4")}>
            {tBook("change")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          <form action={mockPay}>
            <input type="hidden" name="sessionId" value={sessionId} />
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className={buttonClasses("primary", "lg", "w-full")}>
              <CreditCard aria-hidden="true" className="h-5 w-5" />
              {t("mockPay")}
            </button>
          </form>
          {/* Igual que en Stripe: "volver" es una navegación normal al cancel_url firmado. */}
          <a href={checkoutUrls(booking, locale, experience?.slug ?? "").cancel} className={buttonClasses("outline", "lg", "w-full")}>
            {t("mockCancel")}
          </a>
        </div>
      )}
    </div>
  );
}
