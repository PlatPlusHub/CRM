import { randomInt } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { SINAI, as, count, unique, writeError } from "./staff";
import { expectAccessible } from "./support";

// S7: CSV import on the local stack. Each row goes through the entity's own parser and database write function, so the
// rules are the database's; the test checks that a file writes each accepted row once, that the same file sent again
// writes nothing new, and that the page offers only the kinds the caller may create.
const I = en.Import;
const phone = () => `+20 10 ${randomInt(10_000_000, 99_999_999)}`;
const csv = (lines: string[]) => ({ name: "import.csv", mimeType: "text/csv", buffer: Buffer.from(`${lines.join("\r\n")}\r\n`, "utf8") });
const main = (page: Page) => page.getByRole("main");

async function send(page: Page, lines: string[]) {
  const form = main(page).getByRole("form", { name: I.form });
  await form.locator("#file").setInputFiles(csv(lines));
  await form.getByRole("button", { name: I.submit }).click();
}
const outcome = (page: Page, status: string) => main(page).locator(`tr[data-status="${status}"]`);
const total = (page: Page, status: string) => main(page).locator(`[role="status"] [data-status="${status}"]`);

test("a manager imports customers once, and the same file sent again reports duplicates, repeats and invalid rows", async ({ page }) => {
  test.setTimeout(120_000);
  await as(page, "manager");
  await page.goto("/en/app/customers");
  await main(page).getByRole("link", { name: I.action, exact: true }).click();
  await expect(main(page).getByRole("heading", { level: 1, name: I.title })).toBeVisible();
  const a = unique("Import Sara");
  const b = unique("Import Omar");
  const lines = ["fullName,customerType,primaryPhone,marketingOptIn", `${a},person,${phone()},yes`, `${b},Person,${phone()},`, `${a},person,${phone()},maybe`, `,person,,`];
  lines.push(lines[1]);
  const named = (name: string) => count(`select count(*) from public.customers where full_name = '${name}'`);

  await send(page, lines);
  await expect(outcome(page, "saved")).toHaveCount(2);
  await expect(outcome(page, "invalid")).toHaveCount(2);
  await expect(outcome(page, "repeat")).toHaveCount(1);
  await expect(total(page, "saved")).toHaveText(I.count.saved.replace("{count}", "2"));
  await expect(outcome(page, "saved").getByRole("link", { name: a })).toBeVisible();
  expect(named(a)).toBe(1);
  expect(named(b)).toBe(1);
  expect(count(`select count(*) from public.customers where full_name = '${a}' and marketing_opt_in`)).toBe(1);
  await expectAccessible(page);

  // The same file again: the saved rows are found as the customers they made, never written twice.
  await send(page, lines);
  await expect(outcome(page, "duplicate")).toHaveCount(2);
  await expect(outcome(page, "saved")).toHaveCount(0);
  expect(named(a)).toBe(1);
  expect(named(b)).toBe(1);
});

test("a header that does not match the template writes nothing and names the columns", async ({ page }) => {
  await as(page, "manager");
  await page.goto("/en/app/import?type=customers");
  const name = unique("Import Header");
  await send(page, ["fullName,colour,fullname", `${name},red,x`]);
  await expect(writeError(page)).toHaveAttribute("data-error", "columns");
  await expect(writeError(page)).toContainText(I.unknownColumns.replace("{names}", "colour"));
  await expect(writeError(page)).toContainText(I.missingColumns.replace("{names}", "customerType"));
  await expect(writeError(page)).toContainText(I.repeatedColumns.replace("{names}", "fullName"));
  expect(count(`select count(*) from public.customers where full_name = '${name}'`)).toBe(0);
});

test("a lead file takes one department and source, and sent again replays its keys without a second lead", async ({ page }) => {
  test.setTimeout(120_000);
  await as(page, "manager");
  await page.goto("/en/app/leads");
  await main(page).getByRole("link", { name: I.action, exact: true }).click();
  const form = main(page).getByRole("form", { name: I.form });
  await form.locator("#placement").selectOption(`${SINAI.branch}|${SINAI.sales}`);
  await form.locator("#leadSource").selectOption("manual_entry");
  const title = unique("Import Umrah");
  const lines = ["title,priority,customerName,customerPhone,expectedValue", `${title},high,Mona,${phone()},12500`, `${title} 2,,,,`];
  const leads = () => count(`select count(*) from public.leads where title like '${title}%' and department_id = '${SINAI.sales}'`);

  await send(page, lines);
  await expect(outcome(page, "saved")).toHaveCount(2);
  expect(leads()).toBe(2);
  expect(count(`select count(*) from public.leads where title = '${title}' and expected_value = 12500 and lead_source_code = 'manual_entry'`)).toBe(1);

  await send(page, lines);
  await expect(outcome(page, "saved")).toHaveCount(2);
  expect(leads()).toBe(2);
});

test("a manager imports suppliers, and a name already taken reads as a duplicate", async ({ page }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  await page.goto("/en/app/suppliers");
  await main(page).getByRole("link", { name: I.action, exact: true }).click();
  await expect(main(page).getByRole("navigation", { name: I.kind }).getByRole("link", { name: en.Suppliers.title })).toHaveAttribute("aria-current", "page");
  const name = unique("Import Nile Air");
  const lines = ["supplierName,supplierType,email,paymentTerm", `${name},airline,desk@nile-air.example,net_30`, `${name} Hotel,,,`];
  const named = () => count(`select count(*) from public.suppliers where name = '${name}'`);

  await send(page, lines);
  await expect(outcome(page, "saved")).toHaveCount(1);
  await expect(outcome(page, "invalid")).toHaveCount(1);
  expect(named()).toBe(1);

  await send(page, lines);
  await expect(outcome(page, "duplicate")).toHaveCount(1);
  expect(named()).toBe(1);
});

test("a seller is not offered suppliers, even by address, and the page reads right to left in Arabic", async ({ page }) => {
  await as(page, "seller");
  await page.goto("/en/app/import?type=suppliers");
  const kinds = main(page).getByRole("navigation", { name: I.kind });
  await expect(kinds.getByRole("link", { name: en.Crm.customers })).toHaveAttribute("aria-current", "page");
  await expect(kinds.getByRole("link", { name: en.Suppliers.title })).toHaveCount(0);
  await expect(main(page).locator('input[name="entity"]')).toHaveValue("customers");
  await expectAccessible(page);

  await page.goto("/ar/app/import?type=leads");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(main(page).getByRole("heading", { level: 1, name: ar.Import.title })).toBeVisible();
  await expect(main(page).getByRole("form", { name: ar.Import.form }).locator("#placement")).toBeVisible();
  await expectAccessible(page);
});
