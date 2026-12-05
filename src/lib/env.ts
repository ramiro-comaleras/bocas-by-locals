import "server-only";

/**
 * Lectura centralizada de variables de entorno del servidor.
 * Todo se lee en el momento (funciones), así los tests pueden cambiar process.env.
 * Si falta una clave, el sistema degrada con gracia (ver sección 3 del prompt y README).
 */

function read(name: string): string | undefined {
  const value = process.env[name];
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function list(name: string): string[] {
  return (read(name) ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export const serverEnv = {
  siteUrl: () => (read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: () => read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => read("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: () => read("SUPABASE_SERVICE_ROLE_KEY"),
  stripeSecretKey: () => read("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: () => read("STRIPE_WEBHOOK_SECRET"),
  paymentsMode: () => read("PAYMENTS_MODE") ?? "stripe",
  allowMockPayments: () => read("ALLOW_MOCK_PAYMENTS") === "true",
  resendApiKey: () => read("RESEND_API_KEY"),
  emailFrom: () => read("EMAIL_FROM") ?? "Bocas by Locals <reservas@example.com>",
  devEmailOverride: () => read("DEV_EMAIL_OVERRIDE"),
  adminEmails: () => list("ADMIN_EMAILS"),
  adminAlertEmails: () => {
    const alerts = list("ADMIN_ALERT_EMAILS");
    return alerts.length > 0 ? alerts : list("ADMIN_EMAILS");
  },
  whatsappNumber: () => read("NEXT_PUBLIC_WHATSAPP_NUMBER"),
  bookingTokenSecret: () => read("BOOKING_TOKEN_SECRET"),
  cronSecret: () => read("CRON_SECRET"),
  whatsappCloudToken: () => read("WHATSAPP_CLOUD_TOKEN"),
  whatsappPhoneNumberId: () => read("WHATSAPP_PHONE_NUMBER_ID"),
  whatsappTemplateNewBooking: () => read("WHATSAPP_TEMPLATE_NEW_BOOKING"),
};

/** Producción real: despliegue de producción en Vercel, o NODE_ENV=production fuera de tests. */
export function isProductionDeployment(): boolean {
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === "production";
  return process.env.NODE_ENV === "production";
}

export type PaymentsMode = "stripe" | "mock" | "disabled";

/**
 * Modo de pagos efectivo.
 * - "stripe": hay STRIPE_SECRET_KEY y PAYMENTS_MODE=stripe.
 * - "mock": pedido explícitamente o falta Stripe, y NO es producción.
 *   (En un build local de producción, solo con ALLOW_MOCK_PAYMENTS=true; en Vercel production, nunca.)
 * - "disabled": producción sin Stripe configurado. Las reservas se rechazan con un mensaje claro.
 */
export function getPaymentsMode(): PaymentsMode {
  const requested = serverEnv.paymentsMode();
  const hasStripe = !!serverEnv.stripeSecretKey();
  if (requested === "stripe" && hasStripe) return "stripe";

  const vercelProd = process.env.VERCEL_ENV === "production";
  const nodeProd = process.env.NODE_ENV === "production";
  const mockAllowed = !vercelProd && (!nodeProd || serverEnv.allowMockPayments());
  return mockAllowed ? "mock" : "disabled";
}

export function isStripeLiveKey(key: string | undefined): boolean {
  return !!key && (key.startsWith("sk_live_") || key.startsWith("rk_live_"));
}

export function bookingTokenSecret(): string {
  const secret = serverEnv.bookingTokenSecret();
  if (secret) return secret;
  if (isProductionDeployment()) {
    throw new Error("BOOKING_TOKEN_SECRET no está configurado");
  }
  // Solo desarrollo: secreto fijo para poder probar sin configurar nada.
  return "dev-only-booking-token-secret-change-me";
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return serverEnv.adminEmails().includes(email.trim().toLowerCase());
}
