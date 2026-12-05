import "server-only";
import enMessages from "../../../messages/en.json";
import esMessages from "../../../messages/es.json";
import { AdminAlertEmail } from "@/emails/admin-alert";
import { CustomerEmail, type CustomerEmailVariant } from "@/emails/customer-email";
import { ProviderNewBookingEmail } from "@/emails/provider-new-booking";
import type { BookingContext } from "@/lib/bookings/context";
import { logBookingEvent } from "@/lib/bookings/events";
import { getSiteSettings } from "@/lib/content/queries";
import { sendEmail, type EmailKind } from "@/lib/email/send";
import { bookingTokenSecret, serverEnv } from "@/lib/env";
import { formatMoney } from "@/lib/pricing";
import { createProviderToken } from "@/lib/provider-token";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUSINESS_TIME_ZONE, formatLongDate, formatTime } from "@/lib/time";
import { isWhatsAppCloudConfigured, sendWhatsAppTemplate } from "./whatsapp-cloud";

/**
 * Notificaciones de una reserva. Cada envío queda en el historial (booking_events).
 * Ninguna función lanza: un email que falla no debe romper el webhook ni la confirmación.
 */

async function bocasWhatsAppNumber(): Promise<string> {
  const settings = await getSiteSettings();
  return settings.contact.whatsapp || serverEnv.whatsappNumber() || "";
}

function waUrl(number: string, text: string) {
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null;
}

export function adminBookingUrl(bookingId: string) {
  return `${serverEnv.siteUrl()}/admin/reservas/${bookingId}`;
}

function title(ctx: BookingContext, locale: string) {
  return locale === "es" ? ctx.experience.title_es : ctx.experience.title_en;
}

// ------------------------------------------------------------------ viajero
async function sendCustomerEmail(ctx: BookingContext, variant: CustomerEmailVariant, kind: EmailKind, actor: string) {
  const { booking, experience, provider } = ctx;
  const locale = booking.customer_locale === "es" ? "es" : "en";
  const copy = (locale === "es" ? esMessages : enMessages).emails as Record<string, string>;
  const expTitle = title(ctx, locale);
  const dateLabel = formatLongDate(booking.date, locale);
  const number = await bocasWhatsAppNumber();
  const waText =
    locale === "es"
      ? `¡Hola Bocas by Locals! Tengo una consulta sobre mi reserva ${booking.code}.`
      : `Hi Bocas by Locals! I have a question about my booking ${booking.code}.`;

  const subjectTemplate = copy[`${variant}Subject`];
  const subject = subjectTemplate.replace("{code}", booking.code).replace("{title}", expTitle).replace("{date}", dateLabel);

  return sendEmail({
    to: booking.customer_email,
    subject,
    kind,
    bookingId: booking.id,
    actor,
    react: CustomerEmail({
      variant,
      lang: locale,
      copy,
      name: booking.customer_name.split(" ")[0] || booking.customer_name,
      experienceTitle: expTitle,
      dateLabel,
      timeLabel: formatTime(booking.start_time, locale),
      people: booking.people,
      totalLabel: formatMoney(booking.total_cents, locale),
      code: booking.code,
      providerName: provider.name,
      meetingPoint: locale === "es" ? experience.meeting_point_es : experience.meeting_point_en,
      mapUrl: experience.meeting_point_map_url,
      whatToBring: locale === "es" ? experience.what_to_bring_es : experience.what_to_bring_en,
      whatsappUrl: waUrl(number, waText),
      refundAmountLabel: formatMoney(booking.total_cents, locale),
    }),
  });
}

export const notifyCustomerPaid = (ctx: BookingContext, actor = "system") => sendCustomerEmail(ctx, "paid", "customer_paid", actor);
export const notifyCustomerConfirmed = (ctx: BookingContext, actor = "system") =>
  sendCustomerEmail(ctx, "confirmed", "customer_confirmed", actor);
export const notifyCustomerReminder = (ctx: BookingContext, actor = "cron") => sendCustomerEmail(ctx, "reminder", "customer_reminder", actor);
export const notifyCustomerUnavailable = (ctx: BookingContext, actor = "system") =>
  sendCustomerEmail(ctx, "unavailable", "customer_unavailable", actor);

