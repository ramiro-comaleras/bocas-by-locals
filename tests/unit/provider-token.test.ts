import { describe, expect, it } from "vitest";
import { createProviderToken, verifyProviderToken } from "@/lib/provider-token";

const SECRET = "test-secret-0123456789";
const BOOKING = "3f1c2b8e-6d1a-4a5f-9a77-0f1e2d3c4b5a";

describe("tokens del proveedor", () => {
  it("firma y verifica", () => {
    const token = createProviderToken({ bookingId: BOOKING, action: "confirm" }, SECRET);
    const result = verifyProviderToken(token, SECRET);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.b).toBe(BOOKING);
      expect(result.payload.a).toBe("confirm");
      expect(result.payload.jti).toMatch(/^[0-9a-f]{32}$/);
    }
  });

  it("cada token tiene un id único (para uso único)", () => {
    const a = createProviderToken({ bookingId: BOOKING, action: "confirm" }, SECRET);
    const b = createProviderToken({ bookingId: BOOKING, action: "confirm" }, SECRET);
    expect(a).not.toBe(b);
  });

  it("vence a las 48 horas", () => {
    const issued = new Date("2026-12-01T12:00:00Z");
    const token = createProviderToken({ bookingId: BOOKING, action: "decline", now: issued }, SECRET);
    expect(verifyProviderToken(token, SECRET, new Date("2026-12-03T11:59:00Z")).ok).toBe(true);
    expect(verifyProviderToken(token, SECRET, new Date("2026-12-03T12:01:00Z"))).toEqual({ ok: false, reason: "expired" });
  });

  it("rechaza firmas alteradas o con otro secreto", () => {
    const token = createProviderToken({ bookingId: BOOKING, action: "confirm" }, SECRET);
    expect(verifyProviderToken(token, "otro-secreto")).toEqual({ ok: false, reason: "bad_signature" });
    const [body, signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url").toString()), a: "decline" })).toString("base64url");
    expect(verifyProviderToken(`${forged}.${signature}`, SECRET)).toEqual({ ok: false, reason: "bad_signature" });
  });

  it("rechaza basura", () => {
    expect(verifyProviderToken("", SECRET).ok).toBe(false);
    expect(verifyProviderToken("abc", SECRET).ok).toBe(false);
    expect(verifyProviderToken("a.b.c", SECRET).ok).toBe(false);
    expect(verifyProviderToken("x".repeat(2000), SECRET).ok).toBe(false);
  });
});
