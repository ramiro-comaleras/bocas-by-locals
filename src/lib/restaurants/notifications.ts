import "server-only";
import enMessages from "../../../messages/en.json";
import esMessages from "../../../messages/es.json";
import { NoticeEmail } from "@/emails/notice";
import { sendEmail, type EmailKind } from "@/lib/email/send";
import { serverEnv } from "@/lib/env";
import type { Tables } from "@/lib/supabase/database.types";
import { formatLongDate, formatTime } from "@/lib/time";
import { guestUrl, restaurantUrl, type ReservationContext } from "./context";

/** Emails de restaurantes y reservas de mesa. Ninguna función lanza: sendEmail registra el resultado. */

type Restaurant = Tables<"restaurants">;
const RESTAURANT_FOOTER = "Bocas by Locals · Reservas de restaurantes en Bocas del Toro, Panamá.";

const target = (ctx: ReservationContext) => ({ restaurantId: ctx.restaurant.id, reservationId: ctx.reservation.id });
const when = (ctx: ReservationContext, locale: string) => ({
  date: formatLongDate(ctx.reservation.date, locale),
  time: formatTime(ctx.reservation.time, locale),
});
const waLink = (number: string, text?: string) => `https://wa.me/${number.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

// ------------------------------------------------------------------ viajero
export type GuestNotice = "received" | "confirmed" | "declined" | "cancelled" | "reminder";

export function notifyGuest(ctx: ReservationContext, variant: GuestNotice, actor = "system") {
  const { reservation, restaurant } = ctx;
  const locale = reservation.customer_locale === "es" ? "es" : "en";
  const copy = (locale === "es" ? esMessages : enMessages).tableEmails;
  const { date, time } = when(ctx, locale);
  const fill = (text: string) =>
    text
      .replaceAll("{restaurant}", restaurant.name)
      .replaceAll("{date}", date)
      .replaceAll("{time}", time)
      .replaceAll("{code}", reservation.code)
      .replaceAll("{name}", reservation.customer_name.split(" ")[0]);
  const over = variant === "declined" || variant === "cancelled";
  return sendEmail({
    to: reservation.customer_email,
    subject: fill(copy[variant].subject),
    kind: `table_guest_${variant}`,
    restaurant: target(ctx),
    actor,
    react: NoticeEmail({
      lang: locale,
      title: copy[variant].title,
      paragraphs: [fill(copy.greeting), fill(copy[variant].body)],
      fields: [
        { label: copy.restaurant, value: restaurant.name },
        { label: copy.date, value: date },
        { label: copy.time, value: time },
        { label: copy.people, value: String(reservation.people) },
        ...(over ? [] : [{ label: copy.address, value: restaurant.address }]),
        { label: copy.code, value: reservation.code },
      ],
      actions: over
        ? [{ label: copy.browse, href: `${serverEnv.siteUrl()}/${locale}/restaurants` }]
        : [
            { label: copy.manage, href: guestUrl(reservation) },
            ...(restaurant.map_url ? [{ label: copy.openMap, href: restaurant.map_url, secondary: true }] : []),
          ],
      footer: copy.footer,
    }),
  });
}

// ------------------------------------------------------------------ restaurante
function reservationFields(ctx: ReservationContext) {
  const { reservation: r } = ctx;
  const { date, time } = when(ctx, "es");
  return [
    { label: "Fecha", value: date },
    { label: "Hora", value: time },
    { label: "Personas", value: String(r.people) },
    { label: "A nombre de", value: r.customer_name },
    { label: "WhatsApp", value: r.customer_whatsapp },
    ...(r.notes ? [{ label: "Notas", value: r.notes }] : []),
    { label: "Código", value: r.code },
  ];
}

export function notifyRestaurantNew(ctx: ReservationContext, actor = "system") {
  const { date, time } = when(ctx, "es");
  return sendEmail({
    to: ctx.restaurant.email,
    subject: `Pedido de mesa para ${ctx.reservation.people} · ${date}, ${time}`,
    kind: "table_restaurant_new",
    restaurant: target(ctx),
    actor,
    react: NoticeEmail({
      lang: "es",
      title: "Tenés un pedido de mesa",
      paragraphs: [
        `Hola ${ctx.restaurant.contact_name}:`,
        "Respondé si tenés lugar, idealmente en menos de 2 horas. El viajero no recibe la confirmación hasta que digas que sí.",
      ],
      actions: [{ label: "Responder el pedido", href: restaurantUrl(ctx.reservation) }],
      fields: reservationFields(ctx),
      footer: `${RESTAURANT_FOOTER} Este link es personal, no lo reenvíes. Vence en 48 horas.`,
    }),
  });
}

export function notifyRestaurantCancelled(ctx: ReservationContext, actor = "system") {
  const { date, time } = when(ctx, "es");
  return sendEmail({
    to: ctx.restaurant.email,
    subject: `Reserva cancelada · ${ctx.reservation.customer_name} · ${date}, ${time}`,
    kind: "table_restaurant_cancelled",
    restaurant: target(ctx),
    actor,
    react: NoticeEmail({
      lang: "es",
      title: "Se canceló una reserva",
      paragraphs: ["La mesa quedó libre y ya se puede volver a reservar. No hace falta que hagas nada."],
      fields: reservationFields(ctx),
      footer: RESTAURANT_FOOTER,
    }),
  });
}

/** Mensaje de WhatsApp ya escrito para avisarle al restaurante desde el panel. */
export function restaurantWhatsAppLink(ctx: ReservationContext) {
  const { date, time } = when(ctx, "es");
  const r = ctx.reservation;
  return waLink(
    ctx.restaurant.whatsapp,
    [
      `Hola ${ctx.restaurant.contact_name}! Pedido de mesa por Bocas by Locals (${r.code}):`,
      `• ${date} · ${time}`,
      `• ${r.people} ${r.people === 1 ? "persona" : "personas"} a nombre de ${r.customer_name}`,
      r.notes ? `• Notas: ${r.notes}` : null,
      r.status === "pending" ? `Respondé acá: ${restaurantUrl(r)}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  );
}

