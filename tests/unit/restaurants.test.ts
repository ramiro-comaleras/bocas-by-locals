import { describe, expect, it } from "vitest";
import { computeAvailability } from "@/lib/availability";
import { expandHours, parseHours } from "@/lib/restaurants/hours";
import { canTransitionReservation, reservationAllowedFrom } from "@/lib/restaurants/status";
import { createReservationToken, verifyReservationToken } from "@/lib/restaurants/token";
import { fieldErrorsOf, restaurantSignupSchema, tableErrorFromMessage } from "@/lib/restaurants/validation";

describe("horarios de un restaurante", () => {
  it("genera un horario por intervalo, con la última reserva incluida", () => {
    const rules = expandHours([{ weekdays: [1], from: "18:00", to: "19:30" }], 30);
    expect(rules.map((r) => r.start_time)).toEqual(["18:00", "18:30", "19:00", "19:30"]);
  });

  it("ignora turnos guardados con un formato inválido", () => {
    expect(parseHours([{ weekdays: [1], from: "22:00", to: "18:00" }])).toEqual([]);
    expect(parseHours(null)).toEqual([]);
  });

  it("descuenta las personas ya reservadas en ese horario y respeta la anticipación", () => {
    // Jueves 31-dic-2026, 16:30 en Panamá
    const days = computeAvailability({
      schedules: expandHours([{ weekdays: [4], from: "18:00", to: "20:00" }], 60),
      blackouts: [],
      booked: [{ date: "2026-12-31", start_time: "20:00:00", people: 5 }],
      capacityPerDeparture: 6,
      minNoticeHours: 2,
      minPeople: 1,
      maxPeople: 4,
      now: new Date("2026-12-31T21:30:00Z"),
      horizonDays: 1,
    });
    expect(days).toEqual([
      { date: "2026-12-31", slots: [{ time: "19:00", remaining: 6, maxBookable: 4 }, { time: "20:00", remaining: 1, maxBookable: 1 }] },
    ]);
  });
});

describe("links firmados de mesas", () => {
  const secret = "secreto-de-prueba";
  const expiresAt = new Date("2026-12-31T00:00:00Z");
  const before = new Date("2026-12-30T00:00:00Z");
  const guest = createReservationToken({ id: "r1", kind: "guest", expiresAt }, secret);

  it("vale para su propósito y vence", () => {
    expect(verifyReservationToken(guest, "guest", secret, before)).toEqual({ ok: true, id: "r1" });
    expect(verifyReservationToken(guest, "guest", secret, new Date("2027-01-01T00:00:00Z"))).toEqual({ ok: false, reason: "expired" });
  });

  it("el link del viajero no sirve para confirmar como restaurante, ni alterado", () => {
    expect(verifyReservationToken(guest, "restaurant", secret, before).ok).toBe(false);
    expect(verifyReservationToken(`x${guest}`, "guest", secret, before).ok).toBe(false);
    expect(verifyReservationToken(guest, "guest", "otro", before).ok).toBe(false);
  });
});

describe("estados de una mesa", () => {
  it("solo se confirma lo pendiente y lo cancelado no revive", () => {
    expect(reservationAllowedFrom("confirmed")).toEqual(["pending"]);
    expect(canTransitionReservation("cancelled", "confirmed")).toBe(false);
    expect(canTransitionReservation("confirmed", "cancelled")).toBe(true);
  });
});

describe("inscripción", () => {
  const valid = {
    locale: "es",
    name: "Prueba",
    cuisine: "Prueba",
    zone: "Prueba",
    address: "Calle de prueba",
    description: "Un texto de prueba con largo suficiente.",
    instagram: "https://www.instagram.com/lugar.prueba/?hl=es",
    hours: [{ weekdays: [5, 6], from: "18:00", to: "21:00" }],
    seats_per_slot: "12",
    max_party: "6",
    contact_name: "Prueba",
    email: "Prueba@Example.com",
    whatsapp: "+507 6123 4567",
    acceptTerms: "on",
  };

  it("normaliza email, WhatsApp e Instagram", () => {
    expect(restaurantSignupSchema.parse(valid)).toMatchObject({ email: "prueba@example.com", whatsapp: "+50761234567", instagram: "lugar.prueba", seats_per_slot: 12 });
  });

  it("devuelve un error entendible por campo", () => {
    const result = restaurantSignupSchema.safeParse({ ...valid, name: "", hours: [{ weekdays: [], from: "", to: "" }], acceptTerms: undefined });
    expect(result.success ? {} : fieldErrorsOf(result.error)).toMatchObject({ name: "required", hours: "days", acceptTerms: "terms" });
    const party = restaurantSignupSchema.safeParse({ ...valid, max_party: "20" });
    expect(party.success ? {} : fieldErrorsOf(party.error)).toEqual({ max_party: "party" });
  });

  it("traduce los errores de la base", () => {
    expect(tableErrorFromMessage("BBL:DUPLICATE")).toBe("DUPLICATE");
    expect(tableErrorFromMessage("otra cosa")).toBe("generic");
  });
});
