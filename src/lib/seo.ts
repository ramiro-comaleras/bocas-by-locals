import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { absoluteUrl } from "./site";

/** Rutas con idioma: "/en/experiences". `path` sin idioma, empezando con "/" (o "" para el home). */
export function localizedPath(locale: string, path: string): string {
  return `/${locale}${path === "/" ? "" : path}`;
}

export function alternates(locale: string, path: string): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = absoluteUrl(localizedPath(l, path));
  languages["x-default"] = absoluteUrl(localizedPath(routing.defaultLocale, path));
  return { canonical: absoluteUrl(localizedPath(locale, path)), languages };
}

/** Las imágenes OG tienen que ser JPG/PNG/WebP públicas: los SVG de ejemplo se reemplazan por la imagen generada. */
function ogImage(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.toLowerCase().split("?")[0].endsWith(".svg")) return undefined;
  return absoluteUrl(url);
}

export function pageMetadata(input: {
  locale: string;
  path: string;
  title?: string;
  description?: string;
  image?: string | null;
  imageAlt?: string;
  noIndex?: boolean;
  absoluteTitle?: boolean;
}): Metadata {
  const image =
    ogImage(input.image) ??
    absoluteUrl(`/api/og?${new URLSearchParams({ title: input.title ?? "Bocas by Locals" }).toString()}`);
  return {
    title: input.title ? (input.absoluteTitle ? { absolute: input.title } : input.title) : undefined,
    description: input.description,
    alternates: alternates(input.locale, input.path),
    openGraph: {
      title: input.title,
      description: input.description,
      url: absoluteUrl(localizedPath(input.locale, input.path)),
      locale: input.locale === "es" ? "es_PA" : "en_US",
      alternateLocale: input.locale === "es" ? ["en_US"] : ["es_PA"],
      images: [{ url: image, alt: input.imageAlt ?? input.title ?? "Bocas by Locals" }],
    },
    ...(input.noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
