import { z } from "zod";
import { normalizeWhatsApp } from "@/lib/bookings/validation";
import { isIsoDate, isTime } from "@/lib/time";
import { hoursSchema } from "./hours";

const whatsapp = z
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
  });

const email = z.string().trim().toLowerCase().email("email").max(320);
const accept = z.literal("on", { message: "terms" });

/** Acepta "@lugar", "lugar" o el link completo de Instagram. */
const instagram = z
  .string()
  .trim()
  .max(200)
  .transform((v) => v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, ""))
  .refine((v) => v === "" || /^[A-Za-z0-9._]{1,30}$/.test(v), "instagram");

/** Datos que carga el restaurante al inscribirse (y que después se editan en el panel). */
const restaurantBase = {
  name: z.string().trim().min(2, "required").max(160),
  cuisine: z.string().trim().min(2, "required").max(80),
  zone: z.string().trim().min(2, "required").max(80),
  address: z.string().trim().min(3, "required").max(300),
  instagram,
  contact_name: z.string().trim().min(2, "required").max(200),
  whatsapp,
  email,
  hours: hoursSchema,
  seats_per_slot: z.coerce.number({ message: "number" }).int("number").min(1, "number").max(500, "number"),
  max_party: z.coerce.number({ message: "number" }).int("number").min(1, "number").max(50, "number"),
};

const partyFits = (v: { max_party: number; seats_per_slot: number }) => v.max_party <= v.seats_per_slot;
const partyIssue = { message: "party", path: ["max_party"] };

export const restaurantSignupSchema = z
  .object({
    ...restaurantBase,
    locale: z.enum(["en", "es"]),
    description: z.string().trim().min(20, "description").max(3000),
    acceptTerms: accept,
  })
  .refine(partyFits, partyIssue);

export const restaurantAdminSchema = z
  .object({
    ...restaurantBase,
    slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug").max(120).refine((s) => s !== "join", "slug"),
    description_en: z.string().trim().max(3000),
    description_es: z.string().trim().max(3000),
    map_url: z.union([z.literal(""), z.string().trim().url("url").regex(/^https?:\/\//, "url").max(1000)]),
    cover_image_url: z.string().trim().max(1000).regex(/^($|https:\/\/|http:\/\/127\.0\.0\.1|\/)/, "url"),
    blackout_dates: z.array(z.string().refine(isIsoDate, "date")).max(200),
    slot_minutes: z.coerce.number().refine((n) => [15, 30, 60].includes(n), "number"),
    min_notice_hours: z.coerce.number().int().min(0, "number").max(168, "number"),
    sort_order: z.coerce.number().int().min(0).max(9999),
    internal_notes: z.string().trim().max(5000),
  })
  .refine(partyFits, partyIssue);

export const tableReservationSchema = z.object({
  locale: z.enum(["en", "es"]),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120),
  date: z.string().refine(isIsoDate, "date"),
  time: z.string().refine(isTime, "time"),
  people: z.coerce.number().int().min(1).max(50),
  name: z.string().trim().min(2, "required").max(200),
  email,
  whatsapp,
  notes: z.string().trim().max(1000).optional().default(""),
  acceptTerms: accept,
});

export const TABLE_ERROR_CODES = [
  "NO_CAPACITY",
  "MIN_NOTICE",
  "NO_SCHEDULE",
  "TOO_FAR",
  "INVALID_PEOPLE",
  "DUPLICATE",
  "RESTAURANT_NOT_AVAILABLE",
] as const;
export type TableErrorCode = (typeof TABLE_ERROR_CODES)[number] | "RATE_LIMITED" | "UNAVAILABLE" | "generic";

export function tableErrorFromMessage(message: string | null | undefined): TableErrorCode {
  const code = /BBL:([A-Z_]+)/.exec(message ?? "")?.[1];
  return TABLE_ERROR_CODES.find((c) => c === code) ?? "generic";
}

/** Primer error de cada campo. Los campos que no llegaron cuentan como obligatorios. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const known = ["required", "email", "whatsapp", "terms", "instagram", "description", "number", "party", "days", "time", "range", "slug", "url", "date"];
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= known.includes(issue.message) ? issue.message : "required";
  return out;
}

/** El formulario manda los turnos como JSON en un campo oculto. */
export function parseJsonField(value: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(value ?? "null"));
  } catch {
    return null;
  }
}
