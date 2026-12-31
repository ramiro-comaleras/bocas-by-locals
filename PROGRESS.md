# PROGRESS — Bocas by Locals

Para retomar: "Leé PROGRESS.md y PLAN.md y continuá desde donde quedaste".

## Estado actual
- **Restaurantes primero (30-dic-2026)**: inscripción gratuita, revisión en el panel, pedido de mesa sin pago, confirmación por email, cancelación y tareas programadas. En la rama `claude/project-thread-ti6zu2`, PR en borrador. Migración `20261230000001_restaurants.sql` aplicada en Supabase el 31-dic-2026 (con OK de Rama), sin restaurantes cargados. **Pendiente:** cargar `SUPABASE_SERVICE_ROLE_KEY` y Resend en Vercel, restaurantes y fotos reales, y decidir si las experiencias se ocultan.
- **Fase 0 terminada** (H1 a H7).
- **Publicado en Vercel** (pedido explícito, plan Pro): proyecto `bocas-by-locals` del equipo "Ramiro's projects", producción en <https://bocas-by-locals.vercel.app>. Variables cargadas: Supabase URL y anon, `NEXT_PUBLIC_SITE_URL`, `PAYMENTS_MODE=stripe`, `ADMIN_EMAILS`, `BOOKING_TOKEN_SECRET` y `CRON_SECRET` (generados). **Faltan** `SUPABASE_SERVICE_ROLE_KEY` (sin ella no hay calendario, reservas ni panel), las claves de Stripe y las de Resend. La protección de Vercel (Vercel Authentication) está activa en todas las URLs `.vercel.app`: solo entra quien tiene sesión en el equipo de Vercel.
- Repositorio: `github.com/ramiro-comaleras/bocas-by-locals` (privado, rama `main`).
- Supabase: proyecto `awsgpkuiubqyerpxmxln` con migraciones y contenido `[EJEMPLO]` aplicados.

## Bloqueos
- Ninguno técnico. Lo que falta depende de cuentas, claves y textos de ustedes (ver "Qué falta configurar").

---

## Informe final

### Qué está hecho

**Sitio público (inglés por defecto y español, `/en` y `/es`, detecta el idioma del navegador)**
- Home con hero editable (foto o video), chips de categorías, destacadas, cómo funciona, por qué nosotros, adelantos de Quiénes somos y FAQ, llamado final. Componente de reseñas preparado y oculto mientras no haya reseñas reales.
- Listado con filtros (categoría, precio, duración) y orden; ficha con galería y visor, datos clave, organiza, relacionadas, widget de reserva fijo en computadora y barra inferior en el celular.
- Quiénes somos, FAQ, Contacto, Términos, Privacidad y Política de cancelación (con `[REVISAR CON ABOGADO]`), 404 propia, WhatsApp flotante, selector de idioma.
- SEO: títulos y descripciones por idioma, `hreflang`, canonical, imágenes para compartir generadas, `sitemap.xml`, `robots.txt`, JSON-LD (tour con su organizador y FAQ). `?ref=` guarda el origen 30 días.

**Reserva y pago**
- Calendario de 120 días con cupos reales, horarios, anticipación mínima y fechas bloqueadas. Formulario validado con zod en el servidor, campo trampa y límite de intentos.
- El precio lo calcula la base (`create_pending_booking`) con bloqueo: **no hay sobreventa** (probado con 10 reservas simultáneas por 3 lugares).
- Stripe Checkout con 30 minutos de reserva del lugar; modo `mock` para desarrollo, **bloqueado en producción**.
- Webhook firmado e idempotente (`checkout.session.completed`, `async_payment_succeeded`, `expired`, `charge.refunded`). Páginas de éxito y de cancelación (libera el lugar al instante).

