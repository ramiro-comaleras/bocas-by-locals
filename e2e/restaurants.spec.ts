import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

/**
 * Restaurantes de punta a punta: se inscribe → una admin lo publica → un viajero pide mesa →
 * el restaurante confirma desde el email → el viajero cancela. Más las tareas programadas.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const adminEmail = (process.env.ADMIN_EMAILS ?? "").split(",")[0]?.trim() ?? "";
const cronSecret = process.env.CRON_SECRET ?? "";
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

test.skip(!supabaseUrl || !serviceKey || !adminEmail || !cronSecret, "Faltan variables de Supabase, ADMIN_EMAILS o CRON_SECRET");

const stamp = Date.now();
const name = `E2E Restaurante ${stamp}`;

test.beforeAll(async () => {
  // Las corridas repetidas no tienen que chocar con el límite de inscripciones por hora.
  await admin.from("rate_limits").delete().like("key", "%:%");
});

test.afterAll(async () => {
  await admin.from("restaurants").update({ status: "paused" }).eq("name", name);
});

async function login(page: Page, next: string) {
  const { data } = await admin.auth.admin.generateLink({ type: "magiclink", email: adminEmail });
  await page.goto(`/auth/confirm?token_hash=${data?.properties?.hashed_token}&type=magiclink&next=${encodeURIComponent(next)}`);
}

async function emailText(filter: { restaurant_id?: string; reservation_id?: string }, kind: string) {
  const { data } = await admin.from("restaurant_events").select("payload").match(filter).in("type", ["email_logged", "email_sent"]);
  const found = (data ?? []).map((e) => e.payload as { kind?: string; text?: string }).find((p) => p.kind === kind);
  expect(found, `se envió ${kind}`).toBeTruthy();
  return found!.text ?? "";
}

test("inscripción, publicación, pedido de mesa, confirmación y cancelación", async ({ page }) => {
  // 1. Inscripción: primero vacía (errores), después completa
  await page.goto("/es");
  await page.getByRole("link", { name: "Inscribir mi restaurante" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sumá tu restaurante, gratis" })).toBeVisible();
  await page.getByLabel("Nombre del restaurante").fill(name);
  await page.getByRole("button", { name: "Inscribir mi restaurante" }).click();
  await expect(page.getByText("Revisá los campos marcados.")).toBeVisible();
  await expect(page.getByLabel("Nombre del restaurante")).toHaveValue(name);

  await page.getByLabel("Tipo de cocina").fill("Prueba");
  await page.getByLabel("Isla o zona").fill("Prueba");
  await page.getByLabel("Dirección o cómo llegar").fill("Dirección de prueba");
  await page.getByLabel("Contá qué cocinan").fill("Texto de prueba para la inscripción del restaurante.");
  for (const day of ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]) await page.getByRole("button", { name: day, exact: true }).click();
  await page.getByLabel("Primera reserva").fill("18:00");
  await page.getByLabel("Última reserva").fill("20:00");
  await page.getByLabel("Personas por horario").fill("10");
  await page.getByLabel("Máximo por reserva").fill("6");
  await page.getByLabel("Tu nombre").fill("Contacto de prueba");
  await page.getByLabel("Email").fill(`rest-${stamp}@example.com`);
  await page.getByLabel("WhatsApp con código de país").fill("+507 6123 4567");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Inscribir mi restaurante" }).click();
  await expect(page.getByRole("heading", { name: /ya recibimos tu inscripción/ })).toBeVisible();

  const { data: restaurant } = await admin.from("restaurants").select("*").eq("name", name).single();
  expect(restaurant).toMatchObject({ status: "pending", whatsapp: "+50761234567", seats_per_slot: 10 });
  await emailText({ restaurant_id: restaurant!.id }, "admin_restaurant_signup");

  // Todavía no se ve en el sitio
  expect((await page.goto(`/es/restaurants/${restaurant!.slug}`))?.status()).toBe(404);

  // 2. Una admin lo corrige y lo publica
  await login(page, `/admin/restaurantes/${restaurant!.id}`);
  await page.getByLabel("Descripción en inglés").fill("Sample text in English.");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Le avisamos al restaurante por email.")).toBeVisible();

  // 3. Un viajero pide mesa en inglés
  await page.goto("/en/restaurants");
  await page.getByRole("link", { name }).click();
  await expect(page.getByText("Sample text in English.")).toBeVisible();
  await page.getByRole("button", { name: "Add a person" }).click();
  // Mes siguiente: a fin de mes puede quedar un solo día con lugar en el actual.
  await page.getByRole("button", { name: "Next month" }).click();
  await page.getByRole("button", { name: /available/ }).first().click();
  await page.getByRole("button", { name: "7:00 PM" }).click();
  await page.getByRole("button", { name: "Request the table" }).click();
  await expect(page.getByText("You need to accept the terms to continue.")).toBeVisible();
  await page.getByLabel("Full name").fill("E2E Traveler");
  await page.getByLabel("Email").fill(`guest-${stamp}@example.com`);
  await page.getByLabel("WhatsApp with country code").fill("+1 555 123 4567");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Request the table" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Request sent" })).toBeVisible();
  const guestPage = page.url();
  const code = (await page.getByTestId("reservation-code").innerText()).trim();
  const { data: reservation } = await admin.from("table_reservations").select("*").eq("code", code).single();
  expect(reservation).toMatchObject({ status: "pending", people: 3, time: "19:00:00" });
  const target = { reservation_id: reservation!.id };
  await emailText(target, "table_guest_received");

  // 4. El restaurante confirma desde el email. Abrir el link no confirma nada.
  const link = (await emailText(target, "table_restaurant_new")).match(/\/r\/[A-Za-z0-9._-]+/)?.[0];
  await page.goto(link!);
  await expect(page.getByRole("heading", { name: "¿Tenés lugar?" })).toBeVisible();
  expect((await admin.from("table_reservations").select("status").eq("code", code).single()).data?.status).toBe("pending");
  await page.getByRole("button", { name: "Sí, confirmo la mesa" }).click();
  await expect(page.getByRole("heading", { name: "Mesa confirmada" })).toBeVisible();
  await emailText(target, "table_guest_confirmed");

  // 5. El viajero la ve confirmada y cancela
  await page.goto(guestPage);
  await expect(page.getByRole("heading", { level: 1, name: "Table confirmed" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel this booking" }).click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Booking cancelled" })).toBeVisible();
  await emailText(target, "table_restaurant_cancelled");

  // 6. El link del restaurante ya no cambia nada y el panel muestra el historial
  await page.goto(link!);
  await expect(page.getByRole("heading", { name: "Este pedido ya no espera respuesta" })).toBeVisible();
  await login(page, `/admin/mesas/${reservation!.id}`);
  await expect(page.getByRole("heading", { name: code })).toBeVisible();
  await expect(page.getByText("Mesa confirmada", { exact: true })).toBeVisible();
});

test("tareas programadas de mesas: alerta, cierre de días pasados y sin repetir", async ({ request }) => {
  const auth = { Authorization: `Bearer ${cronSecret}` };
  const day = (offset: number) => new Date(Date.now() - 5 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10);
  const insert = async (row: { status: string; date: string; created_at?: string }) => {
    const { data, error } = await admin
      .from("table_reservations")
      .insert({
        code: `MESA-T${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        restaurant_id: "b0000000-0000-4000-8000-000000000001",
        time: "19:00",
        people: 2,
        customer_name: "E2E Cron",
        customer_email: "cron@example.com",
        customer_whatsapp: "+50760000000",
        ...row,
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    return data!.id as string;
  };
  const overdue = await insert({ status: "pending", date: day(5), created_at: new Date(Date.now() - 3 * 3600_000).toISOString() });
  const unanswered = await insert({ status: "pending", date: day(-1) });
  const attended = await insert({ status: "confirmed", date: day(-1) });

  for (const job of ["provider-overdue", "provider-overdue", "complete"]) {
    expect((await request.get(`/api/cron/${job}`, { headers: auth })).ok()).toBe(true);
  }
  const { data: alerts } = await admin.from("restaurant_events").select("id").eq("reservation_id", overdue).eq("type", "overdue_alert");
  expect(alerts).toHaveLength(1);
  const status = async (id: string) => (await admin.from("table_reservations").select("status").eq("id", id).single()).data?.status;
  expect(await status(unanswered)).toBe("expired");
  expect(await status(attended)).toBe("completed");
  await admin.from("table_reservations").delete().in("id", [overdue, unanswered, attended]);
});
