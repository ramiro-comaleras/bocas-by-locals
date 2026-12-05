import { NextResponse } from "next/server";
import { isLocale } from "@/i18n/routing";
import { logBookingEvent } from "@/lib/bookings/events";
import { markCheckoutCancelled } from "@/lib/bookings/service";
import { serverEnv } from "@/lib/env";
import { expireCheckoutSession } from "@/lib/payments";
import { verifyBookingRef } from "@/lib/payments/booking-ref";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * cancel_url de Stripe: el viajero volvió sin pagar. Se expira la sesión y se libera el cupo,
 * y se lo devuelve a la experiencia con un aviso amable (?checkout=cancelled).
 */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/checkout/cancel">) {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  const url = new URL(request.url);
  const bookingId = url.searchParams.get("b") ?? "";
  const signature = url.searchParams.get("s");
  const slug = (url.searchParams.get("e") ?? "").replace(/[^a-z0-9-]/g, "");
  const site = serverEnv.siteUrl();
  const back = slug ? `${site}/${locale}/experiences/${slug}?checkout=cancelled` : `${site}/${locale}/experiences`;

  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/.test(bookingId) || !verifyBookingRef(bookingId, signature)) {
    return NextResponse.redirect(back, 303);
  }

  const { data: booking } = await createAdminClient()
    .from("bookings")
    .select("id,status,stripe_checkout_session_id")
    .eq("id", bookingId)
    .maybeSingle();
  if (booking?.status === "pending_payment") {
    try {
      if (booking.stripe_checkout_session_id) await expireCheckoutSession(booking.stripe_checkout_session_id);
      await markCheckoutCancelled(booking.id, "customer");
    } catch (error) {
      // Si Stripe no deja expirarla (p. ej. ya se pagó), no cancelamos: el webhook decide.
      await logBookingEvent(booking.id, "checkout_cancel_failed", { error: error instanceof Error ? error.message : String(error) }, "customer");
    }
  }
  return NextResponse.redirect(back, 303);
}