**Notificaciones**
- Emails con React Email: viajero (EN/ES) al pagar, al confirmar, recordatorio y "no disponible"; proveedor (ES) con **Confirmo / No puedo**; alertas a las admins. Todo queda en el historial de la reserva.
- Links del proveedor firmados, de un solo uso, vencen a las 48 h.
- `notifyProvider()` con canales intercambiables: email y WhatsApp Cloud API (opcional, se salta si no está configurado). Botón de WhatsApp con mensaje armado en el panel.
- 4 tareas programadas cada hora protegidas con `CRON_SECRET`: alerta de 2 h, recordatorio del día anterior, completar realizadas, limpiar vencidas.

**Panel `/admin`** (español, usable desde el celular, magic link + lista blanca `ADMIN_EMAILS`)
- Inicio, Reservas (filtros, búsqueda, CSV, detalle, historial, confirmar, no disponible, devolver, reenviar, notas), Experiencias (EN/ES, fotos achicadas en el navegador, galería ordenable con texto alternativo, horarios, bloqueos, vista previa, duplicar, publicar, archivar), Proveedores, Categorías, Contenido del home, Liquidaciones (por proveedor y período, marcar como pagado, CSV).
- Cada acción llama a `requireAdmin()` y queda registrada en `booking_events`.

**Calidad**
- TypeScript estricto, ESLint sin errores, build de producción OK.
- Tests: **58 unitarios** (precios y comisiones, disponibilidad, anticipación, cupos, tokens, transiciones de estado, webhook con eventos firmados, CSV), **9 de integración** contra Postgres (sobreventa concurrente, RLS, liquidación) y **23 end-to-end** en modo mock (flujo completo navegar → reservar → pagar → éxito → proveedor confirma → reserva confirmada en el panel; cancelación; validación; proveedor y experiencia con foto publicada en EN y ES; hero con foto y destacadas; no disponible + reembolso; liquidación; categorías; CSV; crons; accesibilidad).
- Accesibilidad: axe (WCAG 2.1 A/AA) sin errores en 10 páginas públicas y 11 del panel.
- Lighthouse en el celular (build de producción local):

  | Página | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
  | --- | --- | --- | --- | --- |
  | Home `/en` | 93 | 100 | 100 | 100 |
  | Home `/es` | 96 | 100 | 100 | 100 |
  | Listado `/en/experiences` | 97 | 100 | 100 | 100 |
  | Ficha `/en/experiences/ejemplo-island-hopping` | 95 | 100 | 100 | 100 |
  | Ficha `/es/experiences/ejemplo-bioluminescence` | 93 | 100 | 100 | 100 |
  | FAQ `/en/faq` | 95 | 100 | 100 | 100 |
  | Quiénes somos `/es/about` | 97 | 100 | 100 | 100 |

  La página del formulario de reserva tiene `noindex` a propósito, por eso no puntúa en SEO. Con fotos reales (más pesadas que las ilustraciones de ejemplo) conviene volver a medir.

### Definición de "terminado"

- [x] Crear proveedor y experiencia con fotos desde el panel, publicarla y verla en EN y ES — test e2e.
- [x] Cambiar hero (imagen o video) y destacadas desde el panel — test e2e (foto y destacadas; el video usa el mismo cargador).
- [x] El viajero elige fecha, horario y personas, paga y ve la página de éxito — test e2e en **modo mock**. *Con Stripe de prueba (tarjeta 4242) no se pudo probar acá porque en este entorno no hay claves de Stripe*; el webhook está probado con eventos firmados por el SDK de Stripe. Ver "Cómo probarlo", paso 5.
- [x] Al pagar, el proveedor recibe Confirmo / No puedo y las admins la alerta — test e2e (historial de emails).
- [x] Confirmar actualiza la reserva y avisa al viajero; "no disponible" alerta a las admins; el reembolso desde el panel funciona — tests e2e en mock (con Stripe real usa `refunds.create` con clave de idempotencia).
- [x] Sin sobreventa — test de integración con 10 reservas simultáneas.
- [x] Crons de alerta de 2 h, recordatorio y completado — test e2e (incluye que no se repiten).
- [x] Liquidaciones muestra cuánto se le debe a cada proveedor — test e2e.
- [x] `typecheck`, `lint`, unitarios, end-to-end y `build` pasan.
- [x] README, PROGRESS y DECISIONS completos.

