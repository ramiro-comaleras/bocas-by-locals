import { z } from "zod";
import { galleryItemSchema } from "@/lib/content/experiences";
import { parseMoneyToCents } from "@/lib/pricing";
import { isIsoDate, isTime } from "@/lib/time";

/** Formulario de experiencia del panel. Se valida en el servidor antes de guardar. */

const text = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);
const list = z.array(z.string().trim().min(1).max(300)).max(40, "Máximo 40 ítems");
const optionalUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || /^https?:\/\//.test(v) || v.startsWith("/"), "Tiene que ser un link (https://...)");

export const scheduleSchema = z
  .object({
    weekdays: z.array(z.number().int().min(0).max(6)).min(1, "Elegí al menos un día"),
    start_time: z.string().refine(isTime, "Hora inválida"),
    valid_from: z.string().refine(isIsoDate, "Fecha inválida"),
    valid_to: z.string().refine((v) => v === "" || isIsoDate(v), "Fecha inválida"),
  })
  .refine((s) => !s.valid_to || s.valid_to >= s.valid_from, { message: "“Hasta” tiene que ser posterior a “Desde”", path: ["valid_to"] });

export const blackoutSchema = z.object({
  date: z.string().refine(isIsoDate, "Fecha inválida"),
  reason: text(300),
});

export const experienceInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug: z
      .string()
      .trim()
      .min(3, "Mínimo 3 caracteres")
      .max(120)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones (ej. tour-islas)"),
    type: z.enum(["tour", "experience"]),
    provider_id: z.string().uuid("Elegí un proveedor"),
    category_id: z.union([z.string().uuid(), z.literal("")]),
    status: z.enum(["draft", "published", "archived"]),
    title_en: text(160).min(1, "Obligatorio"),
    title_es: text(160).min(1, "Obligatorio"),
    summary_en: text(160),
    summary_es: text(160),
    description_en: text(20000),
    description_es: text(20000),
    includes_en: list,
    includes_es: list,
    not_included_en: list,
    not_included_es: list,
    what_to_bring_en: list,
    what_to_bring_es: list,
    duration_minutes: z.number().int().min(1, "Mínimo 1 minuto").max(10080),
    languages: z.array(z.string().regex(/^[a-z]{2}$/)).max(10),
    meeting_point_en: text(300),
    meeting_point_es: text(300),
    meeting_point_map_url: optionalUrl,
    pricing_mode: z.enum(["per_person", "per_group"]),
    price: z.string().refine((v) => parseMoneyToCents(v) !== null, "Precio inválido (ej. 45 o 45.50)"),
    min_people: z.number().int().min(1),
    max_people: z.number().int().min(1).max(500),
    capacity_per_departure: z.number().int().min(1).max(1000),
    min_notice_hours: z.number().int().min(0).max(2160),
    cancellation_policy_en: text(5000),
    cancellation_policy_es: text(5000),
    cover_image_url: optionalUrl,
    gallery: z.array(galleryItemSchema).max(30, "Máximo 30 fotos"),
    video_url: optionalUrl,
    featured: z.boolean(),
    sort_order: z.number().int().min(-1000).max(100000),
    seo_title_en: text(70),
    seo_title_es: text(70),
    seo_description_en: text(160),
    seo_description_es: text(160),
    schedules: z.array(scheduleSchema).max(30),
    blackouts: z.array(blackoutSchema).max(400),
  })
  .superRefine((value, ctx) => {
    if (value.max_people < value.min_people) {
      ctx.addIssue({ code: "custom", path: ["max_people"], message: "Tiene que ser mayor o igual al mínimo" });
    }
    if (value.status === "published") {
      if (value.schedules.length === 0) ctx.addIssue({ code: "custom", path: ["schedules"], message: "Para publicar hace falta al menos un horario" });
      if (!value.cover_image_url && value.gallery.length === 0) {
        ctx.addIssue({ code: "custom", path: ["cover_image_url"], message: "Para publicar hace falta una foto de portada" });
      }
    }
    const dates = new Set<string>();
    value.blackouts.forEach((b, i) => {
      if (dates.has(b.date)) ctx.addIssue({ code: "custom", path: ["blackouts", i, "date"], message: "Fecha repetida" });
      dates.add(b.date);
    });
  });

export type ExperienceInput = z.infer<typeof experienceInputSchema>;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
