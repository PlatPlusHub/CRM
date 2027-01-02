import { expect, type Page, test as base } from "@playwright/test";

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
  if (scriptless.has(page)) return;
  await page.waitForFunction(
    () =>
      !document.querySelector('body > div[hidden][id^="S:"]') &&
      [...document.querySelectorAll("button, form")].every((el) => Object.keys(el).some((k) => k.startsWith("__reactProps$"))),
  );
}

/** Pages a test opened with JavaScript off: nothing hydrates there, so the load is the end and what shows is all there is. */
export const scriptless = new WeakSet<Page>();

const patched = new WeakSet<object>();

/** Errors no code caught, in any page of the running test; a failed hydration (React 418) reaches the page this way. */
const pageErrors: string[] = [];
const expectedErrors: string[] = [];
const watched = new WeakSet<Page>();

/** Declares an error the running test causes itself, such as the request it aborts; the test fails when it never comes. */
export const expectPageError = (message: string) => void expectedErrors.push(message);

/**
 * A missing record is not an error: `notFound()` inside streamed content travels as one (Next's streaming guide, "Status
 * codes"), and React reports it to the window although the page shows "not found". Only that digest is taken out here.
 */
async function watchErrors(page: Page) {
  if (watched.has(page)) return;
  watched.add(page);
  page.on("pageerror", (error) => pageErrors.push(`${page.url()}: ${error.message}`));
  await page.addInitScript(() =>
    addEventListener("error", (event) => {
      if ((event.error as { digest?: string } | null)?.digest === "NEXT_HTTP_ERROR_FALLBACK;404") event.preventDefault();
    }),
  );
}

/** Patches goto and reload once on the Page class, so pages a test opens itself (another user's context) wait as well. */
function settleAfterLoad(page: Page) {
  const proto = Object.getPrototypeOf(page) as { goto: Page["goto"]; reload: Page["reload"] };
  if (patched.has(proto)) return;
  patched.add(proto);
  const goto = proto.goto;
  proto.goto = async function (this: Page, ...args: Parameters<Page["goto"]>) {
    await watchErrors(this);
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
    pageErrors.length = 0;
    expectedErrors.length = 0;
    await provide(page);
    for (const message of expectedErrors) expect(pageErrors.join("\n"), "the error this test declared").toContain(message);
    expect(pageErrors.filter((error) => !expectedErrors.some((message) => error.includes(message))), "errors thrown in the page").toEqual([]);
  },
});
