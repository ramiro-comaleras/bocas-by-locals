import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale, locale: explicitLocale }) => {
  // `locale` explícito (getTranslations({ locale })) tiene prioridad: lo usa la vista previa del panel.
  const requested = explicitLocale ?? (await requestLocale);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    timeZone: "America/Panama",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
