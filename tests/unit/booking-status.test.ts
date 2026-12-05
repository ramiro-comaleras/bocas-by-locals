import { describe, expect, it } from "vitest";
import { allowedFrom, BOOKING_STATUSES, canTransition, isBookingStatus } from "@/lib/booking-status";

describe("transiciones de estado", () => {
  it("camino feliz", () => {
    expect(canTransition("pending_payment", "paid_pending_confirmation")).toBe(true);
    expect(canTransition("paid_pending_confirmation", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "completed")).toBe(true);
  });

  it("regla de oro: no se confirma sin pagar", () => {
    expect(canTransition("pending_payment", "confirmed")).toBe(false);
    expect(canTransition("expired", "confirmed")).toBe(false);
  });

  it("salidas alternativas", () => {
    expect(canTransition("pending_payment", "expired")).toBe(true);
    expect(canTransition("pending_payment", "cancelled")).toBe(true);
    expect(canTransition("paid_pending_confirmation", "declined")).toBe(true);
    expect(canTransition("declined", "refunded")).toBe(true);
    expect(canTransition("confirmed", "refunded")).toBe(true);
  });

  it("pago tardío después de vencer se acepta", () => {
    expect(canTransition("expired", "paid_pending_confirmation")).toBe(true);
  });

  it("refunded es final", () => {
    for (const to of BOOKING_STATUSES) expect(canTransition("refunded", to)).toBe(false);
  });

  it("no se puede volver a pending_payment ni saltar a completed", () => {
    for (const from of BOOKING_STATUSES) expect(canTransition(from, "pending_payment")).toBe(false);
    expect(canTransition("paid_pending_confirmation", "completed")).toBe(false);
  });

  it("allowedFrom devuelve los orígenes válidos", () => {
    expect(allowedFrom("confirmed")).toEqual(["paid_pending_confirmation"]);
    expect(allowedFrom("paid_pending_confirmation").sort()).toEqual(["cancelled", "expired", "pending_payment"]);
    expect(allowedFrom("refunded").sort()).toEqual(["completed", "confirmed", "declined", "paid_pending_confirmation"]);
  });

  it("isBookingStatus", () => {
    expect(isBookingStatus("confirmed")).toBe(true);
    expect(isBookingStatus("borrado")).toBe(false);
  });
});
