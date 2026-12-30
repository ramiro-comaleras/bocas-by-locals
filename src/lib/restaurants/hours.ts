import { z } from "zod";
import type { ScheduleRule } from "@/lib/availability";

/** Turnos de reserva: `from` y `to` son la primera y la última hora en la que se puede reservar. */
export const hoursSchema = z
  .array(
    z
      .object({
        weekdays: z.array(z.number().int().min(0).max(6)).min(1, "days").max(7),
        from: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time"),
        to: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time"),
      })
      .refine((rule) => rule.to >= rule.from, "range"),
  )
  .min(1, "days")
  .max(14);

export type HoursRule = z.infer<typeof hoursSchema>[number];

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Lo guardado en la base (jsonb) → turnos válidos. Si algo no cierra, no ofrece horarios. */
export function parseHours(value: unknown): HoursRule[] {
  const parsed = hoursSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

/** Turnos → un horario por cada `slotMinutes`, con el formato de computeAvailability. */
export function expandHours(hours: HoursRule[], slotMinutes: number): ScheduleRule[] {
  return hours.flatMap((rule) => {
    const out: ScheduleRule[] = [];
    for (let m = toMinutes(rule.from); m <= toMinutes(rule.to); m += slotMinutes) {
      out.push({ weekdays: rule.weekdays, start_time: toTime(m), valid_from: "2000-01-01", valid_to: null });
    }
    return out;
  });
}
