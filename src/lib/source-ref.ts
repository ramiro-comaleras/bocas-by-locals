/** Seguimiento de origen (?ref=casa-la-azul). Base de los QR de la Fase 1. */

export const REF_COOKIE = "bbl_ref";
export const REF_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

/** Normaliza el valor de ?ref= a [a-z0-9_-]{1,64}. Devuelve null si no sirve. */
export function sanitizeRef(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : null;
}
