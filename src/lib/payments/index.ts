import "server-only";
import { randomBytes } from "node:crypto";
import { getPaymentsMode, serverEnv } from "@/lib/env";
import type { Tables } from "@/lib/supabase/database.types";
import { formatLongDate, formatTime } from "@/lib/time";
import { signBookingRef } from "./booking-ref";
import { getStripe } from "./stripe";

/**
 * Pagos detrás de una sola interfaz: Stripe Checkout (real, claves de prueba)
 * o "mock" (pago simulado para desarrollo y tests, bloqueado en producción).
 */

export class PaymentsDisabledError extends Error {
  constructor() {
    super("PAYMENTS_DISABLED");
  }
}

export const CHECKOUT_HOLD_MINUTES = 30;

type BookingRow = Tables<"bookings">;

export type CheckoutSession = { sessionId: string; url: string; expiresAt: Date };

export function checkoutUrls(booking: Pick<BookingRow, "id">, locale: string, slug: string) {
  const site = serverEnv.siteUrl();
  const ref = signBookingRef(booking.id);
  return {
    success: `${site}/${locale}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel: `${site}/${locale}/checkout/cancel?b=${booking.id}&s=${ref}&e=${encodeURIComponent(slug)}`,
  };
}

export async function createCheckoutSession(input: {
  booking: BookingRow;
  experienceTitle: string;
  slug: string;
  locale: string;
  pricingMode: string;
}): Promise<CheckoutSession> {
  const mode = getPaymentsMode();
  const { booking, locale } = input;
  // Stripe exige que expires_at quede a ≥ 30 min: se usa 30 min + 1 de margen y se copia a la reserva.
  const expiresAt = new Date(Date.now() + (CHECKOUT_HOLD_MINUTES + 1) * 60_000);
  const urls = checkoutUrls(booking, locale, input.slug);

  if (mode === "disabled") throw new PaymentsDisabledError();

  if (mode === "mock") {
    const sessionId = `mock_cs_${randomBytes(12).toString("hex")}`;
    return {
      sessionId,
      url: `${serverEnv.siteUrl()}/${locale}/checkout/mock?session_id=${sessionId}`,
      expiresAt,
    };
  }

  const stripe = getStripe();
  const description = `${formatLongDate(booking.date, locale)} · ${formatTime(booking.start_time, locale)} · ${
    locale === "es" ? `${booking.people} ${booking.people === 1 ? "persona" : "personas"}` : `${booking.people} ${booking.people === 1 ? "person" : "people"}`
  }`;
  const perPerson = input.pricingMode === "per_person";
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      line_items: [
        {
          quantity: perPerson ? booking.people : 1,
          price_data: {
            currency: "usd",
            unit_amount: perPerson ? booking.unit_price_cents : booking.total_cents,
            product_data: { name: input.experienceTitle, description },
          },
        },
      ],
      customer_email: booking.customer_email,
      client_reference_id: booking.id,
      metadata: { booking_id: booking.id, booking_code: booking.code },
      payment_intent_data: {
        metadata: { booking_id: booking.id, booking_code: booking.code },
        description: `Bocas by Locals ${booking.code}`,
      },
      expires_at: Math.floor(expiresAt.getTime() / 1000),
      locale: locale === "es" ? "es" : "en",
      success_url: urls.success,
      cancel_url: urls.cancel,
    },
    { idempotencyKey: `checkout_${booking.id}` },
  );
  if (!session.url) throw new Error("Stripe no devolvió la URL de pago");
  return { sessionId: session.id, url: session.url, expiresAt };
}

/** Estado de pago de una sesión (para la página de éxito si el webhook todavía no llegó). */
export async function retrieveCheckoutPayment(sessionId: string): Promise<{ paid: boolean; paymentIntentId: string | null; bookingId: string | null }> {
  if (sessionId.startsWith("mock_")) return { paid: false, paymentIntentId: null, bookingId: null };
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
  return { paid: session.payment_status === "paid", paymentIntentId, bookingId: session.metadata?.booking_id ?? null };
}

/** Expira una sesión abierta (cuando el viajero cancela el pago). */
export async function expireCheckoutSession(sessionId: string): Promise<void> {
  if (sessionId.startsWith("mock_")) return;
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.status === "open") await stripe.checkout.sessions.expire(sessionId);
}

/** Reembolso total. Devuelve el id del reembolso. */
export async function refundPayment(input: { paymentIntentId: string; bookingId: string; reason?: string }): Promise<string> {
  if (input.paymentIntentId.startsWith("mock_")) return `mock_re_${randomBytes(8).toString("hex")}`;
  const refund = await getStripe().refunds.create(
    {
      payment_intent: input.paymentIntentId,
      reason: "requested_by_customer",
      metadata: { booking_id: input.bookingId, note: (input.reason ?? "").slice(0, 400) },
    },
    { idempotencyKey: `refund_${input.bookingId}` },
  );
  return refund.id;
}
