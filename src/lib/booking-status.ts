/**
 * Estados de una reserva y transiciones permitidas.
 *
 *   pending_payment → paid_pending_confirmation → confirmed → completed
 *   Salidas: declined (el proveedor no puede), refunded, cancelled (el viajero
 *   canceló el pago), expired (no pagó a tiempo).
 *
 * Regla de oro: solo "confirmed" significa confirmada para el viajero.
 */

export const BOOKING_STATUSES = [
  "pending_payment",
  "paid_pending_confirmation",
  "confirmed",
  "completed",
  "declined",
  "refunded",
  "cancelled",
  "expired",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  pending_payment: ["paid_pending_confirmation", "expired", "cancelled"],
  paid_pending_confirmation: ["confirmed", "declined", "refunded"],
  confirmed: ["completed", "refunded"],
  completed: ["refunded"],
  declined: ["refunded"],
  // Un pago que llega tarde (después de vencer/cancelar) se acepta igual: el dinero ya entró.
  expired: ["paid_pending_confirmation"],
  cancelled: ["paid_pending_confirmation"],
  refunded: [],
};

export function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && (BOOKING_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Estados desde los que se puede llegar a `to`. Se usa para updates condicionales en la base. */
export function allowedFrom(to: BookingStatus): BookingStatus[] {
  return BOOKING_STATUSES.filter((from) => TRANSITIONS[from].includes(to));
}

/** Estados que ocupan cupo (pending_payment solo si no venció). */
export const SEAT_HOLDING_STATUSES: readonly BookingStatus[] = [
  "pending_payment",
  "paid_pending_confirmation",
  "confirmed",
  "completed",
];

/** Estados con dinero cobrado que todavía se puede devolver. */
export const REFUNDABLE_STATUSES: readonly BookingStatus[] = [
  "paid_pending_confirmation",
  "confirmed",
  "completed",
  "declined",
];

/** Estados que cuentan para liquidar al proveedor. */
export const PAYABLE_STATUSES: readonly BookingStatus[] = ["confirmed", "completed"];

export const STATUS_LABEL_ES: Record<BookingStatus, string> = {
  pending_payment: "Esperando pago",
  paid_pending_confirmation: "Pagada · falta confirmar",
  confirmed: "Confirmada",
  completed: "Realizada",
  declined: "No disponible",
  refunded: "Reembolsada",
  cancelled: "Cancelada",
  expired: "Vencida",
};
