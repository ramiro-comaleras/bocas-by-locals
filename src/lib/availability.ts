import { addDays, panamaNow, panamaToUtc, shortTime, weekdayOf, type IsoDate } from "./time";

/**
 * Disponibilidad para el calendario de la ficha (próximos 120 días).
 * Misma regla que create_pending_booking en SQL (que es la autoridad al reservar):
 *   - horario que corresponde al día de la semana y está vigente,
 *   - fecha no bloqueada,
 *   - salida posterior a ahora + anticipación mínima (hora de Panamá),
 *   - cupo restante ≥ mínimo de personas.
 */

export const BOOKING_HORIZON_DAYS = 120;

export type ScheduleRule = {
  weekdays: number[];
  start_time: string;
  valid_from: IsoDate;
  valid_to: IsoDate | null;
};

export type BookedSeats = { date: IsoDate; start_time: string; people: number };

export type AvailabilityInput = {
  schedules: ScheduleRule[];
  blackouts: IsoDate[];
  booked: BookedSeats[];
  capacityPerDeparture: number;
  minNoticeHours: number;
  minPeople: number;
  maxPeople: number;
  now?: Date;
  horizonDays?: number;
};

export type Slot = { time: string; remaining: number; maxBookable: number };
export type AvailableDay = { date: IsoDate; slots: Slot[] };

export function departureIsBookable(date: IsoDate, time: string, minNoticeHours: number, now: Date = new Date()) {
  return panamaToUtc(date, time).getTime() >= now.getTime() + minNoticeHours * 3600_000;
}

export function remainingSeats(capacity: number, booked: BookedSeats[], date: IsoDate, time: string): number {
  const taken = booked
    .filter((b) => b.date === date && shortTime(b.start_time) === shortTime(time))
    .reduce((sum, b) => sum + b.people, 0);
  return Math.max(0, capacity - taken);
}

export function computeAvailability(input: AvailabilityInput): AvailableDay[] {
  const now = input.now ?? new Date();
  const horizon = input.horizonDays ?? BOOKING_HORIZON_DAYS;
  const today = panamaNow(now).date;
  const blackouts = new Set(input.blackouts);
  const days: AvailableDay[] = [];

  for (let offset = 0; offset <= horizon; offset++) {
    const date = addDays(today, offset);
    if (blackouts.has(date)) continue;
    const dow = weekdayOf(date);

    const times = new Set<string>();
    for (const rule of input.schedules) {
      if (!rule.weekdays.includes(dow)) continue;
      if (rule.valid_from > date) continue;
      if (rule.valid_to && rule.valid_to < date) continue;
      times.add(shortTime(rule.start_time));
    }

    const slots: Slot[] = [];
    for (const time of [...times].sort()) {
      if (!departureIsBookable(date, time, input.minNoticeHours, now)) continue;
      const remaining = remainingSeats(input.capacityPerDeparture, input.booked, date, time);
      if (remaining < input.minPeople) continue;
      slots.push({ time, remaining, maxBookable: Math.min(remaining, input.maxPeople) });
    }
    if (slots.length > 0) days.push({ date, slots });
  }
  return days;
}
