import "server-only";
import { render } from "@react-email/render";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { logBookingEvent } from "@/lib/bookings/events";
import { isProductionDeployment, serverEnv } from "@/lib/env";

export type EmailKind =
  | "customer_paid"
  | "customer_confirmed"
  | "customer_reminder"
  | "customer_unavailable"
  | "provider_new_booking"
  | "admin_new_booking"
  | "admin_declined"
  | "admin_overdue"
  | "admin_late_payment";

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  kind: EmailKind;
  bookingId?: string;
  actor?: string;
};

export type SendEmailResult = { ok: boolean; delivered: "resend" | "console" | "none"; id?: string; error?: string };

let resendClient: Resend | null = null;
function getResend(key: string) {
  if (!resendClient) resendClient = new Resend(key);
  return resendClient;
}

/**
 * Envía un email transaccional.
 * - Sin RESEND_API_KEY: lo imprime en consola y lo guarda en el historial de la reserva.
 * - Fuera de producción, si existe DEV_EMAIL_OVERRIDE, TODOS los emails van a esa dirección.
 * - Nunca lanza: devuelve el resultado y lo registra en booking_events.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const original = (Array.isArray(input.to) ? input.to : [input.to]).map((e) => e.trim()).filter(Boolean);
  if (original.length === 0) {
    if (input.bookingId) await logBookingEvent(input.bookingId, "email_skipped", { kind: input.kind, reason: "sin destinatario" }, input.actor);
    return { ok: false, delivered: "none", error: "sin destinatario" };
  }

  const override = !isProductionDeployment() ? serverEnv.devEmailOverride() : undefined;
  const to = override ? [override] : original;
  const subject = override ? `[DEV → ${original.join(", ")}] ${input.subject}` : input.subject;

  const [html, text] = await Promise.all([render(input.react), render(input.react, { plainText: true })]);
  const apiKey = serverEnv.resendApiKey();

  if (!apiKey) {
    console.info(`\n[email:${input.kind}] Para: ${to.join(", ")}\nAsunto: ${subject}\n${text.slice(0, 3000)}\n`);
    if (input.bookingId) {
      await logBookingEvent(
        input.bookingId,
        "email_logged",
        { kind: input.kind, to: original, delivered_to: to, subject, text: text.slice(0, 6000) },
        input.actor,
      );
    }
    return { ok: true, delivered: "console" };
  }

  try {
    const { data, error } = await getResend(apiKey).emails.send({ from: serverEnv.emailFrom(), to, subject, html, text });
    if (error) throw new Error(error.message);
    if (input.bookingId) {
      await logBookingEvent(input.bookingId, "email_sent", { kind: input.kind, to: original, delivered_to: to, subject, resend_id: data?.id }, input.actor);
    }
    return { ok: true, delivered: "resend", id: data?.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[email:${input.kind}]`, message);
    if (input.bookingId) {
      await logBookingEvent(input.bookingId, "email_failed", { kind: input.kind, to: original, subject, error: message }, input.actor);
    }
    return { ok: false, delivered: "none", error: message };
  }
}
