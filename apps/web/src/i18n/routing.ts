import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  // Arabic is the approved default (FE-0 choice); a browser language never overrides it.
  localeDetection: false,
  // The proxy keeps the user's explicit choice in its own cookie (LOCALE_COOKIE); next-intl's cookie stays off.
  localeCookie: false,
});

/** The cookie holding the language the user last opened; only the proxy reads and writes it. */
export const LOCALE_COOKIE = "orvion-locale";

export const rtlLocales = new Set(["ar"]);

/** The locale a form posted, reduced to a known one; a server action redirects with it. */
export function localeOf(formData: FormData) {
  const value = String(formData.get("locale") ?? "");
  return (routing.locales as readonly string[]).includes(value) ? value : routing.defaultLocale;
}
