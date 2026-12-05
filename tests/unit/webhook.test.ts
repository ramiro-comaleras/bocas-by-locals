import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Webhook de Stripe con eventos FIRMADOS de prueba (Stripe.webhooks.generateTestHeaderString).
 * Se reemplazan la base (tabla stripe_events en memoria) y el servicio de reservas.
 */

const service = vi.hoisted(() => ({
  markBookingPaid: vi.fn(async () => ({ changed: true })),
  markBookingExpired: vi.fn(async () => ({ changed: true })),
  markRefundedFromStripe: vi.fn(async () => ({ changed: true })),
}));
vi.mock("@/lib/bookings/service", () => service);
vi.mock("@/lib/bookings/events", () => ({ logBookingEvent: vi.fn(async () => {}) }));

type Row = { id: string; type: string; received_at: string; processed_at: string | null; error: string | null };
const table = vi.hoisted(() => new Map<string, Row>());

vi.mock("@/lib/supabase/admin", () => {
  function from(name: string) {
    if (name !== "stripe_events") throw new Error(`tabla inesperada ${name}`);
    return {
      upsert(row: { id: string; type: string }) {
        return {
          select: async () => {
            if (table.has(row.id)) return { data: [], error: null };
            table.set(row.id, { ...row, received_at: new Date().toISOString(), processed_at: null, error: null });
            return { data: [{ id: row.id }], error: null };
          },
        };
      },
      select() {
        return {
          eq: (_column: string, id: string) => ({
            maybeSingle: async () => ({ data: table.get(id) ?? null, error: null }),
          }),
        };
      },
      update(patch: Partial<Row>) {
        return {
          eq: async (_column: string, id: string) => {
            const current = table.get(id);
            if (current) table.set(id, { ...current, ...patch });
            return { error: null };
          },
        };
      },
    };
  }
  return { createAdminClient: () => ({ from }), isSupabaseConfigured: () => true };
});

const SECRET = "whsec_test_secret";

function signedRequest(event: object, secret = SECRET) {
  const payload = JSON.stringify(event);
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  return new Request("http://localhost/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": signature, "content-type": "application/json" },
    body: payload,
  });
}

function completedEvent(id = "evt_completed_1", bookingId = "b0000000-0000-4000-8000-000000000001") {
  return {
    id,
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_123",
        object: "checkout.session",
        payment_status: "paid",
        payment_intent: "pi_test_123",
        client_reference_id: bookingId,
        metadata: { booking_id: bookingId },
      },
    },
  };
}

describe("POST /api/stripe/webhook", () => {
  beforeEach(() => {
    table.clear();
    vi.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  });

  it("procesa checkout.session.completed firmado → reserva pagada", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const response = await POST(signedRequest(completedEvent()));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ received: true, status: "processed" });
    expect(service.markBookingPaid).toHaveBeenCalledWith({
      bookingId: "b0000000-0000-4000-8000-000000000001",
      sessionId: "cs_test_123",
      paymentIntentId: "pi_test_123",
      actor: "stripe",
      eventId: "evt_completed_1",
    });
    expect(table.get("evt_completed_1")?.processed_at).toBeTruthy();
  });

  it("es idempotente: el mismo evento dos veces se procesa una sola vez", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    await POST(signedRequest(completedEvent("evt_dup")));
    const second = await POST(signedRequest(completedEvent("evt_dup")));
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ status: "duplicate" });
    expect(service.markBookingPaid).toHaveBeenCalledTimes(1);
  });

  it("rechaza firmas inválidas y pedidos sin firma", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const bad = await POST(signedRequest(completedEvent(), "whsec_otro"));
    expect(bad.status).toBe(400);
    const unsigned = await POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", body: "{}" }));
    expect(unsigned.status).toBe(400);
    expect(service.markBookingPaid).not.toHaveBeenCalled();
  });

  it("rechaza un cuerpo alterado después de firmar", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const original = signedRequest(completedEvent());
    const tampered = new Request(original.url, {
      method: "POST",
      headers: original.headers,
      body: JSON.stringify({ ...completedEvent(), id: "evt_tampered" }),
    });
    expect((await POST(tampered)).status).toBe(400);
  });

  it("checkout.session.expired → vencida (libera cupo)", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const event = completedEvent("evt_exp");
    event.type = "checkout.session.expired";
    const response = await POST(signedRequest(event));
    expect(response.status).toBe(200);
    expect(service.markBookingExpired).toHaveBeenCalledWith("b0000000-0000-4000-8000-000000000001", "stripe", "checkout_session_expired");
  });

  it("charge.refunded → reembolsada", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const response = await POST(
      signedRequest({
        id: "evt_ref",
        object: "event",
        type: "charge.refunded",
        data: { object: { id: "ch_1", object: "charge", payment_intent: "pi_test_123", amount: 5000, amount_refunded: 5000 } },
      }),
    );
    expect(response.status).toBe(200);
    expect(service.markRefundedFromStripe).toHaveBeenCalledWith({ paymentIntentId: "pi_test_123", eventId: "evt_ref", amountRefunded: 5000, amount: 5000 });
  });

  it("ignora eventos que no maneja", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    const response = await POST(signedRequest({ id: "evt_other", object: "event", type: "customer.created", data: { object: {} } }));
    expect(await response.json()).toMatchObject({ status: "ignored" });
  });

  it("si el procesamiento falla responde 500 y el reintento de Stripe vuelve a procesar", async () => {
    const { POST } = await import("@/app/api/stripe/webhook/route");
    service.markBookingPaid.mockRejectedValueOnce(new Error("base caída"));
    const failed = await POST(signedRequest(completedEvent("evt_retry")));
    expect(failed.status).toBe(500);
    expect(table.get("evt_retry")?.error).toContain("base caída");
    const retried = await POST(signedRequest(completedEvent("evt_retry")));
    expect(retried.status).toBe(200);
    expect(service.markBookingPaid).toHaveBeenCalledTimes(2);
    expect(table.get("evt_retry")?.processed_at).toBeTruthy();
  });

  it("sin STRIPE_WEBHOOK_SECRET responde 500 (mal configurado)", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const { POST } = await import("@/app/api/stripe/webhook/route");
    expect((await POST(signedRequest(completedEvent()))).status).toBe(500);
  });
});
