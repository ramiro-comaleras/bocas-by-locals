import fs from "node:fs";
import { chromium, defineConfig, devices } from "@playwright/test";

// Carga .env.local para que los tests puedan usar la service role (leer el historial de la reserva).
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");

// Si no se descargaron los navegadores de Playwright (`npx playwright install chromium`),
// se usa el Chrome instalado en el sistema.
const hasBundledChromium = (() => {
  try {
    return fs.existsSync(chromium.executablePath());
  } catch {
    return false;
  }
})();
const channel = process.env.PW_CHANNEL ?? (hasBundledChromium ? undefined : "chrome");

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "en-US",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel } }],
  webServer: {
    // En modo mock. Para probar contra un build de producción: E2E_COMMAND="npm run build && npm start".
    command: process.env.E2E_COMMAND ?? "npm run dev",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 240_000,
    env: { PAYMENTS_MODE: "mock", ALLOW_MOCK_PAYMENTS: "true" },
  },
});
