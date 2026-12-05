import "server-only";
import { randomBytes } from "node:crypto";
import { logBookingEvent } from "@/lib/bookings/events";
import { markBookingExpired, markBookingPaid, markRefundedFromStripe } from "@/lib/bookings/service";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Stripe } from "./stripe";

export type ProcessResult = { status: "processed" | "duplicate" | "ignored" | "in_progress"; type: string };

const STALE_CLAIM_MS = 2 * 60_000;

/**
 * Idempotencia: cada evento de Stripe se registra en stripe_events antes de procesarse.
 * Si ya se procesó, no se vuelve a procesar. Si un intento anterior falló (o quedó colgado),
 * se reintenta. Además, cada transición de estado es condicional, así que repetirla no duplica nada.
 */
async function claimEvent(event: Pick<Stripe.Event, "id" | "type">): Promise<"claimed" | "duplicate" | "in_progress"> {
  const supabase = createAdminClient();
  const { data: inserted, error } = await supabase
    .from("stripe_events")
    .upsert({ id: event.id, type: event.type }, { onConflict: "id", ignoreDuplicates: true })
    .select("id");
  if (error) throw new Error(`stripe_events: ${error.message}`);
  if (inserted && inserted.length > 0) return "claimed";

  const { data: existing } = await supabase.from("stripe_events").select("*").eq("id", event.id).maybeSingle();
  if (!existing) return "claimed";
  if (existing.processed_at) return "duplicate";
  const stale = Date.now() - new Date(existing.received_at).getTime() > STALE_CLAIM_MS;
  if (existing.error || stale) {
    await supabase.from("stripe_events").update({ error: null, received_at: new Date().toISOString() }).eq("id", event.id);
    return "claimed";
  }
  return "in_progress";
}

function bookingIdFromSession(session: Stripe.Checkout.Session): string | null {
  return session.metadata?.booking_id ?? session.client_reference_id ?? null;
}

async function handleEvent(event: Stripe.Event): Promise<"processed" | "ignored"> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = bookingIdFromSession(session);
      if (!bookingId) return "ignored";
      if (session.payment_status !== "paid") {
        await logBookingEvent(bookingId, "payment_pending", { stripe_event: event.id, payment_status: session.payment_status }, "stripe");
        return "processed";
      }
      const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
      await markBookingPaid({ bookingId, sessionId: session.id, paymentIntentId, actor: "stripe", eventId: event.id });
      return "processed";
    }
    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = bookingIdFromSession(session);
      if (!bookingId) return "ignored";
      await markBookingExpired(bookingId, "stripe", "checkout_session_expired");
      return "processed";
    }
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : (charge.payment_intent?.id ?? null);
      if (!paymentIntentId) return "ignored";
      await markRefundedFromStripe({ paymentIntentId, eventId: event.id, amountRefunded: charge.amount_refunded, amount: charge.amount });
      return "processed";
    }
    default:
      return "ignored";
  }
}

export async function processStripeEvent(event: Stripe.Event): Promise<ProcessResult> {
  const claim = await claimEvent(event);
  if (claim !== "claimed") return { status: claim, type: event.type };
  const supabase = createAdminClient();
  try {
    const status = await handleEvent(event);
    await supabase.from("stripe_events").update({ processed_at: new Date().toISOString(), error: null }).eq("id", event.id);
    return { status, type: event.type };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await supabase.from("stripe_events").update({ error: message.slice(0, 1000) }).eq("id", event.id);
    throw error;
  }
}

/**
 * Modo mock: construye el mismo evento que mandaría Stripe y lo procesa por el MISMO camino
 * que el webhook real (incluida la idempotencia).
 */
export async function simulateCheckoutEvent(input: { sessionId: string; bookingId: string; type: "checkout.session.completed" | "checkout.session.expired" }) {
  const session = {
    id: input.sessionId,
    object: "checkout.session",
    client_reference_id: input.bookingId,
    metadata: { booking_id: input.bookingId },
    payment_status: input.type === "checkout.session.completed" ? "paid" : "unpaid",
    payment_intent: input.type === "checkout.session.completed" ? `mock_pi_${randomBytes(10).toString("hex")}` : null,
    status: input.type === "checkout.session.completed" ? "complete" : "expired",
  };
  const event = {
    id: `evt_mock_${input.type === "checkout.session.completed" ? "paid" : "expired"}_${input.sessionId}`,
    object: "event",
    type: input.type,
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    data: { object: session },
  } as unknown as Stripe.Event; // Evento sintético con la misma forma que el de Stripe.
  return processStripeEvent(event);
}
