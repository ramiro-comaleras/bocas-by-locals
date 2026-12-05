import "server-only";
import { localizeCategory, localizeExperience, type LocalizedCategory, type LocalizedExperience } from "./experiences";
import { getCategories, getPublishedExperiences } from "./queries";

export type Catalog = {
  experiences: LocalizedExperience[];
  categories: LocalizedCategory[];
  categoryName: (id: string | null) => string | undefined;
};

/** Experiencias publicadas y categorías, ya traducidas. */
export async function getCatalog(locale: string): Promise<Catalog> {
  const [rows, categoryRows] = await Promise.all([getPublishedExperiences(), getCategories()]);
  const experiences = rows.map((row) => localizeExperience(row, locale));
  const categories = categoryRows.map((row) => localizeCategory(row, locale));
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return { experiences, categories, categoryName: (id) => (id ? names.get(id) : undefined) };
}

/** Destacadas en el orden elegido en el panel; si no hay, las marcadas como destacadas; si no, las primeras. */
export function pickFeatured(experiences: LocalizedExperience[], featuredIds: string[], limit = 6): LocalizedExperience[] {
  const byId = new Map(experiences.map((e) => [e.id, e]));
  const chosen = featuredIds.map((id) => byId.get(id)).filter((e): e is LocalizedExperience => !!e);
  if (chosen.length > 0) return chosen.slice(0, limit);
  const flagged = experiences.filter((e) => e.featured);
  return (flagged.length > 0 ? flagged : experiences).slice(0, limit);
}

/** Relacionadas: misma categoría primero, después el resto. */
export function pickRelated(experiences: LocalizedExperience[], current: LocalizedExperience, limit = 3) {
  const others = experiences.filter((e) => e.id !== current.id);
  const same = others.filter((e) => e.categoryId && e.categoryId === current.categoryId);
  const rest = others.filter((e) => !same.includes(e));
  return [...same, ...rest].slice(0, limit);
}
