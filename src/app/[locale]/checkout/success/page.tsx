import { CheckCircle2, Clock3, SearchX } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WhatsAppTopic } from "@/components/site/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { markBookingPaid } from "@/lib/bookings/service";
import { retrieveCheckoutPayment } from "@/lib/payments";
import { formatMoney } from "@/lib/pricing";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { formatLongDate, formatTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout/success">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("successTitle"), robots: { index: false, follow: false } };
}

async function findBooking(sessionId: string) {
  if (!isSupabaseConfigured() || !/^(cs_|mock_cs_)[A-Za-z0-9_]{6,200}$/.test(sessionId)) return null;
  const supabase = createAdminClient();
  const { data } = await supabase.from("bookings").select("*").eq("stripe_checkout_session_id", sessionId).maybeSingle();
  return data;
}

export default async function CheckoutSuccessPage({ params, searchParams }: PageProps<"/[locale]/checkout/success">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const sessionId = typeof query.session_id === "string" ? query.session_id : "";
  const t = await getTranslations({ locale, namespace: "checkout" });
  const tBook = await getTranslations({ locale, namespace: "book" });

  let booking = await findBooking(sessionId);

  // Si el webhook todavía no llegó, consultamos a Stripe y procesamos por el mismo camino (idempotente).
  if (booking?.status === "pending_payment" && !sessionId.startsWith("mock_")) {
    try {
      const payment = await retrieveCheckoutPayment(sessionId);
      if (payment.paid) {
        await markBookingPaid({ bookingId: booking.id, sessionId, paymentIntentId: payment.paymentIntentId, actor: "stripe" });
        booking = await findBooking(sessionId);
      }
    } catch (error) {
      console.error("[checkout-success]", error);
    }
  }

  if (!booking) {
    return (
      <div className="container-page max-w-2xl py-20 text-center">
        <SearchX aria-hidden="true" className="mx-auto h-14 w-14 text-terracota" />
        <h1 className="mt-4 text-3xl md:text-4xl">{t("notFoundTitle")}</h1>
        <p className="mt-3 text-lg text-mar/80">{t("notFoundBody")}</p>
        <Link href="/" className={buttonClasses("primary", "lg", "mt-8")}>
          {t("backHome")}
        </Link>
      </div>
    );
  }

  const { data: experience } = await createAdminClient()
    .from("experiences")
    .select("title_en,title_es,slug")
    .eq("id", booking.experience_id)
    .single();
  const title = experience ? (locale === "es" ? experience.title_es : experience.title_en) : "";
  const processing = booking.status === "pending_payment";

  return (
    <div className="container-page max-w-3xl py-14 md:py-20">
      <WhatsAppTopic topic={{ kind: "booking", code: booking.code }} />
      <div className="text-center">
        {processing ? (
          <Clock3 aria-hidden="true" className="mx-auto h-16 w-16 text-turquesa" />
        ) : (
          <CheckCircle2 aria-hidden="true" className="mx-auto h-16 w-16 text-palmera" />
        )}
        <h1 className="mt-4 text-4xl md:text-5xl">{processing ? t("processingTitle") : t("successTitle")}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-mar/85" role="status">
          {processing ? t("processingBody") : t("successBody")}
        </p>
      </div>

      <section className="mt-10 rounded-card bg-arena-50 p-6 md:p-8">
        <p className="text-sm font-semibold tracking-wide text-terracota uppercase">{t("code")}</p>
        <p className="font-display text-4xl font-extrabold tracking-wider" data-testid="booking-code">
          {booking.code}
        </p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-mar/70">{tBook("summary")}</dt>
            <dd className="font-semibold">{title}</dd>
          </div>
          <div>
            <dt className="text-sm text-mar/70">{tBook("date")}</dt>
            <dd className="font-semibold">
              {formatLongDate(booking.date, locale)} · {formatTime(booking.start_time, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-mar/70">{tBook("people")}</dt>
            <dd className="font-semibold">{booking.people}</dd>
          </div>
          <div>
            <dt className="text-sm text-mar/70">{tBook("total")}</dt>
            <dd className="font-semibold">{formatMoney(booking.total_cents, locale)}</dd>
          </div>
        </dl>
        <p className="mt-6 text-mar/80">{t("sentTo", { email: booking.customer_email })}</p>
      </section>

      {!processing ? (
        <section className="mt-8">
          <h2 className="text-2xl">{t("whatsNext")}</h2>
          <ol className="mt-4 space-y-3">
            {[t("next1"), t("next2"), t("next3")].map((step, index) => (
              <li key={step} className="flex items-start gap-4">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-laguna font-display font-extrabold">
                  {index + 1}
                </span>
                <span className="pt-1">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-mar/80">{t("help")}</p>
        </section>
      ) : null}

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/" className={buttonClasses("outline", "md")}>
          {t("backHome")}
        </Link>
      </div>
    </div>
  );
}
