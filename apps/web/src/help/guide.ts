import { currentSection, sectionsFor, type Section } from "@/components/app/sections";

/** Everything the guide explains: one topic for each section of the menu, and four that belong to the whole app. */
export const GENERAL_TOPICS = ["start", "search", "notifications", "import"] as const;
export type TopicKey = Section["key"] | (typeof GENERAL_TOPICS)[number];

/**
 * One topic: what the page is for, what to do on it in order, and what is good to know. A label of the screen is
 * written as its message key in brackets, such as [Crm.newLead], and shown as the screen shows it: the guide can
 * never name a button the app does not have (src/help/guide.test.ts).
 */
type Topic = { about: string; steps: readonly string[]; tips?: readonly string[] };
export type Guide = Record<TopicKey, Topic>;

/** The guide in the reader's language, fetched when it is first opened so no page carries its text. */
export const loadGuide = (locale: string): Promise<Guide> =>
  locale === "ar" ? import("@/help/ar").then((m) => m.guide) : import("@/help/en").then((m) => m.guide);

const GENERAL_PAGES: Record<string, TopicKey> = { "/app/search": "search", "/app/notifications": "notifications", "/app/import": "import" };

/** The topic of the page the reader is on; a page outside the guide opens on the first steps. */
export const topicOf = (pathname: string): TopicKey => GENERAL_PAGES[pathname] ?? currentSection(pathname)?.key ?? "start";

/** The topics a reader may use: the general ones and one for each section their modules open. */
export const topicsFor = (modules: readonly string[]): TopicKey[] => {
  const general: TopicKey[] = modules.some((m) => m === "CRM" || m === "Booking") ? ["start", "search", "notifications", "import"] : ["start", "search", "notifications"];
  return [...general, ...sectionsFor(modules).map((s) => s.key)];
};

/** A line of the guide as plain words and label keys, in order. */
export const parts = (line: string): ({ label: string } | { text: string })[] =>
  line.split(/\[([\w.]+)\]/).map((text, i) => (i % 2 ? { label: text } : { text }));
