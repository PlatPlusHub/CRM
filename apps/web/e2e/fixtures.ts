import { type Page, test as base } from "@playwright/test";

export { type BrowserContext, expect, type Page } from "@playwright/test";

/**
 * React 19.2 reveals streamed Suspense content in throttled batches, so for a moment after the load event a streamed
 * section still sits in a hidden <div id="S:n"> at the end of <body>, and while it moves in a locator can match it twice
 * (seen on /leads/new: #placement resolved to 2 elements). A test acts on the page a user sees, so every goto and every
 * reload waits until no hidden segment is left (a reload streams the page again: SPEC-347's hosted preflight saw
 * marketing's campaign form match twice right after one). Client navigations stream through React itself and never
 * leave one.
 *
 * A user also acts only once the page answers: a click that lands after the load event but before React hydrates the
 * button submits its form natively (seen in SPEC-350's run 3: the MFA page's Start posted as a plain form and the page
 * stayed blank). So the wait also lasts until React has hydrated every button and form, which it marks with its
 * __reactProps$ key.
 */
export async function streamed(page: Page) {
  await page.waitForFunction(
    () =>
      !document.querySelector('body > div[hidden][id^="S:"]') &&
      [...document.querySelectorAll("button, form")].every((el) => Object.keys(el).some((k) => k.startsWith("__reactProps$"))),
  );
}

const patched = new WeakSet<object>();

/** Patches goto and reload once on the Page class, so pages a test opens itself (another user's context) wait as well. */
function settleAfterLoad(page: Page) {
  const proto = Object.getPrototypeOf(page) as { goto: Page["goto"]; reload: Page["reload"] };
  if (patched.has(proto)) return;
  patched.add(proto);
  const goto = proto.goto;
  proto.goto = async function (this: Page, ...args: Parameters<Page["goto"]>) {
    const response = await goto.apply(this, args);
    await streamed(this);
    return response;
  };
  const reload = proto.reload;
  proto.reload = async function (this: Page, ...args: Parameters<Page["reload"]>) {
    const response = await reload.apply(this, args);
    await streamed(this);
    return response;
  };
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    settleAfterLoad(page);
    await provide(page);
  },
});
