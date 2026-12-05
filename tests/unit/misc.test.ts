import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_SETTINGS, parseSiteSettings } from "@/lib/content/site-settings";
import { formatDuration, parseGallery } from "@/lib/content/experiences";
import { sanitizeRef } from "@/lib/source-ref";
import { addDays, isIsoDate, isTime, lastDayOfMonth, panamaToUtc, weekdayOf } from "@/lib/time";

describe("seguimiento de origen ?ref=", () => {
  it("normaliza", () => {
    expect(sanitizeRef("casa-la-azul")).toBe("casa-la-azul");
    expect(sanitizeRef("Casa La Azul")).toBe("casa-la-azul");
    expect(sanitizeRef("Café Ñandú!!")).toBe("cafe-nandu");
    expect(sanitizeRef("  ")).toBeNull();
    expect(sanitizeRef(null)).toBeNull();
    expect(sanitizeRef("a".repeat(100))).toHaveLength(64);
    expect(sanitizeRef("<script>")).toBe("script");
  });
});

describe("fechas de Panamá", () => {
  it("convierte hora local a UTC (UTC-5)", () => {
    expect(panamaToUtc("2026-12-05", "09:00").toISOString()).toBe("2026-12-05T14:00:00.000Z");
    expect(panamaToUtc("2026-12-31", "21:30").toISOString()).toBe("2027-01-01T02:30:00.000Z");
  });

  it("suma días cruzando meses y años", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("día de la semana", () => {
    expect(weekdayOf("2026-12-06")).toBe(0); // domingo
    expect(weekdayOf("2026-12-05")).toBe(6); // sábado
  });

  it("valida fechas y horas", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isTime("09:00")).toBe(true);
    expect(isTime("24:00")).toBe(false);
    expect(lastDayOfMonth("2026-02-10")).toBe("2026-02-28");
  });
});

describe("contenido", () => {
  it("site_settings vacío usa los valores por defecto", () => {
    expect(parseSiteSettings({})).toEqual(DEFAULT_SITE_SETTINGS);
    expect(parseSiteSettings(null)).toEqual(DEFAULT_SITE_SETTINGS);
  });

  it("site_settings parcial se combina con los valores por defecto", () => {
    const parsed = parseSiteSettings({ hero: { title_es: "Hola" }, reminder_hour: 18 });
    expect(parsed.hero.title_es).toBe("Hola");
    expect(parsed.hero.title_en).toBe(DEFAULT_SITE_SETTINGS.hero.title_en);
    expect(parsed.reminder_hour).toBe(18);
  });

  it("site_settings inválido no rompe el sitio", () => {
    expect(parseSiteSettings({ reminder_hour: 99 })).toEqual(DEFAULT_SITE_SETTINGS);
  });

  it("galería ordenada y tolerante a basura", () => {
    expect(parseGallery("nope")).toEqual([]);
    const gallery = parseGallery([
      { url: "/b.jpg", alt_en: "b", alt_es: "b", order: 2 },
      { url: "/a.jpg", alt_en: "a", alt_es: "a", order: 1 },
    ]);
    expect(gallery.map((g) => g.url)).toEqual(["/a.jpg", "/b.jpg"]);
  });

  it("duración legible", () => {
    expect(formatDuration(45, "es")).toBe("45 min");
    expect(formatDuration(120, "es")).toBe("2 h");
    expect(formatDuration(150, "en")).toBe("2 h 30 min");
    expect(formatDuration(1440, "es")).toBe("1 día");
  });
});
