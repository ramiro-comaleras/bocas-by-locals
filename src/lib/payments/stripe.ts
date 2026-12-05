import "server-only";
import Stripe from "stripe";
import { isProductionDeployment, isStripeLiveKey, serverEnv } from "@/lib/env";

let cached: Stripe | null = null;

/** Cliente de Stripe con la versión de API por defecto del SDK (no se fija apiVersion). */
export function getStripe(): Stripe {
  if (cached) return cached;
  const key = serverEnv.stripeSecretKey();
  if (!key) throw new Error("STRIPE_SECRET_KEY no está configurada.");
  if (isStripeLiveKey(key) && !isProductionDeployment()) {
    // Regla del proyecto: nunca usar claves live fuera de producción.
    throw new Error("Se detectó una clave live de Stripe fuera de producción. Usá claves de prueba (sk_test_...).");
  }
  cached = new Stripe(key, { appInfo: { name: "bocas-by-locals" } });
  return cached;
}

/** Verifica la firma del webhook y devuelve el evento. No necesita la clave secreta de la API. */
export function constructWebhookEvent(payload: string, signature: string, secret: string): Stripe.Event {
  return Stripe.webhooks.constructEvent(payload, signature, secret);
}

export type { Stripe };
