/**
 * Estados de una reserva de mesa.
 *
 *   pending → confirmed → completed | no_show
 *   Salidas: declined (el restaurante no tiene lugar), cancelled, expired (pasó la hora sin respuesta).
 *
 * Regla de oro: solo "confirmed" significa confirmada para el viajero.
 */
export const RESERVATION_STATUSES = ["pending", "confirmed", "completed", "no_show", "declined", "cancelled", "expired"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

const TRANSITIONS: Record<ReservationStatus, readonly ReservationStatus[]> = {
  pending: ["confirmed", "declined", "cancelled", "expired"],
  confirmed: ["completed", "no_show", "cancelled"],
  completed: ["no_show"],
  no_show: ["completed"],
  declined: [],
  cancelled: [],
  expired: [],
};

export function isReservationStatus(value: unknown): value is ReservationStatus {
  return typeof value === "string" && (RESERVATION_STATUSES as readonly string[]).includes(value);
}

export function canTransitionReservation(from: ReservationStatus, to: ReservationStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function reservationAllowedFrom(to: ReservationStatus): ReservationStatus[] {
  return RESERVATION_STATUSES.filter((from) => TRANSITIONS[from].includes(to));
}

export const RESERVATION_LABEL_ES: Record<ReservationStatus, string> = {
  pending: "Falta confirmar",
  confirmed: "Confirmada",
  completed: "Realizada",
  no_show: "No vino",
  declined: "Sin lugar",
  cancelled: "Cancelada",
  expired: "Sin respuesta",
};

export const RESTAURANT_STATUSES = ["pending", "published", "paused", "rejected"] as const;
export type RestaurantStatus = (typeof RESTAURANT_STATUSES)[number];

export const RESTAURANT_LABEL_ES: Record<RestaurantStatus, string> = {
  pending: "Por revisar",
  published: "Publicado",
  paused: "Pausado",
  rejected: "Rechazado",
};
