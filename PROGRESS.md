# PROGRESS — Bocas by Locals

Para retomar: "Leé PROGRESS.md y PLAN.md y continuá desde donde quedaste".

## Estado actual
- Hito en curso: **H6 · Panel de administración**

## Hecho
- H1 Base: Next.js 16.5, Tailwind v4 con tokens de marca, fuentes locales, next-intl (en/es), header/footer, tooling.
- H2 Base de datos: migraciones + RLS + función de reserva con bloqueo + semilla, aplicadas y verificadas en el proyecto Supabase real (`awsgpkuiubqyerpxmxln`). Tipos generados. Emulador local de la API de Supabase para pruebas sin Docker.
- H3 Sitio público: home, listado con filtros, ficha con galería y JSON-LD, about/faq/contact, legales con `[REVISAR CON ABOGADO]`, 404, WhatsApp flotante, `?ref=`, sitemap, robots, OG dinámica.
- H4 Reserva y pago: widget de disponibilidad (120 días), formulario con honeypot y límite de intentos, Checkout de Stripe, modo mock (bloqueado en producción), webhook firmado e idempotente, éxito y cancelación.
- H5 Notificaciones: emails React Email (viajero EN/ES, proveedor, admins), links firmados de un solo uso `/p/[token]`, `notifyProvider()` con email + WhatsApp Cloud API opcional, 4 crons en `vercel.json`.
- Tests: 54 unitarios (incluye webhook firmado), 9 de integración contra Postgres (sobreventa concurrente, RLS, liquidación), e2e del flujo de reserva/cancelación/validación.

## Siguiente
- H6 Panel de administración. Después H7 (pulido, Lighthouse, README).

## Bloqueos
- Ninguno.

## Lo que falta configurar
_(se completa al final)_
