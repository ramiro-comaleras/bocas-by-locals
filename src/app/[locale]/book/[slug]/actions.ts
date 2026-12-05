"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logBookingEvent } from "@/lib/bookings/events";
import { markBookingExpired } from "@/lib/bookings/service";
import { bookingErrorFromMessage, bookingFormSchema, type BookingErrorCode } from "@/lib/bookings/validation";
import { getPaymentsMode } from "@/lib/env";
import { createCheckoutSession, PaymentsDisabledError, CHECKOUT_HOLD_MINUTES } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { REF_COOKIE, sanitizeRef } from "@/lib/source-ref";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";

export type BookingFormState =
  | { status: "idle" }
  | {
      status: "error";
      formError?: BookingErrorCode;
      fieldErrors?: Partial<Record<"name" | "email" | "whatsapp" | "acceptTerms" | "stayingAt" | "notes", string>>;
      values: Record<string, string>;
    };

const EDITABLE = ["name", "email", "whatsapp", "stayingAt", "notes"] as const;

/**
 * Crea la reserva y manda al viajero a pagar.
 * 1) valida con zod  2) límite de intentos  3) la función SQL recalcula precio y cupo con bloqueo
 * 4) crea la sesión de Checkout (Stripe o mock)  5) redirige.
 */
export async function createBooking(_prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const raw: Record<string, string> = {};
  for (const [key, value] of formData.entries()) if (typeof value === "string") raw[key] = value;
  const values = Object.fromEntries(EDITABLE.map((k) => [k, raw[k] ?? ""]));

  // Campo trampa: un bot lo completa. No damos pistas.
  if (raw.website) return { status: "error", formError: "generic", values };

  const parsed = bookingFormSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message === "Invalid input" ? "required" : issue.message;
    }
    const onlyHidden = Object.keys(fieldErrors).every((k) => ["locale", "slug", "date", "time", "people"].includes(k));
    return { status: "error", formError: onlyHidden ? "NO_SCHEDULE" : undefined, fieldErrors, values };
  }
  const input = parsed.data;

  if (!(await rateLimit("book", 10, 600))) return { status: "error", formError: "RATE_LIMITED", values };
  if (getPaymentsMode() === "disabled" || !isSupabaseConfigured()) return { status: "error", formError: "PAYMENTS_DISABLED", values };

  const supabase = createAdminClient();
  const { data: experience } = await supabase
    .from("experiences")
    .select("id, slug, title_en, title_es, pricing_mode, status")
    .eq("slug", input.slug)
    .eq("status", "published")
    .maybeSingle();
  if (!experience) return { status: "error", formError: "EXPERIENCE_NOT_AVAILABLE", values };

  const sourceRef = sanitizeRef((await cookies()).get(REF_COOKIE)?.value);

  const { data: booking, error } = await supabase.rpc("create_pending_booking", {
    p_experience_id: experience.id,
    p_date: input.date,
    p_start_time: input.time,
    p_people: input.people,
    p_customer_name: input.name,
    p_customer_email: input.email,
    p_customer_whatsapp: input.whatsapp,
    p_customer_locale: input.locale,
    p_staying_at: input.stayingAt || undefined,
    p_notes: input.notes || undefined,
    p_source_ref: sourceRef ?? undefined,
    p_hold_minutes: CHECKOUT_HOLD_MINUTES + 1,
  });
  if (error || !booking) {
    const code = bookingErrorFromMessage(error?.message);
    if (code === "generic") console.error("[booking] create_pending_booking", error?.message);
    return { status: "error", formError: code, values };
  }

  let checkoutUrl: string;
  try {
    const session = await createCheckoutSession({
      booking,
      experienceTitle: input.locale === "es" ? experience.title_es : experience.title_en,
      slug: experience.slug,
      locale: input.locale,
      pricingMode: experience.pricing_mode,
    });
    await supabase
      .from("bookings")
      .update({ stripe_checkout_session_id: session.sessionId, expires_at: session.expiresAt.toISOString() })
      .eq("id", booking.id);
    await logBookingEvent(booking.id, "checkout_created", { mode: getPaymentsMode(), session_id: session.sessionId }, "customer");
    checkoutUrl = session.url;
  } catch (checkoutError) {
    const disabled = checkoutError instanceof PaymentsDisabledError;
    console.error("[booking] checkout", checkoutError);
    await logBookingEvent(booking.id, "checkout_failed", { error: checkoutError instanceof Error ? checkoutError.message : String(checkoutError) });
    await markBookingExpired(booking.id, "system", "checkout_creation_failed");
    return { status: "error", formError: disabled ? "PAYMENTS_DISABLED" : "PAYMENT_ERROR", values };
  }

  redirect(checkoutUrl);
}
