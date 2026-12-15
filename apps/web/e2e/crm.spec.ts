import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { expectAccessible, signIn } from "./support";

// The owner's aal2 reads (credit, the confidential note, the Visa lead) run inside the owner test in auth.spec.ts: the
// owner account has one TOTP state per project, and a second file enrolling it in parallel would race that test.
const messages = { ar, en } as const;
const email = (who: "employee" | "other") => accountEmail(test.info().project.name, who);

async function as(page: Page, who: "employee" | "other") {
  await signIn(page, "en", email(who), messages.en.SignIn);
  await expect(page).toHaveURL(/\/en\/app$/);
}

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function openCustomer(page: Page, locale: "ar" | "en", name: string) {
  await page.goto(`/${locale}/app/customers`);
  await page.getByTestId("customer-row").getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

test("a signed-out visitor cannot open a CRM page", async ({ page }) => {
  await page.goto("/en/app/customers");
  await expect(page).toHaveURL(/\/en\/sign-in$/);
  await page.goto("/ar/app/leads");
  await expect(page).toHaveURL(/\/ar\/sign-in$/);
});

test("an employee lists and searches their company's customers", async ({ page }) => {
  await as(page, "employee");
  await page.getByRole("link", { name: en.Nav.customers }).first().click();
  await expect(page).toHaveURL(/\/en\/app\/customers$/);
  await expect(page.getByTestId("customer-row")).toHaveCount(7);
  await expect(page.getByText("Hesham Ali")).toHaveCount(0);
  await expectAccessible(page);
  await expectNoOverflow(page);

  for (const q of ["elsayed", "mona.elsayed@example.com"]) {
    await page.locator("#q").fill(q);
    await page.getByRole("search").locator('button[type="submit"]').click();
    await expect(page).toHaveURL(new RegExp(`[?&]q=${encodeURIComponent(q).replace(/\./g, "\\.")}`));
    await expect(page.getByTestId("customer-row")).toHaveCount(1);
    await expect(page.getByTestId("customer-row")).toContainText("Mona El-Sayed");
  }

  await page.goto("/en/app/customers?q=nobody-matches-this");
  await expect(page.getByTestId("customer-row")).toHaveCount(0);
  await expect(page.getByText(en.Crm.noCustomers)).toBeVisible();
});

test("an employee's Customer 360 hides credit and the confidential note", async ({ page }) => {
  await as(page, "employee");
  await openCustomer(page, "en", "Mona El-Sayed");
  await expect(page.getByTestId("credit")).toHaveCount(0);
  await expect(page.getByTestId("note")).toHaveCount(1);
  await expect(page.getByTestId("note")).toContainText("Prefers calls on Saturday mornings.");
  await expect(page.getByText("the owner handles pricing personally")).toHaveCount(0);
  await expect(page.getByText("mona.work@example.com")).toBeVisible();
  await expect(page.getByTestId("lead-row")).toHaveCount(1);
  await expect(page.getByTestId("timeline-event").first()).toBeVisible();
  // G17: the earlier events open from their fold, and the fold stays open on this device after a reload.
  const earlier = page.getByRole("region", { name: en.Crm.timeline }).getByTestId("timeline-event").nth(1);
  await expect(earlier).toBeHidden();
  await page.getByRole("region", { name: en.Crm.timeline }).locator("summary").click();
  await expect(earlier).toBeVisible();
  await page.reload();
  await expect(earlier).toBeVisible();
  await expectAccessible(page);
  await expectNoOverflow(page);

  await page.getByTestId("lead-row").getByRole("link", { name: "Umrah package for 4" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Umrah package for 4" })).toBeVisible();
  await expect(page.getByTestId("interaction")).toHaveCount(1);
  await expect(page.getByTestId("interaction")).toContainText("waiting for passport copies");
  await expect(page.getByRole("link", { name: "Mona El-Sayed" })).toBeVisible();
  await expect(page.getByTestId("timeline-event").first()).toBeVisible();
  await expectAccessible(page);
  await expectNoOverflow(page);
});

test("an employee sees only their department's leads and can filter them", async ({ page }) => {
  await as(page, "employee");
  await page.goto("/en/app/leads");
  await expect(page.getByTestId("lead-row")).toHaveCount(4);
  await expect(page.getByText("Istanbul tour for 2")).toHaveCount(0);
  await expectAccessible(page);
  await expectNoOverflow(page);

  await page.goto("/en/app/leads?status=all");
  await expect(page.getByTestId("lead-row")).toHaveCount(5);
  await expect(page.getByText("Schengen visa for a family of 3")).toHaveCount(0);

  await page.goto("/en/app/leads?status=closed");
  await expect(page.getByTestId("lead-row")).toHaveCount(1);
  await page.getByTestId("lead-row").getByRole("link", { name: "Istanbul tour for 2" }).click();
  await expect(page.locator('[data-status="lost"]').first()).toBeVisible();
  await expect(page.getByText(en.Crm.closureReason.price_rejected)).toBeVisible();

  // The stage chips start at "Any stage"; a stage narrows the open view, and "Any stage" brings the whole group back.
  await page.goto("/en/app/leads");
  const stage = page.getByRole("group", { name: en.Crm.stageFilter });
  await expect(stage.getByRole("link", { name: en.Crm.anyStage, exact: true })).toHaveAttribute("aria-current", "true");
  await stage.getByRole("link", { name: en.Crm.leadStatus.contacted, exact: true }).click();
  await expect(page).toHaveURL(/status=contacted/);
  await expect(page.getByTestId("lead-row")).toHaveCount(1);
  await expect(stage.getByRole("link", { name: en.Crm.anyStage, exact: true })).not.toHaveAttribute("aria-current");
  await stage.getByRole("link", { name: en.Crm.anyStage, exact: true }).click();
  await expect(page.getByTestId("lead-row")).toHaveCount(4);

  await page.goto("/en/app/leads");
  // The filters are links: each choice is a shareable address, marked aria-current, and keeps the other filter.
  await page.getByRole("group", { name: en.Crm.statusFilter }).getByRole("link", { name: en.Crm.view.all, exact: true }).click();
  await expect(page.getByRole("group", { name: en.Crm.statusFilter }).getByRole("link", { name: en.Crm.view.all, exact: true })).toHaveAttribute("aria-current", "true");
  await page.getByRole("group", { name: en.Crm.priorityFilter }).getByRole("link", { name: en.Crm.priorityCode.urgent, exact: true }).click();
  await expect(page).toHaveURL(/status=all/);
  await expect(page).toHaveURL(/priority=urgent/);
  await expect(page.getByTestId("lead-row")).toHaveCount(1);
  await expect(page.getByTestId("lead-row")).toContainText("Corporate retreat to Luxor");

  await page.goto("/en/app/leads?status=all");
  await page.getByTestId("lead-row").getByRole("link", { name: "Cairo to Jeddah return flight" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cairo to Jeddah return flight" })).toBeVisible();
  // The list can stay in the DOM, hidden, after a client navigation; the snapshot name must show in the lead's details.
  await expect(page.getByRole("region", { name: en.Crm.details }).getByText("Walk-in caller")).toBeVisible();
});

test("the CRM pages read right to left in Arabic", async ({ page }) => {
  await as(page, "employee");
  for (const path of ["/ar/app/customers", "/ar/app/leads"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(path.endsWith("customers") ? ar.Crm.customers : ar.Crm.leads);
    await expectAccessible(page);
    await expectNoOverflow(page);
  }
  await openCustomer(page, "ar", "هالة منصور");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expectAccessible(page);
  await expectNoOverflow(page);
});

test("a missing or malformed record is not found", async ({ page }) => {
  await as(page, "employee");
  for (const path of ["/en/app/customers/not-a-uuid", "/en/app/customers/00000000-0000-4000-8000-000000000000", "/en/app/leads/not-a-uuid"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.NotFound.title);
  }
  await expectAccessible(page);
});

test("another company sees only its own records and cannot open ours by address", async ({ browser }) => {
  const mine = await browser.newContext();
  const page = await mine.newPage();
  await as(page, "employee");
  await openCustomer(page, "en", "Mona El-Sayed");
  const customerUrl = new URL(page.url()).pathname;
  await page.getByTestId("lead-row").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
  const leadUrl = new URL(page.url()).pathname;
  await mine.close();

  const theirs = await browser.newContext();
  const other = await theirs.newPage();
  await as(other, "other");
  await other.goto("/en/app/customers");
  await expect(other.getByTestId("customer-row")).toHaveCount(1);
  await expect(other.getByTestId("customer-row")).toContainText("Hesham Ali");
  await other.goto("/en/app/leads?status=all");
  await expect(other.getByTestId("lead-row")).toHaveCount(1);
  await expect(other.getByTestId("lead-row")).toContainText("Aswan Nile cruise");
  for (const path of [customerUrl, leadUrl]) {
    await other.goto(path);
    await expect(other.getByRole("heading", { level: 1 })).toHaveText(en.NotFound.title);
    await expect(other.getByText("Mona El-Sayed")).toHaveCount(0);
  }
  await theirs.close();
});
