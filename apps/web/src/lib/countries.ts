/** A country as the screens offer it: an inactive one still names an old record, but is not offered for a new one. */
export type Country = { code: string; name: string; active: boolean };

/** Where the long name is a formality no customer uses; browsers shorten the same ones. */
const SHORT = new Set(["HK", "MO", "PS"]);

/**
 * A country's name in the reader's language. Only the server may call it: a browser carries its own names for a few
 * countries, so naming them again there would change the text (and the order) the server already sent.
 */
export function countryName(locale: string, code: string) {
  const style = SHORT.has(code) ? "short" : "long";
  return new Intl.DisplayNames([locale], { type: "region", style }).of(code) ?? code;
}

/** Countries sorted by the name the reader sees. */
export function countryList(locale: string, rows: readonly { code: string; is_active: boolean }[]): Country[] {
  return rows
    .map(({ code, is_active }) => ({ code, name: countryName(locale, code), active: is_active }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}
