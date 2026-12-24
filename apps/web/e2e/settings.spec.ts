import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { closeNav, expectAccessible, navLink, signIn } from "./support";

// FE-4: the app shell's language switch and the user's own settings.
const email = (who: "employee" | "leaver") => accountEmail(test.info().project.name, who);

async function as(page: Page, who: "employee" | "leaver") {
  await signIn(page, "en", email(who), en.SignIn);
  await expect(page).toHaveURL(/\/en\/app$/);
}

/**
 * With cacheComponents, Next keeps the page it left mounted but hidden (React Activity, display: none) so Back restores
 * it; a test id can then match the hidden copy too, so a test after a client navigation reads only the shown one.
 */
const shown = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("the header switch keeps the page and its query", async ({ page }) => {
  await as(page, "employee");
  await page.goto("/en/app/customers?q=elsayed");
  await expect(shown(page, "customer-row")).toHaveCount(1);
  const link = shown(page, "locale-switch");
  await expect(link).toHaveAccessibleName("العربية");
  await link.click();
  await expect(page).toHaveURL(/\/ar\/app\/customers\?q=elsayed$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(shown(page, "customer-row")).toHaveCount(1);
  await expect(page.getByRole("link", { name: ar.Nav.customers })).toHaveAttribute("aria-current", "page");
  await expectAccessible(page);
  await expectNoOverflow(page);
});

test("settings show the user's own profile and switch language", async ({ page }) => {
  await as(page, "employee");
  // On a phone, Settings sits under More; the sheet marks it current.
  await (await navLink(page, en.Nav.settings)).click();
  await expect(page).toHaveURL(/\/en\/app\/settings$/);
  await expect(await navLink(page, en.Nav.settings)).toHaveAttribute("aria-current", "page");
  await closeNav(page);
  await expect(shown(page, "settings-profile")).toContainText(email("employee"));
  await expect(shown(page, "settings-profile")).toContainText("Nile Travel");
  await expect(shown(page, "settings-roles")).toHaveText(en.Settings.role.employee);
  await expect(shown(page, "settings-two-step")).toHaveText(en.Settings.twoStepOff);
  await expectAccessible(page);
  await expectNoOverflow(page);

  await shown(page, "language-ar").click();
  await expect(page).toHaveURL(/\/ar\/app\/settings$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Settings.title);
  await expect(shown(page, "language-ar")).toHaveAttribute("aria-current", "true");
  await expect(shown(page, "settings-roles")).toHaveText(ar.Settings.role.employee);
  await expectAccessible(page);
  await expectNoOverflow(page);
});

test("a user keeps their own phone, and a number that is none is refused", async ({ page }) => {
  await as(page, "employee");
  await page.goto("/en/app/settings");
  const form = page.getByRole("form", { name: en.Settings.ownPhone });
  const phone = form.locator("#ownPhone");
  const save = form.getByRole("button", { name: en.Settings.save });
  const before = await phone.inputValue();
  await phone.fill(" +20 (100) 765-4321 ");
  await save.click();
  await expect(form.getByTestId("settings-saved")).toHaveText(en.Settings.saved);
  await expect(phone).toHaveValue("+201007654321");
  await phone.fill("call me");
  await save.click();
  await expect(form.getByRole("alert")).toBeVisible();
  await expect(phone).toHaveValue("call me");
  await page.reload();
  await expect(phone).toHaveValue("+201007654321");
  await phone.fill(before);
  await save.click();
  await expect(form.getByTestId("settings-saved")).toHaveText(en.Settings.saved);
  await page.reload();
  await expect(phone).toHaveValue(before);
});

test("signing out everywhere ends the session on the other device too", async ({ browser }) => {
  const devices = [await browser.newContext(), await browser.newContext()];
  const [here, there] = await Promise.all(devices.map((d) => d.newPage()));
  await as(here, "leaver");
  await as(there, "leaver");
  await here.goto("/en/app/settings");
  await shown(here, "sign-out-everywhere").click();
  await expect(here).toHaveURL(/\/en\/sign-in$/);
  await there.goto("/en/app/customers");
  await expect(there).toHaveURL(/\/en\/sign-in$/);
  await Promise.all(devices.map((d) => d.close()));
});

test("the workspace shows the four figures the user's access counts", async ({ page }) => {
  await as(page, "employee");
  const kpis = shown(page, "kpis");
  await expect(kpis.locator("li")).toHaveCount(4);
  await expect(shown(page, "kpi-open-leads")).toHaveText(/^\d[\d,]*$/);
  await expect(page.getByRole("link", { name: en.Nav.workspace })).toHaveAttribute("aria-current", "page");
  await expectAccessible(page);
  await expectNoOverflow(page);
});

test("the look picker turns dark lighting on and keeps it after a reload", async ({ page }) => {
  await as(page, "employee");
  const html = page.locator("html");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).not.toHaveClass(/\bdark\b/);
  await shown(page, "theme-toggle").click();
  await shown(page, "lighting-dark").click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
  await expectAccessible(page);

  await page.goto("/en/app/settings");
  await expect(shown(page, "appearance-dark")).toHaveAttribute("aria-pressed", "true");
  await shown(page, "appearance-light").click();
  await expect(html).not.toHaveClass(/\bdark\b/);
  await expect(shown(page, "appearance-light")).toHaveAttribute("aria-pressed", "true");
  await expectAccessible(page);
});

test("the look picker offers dim and high contrast lightings that stay readable", async ({ page }) => {
  await as(page, "employee");
  const html = page.locator("html");
  await page.emulateMedia({ colorScheme: "light" });
  await shown(page, "theme-toggle").click();
  await expect(shown(page, "lighting-system")).toHaveAttribute("aria-checked", "true");
  await shown(page, "lighting-dim").click();
  await expect(html).toHaveClass(/\bdim\b/);
  await expect(html).not.toHaveClass(/\bdark\b/);
  await expectAccessible(page);

  // The menu stays open on a choice, so the next look is one click away.
  await shown(page, "lighting-contrast").click();
  await expect(html).toHaveClass(/\bcontrast\b/);
  await expect(html).not.toHaveClass(/\bdim\b/);
  await expectAccessible(page);

  await page.goto("/en/app/settings");
  await expect(shown(page, "appearance-contrast")).toHaveAttribute("aria-pressed", "true");
  await shown(page, "appearance-system").click();
  await expect(html).not.toHaveClass(/\bcontrast\b/);
});
