import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  // Arabic is the approved default (FE-0 choice); a browser language never overrides it.
  localeDetection: false,
});

export const rtlLocales = new Set(["ar"]);
