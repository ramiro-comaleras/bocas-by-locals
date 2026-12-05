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

## Pruebas
12. **Entorno local sin Docker** (`scripts/dev-stack`): en el entorno donde se construyó no había Docker ni acceso a Supabase, y ejecutar binarios descargados (PostgREST/GoTrue) no estaba permitido. Se escribió un emulador propio y chico de la API de Supabase en Node (REST con RLS real por rol, magic link, storage) sobre un Postgres local. Es solo para pruebas; con Supabase real no se usa. Las migraciones además se validaron en el proyecto real de Supabase.

## Contenido
13. **Español con voseo** ("elegís", "pagás"), siguiendo el tono del documento original. Se cambia en `messages/es.json`.
