import "server-only";
import { routing } from "@/i18n/routing";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { toCsv } from "@/lib/sales";

/*
 * What every CSV route shares. An export runs the page's own read as the signed-in user, so the file holds what the
 * page shows; nothing is cached, because the next caller may hold other keys.
 */

const NO_STORE = { "Cache-Control": "no-store" } as const;

/** The route's locale, the caller's permission keys and its query as plain values; a visitor who is not staff is sent to sign in. */
export async function exportCaller(request: Request, raw: string) {
  const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
  await requireStaff(locale);
  return { locale, keys: await getPermissionKeys(), query: Object.fromEntries(new URL(request.url).searchParams) as Record<string, string | undefined> };
}

/** No file, and why: the caller lacks the key (403), the record is not theirs to see (404) or the file would be too long (422). */
export const noExport = (reason: string, status: 403 | 404 | 422 = 403) => new Response(reason, { status, headers: NO_STORE });

export const csvFile = (name: string, ...content: Parameters<typeof toCsv>) =>
  new Response(toCsv(...content), {
    headers: { ...NO_STORE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` },
  });

const CAIRO = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" });

/** A moment as the agency's clock reads it, in the form a spreadsheet takes as a date: 2026-12-21 14:05. */
export const cairoTime = (value: string | null | undefined) => (value ? CAIRO.format(new Date(value)) : null);
