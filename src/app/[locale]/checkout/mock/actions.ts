"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getPaymentsMode } from "@/lib/env";
import { simulateCheckoutEvent } from "@/lib/payments/webhook";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  sessionId: z.string().regex(/^mock_cs_[a-f0-9]{24}$/),
  locale: z.enum(["en", "es"]),
});

async function loadMockBooking(formData: FormData) {
  if (getPaymentsMode() !== "mock") throw new Error("El pago simulado no está disponible.");
  const input = schema.parse({ sessionId: formData.get("sessionId"), locale: formData.get("locale") });
  const { data: booking } = await createAdminClient()
    .from("bookings")
    .select("id, status, expires_at")
    .eq("stripe_checkout_session_id", input.sessionId)
    .maybeSingle();
  if (!booking) throw new Error("Sesión de pago simulado inexistente.");
  return { input, booking };
}

/** Simula el pago exitoso: genera el mismo evento que Stripe y lo procesa como el webhook. */
export async function mockPay(formData: FormData) {
  const { input, booking } = await loadMockBooking(formData);
  await simulateCheckoutEvent({ sessionId: input.sessionId, bookingId: booking.id, type: "checkout.session.completed" });
  redirect(`/${input.locale}/checkout/success?session_id=${input.sessionId}`);
}
