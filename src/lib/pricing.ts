/**
 * Precios y comisiones. Montos SIEMPRE en centavos (enteros), en USD.
 * El cálculo con autoridad lo hace la función SQL create_pending_booking;
 * estas funciones replican la misma regla para mostrar el total en vivo,
 * el panel y las liquidaciones. Los tests verifican que coincidan.
 */

export type PricingMode = "per_person" | "per_group";

export function calculateTotal(input: { pricingMode: PricingMode; priceCents: number; people: number }) {
  const { pricingMode, priceCents, people } = input;
  if (!Number.isInteger(priceCents) || priceCents < 0) throw new Error("priceCents inválido");
  if (!Number.isInteger(people) || people < 1) throw new Error("people inválido");
  const totalCents = pricingMode === "per_person" ? priceCents * people : priceCents;
  return { unitPriceCents: priceCents, totalCents };
}

/**
 * Comisión redondeada al centavo (mitad hacia arriba, igual que round() de Postgres
 * para valores positivos). El proveedor recibe el resto, así que siempre suman el total.
 */
export function calculateCommission(totalCents: number, commissionPct: number) {
  if (!Number.isInteger(totalCents) || totalCents < 0) throw new Error("totalCents inválido");
  if (!(commissionPct >= 0 && commissionPct <= 100)) throw new Error("commissionPct inválido");
  const pctHundredths = Math.round(commissionPct * 100); // 18.5 % → 1850
  const commissionCents = Math.round((totalCents * pctHundredths) / 10000);
  return { commissionCents, providerAmountCents: totalCents - commissionCents };
}

export function quoteBooking(input: {
  pricingMode: PricingMode;
  priceCents: number;
  people: number;
  commissionPct: number;
}) {
  const { unitPriceCents, totalCents } = calculateTotal(input);
  return { unitPriceCents, totalCents, ...calculateCommission(totalCents, input.commissionPct) };
}

export function formatMoney(cents: number, locale = "en"): string {
  return new Intl.NumberFormat(locale === "es" ? "es-PA" : "en-US", {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** "12,50" o "12.50" → 1250. Devuelve null si no es un monto válido. */
export function parseMoneyToCents(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, "").replace("$", "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