export async function notifyRestaurantSignup(restaurant: Restaurant) {
  await sendEmail({
    to: restaurant.email,
    subject: `Recibimos la inscripción de ${restaurant.name}`,
    kind: "restaurant_signup",
    restaurant: { restaurantId: restaurant.id },
    react: NoticeEmail({
      lang: "es",
      title: "Recibimos tu inscripción",
      paragraphs: [
        `Hola ${restaurant.contact_name}:`,
        `Ya tenemos los datos de ${restaurant.name}. Los revisamos y te escribimos por WhatsApp para coordinar las fotos antes de publicarlo.`,
      ],
      footer: RESTAURANT_FOOTER,
    }),
  });
  await sendEmail({
    to: serverEnv.adminAlertEmails(),
    subject: `Restaurante nuevo por revisar: ${restaurant.name}`,
    kind: "admin_restaurant_signup",
    restaurant: { restaurantId: restaurant.id },
    react: NoticeEmail({
      lang: "es",
      title: "Se inscribió un restaurante",
      paragraphs: ["Revisá los datos, sumá las fotos y publicalo desde el panel."],
      fields: [
        { label: "Restaurante", value: restaurant.name },
        { label: "Cocina", value: restaurant.cuisine },
        { label: "Zona", value: restaurant.zone },
        { label: "Contacto", value: `${restaurant.contact_name} · ${restaurant.whatsapp} · ${restaurant.email}` },
      ],
      actions: [{ label: "Abrir en el panel", href: `${serverEnv.siteUrl()}/admin/restaurantes/${restaurant.id}` }],
      footer: "Bocas by Locals · Alerta automática del panel.",
    }),
  });
}

export function notifyRestaurantPublished(restaurant: Restaurant, actor: string) {
  return sendEmail({
    to: restaurant.email,
    subject: `${restaurant.name} ya está publicado en Bocas by Locals`,
    kind: "restaurant_published",
    restaurant: { restaurantId: restaurant.id },
    actor,
    react: NoticeEmail({
      lang: "es",
      title: "Tu restaurante ya está publicado",
      paragraphs: [
        `Hola ${restaurant.contact_name}:`,
        "Los viajeros ya pueden pedirte mesa. Cada pedido te llega a este email con un botón para confirmar o avisar que no hay lugar.",
      ],
      actions: [{ label: "Ver mi página", href: `${serverEnv.siteUrl()}/es/restaurants/${restaurant.slug}` }],
      footer: RESTAURANT_FOOTER,
    }),
  });
}

// ------------------------------------------------------------------ admins
const ADMIN_COPY = {
  new: { subject: "Pedido de mesa", title: "Nuevo pedido de mesa", intro: "Ya le avisamos al restaurante por email." },
  declined: { subject: "Sin lugar", title: "El restaurante no tiene lugar", intro: "Ya le avisamos al viajero. Si querés, ofrecele otro restaurante." },
  overdue: {
    subject: "Sin respuesta hace 2 h",
    title: "El restaurante no respondió en 2 horas",
    intro: "Escribile por WhatsApp desde el panel, o confirmá o rechazá en su nombre.",
  },
} as const;

export function alertAdminsTable(ctx: ReservationContext, variant: keyof typeof ADMIN_COPY, actor = "system") {
  const copy = ADMIN_COPY[variant];
  const kind: EmailKind = `admin_table_${variant}`;
  return sendEmail({
    to: serverEnv.adminAlertEmails(),
    subject: `${copy.subject} · ${ctx.restaurant.name} · ${ctx.reservation.code}`,
    kind,
    restaurant: target(ctx),
    actor,
    react: NoticeEmail({
      lang: "es",
      title: copy.title,
      paragraphs: [copy.intro],
      fields: [{ label: "Restaurante", value: `${ctx.restaurant.name} · ${ctx.restaurant.whatsapp}` }, ...reservationFields(ctx)],
      actions: [{ label: "Abrir en el panel", href: `${serverEnv.siteUrl()}/admin/mesas/${ctx.reservation.id}` }],
      footer: "Bocas by Locals · Alerta automática del panel.",
    }),
  });
}
