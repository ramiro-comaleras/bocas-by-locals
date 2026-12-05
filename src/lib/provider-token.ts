import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Links firmados para que el proveedor confirme o rechace una reserva.
 * Token = base64url(payload JSON) + "." + base64url(HMAC-SHA256).
 * Vencen a las 48 h. El "un solo uso" se garantiza en la base (tabla used_provider_tokens).
 */

export const PROVIDER_TOKEN_TTL_SECONDS = 48 * 3600;

export type ProviderAction = "confirm" | "decline";

export type ProviderTokenPayload = {
  v: 1;
  b: string; // booking id
  a: ProviderAction; // acción sugerida (botón del email)
  exp: number; // segundos unix
  jti: string; // id único del token
};

export type VerifyResult =
  | { ok: true; payload: ProviderTokenPayload }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createProviderToken(
  input: { bookingId: string; action: ProviderAction; now?: Date; ttlSeconds?: number },
  secret: string,
): string {
  const nowSeconds = Math.floor((input.now ?? new Date()).getTime() / 1000);
  const payload: ProviderTokenPayload = {
    v: 1,
    b: input.bookingId,
    a: input.action,
    exp: nowSeconds + (input.ttlSeconds ?? PROVIDER_TOKEN_TTL_SECONDS),
    jti: randomBytes(16).toString("hex"),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyProviderToken(token: string, secret: string, now: Date = new Date()): VerifyResult {
  if (typeof token !== "string" || token.length > 1000) return { ok: false, reason: "malformed" };
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: "malformed" };
  const [body, signature] = parts;

  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "bad_signature" };
  }

  let payload: ProviderTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as ProviderTokenPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (
    payload?.v !== 1 ||
    typeof payload.b !== "string" ||
    (payload.a !== "confirm" && payload.a !== "decline") ||
    typeof payload.exp !== "number" ||
    typeof payload.jti !== "string"
  ) {
    return { ok: false, reason: "malformed" };
  }
  if (payload.exp * 1000 < now.getTime()) return { ok: false, reason: "expired" };
  return { ok: true, payload };
}
