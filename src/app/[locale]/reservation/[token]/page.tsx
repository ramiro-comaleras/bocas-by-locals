import { CheckCircle2, Hourglass, XCircle } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConfirmSubmit } from "@/components/admin/buttons";
import { WhatsAppTopic } from "@/components/site/whatsapp";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { bookingTokenSecret } from "@/lib/env";
import { loadReservation } from "@/lib/restaurants/context";
import { isReservationStatus } from "@/lib/restaurants/status";
import { verifyReservationToken } from "@/lib/restaurants/token";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { formatLongDate, formatTime } from "@/lib/time";
import { guestCancel } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/reservation/[token]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "reservation" });
  return { title: t("metaTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

/** Estado de la reserva del viajero. Se llega al pedir la mesa y desde los emails. */
export default async function ReservationPage({ params }: PageProps<"/[locale]/reservation/[token]">) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "reservation" });
  const verified = isSupabaseConfigured() ? verifyReservationToken(token, "guest", bookingTokenSecret()) : null;
  const ctx = verified?.ok ? await loadReservation(verified.id) : null;
  const status = ctx?.reservation.status;

  if (!ctx || !isReservationStatus(status)) {
    return (
      <div className="container-page max-w-2xl py-16">
        <h1 className="text-4xl">{t("invalidTitle")}</h1>
        <p className="mt-3 text-lg text-mar/85">{t("invalidBody")}</p>
        <Link href="/restaurants" className={buttonClasses("dark", "md", "mt-6")}>
          {t("browse")}
        </Link>
      </div>
    );
  }

  const { reservation, restaurant } = ctx;
  const active = status === "pending" || status === "confirmed";
  const Icon = status === "pending" ? Hourglass : status === "confirmed" || status === "completed" ? CheckCircle2 : XCircle;
  const rows = [
    [t("when"), `${formatLongDate(reservation.date, locale)}, ${formatTime(reservation.time, locale)}`],
    [t("people"), String(reservation.people)],
    [t("name"), reservation.customer_name],
    [t("code"), reservation.code],
  ];

  return (
    <div className="container-page max-w-2xl py-12 md:py-20">
      <WhatsAppTopic topic={{ kind: "booking", code: reservation.code }} />
      <Icon aria-hidden="true" className={`h-14 w-14 ${status === "declined" || status === "cancelled" ? "text-terracota" : "text-palmera"}`} />
      <h1 className="mt-4 text-4xl md:text-6xl">{t(`status.${status}.title`)}</h1>
      <p className="mt-3 text-lg text-mar/85">{t(`status.${status}.body`, { email: reservation.customer_email })}</p>

      <section className="mt-8 rounded-card bg-arena-50 p-6 md:p-8">
        <h2 className="text-2xl">{restaurant.name}</h2>
        <p className="mt-1 text-mar/80">{restaurant.address}</p>
        <dl className="mt-5 divide-y divide-mar/10">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3">
              <dt className="text-mar/75">{label}</dt>
              <dd className="text-right font-semibold" data-testid={value === reservation.code ? "reservation-code" : undefined}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/restaurants" className={buttonClasses(active ? "outline" : "primary", "md")}>
          {t("browse")}
        </Link>
        {active ? (
          <form action={guestCancel}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="locale" value={locale} />
            <ConfirmSubmit variant="ghost" title={t("cancelTitle")} description={t("cancelBody")} confirmText={t("cancelConfirm")} cancelText={t("keep")}>
              {t("cancel")}
            </ConfirmSubmit>
          </form>
        ) : null}
      </div>
    </div>
  );
}
