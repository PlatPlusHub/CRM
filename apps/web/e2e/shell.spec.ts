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
});

test("an English browser still lands on Arabic", async ({ browser }) => {
  const context = await browser.newContext({ locale: "en-US" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/ar$/);
  await context.close();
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

test("an unknown locale is not found", async ({ page }) => {
  const response = await page.goto("/fr");
  expect(response?.status()).toBe(404);
});