### Cómo probarlo

1. Seguí el README, sección 2 (`.env.local` con Supabase, `PAYMENTS_MODE=mock`, tu email en `ADMIN_EMAILS` y `DEV_EMAIL_OVERRIDE`) y `npm run dev`.
2. Reservá una experiencia `[EJEMPLO]` y pagá con el pago simulado.
3. Entrá a `/admin` con tu email, abrí la reserva y mirá el historial: ahí está el email al proveedor con los links **Confirmo / No puedo** ("Ver detalle"). Abrí **Confirmo**.
4. Volvé al panel: la reserva está **Confirmada** y en el historial aparece el email al viajero.
5. **Con Stripe de prueba:** cargá `sk_test_…`, `pk_test_…`, `PAYMENTS_MODE=stripe`, corré `stripe listen --forward-to localhost:3000/api/stripe/webhook`, copiá el `whsec_…` a `STRIPE_WEBHOOK_SECRET` y repetí con la tarjeta 4242 4242 4242 4242. Después probá **Cancelar y devolver** desde el panel.
6. Tests automáticos: `npm run check` y, con la base local levantada, `npm run test:integration` y `npm run test:e2e`.

### Qué falta configurar de nuestro lado

- **Claves y cuentas**
  - Supabase: copiar la `service_role` del proyecto (Project Settings → API) a Vercel; configurar *URL Configuration*, SMTP con Resend y la plantilla del magic link (README, sección 10).
  - Stripe: cuenta, claves de prueba y después live, webhook (README, sección 8).
  - Resend: cuenta, dominio verificado, API key, `EMAIL_FROM` (README, sección 9).
  - `BOOKING_TOKEN_SECRET` y `CRON_SECRET` generados para producción.
  - Vercel: proyecto, variables, dominio y decidir **plan Pro o GitHub Actions** para las tareas cada hora (el plan gratis rechaza el deploy con crons cada hora; README, sección 11).
- **Textos legales**: Términos, Privacidad y Política de cancelación tienen `[REVISAR CON ABOGADO]` y `[DEFINIR]` (razón social, datos de contacto legales, jurisdicción, plazos).
- **Política de cancelación**: la general (Contenido del home) y la de cada experiencia.
- **Número de WhatsApp**, email e Instagram de Bocas by Locals (Contenido del home).
- **Dominio** (`[DOMINIO]` en README y `.env.example`).
- **Contenido real**: texto completo de Quiénes somos (`[COMPLETAR]`), proveedores con datos de pago y comisión, experiencias con fotos y videos propios, hero real, y archivar lo `[EJEMPLO]`.
- **Marca**: logo definitivo si lo hay (hoy es un isotipo provisorio en SVG).

### Recomendaciones para la Fase 1

1. **Salidas privadas exclusivas**: hoy el cupo de una salida `per_group` suma personas (regla de la especificación). Agregar un modo "salida exclusiva" donde una reserva ocupa toda la salida.
2. **Stripe Connect** para pagar a los proveedores automáticamente (hoy las liquidaciones se marcan a mano después de transferir).
3. **Reembolsos parciales y cambios de fecha** desde el panel, según la política de cada experiencia.
4. **Reseñas reales**: pedirlas por email después del tour (el componente ya existe y está oculto).
5. **WhatsApp automático** al proveedor con la Cloud API (ya integrado; falta cuenta de Meta y plantilla aprobada) y, más adelante, respuestas desde WhatsApp.
6. **Medición**: analítica respetuosa de la privacidad y conversiones del embudo ficha → reserva → pago, con reportes por `?ref=`.
7. **Restaurantes y otros tipos** (el modelo usa `text` + `check`: sumar un tipo es simple).
8. **Vercel Schedules**: Vercel marca los Cron Jobs como función heredada que migrará a Schedules; cuando salga de beta, pasar `crons` → `schedules` en `vercel.json`.
9. **CAPTCHA invisible** en el formulario de reserva y el login si aparece tráfico automatizado.
10. **Acceso para proveedores** (su calendario, bloqueos y liquidaciones).
