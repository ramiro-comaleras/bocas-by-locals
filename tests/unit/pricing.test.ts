import { describe, expect, it } from "vitest";
import { calculateCommission, calculateTotal, formatMoney, parseMoneyToCents, quoteBooking } from "@/lib/pricing";

describe("calculateTotal", () => {
  it("por persona multiplica por la cantidad de personas", () => {
    expect(calculateTotal({ pricingMode: "per_person", priceCents: 4500, people: 3 })).toEqual({
      unitPriceCents: 4500,
      totalCents: 13500,
    });
  });

  it("por grupo cobra un precio fijo sin importar las personas", () => {
    expect(calculateTotal({ pricingMode: "per_group", priceCents: 20000, people: 6 }).totalCents).toBe(20000);
    expect(calculateTotal({ pricingMode: "per_group", priceCents: 20000, people: 1 }).totalCents).toBe(20000);
  });

  it("rechaza valores inválidos", () => {
    expect(() => calculateTotal({ pricingMode: "per_person", priceCents: 10.5, people: 1 })).toThrow();
    expect(() => calculateTotal({ pricingMode: "per_person", priceCents: 1000, people: 0 })).toThrow();
    expect(() => calculateTotal({ pricingMode: "per_person", priceCents: -1, people: 1 })).toThrow();
  });
});

describe("calculateCommission", () => {
  it("18 % por defecto", () => {
    expect(calculateCommission(10000, 18)).toEqual({ commissionCents: 1800, providerAmountCents: 8200 });
  });

  it("redondea al centavo y comisión + proveedor = total", () => {
    for (const total of [1, 99, 1999, 3333, 12345, 99999]) {
      for (const pct of [0, 10, 12.5, 18, 18.5, 33.33, 100]) {
        const { commissionCents, providerAmountCents } = calculateCommission(total, pct);
        expect(Number.isInteger(commissionCents)).toBe(true);
        expect(commissionCents + providerAmountCents).toBe(total);
      }
    }
  });

  it("redondea la mitad hacia arriba como Postgres", () => {
    // 50 * 25 % = 12.5 → 13
    expect(calculateCommission(50, 25).commissionCents).toBe(13);
    // 3998 * 18.5 % = 739.63 → 740
    expect(calculateCommission(3998, 18.5).commissionCents).toBe(740);
  });

  it("rechaza porcentajes fuera de rango", () => {
    expect(() => calculateCommission(1000, -1)).toThrow();
    expect(() => calculateCommission(1000, 101)).toThrow();
  });
});

describe("quoteBooking", () => {
  it("combina total y comisión", () => {
    expect(quoteBooking({ pricingMode: "per_person", priceCents: 1999, people: 2, commissionPct: 18.5 })).toEqual({
      unitPriceCents: 1999,
      totalCents: 3998,
      commissionCents: 740,
      providerAmountCents: 3258,
    });
  });
});

describe("dinero", () => {
  it("formatea en USD", () => {
    expect(formatMoney(4500, "en")).toBe("$45");
    expect(formatMoney(4550, "en")).toBe("$45.50");
    expect(formatMoney(4550, "es")).toContain("45");
  });

  it("parsea montos escritos en el panel", () => {
    expect(parseMoneyToCents("45")).toBe(4500);
    expect(parseMoneyToCents("45.5")).toBe(4550);
    expect(parseMoneyToCents("45,50")).toBe(4550);
    expect(parseMoneyToCents("$12.05")).toBe(1205);
    expect(parseMoneyToCents("12.345")).toBeNull();
    expect(parseMoneyToCents("abc")).toBeNull();
  });
});
