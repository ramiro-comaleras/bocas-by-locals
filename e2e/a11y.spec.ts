import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

/**
 * Accesibilidad automática (axe, reglas WCAG 2.0/2.1 A y AA) en el sitio público y el panel,
 * en tamaño celular. No reemplaza una revisión manual, pero frena regresiones.
 */

const PUBLIC_PAGES = [
  "/en",
  "/es",
  "/en/restaurants",
  "/es/restaurants/ejemplo-restaurante-1",
  "/es/restaurants/join",
  "/en/experiences",
  "/es/experiences/ejemplo-island-hopping",
  "/en/experiences/ejemplo-bioluminescence",
  "/en/about",
  "/es/faq",
  "/en/contact",
  "/es/cancellation-policy",
  "/en/no-existe",
];

const ADMIN_PAGES = ["/admin", "/admin/restaurantes", "/admin/restaurantes/b0000000-0000-4000-8000-000000000001", "/admin/mesas", "/admin/reservas", "/admin/experiencias", "/admin/experiencias/nueva", "/admin/contenido", "/admin/liquidaciones", "/admin/proveedores", "/admin/categorias"];

test.use({ viewport: { width: 390, height: 844 } });

async function audit(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect(summary, `Problemas de accesibilidad en ${path}`).toEqual([]);
}

for (const path of PUBLIC_PAGES) {
  test(`accesibilidad ${path}`, async ({ page }) => {
    await audit(page, path);
  });
}

test("accesibilidad del panel", async ({ page }) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const adminEmail = (process.env.ADMIN_EMAILS ?? "").split(",")[0]?.trim() ?? "";
  test.skip(!supabaseUrl || !serviceKey || !adminEmail, "Faltan variables de Supabase o ADMIN_EMAILS");
  await audit(page, "/admin/login");
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data } = await admin.auth.admin.generateLink({ type: "magiclink", email: adminEmail });
  await page.goto(`/auth/confirm?token_hash=${data?.properties?.hashed_token}&type=magiclink&next=/admin`);
  const { data: booking } = await admin.from("bookings").select("id").order("created_at", { ascending: false }).limit(1).maybeSingle();
  const extra = ["/admin/experiencias/e0000000-0000-4000-8000-000000000001", "/admin/proveedores/a0000000-0000-4000-8000-000000000001"];
  if (booking) extra.push(`/admin/reservas/${booking.id}`);
  for (const path of [...ADMIN_PAGES, ...extra]) await audit(page, path);
});
