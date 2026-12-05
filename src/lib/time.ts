/**
 * Fechas y horas del negocio, siempre en America/Panama.
 * Panamá usa UTC-5 todo el año (sin horario de verano desde 1908), así que la
 * conversión es aritmética fija. Las fechas se manejan como texto 'YYYY-MM-DD'
 * y las horas como 'HH:MM' o 'HH:MM:SS', igual que en Postgres.
 */

export const BUSINESS_TIME_ZONE = "America/Panama";
const PANAMA_OFFSET_HOURS = -5;

export type IsoDate = string; // YYYY-MM-DD

const pad = (n: number) => String(n).padStart(2, "0");

/** Fecha y hora actual en Panamá. */
export function panamaNow(now: Date = new Date()): { date: IsoDate; time: string; hour: number } {
  const local = new Date(now.getTime() + PANAMA_OFFSET_HOURS * 3600_000);
  const date = `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`;
  return { date, time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`, hour: local.getUTCHours() };
}

/** Convierte una fecha y hora local de Panamá a un instante UTC. */
export function panamaToUtc(date: IsoDate, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm = 0, ss = 0] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh - PANAMA_OFFSET_HOURS, mm, ss));
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number);
  const result = new Date(Date.UTC(y, m - 1, d + days));
  return `${result.getUTCFullYear()}-${pad(result.getUTCMonth() + 1)}-${pad(result.getUTCDate())}`;
}

/** Día de la semana: 0 = domingo ... 6 = sábado (igual que extract(dow) de Postgres). */
export function weekdayOf(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** 'HH:MM:SS' o 'HH:MM' → 'HH:MM'. */
export function shortTime(time: string): string {
  return time.slice(0, 5);
}

export function isTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);
}

export function firstDayOfMonth(date: IsoDate): IsoDate {
  return `${date.slice(0, 7)}-01`;
}

export function lastDayOfMonth(date: IsoDate): IsoDate {
  const [y, m] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${date.slice(0, 7)}-${pad(last)}`;
}

/** Mayúscula solo en la primera letra ("Sábado, 12 de diciembre"). */
export function capitalizeFirst(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** "Sábado, 12 de diciembre de 2026" / "Saturday, December 12, 2026" */
export function formatLongDate(date: IsoDate, locale: string): string {
  return capitalizeFirst(new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(panamaToUtc(date, "12:00")));
}

export function formatShortDate(date: IsoDate, locale: string): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(panamaToUtc(date, "12:00"));
}

/** Hora para mostrar: "9:00 a. m." / "9:00 AM". */
export function formatTime(time: string, locale: string): string {
  const [hh, mm] = time.split(":").map(Number);
  return new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2000, 0, 1, hh, mm)));
}

/** Fecha y hora de un instante (timestamptz) en hora de Panamá. */
export function formatDateTimePanama(iso: string | Date, locale = "es"): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-PA" : "en-US", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(typeof iso === "string" ? new Date(iso) : iso);
}
