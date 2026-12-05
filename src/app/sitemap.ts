import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getPublishedExperiences } from "@/lib/content/queries";
import { localizedPath } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const STATIC_PATHS = ["/", "/experiences", "/about", "/faq", "/contact", "/terms", "/privacy", "/cancellation-policy"];

function entry(path: string, lastModified?: string, priority = 0.6): MetadataRoute.Sitemap[number] {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(localizedPath(l, path))]));
  return {
    url: absoluteUrl(localizedPath(routing.defaultLocale, path)),
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
    alternates: { languages },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const experiences = await getPublishedExperiences();
  return [
    ...STATIC_PATHS.map((path) => entry(path, undefined, path === "/" ? 1 : path === "/experiences" ? 0.9 : 0.5)),
    ...experiences.map((e) => entry(`/experiences/${e.slug}`, e.updated_at, 0.8)),
  ];
}
