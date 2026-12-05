import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

/**
 * Panel de administración: login con magic link, editar el home, registrar una liquidación,
 * categorías y exportes CSV. Usa la base semilla local y deja los textos como estaban.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const adminEmail = (process.env.ADMIN_EMAILS ?? "").split(",")[0]?.trim() ?? "";
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

test.skip(!supabaseUrl || !serviceKey || !adminEmail, "Faltan NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o ADMIN_EMAILS");

const PROVIDER_ID = "a0000000-0000-4000-8000-000000000001";
const EXPERIENCE_ID = "e0000000-0000-4000-8000-000000000001";

async function login(page: Page, next = "/admin") {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: adminEmail });
  expect(error).toBeNull();
  await page.goto(`/auth/confirm?token_hash=${data?.properties?.hashed_token}&type=magiclink&next=${encodeURIComponent(next)}`);
}

// PNG de 8×8 px generado en memoria (portada de prueba)
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGOwOLYFK2IYWhIARj5sgUJAg8AAAAAASUVORK5CYII=",
  "base64",
);

function yesterdayInPanama(): string {
  const now = new Date(Date.now() - 5 * 3600_000 - 24 * 3600_000);
  return now.toISOString().slice(0, 10);
}

test("sin sesión, el panel pide entrar", async ({ page }) => {
  await page.goto("/admin/reservas");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: /Entrar al panel/ })).toBeVisible();
});

test("cambiar el hero (texto y foto) y las destacadas del home", async ({ page }) => {
  await login(page, "/admin/contenido");
  const title = page.getByLabel("Título").first();
  const original = await title.inputValue();
  const marker = `Prueba e2e ${Date.now()}`;

  const mediaLink = page.locator('input[placeholder^="…o pegá un link"]').first();
  const originalMedia = await mediaLink.inputValue();

  await title.fill(marker);
  // Nueva foto del hero subida desde el panel
  await page.locator('input[type="file"]').first().setInputFiles({ name: "hero.png", mimeType: "image/png", buffer: PNG });
  await expect(mediaLink).toHaveValue(/\/media\/hero\//);
  const heroUrl = await mediaLink.inputValue();
  // Sacar la primera destacada
  const featuredCard = () => page.locator("section").filter({ has: page.getByRole("heading", { name: "Experiencias destacadas" }) });
  const firstFeatured = featuredCard().locator("ol li").first();
  const removedTitle = (await firstFeatured.locator("span.flex-1").innerText()).trim();
  await firstFeatured.getByRole("button", { name: "Quitar de destacadas" }).click();
  await page.getByRole("button", { name: "Guardar contenido" }).click();
  await expect(page.getByText("Contenido guardado")).toBeVisible();

  await page.goto("/es");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(marker);
  const heroFile = heroUrl.split("/").pop()!;
  await expect(page.locator(`img[src*="${encodeURIComponent(heroFile)}"], img[src*="${heroFile}"]`).first()).toBeAttached();
  await expect(page.locator("#featured-title").locator("xpath=ancestor::section[1]").getByText(removedTitle)).toHaveCount(0);

  // Dejarlo como estaba
  await page.goto("/admin/contenido");
  await page.getByLabel("Título").first().fill(original);
  await page.locator('input[placeholder^="…o pegá un link"]').first().fill(originalMedia);
  await page.getByLabel("Agregar destacada").selectOption({ label: removedTitle });
  const featuredItems = featuredCard().locator("ol li");
  // Volver a ponerla primera
  for (let i = (await featuredItems.count()) - 1; i > 0; i--) await featuredItems.nth(i).getByRole("button", { name: "Subir" }).click();
  await page.getByRole("button", { name: "Guardar contenido" }).click();
  await expect(page.getByText("Contenido guardado")).toBeVisible();
});

test("crear proveedor y experiencia con foto, publicarla y verla en inglés y español", async ({ page }) => {
  const stamp = Date.now();
  const slug = `e2e-${stamp}`;
  const providerName = `Proveedor e2e ${stamp}`;

  await login(page, "/admin/proveedores/nuevo");
  await page.getByLabel("Nombre del proveedor").fill(providerName);
  await page.getByLabel(/^Email/).fill(`proveedor-${stamp}@example.com`);
  await page.getByLabel("WhatsApp").fill("+50761234567");
  await page.getByRole("button", { name: "Guardar proveedor" }).click();
  await expect(page.getByText(`Proveedor "${providerName}" guardado.`)).toBeVisible();

  await page.goto("/admin/experiencias/nueva");
  await page.locator("#f-provider").selectOption({ label: providerName });
  await page.locator("#f-slug").fill(slug);
  await page.locator("#f-title_es").fill("Tour de prueba e2e");
  await page.getByRole("tab", { name: "English" }).click();
  await page.locator("#f-title_en").fill("E2E test tour");
  await page.locator("#f-price").fill("30");

  // Portada: se achica en el navegador y se sube con una URL firmada
  await page.locator('input[type="file"]').first().setInputFiles({ name: "portada.png", mimeType: "image/png", buffer: PNG });
  await expect(page.locator('input[placeholder^="…o pegá un link"]').first()).toHaveValue(/\/storage\/v1\/object\/public\/media\/experiences\/.+\.(webp|png)$/);

  await page.getByRole("button", { name: "Agregar horario" }).click();
  await page.locator("#f-status").selectOption("published");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Experiencia guardada.")).toBeVisible();

  await page.goto(`/en/experiences/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("E2E test tour");
  await expect(page.getByText("Book this experience").first()).toBeVisible();
  await expect(page.getByText(providerName)).toBeVisible();
  await page.goto(`/es/experiences/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tour de prueba e2e");

  // Limpieza: archivarla para que no quede en el catálogo
  await admin.from("experiences").update({ status: "archived" }).eq("slug", slug);
});

test("liquidación: marcar como pagado a un proveedor", async ({ page }) => {
  const date = yesterdayInPanama();
  const code = `BBL-T${Date.now().toString(36).slice(-4).toUpperCase()}`;
  const { data: booking, error } = await admin
    .from("bookings")
    .insert({
      code,
      experience_id: EXPERIENCE_ID,
      provider_id: PROVIDER_ID,
      date,
      start_time: "09:00",
      people: 1,
      unit_price_cents: 1000,
      total_cents: 1000,
      commission_pct: 18,
      commission_cents: 180,
      provider_amount_cents: 820,
      status: "completed",
      customer_name: "E2E Liquidación",
      customer_email: "liquidacion@example.com",
      customer_whatsapp: "+50760000000",
      paid_at: new Date().toISOString(),
      confirmed_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  expect(error).toBeNull();

  await login(page, `/admin/liquidaciones?from=${date}&to=${date}`);
  const card = page.locator("section").filter({ hasText: code });
  await expect(card).toBeVisible();
  await card.getByLabel("Referencia del pago").fill("Transferencia e2e");
  await card.getByRole("button", { name: /Marcar como pagado/ }).click();
  await page.getByRole("button", { name: "Sí, ya pagué" }).click();
  await expect(page.getByText("Pago registrado")).toBeVisible();
  await expect(page.locator("section").filter({ hasText: code })).toHaveCount(0);

  const { data: after } = await admin.from("bookings").select("payout_id").eq("id", booking!.id).single();
  expect(after?.payout_id).toBeTruthy();
  const { data: events } = await admin.from("booking_events").select("type,actor").eq("booking_id", booking!.id);
  expect(events?.some((e) => e.type === "payout_marked_paid" && e.actor === `admin:${adminEmail}`)).toBe(true);
});

test("categorías: crear y borrar", async ({ page }) => {
  await login(page, "/admin/categorias");
  const name = `Categoría e2e ${Date.now()}`;
  const form = page.locator("section").filter({ hasText: "Nueva categoría" });
  await form.getByLabel("Español").fill(name);
  await form.getByLabel("English").fill(`E2E category ${Date.now()}`);
  await form.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Categoría guardada.")).toBeVisible();

  const row = page.locator("li").filter({ has: page.locator(`input[value="${name}"]`) });
  await row.getByRole("button", { name: "Borrar" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Borrar" }).click();
  await expect(page.getByText("Categoría borrada.")).toBeVisible();
  await expect(page.locator(`input[value="${name}"]`)).toHaveCount(0);
});

test("exportes CSV del panel", async ({ page }) => {
  await login(page);
  for (const path of ["/admin/reservas/export", "/admin/liquidaciones/export"]) {
    const response = await page.request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/csv");
    expect((await response.text()).split("\r\n")[0]).toContain(path.includes("reservas") ? "Código" : "Proveedor");
  }
  const anonymous = await page.context().browser()!.newContext();
  const denied = await anonymous.request.get(new URL("/admin/reservas/export", page.url()).toString());
  expect(denied.status()).toBe(401);
  await anonymous.close();
});

async function insertPaidBooking(code: string) {
  const { data, error } = await admin
    .from("bookings")
    .insert({
      code,
      experience_id: EXPERIENCE_ID,
      provider_id: PROVIDER_ID,
      date: "2099-01-15",
      start_time: "09:00",
      people: 1,
      unit_price_cents: 1000,
      total_cents: 1000,
      commission_pct: 18,
      commission_cents: 180,
      provider_amount_cents: 820,
      status: "paid_pending_confirmation",
      customer_name: "E2E Panel",
      customer_email: "panel@example.com",
      customer_whatsapp: "+50760000000",
      stripe_payment_intent_id: `mock_pi_${code}`,
      paid_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  return data!.id as string;
}

test("panel: marcar no disponible alerta a las admins y el reembolso funciona", async ({ page }) => {
  const code = `BBL-R${Date.now().toString(36).slice(-4).toUpperCase()}`;
  const id = await insertPaidBooking(code);
  await login(page, `/admin/reservas/${id}`);
  await expect(page.getByRole("heading", { name: new RegExp(code) })).toBeVisible();

  await page.getByLabel("Motivo (opcional)").fill("Lancha en mantenimiento");
  await page.getByRole("button", { name: "Marcar “no disponible”" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Marcar no disponible" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Marcada como no disponible" })).toBeVisible();

  await page.getByLabel("Nota del reembolso (opcional)").fill("Sin alternativa");
  await page.getByRole("button", { name: "Cancelar y devolver" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Sí, devolver" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Reembolso hecho en Stripe" })).toBeVisible();

  const { data: booking } = await admin.from("bookings").select("status").eq("id", id).single();
  expect(booking?.status).toBe("refunded");
  const { data: events } = await admin.from("booking_events").select("type,payload").eq("booking_id", id);
  const kinds = (events ?? []).map((e) => `${e.type}:${(e.payload as { kind?: string } | null)?.kind ?? ""}`);
  expect(kinds.some((k) => k.startsWith("declined"))).toBe(true);
  expect(kinds.some((k) => k.startsWith("refunded"))).toBe(true);
  expect(kinds.some((k) => k.includes("admin_declined"))).toBe(true);
  expect(kinds.some((k) => k.includes("customer_unavailable"))).toBe(true);
});
