import { z } from "zod";
import { isIsoDate, isTime } from "@/lib/time";

/** Normaliza un WhatsApp a "+<dígitos>" (8 a 15 dígitos, con código de país). */
export function normalizeWhatsApp(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith("+") && !trimmed.startsWith("00")) return null;
  const digits = trimmed.replace(/^00/, "").replace(/[^\d]/g, "");
  if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) return null;
  return `+${digits}`;
}

export const bookingFormSchema = z.object({
  locale: z.enum(["en", "es"]),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120),
  date: z.string().refine(isIsoDate, "date"),
  time: z.string().refine(isTime, "time"),
  people: z.coerce.number().int().min(1).max(100),
  name: z.string().trim().min(2, "required").max(200),
  email: z.string().trim().toLowerCase().email("email").max(320),
  whatsapp: z
    .string()
    .trim()
    .max(30)
    .transform((value, ctx) => {
      const normalized = normalizeWhatsApp(value);
      if (!normalized) {
        ctx.addIssue({ code: "custom", message: "whatsapp" });
        return z.NEVER;
      }
      return normalized;
    }),
  stayingAt: z.string().trim().max(200).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  acceptTerms: z.literal("on", { message: "terms" }),
  // Campo trampa: los humanos no lo ven; si viene con algo, es un bot.
  website: z.string().max(0).optional().default(""),
});

export type BookingFormInput = z.infer<typeof bookingFormSchema>;

/** Traduce los errores 'BBL:<CODIGO>' de la función SQL a códigos de la UI. */
export const BOOKING_ERROR_CODES = [
  "NO_CAPACITY",
  "MIN_NOTICE",
  "NO_SCHEDULE",
  "BLACKOUT",
  "TOO_FAR",
  "INVALID_PEOPLE",
  "EXPERIENCE_NOT_AVAILABLE",
] as const;
export type BookingErrorCode = (typeof BOOKING_ERROR_CODES)[number] | "RATE_LIMITED" | "PAYMENTS_DISABLED" | "PAYMENT_ERROR" | "generic";

export function bookingErrorFromMessage(message: string | undefined | null): BookingErrorCode {
  const match = /BBL:([A-Z_]+)/.exec(message ?? "");
  const code = match?.[1];
  return code && (BOOKING_ERROR_CODES as readonly string[]).includes(code) ? (code as BookingErrorCode) : "generic";
}
