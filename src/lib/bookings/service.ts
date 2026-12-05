import "server-only";
import { allowedFrom, type BookingStatus } from "@/lib/booking-status";
import {
  alertAdminsDeclined,
  alertAdminsLatePayment,
  notifyBookingPaid,
  notifyCustomerConfirmed,
  notifyCustomerUnavailable,
} from "@/lib/notifications";
import { refundPayment } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import { loadBookingContext, type BookingRow } from "./context";
import { logBookingEvent } from "./events";

/**
 * Transiciones de estado de una reserva. TODA mutación de estado pasa por acá.
 * Cada transición es un UPDATE condicional (solo desde los estados permitidos), así es
 * idempotente y segura ante eventos duplicados o acciones simultáneas.
 */

type TransitionResult = { changed: true; booking: BookingRow } | { changed: false; booking: BookingRow | null };

async function transition(
  bookingId: string,
  to: BookingStatus,
  patch: TablesUpdate<"bookings">,
  event: { type: string; actor: string; payload?: Record<string, unknown> },
): Promise<TransitionResult> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bookings")
    .update({ ...patch, status: to })
    .eq("id", bookingId)
    .in("status", allowedFrom(to))
    .select("*");
  if (error) throw new Error(`No se pudo actualizar la reserva: ${error.message}`);
  if (data && data.length > 0) {
    await logBookingEvent(bookingId, event.type, { to, ...(event.payload ?? {}) }, event.actor);
    return { changed: true, booking: data[0] };
  }
  const { data: current } = await supabase.from("bookings").select("*").eq("id", bookingId).maybeSingle();
  return { changed: false, booking: current ?? null };
}

/** Pago confirmado (webhook de Stripe o pago simulado). Dispara las notificaciones de la sección 6. */
export async function markBookingPaid(input: { bookingId: string; sessionId?: string | null; paymentIntentId?: string | null; actor: string; eventId?: string }) {
  const before = await createAdminClient().from("bookings").select("status").eq("id", input.bookingId).maybeSingle();
  const wasLate = before.data?.status === "expired" || before.data?.status === "cancelled";
  const result = await transition(
    input.bookingId,
    "paid_pending_confirmation",
    {
      paid_at: new Date().toISOString(),
      stripe_payment_intent_id: input.paymentIntentId ?? undefined,
      stripe_checkout_session_id: input.sessionId ?? undefined,
      expires_at: null,
    },
    { type: "paid", actor: input.actor, payload: { payment_intent: input.paymentIntentId, stripe_event: input.eventId, late: wasLate } },
  );
  if (!result.changed) return result;
  const ctx = await loadBookingContext(input.bookingId);
  if (ctx) {
    await notifyBookingPaid(ctx, input.actor);
    if (wasLate) await alertAdminsLatePayment(ctx, input.actor);
  }
  return result;
}

export async function markBookingExpired(bookingId: string, actor: string, reason: string) {
  return transition(bookingId, "expired", { expires_at: null }, { type: "expired", actor, payload: { reason } });
}

/** El viajero volvió desde la página de pago: se libera el cupo al instante. */
export async function markCheckoutCancelled(bookingId: string, actor = "customer") {
  return transition(bookingId, "cancelled", { cancelled_at: new Date().toISOString(), expires_at: null }, { type: "checkout_cancelled", actor });
}

/** El proveedor (o una admin en su nombre) confirma. Recién acá se confirma al viajero. */
export async function confirmBooking(bookingId: string, actor: string) {
  const result = await transition(bookingId, "confirmed", { confirmed_at: new Date().toISOString() }, { type: "confirmed", actor });
  if (result.changed) {
    const ctx = await loadBookingContext(bookingId);
    if (ctx) await notifyCustomerConfirmed(ctx, actor);
  }
  return result;
}

/** El proveedor no puede: se alerta a las admins para ofrecer otra opción o devolver el dinero. */
export async function declineBooking(bookingId: string, actor: string, reason?: string) {
  const result = await transition(bookingId, "declined", { declined_at: new Date().toISOString() }, { type: "declined", actor, payload: { reason } });
  if (result.changed) {
    const ctx = await loadBookingContext(bookingId);
    if (ctx) await alertAdminsDeclined(ctx, actor);
  }
  return result;
}

export async function completeBooking(bookingId: string, actor = "cron") {
  return transition(bookingId, "completed", {}, { type: "completed", actor });
}

export class RefundError extends Error {}

/**
 * "Cancelar y devolver": reembolso total en Stripe, estado refunded y email al viajero.
 * El webhook charge.refunded que llega después no hace nada (ya está refunded).
 */
export async function refundBooking(bookingId: string, actor: string, note?: string) {
  const supabase = createAdminClient();
  const { data: booking } = await supabase.from("bookings").select("*").eq("id", bookingId).maybeSingle();
  if (!booking) throw new RefundError("La reserva no existe.");
  if (!allowedFrom("refunded").includes(booking.status as BookingStatus)) {
    throw new RefundError("Esta reserva no tiene un pago para devolver.");
  }
  if (!booking.stripe_payment_intent_id) throw new RefundError("La reserva no tiene un pago de Stripe asociado.");

  await logBookingEvent(bookingId, "refund_requested", { note }, actor);
  let refundId: string;
  try {
    refundId = await refundPayment({ paymentIntentId: booking.stripe_payment_intent_id, bookingId, reason: note });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logBookingEvent(bookingId, "refund_failed", { error: message }, actor);
    throw new RefundError(`Stripe rechazó el reembolso: ${message}`);
  }
  const now = new Date().toISOString();
  const result = await transition(bookingId, "refunded", { refunded_at: now, cancelled_at: now }, { type: "refunded", actor, payload: { refund_id: refundId, note } });
  if (result.changed) {
    const ctx = await loadBookingContext(bookingId);
    if (ctx) await notifyCustomerUnavailable(ctx, actor);
  }
  return result;
}

/** Reembolso hecho desde el dashboard de Stripe (evento charge.refunded). */
export async function markRefundedFromStripe(input: { paymentIntentId: string; eventId: string; amountRefunded: number; amount: number }) {
  const supabase = createAdminClient();
  const { data: booking } = await supabase.from("bookings").select("*").eq("stripe_payment_intent_id", input.paymentIntentId).maybeSingle();
  if (!booking) return { changed: false as const, booking: null };
  if (input.amountRefunded < input.amount) {
    await logBookingEvent(booking.id, "partial_refund", { amount_refunded: input.amountRefunded, amount: input.amount, stripe_event: input.eventId }, "stripe");
    return { changed: false as const, booking };
  }
  const now = new Date().toISOString();
  const result = await transition(booking.id, "refunded", { refunded_at: now, cancelled_at: booking.cancelled_at ?? now }, {
    type: "refunded",
    actor: "stripe",
    payload: { stripe_event: input.eventId, source: "stripe_dashboard" },
  });
  if (result.changed) {
    const ctx = await loadBookingContext(booking.id);
    if (ctx) await notifyCustomerUnavailable(ctx, "stripe");
  }
  return result;
}
