import { type Page, test as base } from "@playwright/test";

export { type BrowserContext, expect, type Page } from "@playwright/test";

/**
 * React 19.2 reveals streamed Suspense content in throttled batches, so for a moment after the load event a streamed
 * section still sits in a hidden <div id="S:n"> at the end of <body>, and while it moves in a locator can match it twice
 * (seen on /leads/new: #placement resolved to 2 elements). A test acts on the page a user sees, so every goto waits until
 * no hidden segment is left. Client navigations stream through React itself and never leave one.
 */
export async function streamed(page: Page) {
  await page.waitForFunction(() => !document.querySelector('body > div[hidden][id^="S:"]'));
}

const patched = new WeakSet<object>();

/** Patches goto once on the Page class, so pages a test opens itself (another user's context) wait as well. */
function settleAfterGoto(page: Page) {
  const proto = Object.getPrototypeOf(page) as { goto: Page["goto"] };
  if (patched.has(proto)) return;
  patched.add(proto);
  const goto = proto.goto;
  proto.goto = async function (this: Page, ...args: Parameters<Page["goto"]>) {
    const response = await goto.apply(this, args);
    await streamed(this);
    return response;
  };
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    settleAfterGoto(page);
    await provide(page);
  },
});
