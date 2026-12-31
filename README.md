# Bocas by Locals

Web donde los viajeros reservan mesa en restaurantes de Bocas del Toro y, como segunda sección, tours y experiencias. La mesa no se paga en la web; los tours se pagan con Stripe. **Ninguna reserva se le confirma al viajero hasta que el restaurante o el proveedor dice que sí.**

Esta guía está escrita para personas no técnicas. Si algo no sale como dice acá, anotá el paso y el mensaje que aparece y pasáselo a quien te ayude con la parte técnica.

---

## Índice

1. [Qué cuentas hacen falta](#1-qué-cuentas-hacen-falta)
2. [Cómo levantar el proyecto en tu computadora](#2-cómo-levantar-el-proyecto-en-tu-computadora)
3. [Cómo entrar al panel](#3-cómo-entrar-al-panel)
4. [Cómo cargar un tour paso a paso](#4-cómo-cargar-un-tour-paso-a-paso)
5. [Cómo cambiar el hero y el home](#5-cómo-cambiar-el-hero-y-el-home)
6. [Cómo agregar un proveedor](#6-cómo-agregar-un-proveedor)
7. [El día a día: reservas y liquidaciones](#7-el-día-a-día-reservas-y-liquidaciones)
8. [Cómo conectar Stripe y configurar el webhook](#8-cómo-conectar-stripe-y-configurar-el-webhook)
9. [Cómo configurar Resend y el dominio](#9-cómo-configurar-resend-y-el-dominio)
10. [Cómo configurar Supabase](#10-cómo-configurar-supabase)
11. [Cómo desplegar en Vercel](#11-cómo-desplegar-en-vercel)
12. [WhatsApp automático (opcional)](#12-whatsapp-automático-opcional)
13. [Lista de verificación antes de salir en vivo](#13-lista-de-verificación-antes-de-salir-en-vivo)
14. [Para la parte técnica](#14-para-la-parte-técnica)
15. [Restaurantes y mesas](#15-restaurantes-y-mesas)

---

## 1. Qué cuentas hacen falta

| Servicio | Para qué | Costo para empezar |
| --- | --- | --- |
| **GitHub** | Guarda el código (repositorio privado `ramiro-comaleras/bocas-by-locals`). | Gratis |
| **Supabase** | Base de datos, login del panel y fotos. El proyecto ya está creado: `awsgpkuiubqyerpxmxln`. | Plan gratis |
| **Stripe** | Cobrar con tarjeta. | Sin costo fijo; cobra una comisión por pago |
| **Resend** | Mandar los emails (al viajero, al proveedor, a las admins). | Plan gratis para empezar |
| **Vercel** | Publicar la web. | Hay plan gratis (Hobby), ver la nota sobre tareas programadas en la sección 11 |
| **Dominio** | La dirección de la web (por ejemplo `[DOMINIO]`). | Según el proveedor del dominio |

Los precios y límites de cada servicio cambian: revisalos en sus páginas antes de decidir.

---

## 2. Cómo levantar el proyecto en tu computadora

Esto sirve para probar todo sin tocar la web publicada.

**Necesitás:** [Node.js](https://nodejs.org) versión 20.9 o más nueva y [Git](https://git-scm.com).

1. Descargá el código (en una terminal):
   ```bash
   git clone https://github.com/ramiro-comaleras/bocas-by-locals.git
   cd bocas-by-locals
   npm install
   ```
2. Copiá el archivo de ejemplo de variables y completalo:
   ```bash
   cp .env.example .env.local
   ```
   Abrí `.env.local` con cualquier editor de texto. Cada línea tiene una explicación arriba. Para probar alcanza con:
   - las 3 variables de **Supabase** (sección 10, paso 1);
   - `ADMIN_EMAILS` con tu email;
   - `PAYMENTS_MODE=mock` (pago simulado: no hace falta Stripe todavía);
   - `DEV_EMAIL_OVERRIDE` con tu email, así **todos** los emails de prueba te llegan a vos y nunca a un proveedor real.
3. Arrancá la web:
   ```bash
   npm run dev
   ```
4. Abrí <http://localhost:3000>. Vas a ver el sitio con contenido de ejemplo marcado `[EJEMPLO]`.

**Probar una reserva completa en modo simulado:** entrá a una experiencia → elegí fecha, horario y personas → completá el formulario → en la página de pago simulado tocá **Simular pago exitoso** → vas a ver la página de éxito. Sin `RESEND_API_KEY`, los emails no se mandan: se imprimen en la terminal y quedan guardados en el historial de la reserva (en el panel). Desde ahí podés copiar el link **Confirmo** del email al proveedor para probar su confirmación.

> El `.env.local` tiene claves secretas: **nunca** lo subas a GitHub ni lo mandes por chat. Ya está excluido del repositorio.

---

## 3. Cómo entrar al panel

1. Andá a `/admin` (en tu computadora: <http://localhost:3000/admin>).
2. Escribí tu email y tocá **Enviarme el link**.
3. Abrí el email que te llega y tocá **Entrar al panel**. El link sirve una sola vez y vence en 1 hora.

Solo entran los emails que están en la variable `ADMIN_EMAILS` (separados por coma). Para sumar a otra persona: agregá su email ahí y volvé a publicar (en Vercel: *Settings → Environment Variables* y después *Redeploy*).

Si el email no llega, revisá la sección 10 (paso 3): sin un servidor de email propio, Supabase solo manda links a los miembros del equipo de Supabase.

---

## 4. Cómo cargar un tour paso a paso

Panel → **Experiencias** → **Nueva experiencia**.

1. **Básicos**
   - *Estado*: dejalo en **Borrador** mientras lo cargás (no se ve en el sitio).
   - *Proveedor*: quién lo organiza (tiene que existir antes, ver sección 6).
   - *Categoría*: aparece en los filtros y en los chips del home.
   - *Slug*: la parte final de la dirección, por ejemplo `tour-islas` → `/en/experiences/tour-islas`. Solo minúsculas, números y guiones.
2. **Textos** (pestañas **Español** / **English**): título, resumen (aparece en las tarjetas), descripción, qué incluye, qué no incluye, qué llevar, punto de encuentro y política de cancelación de esta experiencia. Las listas se cargan una línea por ítem. Hay que completar los dos idiomas.
3. **Precio, grupo y logística**
   - *Cómo se cobra*: **por persona** o **por grupo** (precio fijo).
   - *Precio* en dólares (ej. `45` o `45.50`).
   - *Mínimo y máximo de personas* por reserva.
   - *Cupo por salida*: cuántas personas en total entran en cada salida. Para un tour privado exclusivo, poné el mismo número que el máximo de personas.
   - *Anticipación mínima*: cuántas horas antes se puede reservar.
   - Duración e idiomas del guía.
4. **Fotos y video**
   - *Foto de portada*: tocá **Subir archivo**. Las fotos se achican solas antes de subir (no hace falta editarlas).
   - *Galería*: subí varias a la vez. Arrastrá para ordenarlas, tocá la estrella para elegir la portada y completá la **descripción de cada foto** (la leen los lectores de pantalla y Google).
   - *Video* (opcional): subí un MP4 o pegá un link.
5. **Horarios**: tocá **Agregar horario**, elegí los días de la semana, la hora de salida y desde/hasta qué fecha vale. Podés tener varios (ej. 9:00 y 14:00).
6. **Fechas bloqueadas**: días puntuales sin salidas (feriados, mal tiempo, mantenimiento).
7. Tocá **Guardar** y después **Vista previa** para verla como la verá el viajero, en inglés y en español.
8. Cuando esté lista, cambiá el estado a **Publicada** y guardá. Para publicar hace falta al menos un horario y una foto.

Desde la lista de experiencias también podés **duplicar** una (útil para variantes), **publicar** o **archivar** (deja de verse, pero las reservas viejas se mantienen).

---

## 5. Cómo cambiar el hero y el home

Panel → **Contenido del home**.

- **Hero (portada)**: título, subtítulo y texto del botón en los dos idiomas, a dónde lleva el botón, y la foto o el video de fondo.
  - *Foto*: horizontal, ideal 1920 px de ancho o más.
  - *Video*: MP4 corto (10–20 segundos), sin sonido, hasta 50 MB. Subí también una **imagen de portada** del video: se ve mientras carga y en celulares con ahorro de datos.
  - Completá la descripción de la imagen o video (accesibilidad).
- **Experiencias destacadas**: agregá, quitá y ordená con las flechas (hasta 12). Solo se muestran las publicadas.
- **Quiénes somos**: el adelanto que aparece en el home y el texto completo de la página.
- **Preguntas frecuentes**: agregar, editar, ordenar y borrar.
- **Contacto**: WhatsApp (formato internacional sin `+`, ej. `50761234567`), email e Instagram. El WhatsApp se usa en el botón flotante del sitio.
- **Política de cancelación general** y la **hora del recordatorio** que recibe el viajero el día anterior.

Tocá **Guardar contenido**. El sitio se actualiza en unos segundos.

Las **categorías** (los chips del home y los filtros) se editan en Panel → **Categorías**: nombre en los dos idiomas, orden con las flechas, borrar.

---

## 6. Cómo agregar un proveedor

Panel → **Proveedores** → **Nuevo proveedor**.

- **Nombre**: aparece en la ficha como "Organiza: …".
- **Persona de contacto**, **WhatsApp** (con código de país, ej. `+507 6123 4567`) y **email**. Al email le llegan las reservas nuevas con los botones **Confirmo** / **No puedo**.
- **Comisión (%)**: por defecto 18 %. Se copia a cada reserva en el momento de reservar (cambiarla no modifica reservas viejas).
- **Datos de pago** (privados): banco, cuenta, Yappy… Solo se ven en el panel, en Liquidaciones.
- **Activo**: si lo desactivás, deja de aparecer para elegir en experiencias nuevas. Sus experiencias publicadas siguen a la venta hasta que las archives.

---

## 7. El día a día: reservas y liquidaciones

**Inicio** muestra lo urgente: reservas pagadas esperando al proveedor (en rojo si pasaron más de 2 horas), las salidas de hoy y mañana, y las ventas y comisiones del mes.

**Qué pasa con cada reserva**

1. El viajero paga → la reserva queda **Pagada · falta confirmar**. El viajero recibe un email que dice que *todavía no está confirmada*. El proveedor recibe un email con **Confirmo** / **No puedo** (links personales que sirven una sola vez y vencen en 48 h). Las admins reciben una alerta.
2. Si el proveedor toca **Confirmo** → **Confirmada** y el viajero recibe la confirmación con todos los detalles.
3. Si toca **No puedo** → **No disponible** y las admins reciben una alerta. El viajero no recibe nada todavía: ofrecele otra opción o devolvé el dinero.
4. Si en 2 horas no contestó → las admins reciben una alerta (una sola vez).
5. El día anterior, el viajero recibe un recordatorio. Después de la fecha, la reserva pasa sola a **Realizada**.

**En el detalle de cada reserva** (Panel → **Reservas** → tocá el código) podés: confirmar en nombre del proveedor, marcar "no disponible", **cancelar y devolver** (devuelve el total por Stripe y avisa al viajero; no se puede deshacer), reenviar el email al viajero o el aviso al proveedor, escribirle por WhatsApp y dejar notas internas. Abajo está el historial completo: cada cambio de estado, email y acción, con quién lo hizo y cuándo.

La lista de **Reservas** tiene filtros (estado, fechas, experiencia, proveedor, origen) y búsqueda por código, email o nombre. **Exportar CSV** baja lo filtrado para abrir en Excel o Google Sheets.

**Origen (`?ref=`)**: si compartís un link como `https://[DOMINIO]/?ref=casa-azul`, las reservas de quienes entren por ahí (durante 30 días) quedan marcadas con origen `casa-azul`. Sirve para hoteles, hostales o influencers que recomiendan.

**Liquidaciones**: elegí el período y vas a ver, por proveedor, cuánto se vendió, la comisión y **cuánto hay que pagarle**. Solo aparecen tours que ya ocurrieron. Después de transferir, completá la referencia y tocá **Marcar como pagado**: esas reservas quedan liquidadas y no vuelven a aparecer. **Descargar CSV** baja el detalle.

---

## 8. Cómo conectar Stripe y configurar el webhook

### Con claves de prueba (primero siempre esto)

1. Creá la cuenta en [stripe.com](https://stripe.com). Arriba a la derecha, activá **Modo de prueba / Test mode**.
2. *Developers → API keys*: copiá la **Publishable key** (`pk_test_…`) y la **Secret key** (`sk_test_…`) en `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` y `STRIPE_SECRET_KEY`. Poné `PAYMENTS_MODE=stripe`.
3. **Webhook** (así la web se entera de los pagos):
   - *Developers → Webhooks → Add endpoint*.
   - URL: `https://[DOMINIO]/api/stripe/webhook`
   - Eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired` y `charge.refunded`.
   - Copiá el **Signing secret** (`whsec_…`) en `STRIPE_WEBHOOK_SECRET`.
   - En tu computadora, en lugar de esto, instalá la [Stripe CLI](https://docs.stripe.com/stripe-cli) y corré `stripe listen --forward-to localhost:3000/api/stripe/webhook`. Te muestra un `whsec_…` temporal para tu `.env.local`.
4. Probá una reserva con la tarjeta **4242 4242 4242 4242**, cualquier fecha futura y cualquier código de 3 cifras.

### Pasar a cobrar de verdad

1. Completá la activación de la cuenta en Stripe (datos del negocio y cuenta bancaria).
2. Desactivá el modo de prueba y repetí los pasos 2 y 3 con las claves **live** (`pk_live_…`, `sk_live_…`) y un webhook nuevo en modo live (tiene otro `whsec_…`).
3. Cargá esas claves **solo en Vercel** (nunca en tu computadora ni en el código).
4. Hacé una compra real chica con tu propia tarjeta y devolvela desde el panel para confirmar que todo funciona.

> El pago simulado (`PAYMENTS_MODE=mock`) está bloqueado en la web publicada: aunque quede configurado por error, no deja reservar sin pagar.

---

## 9. Cómo configurar Resend y el dominio

1. Creá la cuenta en [resend.com](https://resend.com).
2. *Domains → Add domain*: escribí tu dominio. Resend te muestra unos registros DNS (TXT y MX). Cargalos donde administrás el dominio y esperá a que diga **Verified**.
3. *API Keys → Create API key*: copiala en `RESEND_API_KEY`.
4. `EMAIL_FROM`: el remitente, con tu dominio verificado. Ejemplo: `Bocas by Locals <reservas@[DOMINIO]>`.
5. `ADMIN_ALERT_EMAILS`: quiénes reciben las alertas (si queda vacío, se usan los de `ADMIN_EMAILS`).
6. En producción **dejá vacío** `DEV_EMAIL_OVERRIDE` (si no, todos los emails van a esa dirección).

Resend también se usa para los links de login del panel (sección 10, paso 3).

---

## 10. Cómo configurar Supabase

El proyecto ya existe (`awsgpkuiubqyerpxmxln`, URL `https://awsgpkuiubqyerpxmxln.supabase.co`) con las tablas, la seguridad y el contenido de ejemplo cargados.

1. **Claves** — *Project Settings → API*:
   - *Project URL* → `NEXT_PUBLIC_SUPABASE_URL`
   - *anon public* (o *publishable*) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - *service_role* (secreta) → `SUPABASE_SERVICE_ROLE_KEY`. **Esta clave da acceso total a la base: solo va en `.env.local` y en Vercel.**
2. **Direcciones permitidas** — *Authentication → URL Configuration*:
   - *Site URL*: `https://[DOMINIO]`
   - *Redirect URLs*: agregá `https://[DOMINIO]/auth/confirm`, `https://[DOMINIO]/auth/callback` y, para probar en tu computadora, `http://localhost:3000/auth/confirm` y `http://localhost:3000/auth/callback`.
3. **Emails del login** — *Authentication → Emails*:
   - *SMTP Settings*: activá el servidor propio con los datos SMTP de Resend ([guía de Resend para Supabase](https://resend.com/docs/send-with-supabase-smtp)). Sin esto, Supabase solo manda el link a los miembros del equipo de Supabase y con un límite muy bajo por hora.
   - *Templates → Magic Link*: reemplazá el contenido por el de `supabase/templates/magic_link.html` (asunto sugerido: "Entrar al panel de Bocas by Locals"). Así el link funciona aunque lo abras en otro dispositivo.
4. **Contenido de ejemplo**: antes de salir en vivo, archivá las 3 experiencias `[EJEMPLO]` (Panel → Experiencias) y editá o desactivá el proveedor `[EJEMPLO]`.

Si alguna vez hace falta crear la base desde cero en otro proyecto: con la [Supabase CLI](https://supabase.com/docs/guides/local-development) → `supabase link --project-ref <ref>` y `supabase db push` (aplica `supabase/migrations`). El contenido de ejemplo está en `supabase/seed.sql`.

---

## 11. Cómo desplegar en Vercel

1. En [vercel.com](https://vercel.com): **Add New → Project** → importá el repositorio de GitHub. Vercel detecta que es Next.js; no cambies nada del build.
2. **Variables** (*Settings → Environment Variables*, entorno **Production**): cargá todas las de `.env.example` con los valores reales:
   - `NEXT_PUBLIC_SITE_URL=https://[DOMINIO]` (sin barra al final)
   - Supabase (3), Stripe (3) y `PAYMENTS_MODE=stripe`
   - `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAILS`, `ADMIN_ALERT_EMAILS`
   - `BOOKING_TOKEN_SECRET` y `CRON_SECRET`: dos textos largos y distintos. Generalos con `openssl rand -hex 32` o con un generador de contraseñas (64 caracteres).
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` (opcional, si no lo cargaste en el panel)
   - **No** cargues `DEV_EMAIL_OVERRIDE` ni `ALLOW_MOCK_PAYMENTS`.
3. **Deploy**. Cuando cambies una variable, hacé **Redeploy** para que se aplique.
4. **Dominio** — *Settings → Domains → Add*: escribí tu dominio y cargá en tu proveedor de dominio los registros que te indica Vercel. El certificado HTTPS es automático.
5. Actualizá con el dominio final: `NEXT_PUBLIC_SITE_URL`, el webhook de Stripe (sección 8) y las direcciones de Supabase (sección 10).

### Tareas programadas (crons)

Cuatro tareas corren **cada hora** y están en `vercel.json`: alerta de 2 horas sin respuesta del proveedor, recordatorio del día anterior, marcar reservas como realizadas y limpiar reservas que no se pagaron. Vercel les manda el `CRON_SECRET`; sin ese secreto, nadie de afuera puede ejecutarlas.

> **Importante con el plan gratis (Hobby) de Vercel:** ese plan solo permite tareas **una vez por día**, y un `vercel.json` con tareas cada hora hace **fallar el deploy**. Tenés dos opciones:
>
> - **Opción A**: usar el plan **Pro** de Vercel (las tareas cada hora funcionan tal cual).
> - **Opción B (gratis)**: que las dispare GitHub cada hora.
>   1. En GitHub → el repositorio → *Settings → Secrets and variables → Actions* → creá `SITE_URL` (ej. `https://[DOMINIO]`) y `CRON_SECRET` (el mismo valor que en Vercel).
>   2. En `.github/workflows/cron.yml`, sacá el `#` de las dos líneas de `schedule`.
>   3. En `vercel.json`, borrá el bloque `"crons"`.
>   4. Probalo desde *Actions → Tareas programadas → Run workflow*. GitHub puede demorar unos minutos cada ejecución; para estas tareas no es problema.

---

## 12. WhatsApp automático (opcional)

Hoy el proveedor recibe las reservas por **email**, y desde el panel hay un botón para escribirle por WhatsApp con el mensaje ya armado. Si más adelante quieren que el aviso le llegue **automáticamente por WhatsApp**:

1. Creá una app en [Meta for Developers](https://developers.facebook.com) con el producto WhatsApp y un número de empresa.
2. Pedí la aprobación de una plantilla en español para "nueva reserva" con 6 variables, en este orden: código de la reserva, nombre de la experiencia, fecha, hora, personas y link **Confirmo**. (El link **No puedo** sigue llegando por email.)
3. Cargá `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` y `WHATSAPP_TEMPLATE_NEW_BOOKING` en Vercel.

Si esas variables están vacías, ese canal simplemente no se usa. Los mensajes de WhatsApp de Meta tienen costo por conversación: revisalo antes de activarlo.

---

## 13. Lista de verificación antes de salir en vivo

**Contenido**
- [ ] Textos legales revisados por un abogado (Términos, Privacidad, Política de cancelación): buscar `[REVISAR CON ABOGADO]`, `[DEFINIR]` y `[COMPLETAR]` en el sitio.
- [ ] Política de cancelación general y de cada experiencia definidas.
- [ ] WhatsApp, email e Instagram cargados en Contenido del home.
- [ ] Texto de Quiénes somos completo.
- [ ] Experiencias reales cargadas con fotos propias y descripciones de fotos; las `[EJEMPLO]` archivadas.
- [ ] Proveedores reales con email, WhatsApp, comisión y datos de pago; el `[EJEMPLO]` desactivado.
- [ ] Hero con foto o video real.

**Servicios**
- [ ] Supabase: claves en Vercel, direcciones permitidas, SMTP con Resend y plantilla del magic link.
- [ ] Resend: dominio verificado, `EMAIL_FROM` con ese dominio, `DEV_EMAIL_OVERRIDE` vacío.
- [ ] Stripe: cuenta activada, claves **live** y webhook **live** en Vercel, `PAYMENTS_MODE=stripe`.
- [ ] Vercel: todas las variables cargadas, dominio conectado, `NEXT_PUBLIC_SITE_URL` con el dominio final.
- [ ] Tareas programadas funcionando (plan Pro u Opción B de la sección 11).
- [ ] `ADMIN_EMAILS` y `ADMIN_ALERT_EMAILS` con las personas correctas.

**Prueba final (con el sitio publicado)**
- [ ] Entrar al panel con el magic link desde el celular.
- [ ] Hacer una reserva real chica con tarjeta propia → llega el email de "pago recibido".
- [ ] Al proveedor le llega el email con Confirmo / No puedo; a las admins, la alerta.
- [ ] Tocar **Confirmo** → al viajero le llega la confirmación.
- [ ] Devolver esa reserva desde el panel → el dinero vuelve y llega el email.
- [ ] Ver el sitio en inglés y en español, en celular y computadora.
- [ ] Abrir una ficha de experiencia y compartirla por WhatsApp: se ve la imagen y el título.

---

## 14. Para la parte técnica

- Convenciones y estructura: [`CLAUDE.md`](CLAUDE.md). Decisiones tomadas: [`DECISIONS.md`](DECISIONS.md). Estado y pendientes: [`PROGRESS.md`](PROGRESS.md).
- Stack: Next.js 16 (App Router), TypeScript estricto, Tailwind CSS v4 (marca en `src/app/globals.css`), Supabase, Stripe Checkout, Resend + React Email, next-intl (`en` por defecto, `es`), zod, Vitest y Playwright.

```bash
npm run dev               # servidor local
npm run typecheck         # tipos
npm run lint              # ESLint
npm test                  # tests unitarios (precios, disponibilidad, tokens, estados, webhook firmado, CSV)
npm run test:integration  # contra Postgres (requiere DATABASE_URL): sobreventa concurrente, RLS, liquidación
npm run test:e2e          # Playwright en modo mock: reserva completa, panel, crons y accesibilidad
npm run build             # build de producción
npm run check             # typecheck + lint + unitarios + build
```

**Base local para tests:** con Docker, la Supabase CLI (`supabase start` y `supabase db reset`) levanta todo con `supabase/config.toml`, las migraciones y la semilla. Sin Docker, en Linux con PostgreSQL 16, `npm run stack:start` levanta un Postgres y un emulador chico de la API de Supabase (`scripts/dev-stack`, solo para pruebas) y escribe las claves locales en `.dev-stack/supabase.env`.

---

## 15. Restaurantes y mesas

**Cómo entra un restaurante**

1. Completa el formulario gratuito en `/restaurants/join` (link en el home, el menú del celular y el pie de página).
2. Queda **Por revisar** y no se ve en el sitio. Las admins reciben un email.
3. En Panel → **Restaurantes** revisás los datos, sumás la foto y la descripción en el otro idioma y tocás **Publicar**. El restaurante recibe un aviso por email.

Desde la misma pantalla se cambian días, horarios, personas por horario, tamaño máximo del grupo, anticipación mínima y fechas cerradas, y se puede **Pausar**. Por ahora los cambios los hace el equipo: el restaurante no tiene usuario propio.

**Cómo se reserva una mesa**

1. El viajero elige personas, día y hora, y deja sus datos. No paga nada en la web.
2. El restaurante recibe un email con un link para confirmar o avisar que no tiene lugar (vence en 48 h). Abrir el link no confirma: hay que tocar el botón.
3. El viajero recibe la respuesta por email y puede cancelar desde su propio link.
4. Si el restaurante no contesta en 2 horas, las admins reciben una alerta. En Panel → **Mesas** se puede responder en su nombre.

**Personas por horario** es el total que el restaurante acepta en un mismo horario por la web. Los pedidos sin responder también ocupan lugar.

**Para que funcione en producción** hacen falta `SUPABASE_SERVICE_ROLE_KEY` y Resend en Vercel (secciones 9 y 10). Las tablas ya están creadas en Supabase. En el plan gratis, Supabase pausa los proyectos sin uso: si la web no muestra datos, revisá ahí primero. Stripe no hace falta para las mesas. Antes de salir en vivo, pausá los restaurantes `[EJEMPLO]` si los cargaste.
