# CLAUDE.md — Convenciones de Bocas by Locals

@AGENTS.md

Leé esto antes de tocar código. Para retomar trabajo: leé `PROGRESS.md` y `PLAN.md` y continuá desde donde quedó.

## Qué es
Web donde viajeros reservan mesa en restaurantes de Bocas del Toro (sin pago) y, en segundo lugar, tours (pago con Stripe). Los restaurantes se inscriben gratis y una admin los publica.
Regla de oro: **ninguna reserva se confirma al viajero hasta que el restaurante o el proveedor dice que sí**.

## Stack (fijo)
- Next.js 16 (App Router, Server Components, Server Actions), TypeScript estricto. Modelo de caché clásico (`cacheComponents` desactivado): páginas públicas con `export const revalidate`, panel y reserva dinámicos.
- Tailwind CSS v4. Tokens de marca **solo** en `src/app/globals.css` (`@theme`). Íconos `lucide-react`. Nada de emojis en la interfaz.
- Supabase: Postgres + Auth (magic link del panel) + Storage (bucket `media`). Migraciones en `supabase/migrations`.
- Stripe Checkout + webhooks (SDK con `apiVersion` por defecto). `PAYMENTS_MODE=mock` para desarrollo.
- Resend + React Email. next-intl (`en` por defecto, `es`). zod. Vitest + Playwright.
- `npm` como gestor de paquetes.

## Estructura
```
src/app/[locale]/        sitio público bilingüe (home, experiences, book, checkout, legales)
src/app/admin/           panel (solo español, protegido por ADMIN_EMAILS)
src/app/p/[token]/       página de confirmación del proveedor (link firmado)
src/app/r/[token]/       el restaurante confirma o rechaza una mesa (link firmado)
src/app/auth/            callback del magic link
src/app/api/             webhook de Stripe, disponibilidad, crons
src/components/          ui/ (primitivas), site/, booking/, admin/
src/emails/              plantillas React Email
src/i18n/                routing, request, navigation de next-intl
src/lib/                 lógica de dominio pura y servicios (ver abajo)
src/proxy.ts             i18n + cookie ?ref= + refresco de sesión del panel
messages/{en,es}.json    textos del sitio y emails al viajero
supabase/                migraciones, seed.sql, config.toml
scripts/dev-stack/       entorno local sin Docker (solo pruebas)
tests/unit, tests/integration, e2e/
```

Lógica de dominio en `src/lib`:
- `pricing.ts`, `availability.ts`, `booking-status.ts`, `provider-token.ts`, `time.ts`: **funciones puras**, con tests unitarios.
- `bookings/service.ts`: transiciones de estado + historial (`booking_events`). Toda mutación de una reserva pasa por acá.
- `restaurants/`: inscripción, horarios, cupo y mesas; toda mutación de una mesa pasa por `restaurants/service.ts` y se registra en `restaurant_events`.
- `payments/`: Stripe y mock detrás de la misma interfaz.
- `notifications/`: `notifyProvider()`, emails al viajero y a las admins.
- `supabase/`: `public.ts` (anon, lecturas públicas), `server.ts` (sesión del panel), `admin.ts` (service role, `server-only`).

## Reglas (no negociables)
- Toda entrada se valida con zod **en el servidor**. Nunca confiar en precios del navegador: el precio lo calcula la función SQL `create_pending_booking`.
- La service role key y cualquier secreto solo en módulos con `import "server-only"`.
- `bookings`, `providers`, `payouts` nunca se leen ni escriben desde el cliente.
- Toda acción del panel llama a `requireAdmin()` antes de hacer nada.
- Cada cambio de estado, email enviado o acción de admin se registra en `booking_events`.
- Montos en centavos (enteros). Moneda USD. Zona horaria `America/Panama` (usar helpers de `src/lib/time.ts`).
- Sin `any` sin justificar. ESLint sin errores.
- No inventar contenido: reseñas, cifras, proveedores, precios ni textos legales. Usar `[COMPLETAR]`, `[DEFINIR]` o `[REVISAR CON ABOGADO]`.
- Accesibilidad AA: contraste 4,5:1, foco visible, objetivos táctiles de 44 px, botones y links reales.
- Nunca usar claves live de Stripe, desplegar, ni commitear `.env.local`.

## Comandos
```
npm run dev              # servidor local (http://localhost:3000)
npm run typecheck        # tsc --noEmit
npm run lint             # eslint
npm test                 # vitest (unitarios + webhook)
npm run test:integration # vitest contra Postgres local (requiere DATABASE_URL)
npm run test:e2e         # playwright (PAYMENTS_MODE=mock, requiere stack local)
npm run build
npm run stack:start      # entorno local sin Docker (scripts/dev-stack)
```

## Al cerrar cada hito
`typecheck`, `lint`, tests y `build` en verde → commit claro (`feat(hN): ...`) → actualizar `PROGRESS.md` (hecho, siguiente, bloqueos). Decisiones no obvias van a `DECISIONS.md`.
