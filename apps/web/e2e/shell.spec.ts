import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

const cases = [
  { locale: "ar", dir: "rtl", title: "أورفيون", other: "en" },
  { locale: "en", dir: "ltr", title: "ORVION", other: "ar" },
] as const;

test("the root redirects to the Arabic default", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/ar$/);
});

test("an unprefixed page goes to the Arabic default", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/ar\/sign-in$/);
});

test("the language opened last is remembered", async ({ page }) => {
  await page.goto("/en/sign-in");
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/en\/sign-in$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await page.getByTestId("locale-switch").click();
  await expect(page).toHaveURL(/\/ar$/);
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/ar\/sign-in$/);
  // The page links to the other language. Next strips the router's prefetch headers before the proxy runs, so a
  // prefetch of that link would be remembered as an opening; the switch is never prefetched, and the cookie stays.
  await page.waitForLoadState("networkidle");
  expect((await page.context().cookies()).find((c) => c.name === "orvion-locale")?.value).toBe("ar");
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/ar\/sign-in$/);
});

test("an English browser still lands on Arabic", async ({ browser }) => {
  const context = await browser.newContext({ locale: "en-US" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/ar$/);
  await context.close();
});

test("Arabic is drawn in its own font, Latin text and digits in theirs", async ({ page }) => {
  // Asked of the engine, glyph by glyph: a stack can name the right font and still draw another one first.
  const drawn = async (path: string) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument");
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "h1" });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    return [...new Set(fonts.map((f) => f.familyName))];
  };
  await expect.poll(() => drawn("/ar")).toEqual(["Noto Sans Arabic"]);
  await expect.poll(() => drawn("/en")).toEqual(["Inter"]);
});

for (const c of cases) {
  test.describe(c.locale, () => {
    test("sets lang and dir and renders its own text", async ({ page }) => {
      await page.goto(`/${c.locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", c.locale);
      await expect(page.locator("html")).toHaveAttribute("dir", c.dir);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(c.title);
    });

    test("has no horizontal overflow", async ({ page }) => {
      await page.goto(`/${c.locale}`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("has no WCAG A or AA violations", async ({ page }) => {
      await page.goto(`/${c.locale}`);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(result.violations).toEqual([]);
    });

    test("the sign-in page switches language in one click", async ({ page }) => {
      await page.goto(`/${c.locale}/sign-in`);
      const link = page.getByTestId("locale-switch");
      await expect(link).toHaveAccessibleName(c.other === "ar" ? "العربية" : "English");
      await expect(link).toHaveAttribute("hreflang", c.other);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/${c.other}/sign-in$`));
      await expect(page.locator("html")).toHaveAttribute("lang", c.other);
    });

    test("switches language", async ({ page }) => {
      await page.goto(`/${c.locale}`);
      await page.getByTestId("locale-switch").click();
      await expect(page).toHaveURL(new RegExp(`/${c.other}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", c.other);
    });
  });
}

test("a language switch keeps the theme and logs no error", async ({ browser }) => {
  // The switch re-renders the root layout on the client; the theme script must not be rendered there as a live script
  // (React warns on a <script> it would not run), and the dark class set before paint must stay
  // (THEME-SCRIPT-WARNING-DECISION).
  const context = await browser.newContext({ colorScheme: "dark" });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/en/sign-in");
  await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
  await page.getByTestId("locale-switch").click();
  await expect(page).toHaveURL(/\/ar\/sign-in$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);
  expect(errors).toEqual([]);
  await context.close();
});

test("an unknown locale is not found", async ({ page }) => {
  const response = await page.goto("/fr");
  expect(response?.status()).toBe(404);
});