// ------------------------------------------------------------------ proveedor
export function providerActionLinks(bookingId: string) {
  const secret = bookingTokenSecret();
  const site = serverEnv.siteUrl();
  return {
    confirmUrl: `${site}/p/${createProviderToken({ bookingId, action: "confirm" }, secret)}`,
    declineUrl: `${site}/p/${createProviderToken({ bookingId, action: "decline" }, secret)}`,
  };
}

function deadlineLabel(paidAt: string | null) {
  const base = paidAt ? new Date(paidAt) : new Date();
  return new Intl.DateTimeFormat("es-PA", { hour: "2-digit", minute: "2-digit", timeZone: BUSINESS_TIME_ZONE }).format(
    new Date(base.getTime() + 2 * 3600_000),
  );
}

/** Texto para "Avisar por WhatsApp" desde el panel (wa.me con el mensaje ya escrito). */
export function providerWhatsAppMessage(ctx: BookingContext, links?: { confirmUrl: string; declineUrl: string }) {
  const { booking } = ctx;
  const lines = [
    `Hola ${ctx.provider.contact_name || ctx.provider.name}! Nueva reserva de Bocas by Locals (${booking.code}), ya pagada:`,
    `• ${ctx.experience.title_es}`,
    `• ${formatLongDate(booking.date, "es")} · ${formatTime(booking.start_time, "es")}`,
    `• ${booking.people} ${booking.people === 1 ? "persona" : "personas"}`,
    `• Viajero: ${booking.customer_name} (${booking.customer_whatsapp})`,
    booking.staying_at ? `• Se aloja en: ${booking.staying_at}` : null,
    booking.notes ? `• Notas: ${booking.notes}` : null,
    links ? `Confirmá acá: ${links.confirmUrl}` : `¿Nos confirmás si podés?`,
    links ? `Si no podés: ${links.declineUrl}` : null,
  ];
  return lines.filter(Boolean).join("\n");
}

