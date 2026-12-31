# DECISIONS — Bocas by Locals

Decisiones tomadas donde la especificación no decía nada o había que elegir. Formato: decisión · por qué.

## Plataforma y stack
1. **Next.js 16.5 con el modelo de caché clásico** (`cacheComponents: false`). El scaffold oficial trae Cache Components activado, pero exige envolver todo dato dinámico en `<Suspense>` y su integración con next-intl agrega fricción. El modelo clásico (`revalidate`, `dynamic`) sigue soportado y es más predecible. Las páginas públicas se regeneran cada 60 s y el panel las revalida al guardar.
2. **Tailwind v4** (el que trae Next 16): los tokens viven en `@theme` dentro de `src/app/globals.css`. Ese es el "único lugar" para cambiar la marca.
3. **Tipografías con `next/font/local`** a partir de los archivos de `@fontsource-variable` copiados a `src/fonts/`. `next/font/google` descarga las fuentes en el build y falla si el build no tiene acceso a Google Fonts; con archivos locales el build no depende de la red. Sigue siendo `next/font` (optimización y `font-display: swap`).
4. **Playwright usa el Chrome instalado en el sistema** (`channel: "chrome"`) cuando no hay navegadores de Playwright descargados.

## Base de datos
5. **"Enums" como `text` + `check`** en lugar de tipos enum de Postgres: sumar `restaurant` (Fase 1) es cambiar un check, sin migraciones de tipos.
6. **Cupo por grupo:** se sigue la regla literal de la especificación (cupo ocupado = suma de personas) también para `per_group`. Para un tour privado exclusivo, poner `capacity_per_departure` = `max_people`. Ver recomendaciones de Fase 1 en PROGRESS.md.
7. **Estados `cancelled` y `expired`:** `expired` = no pagó en 30 minutos (Stripe expiró la sesión o lo limpió el cron); `cancelled` = el viajero tocó "volver" en la página de pago (se expira la sesión de Stripe y se libera el cupo al instante). Un pago que llega después de vencer igual se acepta (el dinero ya entró) y queda registrado.
8. **"Organiza: [proveedor]"**: la tabla `providers` no es pública (tiene datos de pago). El nombre se lee en el servidor con la service role, solo la columna `name`.
9. **Subidas a Storage con URLs firmadas**: el servidor verifica que el usuario es admin y genera una URL de subida firmada; el navegador sube directo a Supabase (sin pasar archivos grandes por Vercel). No hay políticas de escritura para anon/authenticated.
10. **Historial de migraciones alineado**: en el proyecto en la nube, las migraciones se aplicaron con el conector y después se renombró su versión a la del archivo (`20261204000001`...), así `supabase db push` no intenta reaplicarlas.
11. **Errores de la función de reserva** con mensajes `BBL:<CODIGO>` que la app traduce a textos amables en EN/ES.

## Panel
14. **Login del panel**: el formulario responde lo mismo exista o no el email (no revela quién es admin) y solo manda el magic link a direcciones de `ADMIN_EMAILS`. Aun así, cada página y cada acción del servidor vuelve a llamar a `requireAdmin()`: la lista blanca manda, no la sesión.
15. **Liquidaciones solo de tours que ya ocurrieron**: se listan reservas completadas, o confirmadas de días anteriores (por si la tarea programada no corrió). Un tour que todavía no pasó puede terminar reembolsado, así que no se paga por adelantado. El registro del pago es una sola transacción SQL (`mark_payout_paid`) que rechaza el pago si alguna reserva cambió mientras se miraba la página.
16. **Vista previa de experiencias** dentro del panel (`/admin/experiencias/[id]/vista-previa?lang=en|es`), con el mismo componente que la ficha pública, para revisar borradores sin publicarlos.
17. **Fotos achicadas en el navegador** (lado mayor ≤ 2000 px, WebP) antes de subirlas; si el WebP sale más pesado que el original, se sube el original.

## Despliegue y operación
18. **Tareas programadas en `vercel.json` cada hora**, como pide la especificación. El plan gratis (Hobby) de Vercel solo admite tareas diarias y rechaza el deploy si hay una más frecuente, así que se dejó lista una alternativa gratuita con GitHub Actions (`.github/workflows/cron.yml`, desactivada por defecto) y los pasos en el README. Las cuatro tareas son idempotentes: si una corre dos veces, no manda nada repetido.
19. **WhatsApp Cloud API** con la versión de la Graph API configurable (`WHATSAPP_GRAPH_VERSION`, por defecto `v27.0`) para no tener que tocar código cuando Meta retire una versión. La plantilla recibe código, experiencia, fecha, hora, personas y link de confirmación; el "No puedo" sigue por email.
20. **Colores de estado del panel como tokens** en `globals.css` (`ok-soft`, `warn-soft`, etc.), con texto que cumple contraste AA sobre cada fondo. No quedan colores sueltos en los componentes.
21. **Accesibilidad verificada en cada cambio** con un test e2e de axe (WCAG 2.1 A/AA) sobre el sitio y el panel, además de Lighthouse.

## Pruebas
12. **Entorno local sin Docker** (`scripts/dev-stack`): en el entorno donde se construyó no había Docker ni acceso a Supabase, y ejecutar binarios descargados (PostgREST/GoTrue) no estaba permitido. Se escribió un emulador propio y chico de la API de Supabase en Node (REST con RLS real por rol, magic link, storage) sobre un Postgres local. Es solo para pruebas; con Supabase real no se usa. Las migraciones además se validaron en el proyecto real de Supabase.

## Contenido
13. **Español con voseo** ("elegís", "pagás"), siguiendo el tono del documento original. Se cambia en `messages/es.json`.

## Restaurantes primero (30-dic-2026)
22. **Los restaurantes son lo primero del sitio** y su inscripción es gratis al principio (decisión de Rama). Las experiencias quedan como segunda sección, sin borrar nada, hasta que Rama decida si se ocultan.
23. **La mesa se pide sin pago.** Rama no pidió cobrar, y así restaurantes y viajeros pueden empezar sin Stripe. Se mantiene la regla de oro: no hay confirmación hasta que el restaurante dice que sí.
24. **Inscripción abierta con revisión**: cualquiera se inscribe, pero nada se publica sin que una admin lo apruebe. Evita datos falsos y mantiene la promesa de sitio curado.
25. **Cupo por horario = personas**, no mesas: el restaurante carga un solo número. No calcula cuánto dura una comida; si hace falta, se agrega después.
26. **Tablas propias** (`restaurants`, `table_reservations`, `restaurant_events`) en vez de un tipo más de experiencia: una mesa no tiene precio, pago ni liquidación, y mezclarlas complicaba `bookings`. Reemplaza la idea de la decisión 5.
27. **Abrir el link del email no confirma la mesa**: hay que tocar un botón, porque algunos correos abren los links solos.
28. **Sin promesas sobre comisiones**: el sitio dice que inscribirse es gratis y nada sobre el futuro.
