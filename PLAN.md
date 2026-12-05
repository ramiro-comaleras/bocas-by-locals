# PLAN — Bocas by Locals (Fase 0)

Lista de tareas derivada de los hitos de la sección 12 del prompt. Se marca `[x]` al terminar.

## H1 · Base
- [x] Proyecto Next.js (App Router, TS estricto) con npm
- [x] Tailwind v4 con tokens de marca en un solo lugar (`src/app/globals.css`)
- [x] Tipografías con `next/font` (Bricolage Grotesque 800 + Inter)
- [x] next-intl (`en` por defecto, `es`), rutas `/en` y `/es`, detección por `Accept-Language`
- [x] Layout público: header, selector de idioma, footer
- [x] ESLint, Vitest, Playwright (Chrome del sistema)
- [x] `.env.example` comentado, `.gitignore`, git

## H2 · Base de datos
- [x] Migraciones: providers, categories, experiences, schedules, blackouts, bookings, booking_events, payouts, site_settings
- [x] Tablas de soporte: stripe_events (idempotencia), used_provider_tokens (un solo uso), rate_limits
- [x] RLS: lectura pública solo de lo publicado; nada sensible desde el cliente
- [x] Bucket `media` público para lectura
- [x] Función `create_pending_booking` con bloqueo (sin sobreventa)
- [x] Semilla `[EJEMPLO]`: 8 categorías, 1 proveedor, 3 experiencias
- [x] Tipos TypeScript de la base
- [x] Clientes Supabase: público (anon), servidor con sesión, admin (service role)
- [x] Entorno local sin Docker para pruebas (Postgres + PostgREST + GoTrue + storage mínimo)
- [x] Aplicar migraciones y semilla al proyecto Supabase en la nube

## H3 · Sitio público
- [x] Home: hero editable, chips, destacadas, cómo funciona, por qué, about/FAQ teaser, CTA, reseñas ocultas
- [x] `/experiences` con filtros (categoría, duración, precio) y orden
- [x] `/experiences/[slug]`: galería con lightbox, datos clave, detalle, proveedor, widget, relacionadas
- [x] `/about`, `/faq`, `/contact`, `/terms`, `/privacy`, `/cancellation-policy`
- [x] 404 con identidad de marca
- [x] Botón flotante de WhatsApp con mensaje según página
- [x] `?ref=` → cookie 30 días → `bookings.source_ref`
- [x] SEO: metadata, hreflang, OG, sitemap, robots, JSON-LD

## H4 · Reserva y pago
- [x] API de disponibilidad (120 días, horarios, bloqueos, anticipación, cupo)
- [x] Widget de reserva (fijo en escritorio, barra inferior en móvil)
- [x] Formulario `/[locale]/book/[slug]` con honeypot y términos
- [x] Server Action: zod, límite de intentos, recálculo en el servidor, reserva `pending_payment`
- [x] Stripe Checkout Session (30 min, idioma, metadata)
- [x] Modo mock (bloqueado en producción)
- [x] Webhook con firma e idempotencia: completed / expired / charge.refunded
- [x] Páginas de éxito y cancelación

## H5 · Notificaciones
- [x] React Email: viajero (pago recibido, confirmada, recordatorio, no disponible/reembolso), proveedor, admins
- [x] Envío con Resend; sin clave → consola + historial; `DEV_EMAIL_OVERRIDE`
- [x] Tokens HMAC para proveedor (48 h, un solo uso) y página `/p/[token]`
- [x] `notifyProvider()` con canales (email, WhatsApp Cloud API opcional)
- [x] Crons: alerta 2 h, recordatorio, completar, limpiar vencidas; `vercel.json`

## H6 · Panel de administración
- [ ] Login magic link + lista blanca `ADMIN_EMAILS`
- [ ] Inicio: hoy/mañana, pendientes con tiempo, ventas y comisiones del mes
- [ ] Reservas: tabla, filtros, búsqueda, CSV, detalle, historial, acciones
- [ ] Experiencias: crear/editar/duplicar/publicar/archivar, EN/ES, fotos, horarios, bloqueos, vista previa
- [ ] Proveedores y categorías
- [ ] Contenido del home
- [ ] Liquidaciones + CSV + marcar pagado

## H7 · Pulido
- [ ] Rendimiento y accesibilidad (Lighthouse móvil ≥ 90)
- [ ] Tests unitarios, de webhook, de integración (base) y e2e
- [ ] README no técnico en español
- [ ] Preparación para Vercel
- [ ] Informe final en PROGRESS.md

Al cerrar cada hito: `npm run typecheck && npm run lint && npm test && npm run build`, commit y actualización de PROGRESS.md.
