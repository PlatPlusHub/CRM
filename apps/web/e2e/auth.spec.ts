import { expect, test } from "./fixtures";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail, TENANTS } from "../scripts/local-fixture.mjs";
import { stackStatus } from "../scripts/local-stack.mjs";
import { expectAccessible, freshCode, signIn } from "./support";

const messages = { ar, en } as const;
const labels = (locale: keyof typeof messages) => messages[locale].SignIn;
const email = (who: "owner" | "employee" | "other") => accountEmail(test.info().project.name, who);

test("a signed-out visitor is sent to sign in", async ({ page }) => {
  await page.goto("/en/app");
  await expect(page).toHaveURL(/\/en\/sign-in$/);
});

for (const locale of ["ar", "en"] as const) {
  test(`${locale}: sign-in is accessible and refuses a wrong password with one generic message`, async ({ page }) => {
    await page.goto(`/${locale}/sign-in`);
    await expectAccessible(page);
    await signIn(page, locale, email("employee"), labels(locale), "not-the-password");
    await expect(page.locator('[data-slot="alert"]')).toHaveText(messages[locale].SignIn.error);
    await signIn(page, locale, "nobody@fe1.test", labels(locale), "not-the-password");
    await expect(page.locator('[data-slot="alert"]')).toHaveText(messages[locale].SignIn.error);
    await expect(page).toHaveURL(new RegExp(`/${locale}/sign-in$`));
  });
}

test("before React hydrates, sign-in cannot be submitted, so no click posts a form whose answer React draws", async ({ page }) => {
  // With the scripts blocked the page never hydrates: the server HTML alone must hold the button disabled
  // (MFA-PREHYDRATION-DECISION). The fixture's goto waits for hydration, so the page is opened from the address bar.
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
  await page.goto("about:blank");
  const address = new URL("/en/sign-in", test.info().project.use.baseURL).href;
  await page.evaluate((url) => window.location.assign(url), address);
  await page.waitForURL(/\/en\/sign-in$/);
  await expect(page.getByRole("button", { name: labels("en").submit })).toBeDisabled();
  await page.unroute("**/_next/static/chunks/**");
  await page.goto("/en/sign-in");
  await expect(page.getByRole("button", { name: labels("en").submit })).toBeEnabled();
});

test("an employee lands on their modules without TOTP and sees no Finance or Organization", async ({ page }) => {
  await signIn(page, "en", email("employee"), labels("en"));
  await expect(page).toHaveURL(/\/en\/app$/);
  await expect(page.getByTestId("tenant-name")).toHaveText(TENANTS.a.name);
  const modules = page.getByTestId("modules");
  for (const m of ["CRM", "Booking", "Documents"]) await expect(modules.locator(`[data-module="${m}"]`)).toBeVisible();
  for (const m of ["Finance", "Organization", "Subscription"]) await expect(modules.locator(`[data-module="${m}"]`)).toHaveCount(0);
  await expectAccessible(page);
  await page.goto("/ar/app");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  // A Latin name in a right-to-left header keeps to the right edge with everything else.
  await expect(page.getByTestId("tenant-name")).toHaveCSS("text-align", "right");
  await expect(page.getByRole("heading", { level: 3, name: ar.Modules.CRM })).toBeVisible();
  await expectAccessible(page);
});

test("another company's employee sees only their own company", async ({ page }) => {
  await signIn(page, "en", email("other"), labels("en"));
  await expect(page).toHaveURL(/\/en\/app$/);
  await expect(page.getByTestId("tenant-name")).toHaveText(TENANTS.b.name);
  await expect(page.getByText(TENANTS.a.name)).toHaveCount(0);
});

