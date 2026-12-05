import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

/**
 * Tareas programadas: alerta de 2 horas, recordatorio del día anterior y completado.
 * Se llaman los endpoints como lo hace Vercel Cron (Authorization: Bearer CRON_SECRET).
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const cronSecret = process.env.CRON_SECRET ?? "";
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

test.skip(!supabaseUrl || !serviceKey || !cronSecret, "Faltan variables de Supabase o CRON_SECRET");

const PROVIDER_ID = "a0000000-0000-4000-8000-000000000001";
const EXPERIENCE_ID = "e0000000-0000-4000-8000-000000000001";

function panamaDate(offsetDays: number): string {
  return new Date(Date.now() - 5 * 3600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

async function insertBooking(fields: { status: string; date: string; paid_at?: string }) {
  const code = `BBL-C${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const { data, error } = await admin
    .from("bookings")
    .insert({
      code,
      experience_id: EXPERIENCE_ID,
      provider_id: PROVIDER_ID,
      start_time: "09:00",
      people: 1,
      unit_price_cents: 1000,
      total_cents: 1000,
      commission_pct: 18,
      commission_cents: 180,
      provider_amount_cents: 820,
      customer_name: "E2E Cron",
      customer_email: "cron@example.com",
      customer_whatsapp: "+50760000000",
      confirmed_at: fields.status === "confirmed" ? new Date().toISOString() : null,
      ...fields,
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  return data!.id as string;
}

test("los endpoints de cron exigen CRON_SECRET", async ({ request }) => {
  for (const job of ["provider-overdue", "reminders", "complete", "expire-pending"]) {
    expect((await request.get(`/api/cron/${job}`)).status()).toBe(401);
    expect((await request.get(`/api/cron/${job}`, { headers: { Authorization: "Bearer incorrecto" } })).status()).toBe(401);
  }
});

test("alerta de 2 horas, recordatorio y completado", async ({ request }) => {
  const auth = { Authorization: `Bearer ${cronSecret}` };

  // 1. Pagada hace 3 horas sin respuesta del proveedor → una sola alerta
  const overdue = await insertBooking({ status: "paid_pending_confirmation", date: panamaDate(5), paid_at: new Date(Date.now() - 3 * 3600_000).toISOString() });
  expect((await request.get("/api/cron/provider-overdue", { headers: auth })).ok()).toBe(true);
  expect((await request.get("/api/cron/provider-overdue", { headers: auth })).ok()).toBe(true);
  const { data: overdueEvents } = await admin.from("booking_events").select("type").eq("booking_id", overdue).eq("type", "overdue_alert");
  expect(overdueEvents).toHaveLength(1);

  // 2. Confirmada para mañana → un solo recordatorio (con la hora del recordatorio en 0 para no depender del reloj)
  const { data: settings } = await admin.from("site_settings").select("data").eq("id", 1).single();
  const original = (settings?.data ?? {}) as Record<string, unknown>;
  await admin.from("site_settings").update({ data: { ...original, reminder_hour: 0 } }).eq("id", 1);
  try {
    const tomorrow = await insertBooking({ status: "confirmed", date: panamaDate(1) });
    expect((await request.get("/api/cron/reminders", { headers: auth })).ok()).toBe(true);
    expect((await request.get("/api/cron/reminders", { headers: auth })).ok()).toBe(true);
    const { data: row } = await admin.from("bookings").select("reminder_sent_at").eq("id", tomorrow).single();
    expect(row?.reminder_sent_at).toBeTruthy();
    const { data: emails } = await admin.from("booking_events").select("payload").eq("booking_id", tomorrow).in("type", ["email_sent", "email_logged"]);
    expect(emails?.filter((e) => (e.payload as { kind?: string }).kind === "customer_reminder")).toHaveLength(1);
  } finally {
    await admin.from("site_settings").update({ data: original }).eq("id", 1);
  }

  // 3. Confirmada de ayer → completada
  const past = await insertBooking({ status: "confirmed", date: panamaDate(-1) });
  expect((await request.get("/api/cron/complete", { headers: auth })).ok()).toBe(true);
  const { data: done } = await admin.from("bookings").select("status").eq("id", past).single();
  expect(done?.status).toBe("completed");
});
