import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Links firmados de una reserva de mesa.
 *  - "restaurant": confirmar o rechazar. Vence a las 48 h y deja de servir cuando la reserva ya no está pendiente.
 *  - "guest": ver el estado y cancelar. Vence un día después de la reserva.
 * El propósito va dentro de la firma: un link de viajero nunca sirve para confirmar.
 */
export type ReservationTokenKind = "restaurant" | "guest";
export const RESTAURANT_TOKEN_TTL_SECONDS = 48 * 3600;

const sign = (body: string, kind: ReservationTokenKind, secret: string) =>
  createHmac("sha256", secret).update(`table-reservation:${kind}:${body}`).digest("base64url");

export function createReservationToken(input: { id: string; kind: ReservationTokenKind; expiresAt: Date }, secret: string): string {
  const body = Buffer.from(JSON.stringify({ r: input.id, exp: Math.floor(input.expiresAt.getTime() / 1000) })).toString("base64url");
  return `${body}.${sign(body, input.kind, secret)}`;
}

export type ReservationTokenResult = { ok: true; id: string } | { ok: false; reason: "invalid" | "expired" };

export function verifyReservationToken(token: string, kind: ReservationTokenKind, secret: string, now = new Date()): ReservationTokenResult {
  const parts = token.length <= 600 ? token.split(".") : [];
  if (parts.length !== 2) return { ok: false, reason: "invalid" };
  const expected = Buffer.from(sign(parts[0], kind, secret));
  const given = Buffer.from(parts[1]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: "invalid" };
  try {
    const payload = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as { r?: unknown; exp?: unknown };
    if (typeof payload.r !== "string" || typeof payload.exp !== "number") return { ok: false, reason: "invalid" };
    return payload.exp * 1000 < now.getTime() ? { ok: false, reason: "expired" } : { ok: true, id: payload.r };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}