test("an owner must enrol TOTP, is challenged on the next sign-in, and then sees Finance and Organization", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "en", email("owner"), labels("en"));
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.Mfa.enrollTitle);

  // aal1 cannot reach the workspace by typing its address.
  await page.goto("/en/app");
  await expect(page).toHaveURL(/\/en\/mfa$/);

  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await expectAccessible(page);

  await page.getByLabel(en.Mfa.code).fill("000000");
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page.locator('[data-slot="alert"]')).toHaveText(en.Mfa.errorCode);

  const first = await freshCode(secret);
  await page.getByLabel(en.Mfa.code).fill(first.code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
  const modules = page.getByTestId("modules");
  for (const m of ["CRM", "Finance", "Organization"]) await expect(modules.locator(`[data-module="${m}"]`)).toBeVisible();

  await page.getByRole("button", { name: en.App.signOut }).click();
  await expect(page).toHaveURL(/\/en\/sign-in$/);

  await signIn(page, "ar", email("owner"), labels("ar"));
  await expect(page).toHaveURL(/\/ar\/mfa$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Mfa.challengeTitle);
  await expectAccessible(page);
  const second = await freshCode(secret, first.step);
  await page.getByLabel(ar.Mfa.code).fill(second.code);
  await page.getByRole("button", { name: ar.Mfa.verify }).click();
  await expect(page).toHaveURL(/\/ar\/app$/);
  await expect(page.getByTestId("tenant-name")).toHaveText(TENANTS.a.name);
  await expect(modules.locator('[data-module="Finance"]')).toBeVisible();

  // At aal2 the owner reads what RLS hides from the employee (crm.spec.ts): the Visa lead, the confidential note, credit.
  await page.goto("/en/app/leads?status=all");
  await expect(page.getByTestId("lead-row")).toHaveCount(6);
  // In its row: an owner holds ASSIGN_LEAD, so a new unassigned lead is also named in the round-robin list (FE-4d).
  await expect(page.getByTestId("lead-row").getByText("Schengen visa for a family of 3")).toBeVisible();
  await page.goto("/en/app/customers?q=elsayed");
  await page.getByTestId("customer-row").getByRole("link", { name: "Mona El-Sayed" }).click();
  await expect(page.getByTestId("note")).toHaveCount(2);
  await expect(page.getByTestId("credit")).toBeVisible();
  await expect(page.getByTestId("credit")).toContainText("50,000");
  await expectAccessible(page);

  // A supplier with a credit line: MANAGE_SUPPLIER_CREDIT sets it, VIEW_FINANCIAL_DOCUMENTS reads it (supplier_credit).
  const supplier = `Cairo Air ${test.info().project.name} ${Date.now()}`;
  await page.goto("/en/app/suppliers/new");
  const form = page.getByRole("form", { name: en.Suppliers.new });
  await form.locator("#supplierName").fill(supplier);
  await form.locator("#supplierType").selectOption("airline");
  await form.locator("#paymentTerm").selectOption("credit_limit");
  await form.locator("#creditLimit").fill("25000");
  await form.getByRole("button", { name: en.Suppliers.create }).click();
  await expect(page).toHaveURL(/\/en\/app\/suppliers$/);
  await page.goto(`/en/app/suppliers?q=${encodeURIComponent(supplier)}`);
  const credit = page.getByTestId("supplier-row").filter({ hasText: supplier }).getByTestId("supplier-credit");
  await expect(credit).toContainText("25,000");
  await expect(credit).toContainText(en.Suppliers.exposure);
});

test("an invitation link welcomes a new person, lets them choose a password once, and then they sign in", async ({ page }) => {
  const { apiUrl, secretKey } = stackStatus();
  const { admin } = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth;
  const invited = `invited-${randomUUID().slice(0, 8)}@example.test`;
  const { data, error } = await admin.generateLink({ type: "invite", email: invited });
  expect(error).toBeNull();
  const link = `/en/auth/confirm?token_hash=${data.properties!.hashed_token}&type=invite`;
  const chosen = `${randomBytes(18).toString("base64url")}aA1!`;
  const R = en.Recovery;
  try {
    // A kind of link our emails never carry is refused before anything is spent.
    await page.goto(link.replace("type=invite", "type=magiclink"));
    await expect(page).toHaveURL(/\/en\/sign-in\?link=expired$/);

    await page.goto(link);
    await expect(page.getByText(R.inviteTitle, { exact: true })).toBeVisible();
    await expect(page.getByText(R.confirmTitle, { exact: true })).toHaveCount(0);
    await expectAccessible(page);
    await page.getByRole("button", { name: R.continue, exact: true }).click();

    await expect(page).toHaveURL(/\/en\/set-password$/);
    await page.locator("#password").fill(chosen);
    await page.locator("#confirm").fill(chosen);
    await page.getByRole("button", { name: R.submit, exact: true }).click();
    await expect(page).toHaveURL(/\/en\/sign-in\?password=changed$/);
    await expect(page.getByText(R.passwordChanged)).toBeVisible();

    await signIn(page, "en", invited, labels("en"), chosen);
    await expect(page.getByRole("status").filter({ hasText: en.App.noMembership })).toBeVisible();
    await expect(page.getByRole("button", { name: en.App.claim })).toBeVisible();

    // The link worked once.
    await page.context().clearCookies();
    await page.goto(link);
    await page.getByRole("button", { name: R.continue, exact: true }).click();
    await expect(page).toHaveURL(/\/en\/sign-in\?link=expired$/);
    await expect(page.getByText(R.linkExpired)).toBeVisible();
  } finally {
    await admin.deleteUser(data.user!.id);
  }
});
