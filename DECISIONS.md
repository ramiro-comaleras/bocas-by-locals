# DECISIONS — Bocas by Locals

Decisiones tomadas donde la especificación no decía nada o había que elegir. Formato: decisión · por qué.

## Plataforma y stack
1. **Next.js 16.5 con el modelo de caché clásico** (`cacheComponents: false`). El scaffold oficial trae Cache Components activado, pero exige envolver todo dato dinámico en `<Suspense>` y su integración con next-intl agrega fricción. El modelo clásico (`revalidate`, `dynamic`) sigue soportado y es más predecible. Las páginas públicas se regeneran cada 60 s y el panel las revalida al guardar.
2. **Tailwind v4** (el que trae Next 16): los tokens viven en `@theme` dentro de `src/app/globals.css`. Ese es el "único lugar" para cambiar la marca.
3. **Tipografías con `next/font/local`** a partir de los archivos de `@fontsource-variable` copiados a `src/fonts/`. `next/font/google` descarga las fuentes en el build y falla si el build no tiene acceso a Google Fonts; con archivos locales el build no depende de la red. Sigue siendo `next/font` (optimización y `font-display: swap`).
4. **Playwright usa el Chrome instalado en el sistema** (`channel: "chrome"`) cuando no hay navegadores de Playwright descargados.
