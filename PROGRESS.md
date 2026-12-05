# PROGRESS — Bocas by Locals

Para retomar: "Leé PROGRESS.md y PLAN.md y continuá desde donde quedaste".

## Estado actual
- Hito en curso: **H7 · Pulido** (rendimiento, accesibilidad, README)

## Hecho
- H1 Base: Next.js 16.5, Tailwind v4 con tokens de marca, fuentes locales, next-intl (en/es), header/footer, tooling.
- H2 Base de datos: migraciones + RLS + función de reserva con bloqueo + semilla, aplicadas y verificadas en el proyecto Supabase real (`awsgpkuiubqyerpxmxln`). Tipos generados. Emulador local de la API de Supabase para pruebas sin Docker.
- H3 Sitio público: home, listado con filtros, ficha con galería y JSON-LD, about/faq/contact, legales con `[REVISAR CON ABOGADO]`, 404, WhatsApp flotante, `?ref=`, sitemap, robots, OG dinámica.
- H4 Reserva y pago: widget de disponibilidad (120 días), formulario con honeypot y límite de intentos, Checkout de Stripe, modo mock (bloqueado en producción), webhook firmado e idempotente, éxito y cancelación.
- H5 Notificaciones: emails React Email (viajero EN/ES, proveedor, admins), links firmados de un solo uso `/p/[token]`, `notifyProvider()` con email + WhatsApp Cloud API opcional, 4 crons en `vercel.json`.
- H6 Panel (`/admin`, en español, usable desde el celular): login con magic link y lista blanca, Inicio (pendientes con tiempo transcurrido, hoy/mañana, ventas y comisiones del mes), Reservas (filtros, búsqueda, CSV, detalle con historial, confirmar/rechazar/reembolsar/reenviar, notas internas), Experiencias (crear/editar/duplicar/publicar/archivar, pestañas EN/ES, fotos achicadas en el navegador, galería ordenable con texto alternativo, horarios, fechas bloqueadas, vista previa), Proveedores, Categorías, Contenido del home, Liquidaciones (por proveedor y período, marcar como pagado, CSV).
- Tests: 58 unitarios (incluye webhook firmado y CSV), 9 de integración contra Postgres (sobreventa concurrente, RLS, liquidación), 9 e2e (flujo de reserva completo hasta el panel, cancelación, validación, edición del home, alta de experiencia con foto, liquidación, categorías, exportes CSV).

## Siguiente
- H7: Lighthouse móvil ≥ 90 en home y ficha, revisión de accesibilidad, README no técnico, informe final.

## Bloqueos
- Ninguno.

## Lo que falta configurar
_(se completa al final)_
