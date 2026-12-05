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
- [ ] Migraciones: providers, categories, experiences, schedules, blackouts, bookings, booking_events, payouts, site_settings
- [ ] Tablas de soporte: stripe_events (idempotencia), used_provider_tokens (un solo uso), rate_limits
- [ ] RLS: lectura pública solo de lo publicado; nada sensible desde el cliente
- [ ] Bucket `media` público para lectura
- [ ] Función `create_pending_booking` con bloqueo (sin sobreventa)
- [ ] Semilla `[EJEMPLO]`: 8 categorías, 1 proveedor, 3 experiencias
- [ ] Tipos TypeScript de la base
- [ ] Clientes Supabase: público (anon), servidor con sesión, admin (service role)
- [ ] Entorno local sin Docker para pruebas (Postgres + PostgREST + GoTrue + storage mínimo)
- [ ] Aplicar migraciones y semilla al proyecto Supabase en la nube

## H3 · Sitio público
- [ ] Home: hero editable, chips, destacadas, cómo funciona, por qué, about/FAQ teaser, CTA, reseñas ocultas
- [ ] `/experiences` con filtros (categoría, duración, precio) y orden
- [ ] `/experiences/[slug]`: galería con lightbox, datos clave, detalle, proveedor, widget, relacionadas
- [ ] `/about`, `/faq`, `/contact`, `/terms`, `/privacy`, `/cancellation-policy`
- [ ] 404 con identidad de marca
- [ ] Botón flotante de WhatsApp con mensaje según página
- [ ] `?ref=` → cookie 30 días → `bookings.source_ref`
- [ ] SEO: metadata, hreflang, OG, sitemap, robots, JSON-LD

## H4 · Reserva y pago
- [ ] API de disponibilidad (120 días, horarios, bloqueos, anticipación, cupo)
- [ ] Widget de reserva (fijo en escritorio, barra inferior en móvil)
- [ ] Formulario `/[locale]/book/[slug]` con honeypot y términos
- [ ] Server Action: zod, límite de intentos, recálculo en el servidor, reserva `pending_payment`
- [ ] Stripe Checkout Session (30 min, idioma, metadata)
- [ ] Modo mock (bloqueado en producción)
- [ ] Webhook con firma e idempotencia: completed / expired / charge.refunded
- [ ] Páginas de éxito y cancelación

## H5 · Notificaciones
- [ ] React Email: viajero (pago recibido, confirmada, recordatorio, no disponible/reembolso), proveedor, admins
- [ ] Envío con Resend; sin clave → consola + historial; `DEV_EMAIL_OVERRIDE`
- [ ] Tokens HMAC para proveedor (48 h, un solo uso) y página `/p/[token]`
- [ ] `notifyProvider()` con canales (email, WhatsApp Cloud API opcional)
- [ ] Crons: alerta 2 h, recordatorio, completar, limpiar vencidas; `vercel.json`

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
