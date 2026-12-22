import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { LOCALE_COOKIE, routing } from "./i18n/routing";
import { updateSession } from "./lib/supabase/proxy";

const handleI18nRouting = createMiddleware(routing);
const locales = routing.locales as readonly string[];
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** The locale a path starts with, or null for an unprefixed path. */
function pathLocale(pathname: string) {
  const first = pathname.split("/")[1] ?? "";
  return locales.includes(first) ? first : null;
}

/**
 * Language: the URL prefix decides, and the proxy remembers the last one the user opened in LOCALE_COOKIE. An
 * unprefixed path goes to the remembered language; with none it falls to next-intl (the Arabic default). The browser
 * language never decides (FE-0 choice, routing.localeDetection false). A language change is therefore a full page load.
 */
export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const current = pathLocale(pathname);
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  let response: NextResponse;
  if (!current && saved && locales.includes(saved) && saved !== routing.defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `/${saved}${pathname === "/" ? "" : pathname}`;
    url.search = search;
    response = NextResponse.redirect(url);
  } else {
    response = handleI18nRouting(request);
  }
  // Only a page the browser opens is remembered (Fetch Metadata; an old browser without it counts as opening). Next
  // strips its router headers before the proxy runs, so a router fetch, a prefetch from a hidden route copy among them,
  // is known only by its mode: it once turned the user's Arabic back to English (SPEC-364, CI and local repro).
  const opened = (request.headers.get("sec-fetch-mode") ?? "navigate") === "navigate";
  if (current && current !== saved && opened) {
    // A fixed date, not maxAge: Next dates a maxAge again at every copy of the response, and sends both copies when a
    // second passes between them.
    response.cookies.set(LOCALE_COOKIE, current, { path: "/", expires: new Date(Date.now() + ONE_YEAR_MS), sameSite: "lax" });
  }
  return updateSession(request, response);
}

// A string literal needs the doubled backslash: a single one makes the dot match anything, and the proxy then
// skipped every path longer than one character (found in FE-4: /app and /sign-in returned 404).
export const config = { matcher: "/((?!api|_next|_vercel|.*\\..*).*)" };
