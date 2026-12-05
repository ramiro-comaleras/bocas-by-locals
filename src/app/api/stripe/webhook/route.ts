import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import { constructWebhookEvent } from "@/lib/payments/stripe";
import { processStripeEvent } from "@/lib/payments/webhook";

export const dynamic = "force-dynamic";

/**
 * Webhook de Stripe. Verifica la firma con STRIPE_WEBHOOK_SECRET sobre el cuerpo crudo,
 * procesa de forma idempotente y responde 200. Si algo falla responde 500 para que Stripe reintente.
 * Eventos: checkout.session.completed · checkout.session.expired · charge.refunded
 */
export async function POST(request: Request) {
  const secret = serverEnv.stripeWebhookSecret();
  if (!secret) {
    console.error("[stripe-webhook] STRIPE_WEBHOOK_SECRET no está configurado");
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 500 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing_signature" }, { status: 400 });

  const payload = await request.text();
  let event;
  try {
    event = constructWebhookEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  try {
    const result = await processStripeEvent(event);
    if (result.status === "in_progress") {
      // Otro intento lo está procesando: pedimos a Stripe que reintente más tarde.
      return NextResponse.json({ received: true, status: result.status }, { status: 409 });
    }
    return NextResponse.json({ received: true, status: result.status });
  } catch (error) {
    console.error("[stripe-webhook]", event.type, event.id, error);
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
