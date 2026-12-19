import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { expectAccessible, signIn } from "./support";

// The command menu (Ctrl K): every section, the two create forms, customer search and the preferences, by keyboard.
const messages = { ar, en } as const;

async function asEmployee(page: Page, locale: "ar" | "en") {
  await signIn(page, locale, accountEmail(test.info().project.name, "employee"), messages[locale].SignIn);
  await expect(page).toHaveURL(new RegExp(`/${locale}/app$`));
}

/** Ctrl K before hydration does nothing, so the press repeats until the menu opens; an open menu stops the retries. */
async function openByKey(page: Page, locale: "ar" | "en") {
  const dialog = page.getByRole("dialog", { name: messages[locale].Command.title });
  await expect(async () => {
    if (!(await dialog.isVisible())) await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  return dialog;
}

test("Ctrl K searches every list and goes to any section the user may open", async ({ page }) => {
  await asEmployee(page, "en");
  const dialog = await openByKey(page, "en");
  await expect(dialog.getByRole("option", { name: en.Nav.customers })).toBeVisible();
  await expect(dialog.getByRole("option", { name: en.Crm.newLead })).toBeVisible();
  await expectAccessible(page);
  await page.screenshot({ path: test.info().outputPath("command-en.png") });

  await page.keyboard.type("elsayed");
  await dialog.getByRole("option", { name: en.Command.searchEverywhere.replace("{q}", "elsayed") }).click();
  await expect(page).toHaveURL(/\/en\/app\/search\?q=elsayed$/);
  await expect(page.getByTestId("hit-customers")).toHaveCount(1);
  await expect(dialog).toBeHidden();

  // The header button opens the same menu; arrows and Enter pick a section, and Escape hands focus back to the button.
  await page.getByTestId("command-open").click();
  await expect(dialog).toBeVisible();
  // The typed text also offers a search everywhere, ranked last, so the section it names stays first.
  await page.keyboard.type(en.Nav.leads);
  await expect(dialog.getByRole("option", { name: en.Nav.leads, exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(dialog.getByRole("option").last()).toHaveText(en.Command.searchEverywhere.replace("{q}", en.Nav.leads));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/app\/leads$/);
  await expect(dialog).toBeHidden();
  await page.getByTestId("command-open").click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("command-open")).toBeFocused();
  // Opened by Ctrl K, the menu hands focus back to whatever had it.
  const newLead = page.getByRole("link", { name: en.Crm.newLead }).filter({ visible: true });
  await newLead.focus();
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(newLead).toBeFocused();
});

test("the menu reads right to left in Arabic and switches lighting and language", async ({ page }) => {
  await asEmployee(page, "ar");
  await page.goto("/ar/app/customers?q=elsayed");
  const dialog = await openByKey(page, "ar");
  await expect.poll(() => dialog.evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
  await expectAccessible(page);
  await page.screenshot({ path: test.info().outputPath("command-ar.png") });

  const dark = await page.locator("html").evaluate((html) => html.classList.contains("dark"));
  await dialog.getByRole("option", { name: ar.Appearance.switch }).click();
  await expect(page.locator("html")).toHaveClass(dark ? /^(?!.*\bdark\b)/ : /\bdark\b/);
  await expect(dialog).toBeHidden();

  await openByKey(page, "ar");
  await dialog.getByRole("option", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/app\/customers\?q=elsayed$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("a typed search longer than the limit is cut to 80 characters", async ({ page }) => {
  await asEmployee(page, "en");
  const dialog = await openByKey(page, "en");
  await page.keyboard.type("x".repeat(100));
  await dialog.getByRole("option", { name: en.Command.searchEverywhere.replace("{q}", "x".repeat(80)) }).click();
  await expect(page).toHaveURL(new RegExp(`\\?q=x{80}$`));
});

test("a preference typed by name is what Enter picks, not a search for the word", async ({ page }) => {
  await asEmployee(page, "en");
  const dialog = await openByKey(page, "en");
  await page.keyboard.type("help");
  await expect(dialog.getByRole("option", { name: en.Help.title, exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("help-panel")).toBeVisible();
  await expect(dialog).toBeHidden();
});