export function providerWhatsAppLink(ctx: BookingContext, withLinks = true) {
  const number = (ctx.provider.whatsapp ?? "").replace(/[^\d]/g, "");
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(providerWhatsAppMessage(ctx, withLinks ? providerActionLinks(ctx.booking.id) : undefined))}`;
}

/**
 * Avisa al proveedor por todos los canales disponibles (email + WhatsApp Cloud API opcional).
 * Canales intercambiables: agregar uno nuevo es sumar una entrada a `channels`.
 */
export async function notifyProvider(ctx: BookingContext, actor = "system") {
  const { booking, provider } = ctx;
  const links = providerActionLinks(booking.id);
  const dateLabel = formatLongDate(booking.date, "es");
  const timeLabel = formatTime(booking.start_time, "es");

  const channels: { name: string; run: () => Promise<{ ok: boolean; skipped?: boolean; error?: string }> }[] = [
    {
      name: "email",
      run: async () => {
        if (!provider.email) return { ok: false, skipped: true, error: "el proveedor no tiene email" };
        const result = await sendEmail({
          to: provider.email,
          subject: `Nueva reserva ${booking.code} · ${ctx.experience.title_es} · ${dateLabel}`,
          kind: "provider_new_booking",
          bookingId: booking.id,
          actor,
          react: ProviderNewBookingEmail({
            providerName: provider.contact_name || provider.name,
            experienceTitle: ctx.experience.title_es,
            dateLabel,
            timeLabel,
            people: booking.people,
            code: booking.code,
            customerName: booking.customer_name,
            customerWhatsapp: booking.customer_whatsapp,
            customerEmail: booking.customer_email,
            stayingAt: booking.staying_at,
            notes: booking.notes,
            providerAmountLabel: formatMoney(booking.provider_amount_cents, "es"),
            confirmUrl: links.confirmUrl,
            declineUrl: links.declineUrl,
            deadlineLabel: deadlineLabel(booking.paid_at),
          }),
        });
        return { ok: result.ok, error: result.error };
      },
    },
    {
      name: "whatsapp_cloud",
      run: async () => {
        if (!isWhatsAppCloudConfigured()) return { ok: true, skipped: true };
        if (!provider.whatsapp) return { ok: false, skipped: true, error: "el proveedor no tiene WhatsApp" };
        const result = await sendWhatsAppTemplate({
          to: provider.whatsapp,
          parameters: [booking.code, ctx.experience.title_es, dateLabel, timeLabel, String(booking.people), links.confirmUrl],
        });
        await logBookingEvent(booking.id, result.ok ? "whatsapp_sent" : "whatsapp_failed", { to: provider.whatsapp, id: result.id, error: result.error }, actor);
        return result;
      },
    },
  ];

  const results: Record<string, { ok: boolean; skipped?: boolean; error?: string }> = {};
  for (const channel of channels) {
    try {
      results[channel.name] = await channel.run();
    } catch (error) {
      results[channel.name] = { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }
  const delivered = Object.values(results).some((r) => r.ok && !r.skipped);
  if (delivered) {
    await createAdminClient().from("bookings").update({ provider_notified_at: new Date().toISOString() }).eq("id", booking.id);
  }
  await logBookingEvent(booking.id, "provider_notified", { delivered, channels: results }, actor);
  return { delivered, channels: results };
}

// ------------------------------------------------------------------ admins
async function alertAdmins(
  ctx: BookingContext,
  kind: EmailKind,
  input: { subject: string; title: string; intro: string; tone?: "info" | "warning" },
  actor = "system",
) {
  const { booking } = ctx;
  return sendEmail({
    to: serverEnv.adminAlertEmails(),
    subject: input.subject,
    kind,
    bookingId: booking.id,
    actor,
    react: AdminAlertEmail({
      title: input.title,
      intro: input.intro,
      tone: input.tone,
      actionUrl: adminBookingUrl(booking.id),
      actionLabel: "Abrir en el panel",
      fields: [
        { label: "Código", value: booking.code },
        { label: "Experiencia", value: ctx.experience.title_es },
        { label: "Fecha", value: `${formatLongDate(booking.date, "es")} · ${formatTime(booking.start_time, "es")}` },
        { label: "Personas", value: String(booking.people) },
        { label: "Total", value: formatMoney(booking.total_cents, "es") },
        { label: "Proveedor", value: `${ctx.provider.name}${ctx.provider.whatsapp ? ` · ${ctx.provider.whatsapp}` : ""}` },
        { label: "Viajero", value: `${booking.customer_name} · ${booking.customer_whatsapp} · ${booking.customer_email}` },
        ...(booking.source_ref ? [{ label: "Origen", value: booking.source_ref }] : []),
      ],
    }),
  });
}

export const alertAdminsNewBooking = (ctx: BookingContext, actor = "system") =>
  alertAdmins(ctx, "admin_new_booking", {
    subject: `Nueva reserva pagada ${ctx.booking.code} · ${ctx.experience.title_es}`,
    title: "Nueva reserva pagada",
    intro: "Entró una reserva pagada. Ya le avisamos al proveedor; tiene 2 horas para confirmar.",
  }, actor);

export const alertAdminsDeclined = (ctx: BookingContext, actor = "system") =>
  alertAdmins(ctx, "admin_declined", {
    subject: `El proveedor NO puede · ${ctx.booking.code}`,
    title: "El proveedor no puede hacer esta reserva",
    intro: "Contactá al viajero para ofrecerle otra opción o devolvé el dinero desde el panel (Cancelar y devolver).",
    tone: "warning",
  }, actor);

export const alertAdminsOverdue = (ctx: BookingContext, actor = "cron") =>
  alertAdmins(ctx, "admin_overdue", {
    subject: `Sin respuesta del proveedor hace 2 h · ${ctx.booking.code}`,
    title: "El proveedor no respondió en 2 horas",
    intro: "La reserva sigue pagada y sin confirmar. Llamá o escribile al proveedor, o confirmá/rechazá en su nombre desde el panel.",
    tone: "warning",
  }, actor);

export const alertAdminsLatePayment = (ctx: BookingContext, actor = "stripe") =>
  alertAdmins(ctx, "admin_late_payment", {
    subject: `Pago tardío ${ctx.booking.code}: revisar cupo`,
    title: "Llegó un pago después de vencer la reserva",
    intro: "El pago se aceptó igual. Revisá que haya cupo en esa salida antes de que el proveedor confirme.",
    tone: "warning",
  }, actor);

/** Todo lo que se dispara cuando una reserva queda pagada. */
export async function notifyBookingPaid(ctx: BookingContext, actor = "stripe") {
  await notifyCustomerPaid(ctx, actor);
  await notifyProvider(ctx, actor);
  await alertAdminsNewBooking(ctx, actor);
}

export { title as experienceTitleFor };
