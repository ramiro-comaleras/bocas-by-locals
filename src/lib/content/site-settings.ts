import { z } from "zod";

/**
 * Contenido editable del home (tabla site_settings, una sola fila, columna jsonb `data`).
 * El esquema tolera datos parciales: lo que falta se completa con DEFAULT_SITE_SETTINGS.
 */

const text = z.string().max(4000);
const shortText = z.string().max(300);

export const faqItemSchema = z.object({
  q_en: shortText,
  q_es: shortText,
  a_en: text,
  a_es: text,
});

export const siteSettingsSchema = z.object({
  hero: z.object({
    title_en: shortText,
    title_es: shortText,
    subtitle_en: shortText,
    subtitle_es: shortText,
    cta_label_en: z.string().max(60),
    cta_label_es: z.string().max(60),
    cta_href: z.string().max(300),
    media_type: z.enum(["image", "video"]),
    media_url: z.string().max(1000),
    video_poster_url: z.string().max(1000),
    media_alt_en: shortText,
    media_alt_es: shortText,
  }),
  featured_experience_ids: z.array(z.string().uuid()).max(12),
  about: z.object({
    title_en: shortText,
    title_es: shortText,
    teaser_en: text,
    teaser_es: text,
    body_en: text,
    body_es: text,
  }),
  faq: z.array(faqItemSchema).max(40),
  contact: z.object({
    whatsapp: z.string().max(20).regex(/^\d*$/, "Solo números, formato internacional sin +"),
    email: z.union([z.literal(""), z.string().email().max(200)]),
    instagram: z.string().max(60),
  }),
  cancellation_policy_en: text,
  cancellation_policy_es: text,
  reminder_hour: z.number().int().min(0).max(23),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type FaqItem = z.infer<typeof faqItemSchema>;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  hero: {
    title_en: "Your table in Bocas del Toro",
    title_es: "Tu mesa en Bocas del Toro",
    subtitle_en:
      "Book a table at local restaurants. Pick the day and time, the restaurant confirms, and booking is free.",
    subtitle_es:
      "Reservá mesa en los restaurantes de acá. Elegís día y hora, el restaurante te confirma y reservar no cuesta nada.",
    cta_label_en: "Book a table",
    cta_label_es: "Reservar mesa",
    cta_href: "/restaurants",
    media_type: "image",
    media_url: "/placeholders/hero.svg",
    video_poster_url: "",
    media_alt_en: "Illustration of a Caribbean island with a palm tree and turquoise water",
    media_alt_es: "Ilustración de una isla caribeña con una palmera y agua turquesa",
  },
  featured_experience_ids: [],
  about: {
    title_en: "Who we are",
    title_es: "Quiénes somos",
    teaser_en:
      "We live in Bocas del Toro. We choose every provider by hand and shoot our own photos and videos, drone included, so what you see is what you get.",
    teaser_es:
      "Vivimos en Bocas del Toro. Elegimos a mano a cada proveedor y hacemos nuestras propias fotos y videos, con dron incluido, para que lo que ves sea lo que vivís.",
    body_en:
      "Bocas by Locals is a curated platform run by people who live in Bocas del Toro, Panama.\n\nWe work with a small number of tour operators, guides and local experiences that we choose by hand. The photos and videos you see are our own, drone footage included.\n\nWhen you book, you pay securely online and the local provider confirms your spot in under 2 hours. If you have questions, write to us on WhatsApp.\n\n[COMPLETAR: historia del equipo, quiénes son y por qué crearon Bocas by Locals]",
    body_es:
      "Bocas by Locals es una plataforma curada por gente que vive en Bocas del Toro, Panamá.\n\nTrabajamos con pocos operadores de tours, guías y experiencias locales que elegimos a mano. Las fotos y los videos que ves son nuestros, incluidas las tomas con dron.\n\nCuando reservás, pagás seguro en línea y el proveedor local confirma tu lugar en menos de 2 horas. Si tenés dudas, escribinos por WhatsApp.\n\n[COMPLETAR: historia del equipo, quiénes son y por qué crearon Bocas by Locals]",
  },
  faq: [
    {
      q_en: "How do I book a table?",
      q_es: "¿Cómo reservo una mesa?",
      a_en:
        "Choose a restaurant, how many of you are going, the day and the time. The restaurant gets your request and we email you as soon as they answer. Your table is booked only when they confirm.",
      a_es:
        "Elegís el restaurante, cuántos van, el día y la hora. Al restaurante le llega tu pedido y te avisamos por email apenas responde. La mesa queda reservada recién cuando el restaurante confirma.",
    },
    {
      q_en: "Does booking a table cost anything?",
      q_es: "¿Reservar mesa tiene costo?",
      a_en: "No. We don't ask for a card to book a table. You pay at the restaurant.",
      a_es: "No. Para reservar mesa no te pedimos tarjeta. Pagás en el restaurante.",
    },
    {
      q_en: "How do I cancel a table?",
      q_es: "¿Cómo cancelo una mesa?",
      a_en: "Use the button in any of our emails about your booking. The restaurant is told right away.",
      a_es: "Con el botón que viene en cualquiera de los emails de tu reserva. Al restaurante le avisamos en el momento.",
    },
    {
      q_en: "How does booking an experience work?",
      q_es: "¿Cómo funciona la reserva de una experiencia?",
      a_en:
        "Choose an experience, a date, a time and the number of people. You pay online with Stripe and the local provider confirms within 2 hours. We email you as soon as it is confirmed.",
      a_es:
        "Elegís la experiencia, la fecha, el horario y la cantidad de personas. Pagás en línea con Stripe y el proveedor local confirma en menos de 2 horas. Te avisamos por email apenas confirma.",
    },
    {
      q_en: "Is my experience confirmed when I pay?",
      q_es: "¿Mi experiencia queda confirmada cuando pago?",
      a_en:
        "Not yet. Your payment is received, and your spot is confirmed only when the provider says yes, usually in under 2 hours. You will get a second email with all the details.",
      a_es:
        "Todavía no. El pago queda recibido y tu lugar se confirma cuando el proveedor dice que sí, en general en menos de 2 horas. Te llega un segundo email con todos los detalles.",
    },
    {
      q_en: "What happens if the provider can't do it?",
      q_es: "¿Qué pasa si el proveedor no puede?",
      a_en:
        "We contact you to offer another option. If none works for you, we refund your payment.",
      a_es:
        "Te contactamos para ofrecerte otra opción. Si ninguna te sirve, te devolvemos el dinero.",
    },
    {
      q_en: "Is paying online safe?",
      q_es: "¿Es seguro pagar en línea?",
      a_en:
        "Yes. Payments are processed by Stripe. Your card details go directly to Stripe and never reach our servers. Prices are in US dollars.",
      a_es:
        "Sí. Los pagos los procesa Stripe. Los datos de tu tarjeta van directo a Stripe y nunca pasan por nuestros servidores. Los precios están en dólares estadounidenses.",
    },
    {
      q_en: "What is the cancellation policy?",
      q_es: "¿Cuál es la política de cancelación?",
      a_en: "[DEFINIR] Each experience shows its own policy. See our general cancellation policy page.",
      a_es: "[DEFINIR] Cada experiencia muestra su propia política. Mirá nuestra página de política de cancelación general.",
    },
    {
      q_en: "How can I contact you?",
      q_es: "¿Cómo los contacto?",
      a_en: "Write to us on WhatsApp. We are locals and we answer personally.",
      a_es: "Escribinos por WhatsApp. Somos locales y respondemos personalmente.",
    },
  ],
  contact: {
    whatsapp: "",
    email: "",
    instagram: "",
  },
  cancellation_policy_en: "[DEFINIR] General cancellation policy pending.",
  cancellation_policy_es: "[DEFINIR] Política de cancelación general pendiente.",
  reminder_hour: 17,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return (override === undefined ? base : override) as T;
  }
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined || value === null) continue;
    const baseValue = (base as Record<string, unknown>)[key];
    result[key] = isPlainObject(baseValue) ? deepMerge(baseValue, value) : value;
  }
  return result as T;
}

/** Combina lo guardado con los valores por defecto y valida. Si algo es inválido, usa el default. */
export function parseSiteSettings(raw: unknown): SiteSettings {
  const merged = deepMerge(DEFAULT_SITE_SETTINGS, raw);
  const parsed = siteSettingsSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_SITE_SETTINGS;
}

export type LocalizedHero = {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  mediaType: "image" | "video";
  mediaUrl: string;
  videoPosterUrl: string;
  mediaAlt: string;
};

export function localizeHero(settings: SiteSettings, locale: string): LocalizedHero {
  const es = locale === "es";
  const h = settings.hero;
  return {
    title: es ? h.title_es : h.title_en,
    subtitle: es ? h.subtitle_es : h.subtitle_en,
    ctaLabel: es ? h.cta_label_es : h.cta_label_en,
    ctaHref: h.cta_href || "/experiences",
    mediaType: h.media_type,
    mediaUrl: h.media_url,
    videoPosterUrl: h.video_poster_url,
    mediaAlt: es ? h.media_alt_es : h.media_alt_en,
  };
}
