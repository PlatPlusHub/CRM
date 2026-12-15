import { expect, test } from "./fixtures";
import en from "../messages/en.json";
import { as, capture, count, sql, unique, writeError } from "./staff";
import { expectAccessible } from "./support";

// FE-5: suppliers on the local stack. The writer is a Sinai Trips department manager (ASSIGN_SUPPLIER); a seller holds
// no supplier key. Every rule is the database's (create_supplier, the credit-authority trigger, the unique active name,
// RLS); the test checks that the app shows it and that one request leaves one row. The credit line, which needs
// MANAGE_SUPPLIER_CREDIT and VIEW_FINANCIAL_DOCUMENTS at aal2, is checked in the owner's test (auth.spec.ts).
const S = en.Suppliers;
const named = (name: string) => count(`select count(*) from public.suppliers where name = '${name}'`);

test("a manager adds a supplier once per send, sees no credit line, and is told when the name is taken", async ({ page }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  await page.goto("/en/app/suppliers");
  await expect(page.getByRole("heading", { level: 1, name: S.title })).toBeVisible();
  await page.getByRole("link", { name: S.new }).click();
  const form = page.getByRole("form", { name: S.new });
  await expect(form).toBeVisible();
  // No MANAGE_SUPPLIER_CREDIT: no credit field.
  await expect(form.locator("#creditLimit")).toHaveCount(0);
  const name = unique("Nile Air");
  await form.locator("#supplierName").fill(name);
  await form.locator("#supplierType").selectOption("airline");
  await form.locator("#phone").fill("+20 2 2696 0000");
  await form.locator("#email").fill("desk@nile-air.example");
  await form.locator("#paymentTerm").selectOption("net_30");
  await expectAccessible(page);

  // The form's own post, sent twice more after the browser's send was stopped: one supplier.
  const create = await capture(page, () => form.getByRole("button", { name: S.create }).click());
  expect(named(name)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(named(name)).toBe(1);
  expect(sql(`select supplier_type_code || ':' || payment_term_code || ':' || coalesce(credit_limit_amount::text, 'none') from public.suppliers where name = '${name}'`)).toBe(
    "airline:net_30:none",
  );

  // Listed under its type, with no credit block for a manager without VIEW_FINANCIAL_DOCUMENTS.
  await page.goto(`/en/app/suppliers?type=airline&q=${encodeURIComponent(name)}`);
  const row = page.getByTestId("supplier-row").filter({ hasText: name });
  await expect(row).toBeVisible();
  await expect(row.getByText(en.Crm.supplierPaymentTerm.net_30)).toBeVisible();
  await expect(page.getByTestId("supplier-credit")).toHaveCount(0);
  await page.goto(`/en/app/suppliers?type=hotel&q=${encodeURIComponent(name)}`);
  await expect(page.getByTestId("supplier-row").filter({ hasText: name })).toHaveCount(0);

  // Its record page, from the list: details, no credit section for this manager, and the creation in its timeline.
  const supplierId = sql(`select id from public.suppliers where name = '${name}'`);
  await page.goto(`/en/app/suppliers?type=airline&q=${encodeURIComponent(name)}`);
  await page.getByTestId("supplier-row").filter({ hasText: name }).getByRole("link", { name }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/suppliers/${supplierId}$`));
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByRole("region", { name: S.details })).toContainText(en.Crm.supplierPaymentTerm.net_30);
  await expect(page.getByTestId("supplier-credit")).toHaveCount(0);
  await expect(page.getByRole("region", { name: en.Crm.timeline }).locator('[data-event="supplier_created"]')).toContainText(en.Crm.event.supplier_created);
  await expectAccessible(page);
  await page.goto("/en/app/suppliers/not-a-supplier");
  await expect(page.getByRole("heading", { name: en.NotFound.title })).toBeVisible();

  // The same name again: the unique active name refuses it, and the form keeps what was typed.
  await page.goto("/en/app/suppliers/new");
  const again = page.getByRole("form", { name: S.new });
  await again.locator("#supplierName").fill(name);
  await again.locator("#supplierType").selectOption("hotel");
  await again.getByRole("button", { name: S.create }).click();
  await expect(writeError(page)).toContainText(S.duplicate);
  await expect(again.locator("#supplierName")).toHaveValue(name);
  expect(named(name)).toBe(1);
});

test("a seller reads suppliers but may not add one, and another company sees none of them", async ({ page, browser }) => {
  await as(page, "manager");
  const name = unique("Red Sea Lodge");
  await page.goto("/en/app/suppliers/new");
  const form = page.getByRole("form", { name: S.new });
  await form.locator("#supplierName").fill(name);
  await form.locator("#supplierType").selectOption("hotel");
  await form.getByRole("button", { name: S.create }).click();
  await expect(page).toHaveURL(/\/en\/app\/suppliers$/);
  expect(named(name)).toBe(1);

  const sellerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  await as(seller, "seller");
  // Searched by its unique name: the list is paged (20) by name, and a shared stack's earlier suppliers push a new one off page 1.
  await seller.goto(`/en/app/suppliers?q=${encodeURIComponent(name)}`);
  await expect(seller.getByTestId("supplier-row").filter({ hasText: name })).toBeVisible();
  await expect(seller.getByRole("link", { name: S.new })).toHaveCount(0);
  await seller.goto("/en/app/suppliers/new");
  await expect(seller.getByText(en.Crm.write.error.denied)).toBeVisible();
  await expect(seller.getByRole("form", { name: S.new })).toHaveCount(0);
  await sellerContext.close();

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto(`/en/app/suppliers?q=${encodeURIComponent(name)}`);
  await expect(other.getByRole("heading", { level: 1, name: S.title })).toBeVisible();
  await expect(other.getByTestId("supplier-row").filter({ hasText: name })).toHaveCount(0);
  await otherContext.close();
});

test("ar: the suppliers list renders right to left and is accessible", async ({ page }) => {
  await as(page, "seller");
  await page.goto("/ar/app/suppliers");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectAccessible(page);
});
