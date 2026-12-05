import { describe, expect, it } from "vitest";
import { computeAvailability, departureIsBookable, remainingSeats, type AvailabilityInput } from "@/lib/availability";
import { addDays, panamaNow, weekdayOf } from "@/lib/time";

// "Ahora" fijo: martes 1 de diciembre de 2026, 08:00 en Panamá (13:00 UTC).
const NOW = new Date("2026-12-01T13:00:00Z");
const TODAY = "2026-12-01";

function input(overrides: Partial<AvailabilityInput> = {}): AvailabilityInput {
  return {
    schedules: [{ weekdays: [0, 1, 2, 3, 4, 5, 6], start_time: "09:00:00", valid_from: "2026-01-01", valid_to: null }],
    blackouts: [],
    booked: [],
    capacityPerDeparture: 10,
    minNoticeHours: 14,
    minPeople: 1,
    maxPeople: 8,
    now: NOW,
    ...overrides,
  };
}

describe("anticipación mínima", () => {
  it("usa la hora de Panamá", () => {
    expect(panamaNow(NOW)).toMatchObject({ date: TODAY, time: "08:00" });
    // Mañana 09:00 está a 25 h: con 14 h de anticipación se puede.
    expect(departureIsBookable("2026-12-02", "09:00", 14, NOW)).toBe(true);
    // Hoy 20:00 está a 12 h: no se puede con 14 h.
    expect(departureIsBookable(TODAY, "20:00", 14, NOW)).toBe(false);
    // Exactamente en el límite se permite.
    expect(departureIsBookable(TODAY, "22:00", 14, NOW)).toBe(true);
  });

  it("excluye salidas dentro de la anticipación", () => {
    const days = computeAvailability(input({ minNoticeHours: 30 }));
    // 09:00 de mañana está a 25 h (< 30): el primer día disponible es pasado mañana.
    expect(days[0].date).toBe("2026-12-03");
  });

  it("con anticipación 0 incluye el mismo día si la hora no pasó", () => {
    const days = computeAvailability(input({ minNoticeHours: 0 }));
    expect(days[0].date).toBe(TODAY);
  });
});

describe("horizonte de 120 días", () => {
  it("no muestra fechas más allá de 120 días", () => {
    const days = computeAvailability(input());
    expect(days.at(-1)?.date).toBe(addDays(TODAY, 120));
    expect(days.every((d) => d.date <= addDays(TODAY, 120))).toBe(true);
  });
});

describe("horarios y bloqueos", () => {
  it("solo los días de la semana configurados (0 = domingo)", () => {
    const days = computeAvailability(input({ schedules: [{ weekdays: [6], start_time: "10:00", valid_from: "2026-01-01", valid_to: null }] }));
    expect(days.length).toBeGreaterThan(10);
    expect(days.every((d) => weekdayOf(d.date) === 6)).toBe(true);
  });

  it("respeta valid_from y valid_to", () => {
    const days = computeAvailability(
      input({ schedules: [{ weekdays: [0, 1, 2, 3, 4, 5, 6], start_time: "09:00", valid_from: "2026-12-10", valid_to: "2026-12-12" }] }),
    );
    expect(days.map((d) => d.date)).toEqual(["2026-12-10", "2026-12-11", "2026-12-12"]);
  });

  it("saca las fechas bloqueadas", () => {
    const days = computeAvailability(input({ blackouts: ["2026-12-05"] }));
    expect(days.find((d) => d.date === "2026-12-05")).toBeUndefined();
    expect(days.find((d) => d.date === "2026-12-06")).toBeDefined();
  });

  it("une horarios repetidos y los ordena", () => {
    const days = computeAvailability(
      input({
        schedules: [
          { weekdays: [3], start_time: "14:00:00", valid_from: "2026-01-01", valid_to: null },
          { weekdays: [3], start_time: "09:00:00", valid_from: "2026-01-01", valid_to: null },
          { weekdays: [3], start_time: "09:00", valid_from: "2026-01-01", valid_to: null },
        ],
      }),
    );
    expect(days[0].slots.map((s) => s.time)).toEqual(["09:00", "14:00"]);
  });
});

describe("cupos", () => {
  it("resta las personas ya reservadas de esa salida", () => {
    const booked = [
      { date: "2026-12-04", start_time: "09:00:00", people: 4 },
      { date: "2026-12-04", start_time: "09:00:00", people: 3 },
      { date: "2026-12-05", start_time: "09:00:00", people: 1 },
    ];
    expect(remainingSeats(10, booked, "2026-12-04", "09:00")).toBe(3);
    const days = computeAvailability(input({ booked }));
    const day = days.find((d) => d.date === "2026-12-04");
    expect(day?.slots[0]).toEqual({ time: "09:00", remaining: 3, maxBookable: 3 });
  });

  it("el máximo reservable no supera max_people", () => {
    const days = computeAvailability(input({ capacityPerDeparture: 20, maxPeople: 6 }));
    expect(days[0].slots[0]).toMatchObject({ remaining: 20, maxBookable: 6 });
  });

  it("oculta salidas con menos lugares que el mínimo de personas", () => {
    const booked = [{ date: "2026-12-04", start_time: "09:00", people: 9 }];
    const days = computeAvailability(input({ booked, minPeople: 2 }));
    expect(days.find((d) => d.date === "2026-12-04")).toBeUndefined();
  });

  it("salida llena no aparece", () => {
    const booked = [{ date: "2026-12-04", start_time: "09:00", people: 10 }];
    const days = computeAvailability(input({ booked }));
    expect(days.find((d) => d.date === "2026-12-04")).toBeUndefined();
  });
});
