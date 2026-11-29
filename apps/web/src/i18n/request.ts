import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  // The agency works in Egypt; every date and time is shown in Cairo time, whatever the server or browser zone.
  return { locale, timeZone: "Africa/Cairo", messages: (await import(`../../messages/${locale}.json`)).default };
});
