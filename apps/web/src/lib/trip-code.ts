/** A trip link's secret as create_trip_link makes it: 128 random bits in hexadecimal. Anything else is never looked up. */
export const isTripCode = (code: string) => /^[0-9a-f]{32}$/.test(code);

/** Where the staff form leaves the address inside a saved WhatsApp text; the browser puts the real one there. */
export const TRIP_LINK_SLOT = "{{trip-link}}";

/** The address a customer opens, in the language they read. */
export const tripAddress = (origin: string, language: string, code: string) => `${origin}/${language}/trip/${code}`;
