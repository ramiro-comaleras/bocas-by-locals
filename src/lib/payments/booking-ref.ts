import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { bookingTokenSecret } from "@/lib/env";

/**
 * Firma corta para links que identifican una reserva sin exponerla (ej. cancel_url de Stripe,
 * página de pago simulado). Evita que alguien cancele reservas ajenas adivinando IDs.
 */
export function signBookingRef(bookingId: string): string {
  return createHmac("sha256", bookingTokenSecret()).update(`ref:${bookingId}`).digest("base64url").slice(0, 32);
}

export function verifyBookingRef(bookingId: string, signature: string | null | undefined): boolean {
  if (!signature) return false;
  const expected = Buffer.from(signBookingRef(bookingId));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
