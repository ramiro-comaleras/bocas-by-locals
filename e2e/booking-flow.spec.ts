import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

/**
 * Flujo completo en PAYMENTS_MODE=mock:
 * navegar → elegir experiencia → reservar → pagar (mock) → página de éxito →
 * confirmar como proveedor (link del email) → ver la reserva confirmada en el panel.
 *
 * Requiere: app corriendo con la base semilla, .env.local con Supabase y ADMIN_EMAILS.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const adminEmail = (process.env.ADMIN_EMAILS ?? "").split(",")[0]?.trim() ?? "";
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

test.skip(!supabaseUrl || !serviceKey || !adminEmail, "Faltan NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o ADMIN_EMAILS");

const customerEmail = `e2e-${Date.now()}@example.com`;

async function pickFirstAvailable(page: Page) {
  const widget = page.locator("div.sticky").filter({ hasText: /Book this experience/ });
  await expect(widget.getByRole("button", { name: /available/ }).first()).toBeVisible();
  await widget.getByRole("button", { name: /available/ }).first().click();
  const slot = widget.getByRole("button", { name: /spots? left/ }).first();
  if (await slot.isVisible()) await slot.click();
  return widget;
}

test("reserva, pago simulado, confirmación del proveedor y panel", async ({ page }) => {
  // 1. Home → experiencias
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Explore experiences" }).first().click();
  await expect(page).toHaveURL(/\/en\/experiences$/);

  // 2. Elegir la experiencia de ejemplo
  await page.getByRole("link", { name: "[EJEMPLO] Island hopping tour" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "[EJEMPLO] Island hopping tour" })).toBeVisible();

  // 3. Fecha, horario y 2 personas → total en vivo
  const widget = await pickFirstAvailable(page);
  await widget.getByRole("button", { name: "Add a person" }).click();
  await expect(widget.getByText("$20")).toBeVisible();
  await widget.getByRole("link", { name: "Continue" }).click();

  // 4. Formulario
  await expect(page).toHaveURL(/\/en\/book\/ejemplo-island-hopping\?/);
  await page.getByLabel("Full name").fill("E2E Traveler");
  await page.getByLabel("Email").fill(customerEmail);
  await page.getByLabel("WhatsApp with country code").fill("+1 555 123 4567");
  await page.getByLabel("Where are you staying? (optional)").fill("Casa de prueba");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Pay \$20 securely/ }).click();

  // 5. Pago simulado
  await expect(page).toHaveURL(/\/en\/checkout\/mock\?session_id=mock_cs_/);
  await page.getByRole("button", { name: "Simulate successful payment" }).click();

  // 6. Página de éxito
  await expect(page).toHaveURL(/\/en\/checkout\/success\?session_id=/);
  await expect(page.getByRole("heading", { name: "Payment received" })).toBeVisible();
  await expect(page.getByText("The provider confirms in under 2 hours")).toBeVisible();
  const code = (await page.getByTestId("booking-code").innerText()).trim();
  expect(code).toMatch(/^BBL-/);

  // 7. Estado y emails en la base
  const { data: booking } = await admin.from("bookings").select("*").eq("code", code).single();
  expect(booking?.status).toBe("paid_pending_confirmation");
  expect(booking?.total_cents).toBe(2000);
  expect(booking?.provider_notified_at).toBeTruthy();

  const { data: events } = await admin.from("booking_events").select("type,payload").eq("booking_id", booking!.id);
  const providerEmail = events?.find(
    (e) => (e.type === "email_logged" || e.type === "email_sent") && (e.payload as { kind?: string }).kind === "provider_new_booking",
  );
  expect(providerEmail, "se envió el email al proveedor").toBeTruthy();
  const adminAlert = events?.find((e) => (e.payload as { kind?: string }).kind === "admin_new_booking");
  expect(adminAlert, "se alertó a las admins").toBeTruthy();
  const customerPaid = events?.find((e) => (e.payload as { kind?: string }).kind === "customer_paid");
  expect(customerPaid, "se avisó al viajero").toBeTruthy();

  // 8. El proveedor abre el link "Confirmo" del email
  const emailText = String((providerEmail!.payload as { text?: string }).text ?? "");
  const confirmLink = emailText.match(/https?:\/\/[^\s\]]+\/p\/[A-Za-z0-9._-]+/g)?.[0];
  expect(confirmLink, "el email trae el link firmado").toBeTruthy();
  await page.goto(new URL(confirmLink!).pathname);
  await expect(page.getByText(`Reserva ${code}`)).toBeVisible();
  await page.getByRole("button", { name: "Confirmo" }).click();
  await expect(page.getByRole("heading", { name: /Reserva confirmada/ })).toBeVisible();

  // El link es de un solo uso
  await page.goto(new URL(confirmLink!).pathname);
  await expect(page.getByRole("heading", { name: "Este link ya se usó." })).toBeVisible();

  const { data: confirmed } = await admin.from("bookings").select("status,confirmed_at").eq("code", code).single();
  expect(confirmed?.status).toBe("confirmed");
  const { data: after } = await admin.from("booking_events").select("type,payload").eq("booking_id", booking!.id);
  expect(after?.some((e) => (e.payload as { kind?: string }).kind === "customer_confirmed")).toBe(true);

  // 9. Panel: entrar con magic link y ver la reserva confirmada
  const { data: link, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: adminEmail });
  expect(error).toBeNull();
  await page.goto(`/auth/confirm?token_hash=${link?.properties?.hashed_token}&type=magiclink&next=/admin/reservas/${booking!.id}`);
  await expect(page.getByRole("heading", { name: new RegExp(code) })).toBeVisible();
  await expect(page.getByText("Confirmada").first()).toBeVisible();
});

test("cancelar el pago libera el cupo y vuelve a la experiencia", async ({ page }) => {
  await page.goto("/en/experiences/ejemplo-bioluminescence");
  const widget = await pickFirstAvailable(page);
  await widget.getByRole("link", { name: "Continue" }).click();
  await page.getByLabel("Full name").fill("E2E Cancel");
  await page.getByLabel("Email").fill(`cancel-${customerEmail}`);
  await page.getByLabel("WhatsApp with country code").fill("+507 6123 4567");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Pay .* securely/ }).click();
  await expect(page).toHaveURL(/checkout\/mock/);
  await page.getByRole("link", { name: "Cancel and go back" }).click();
  await expect(page).toHaveURL(/\/en\/experiences\/ejemplo-bioluminescence\?checkout=cancelled/);
  await expect(page.getByText("you weren't charged")).toBeVisible();
  const { data } = await admin.from("bookings").select("status").eq("customer_email", `cancel-${customerEmail}`).single();
  expect(data?.status).toBe("cancelled");
});

test("validación del formulario y campo trampa", async ({ page }) => {
  await page.goto("/en/experiences/ejemplo-island-hopping");
  const widget = await pickFirstAvailable(page);
  await widget.getByRole("link", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Pay .* securely/ }).click();
  await expect(page.getByText("This field is required.")).toBeVisible();
  await expect(page.getByText("You need to accept the terms to continue.")).toBeVisible();
  await page.getByLabel("Full name").fill("E2E");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("WhatsApp with country code").fill("6123");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Pay .* securely/ }).click();
  await expect(page.getByText("Enter a valid email.")).toBeVisible();
  await expect(page.getByText(/Enter your WhatsApp number with country code/)).toBeVisible();
});
