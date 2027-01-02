import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, count, loseAnswer, sql, unique, writeError } from "./staff";
import { expectAccessible, expectInSight, freshCode, signIn } from "./support";

// Step 4: what the company spends that belongs to no customer, supplier or booking. The bursar is a Sinai finance manager
// with an account of its own (TOTP is enrolled once per seed). The cash box and every expense are named by this run, so no
// other test's money can change what is read here.
const E = en.Expenses;

test("a finance manager records an office expense, sees it leave the cash box, and cancels a wrong one", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const email = accountEmail(test.info().project.name, "bursar");
  await signIn(page, "en", email, en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  const box = unique("Expense box");
  const tenant = `(select tenant_id from public.users where email = '${email}')`;
  sql(`insert into public.financial_accounts (tenant_id, financial_account_type_code, name, currency_code, opening_balance) values (${tenant}, 'cash', '${box}', 'EGP', 1000)`);
  const boxId = sql(`select id from public.financial_accounts where name = '${box}'`);

  await page.goto("/en/app/cash");
  await page.getByRole("link", { name: en.Cash.expenses, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/cash\/expenses$/);
  await expect(page.getByRole("heading", { level: 1, name: E.title })).toBeVisible();
  await page.getByRole("link", { name: E.new, exact: true }).click();
  await expect(page).toHaveURL(/\/expenses\/new$/);

  const form = page.getByRole("form", { name: E.new });
  // Salaries and supplier costs are not offered here.
  await expect(form.locator("#category option")).toHaveCount(7);
  await expect(form.locator('#category option[value="salaries"], #category option[value="supplier_cost"]')).toHaveCount(0);
  await expectAccessible(page);
  const shop = unique("Paper shop");
  const spend = async (over: { amount: string; to: string; at?: string }) => {
    await page.goto("/en/app/cash/expenses/new");
    await form.locator("#category").selectOption("office");
    await form.locator("#amount").fill(over.amount);
    await form.locator("#paidTo").fill(over.to);
    if (over.at) await form.locator("#paidAt").fill(over.at);
    await form.locator("#accountId").selectOption(boxId);
    await form.getByRole("button", { name: E.create, exact: true }).click();
  };
  const row = (text: string) => page.getByTestId("expense").filter({ hasText: text });
  await spend({ amount: "250.50", to: shop });
  await expect(page).toHaveURL(/\/en\/app\/cash\/expenses$/);
  await expect(row(shop)).toHaveCount(1);
  await expectInSight(row(shop).getByRole("cell", { name: /250\.50/ }).first());
  await expect(row(shop)).toContainText(box);

  // A day that has not come is refused, what was typed stays, and nothing is written.
  const ahead = unique("Tomorrow shop");
  await spend({ amount: "10", to: ahead, at: "2099-01-01T10:00" });
  await expect(writeError(page)).toHaveText(en.Crm.write.error.invalid);
  await expect(form.locator("#paidTo")).toHaveValue(ahead);
  expect(count(`select count(*) from public.expenses where paid_to = '${ahead}'`)).toBe(0);

  // Another currency needs a rate for that account, and the form says where to add one.
  await form.locator("#currency").selectOption("USD");
  await expect(form.getByRole("link", { name: en.Accounts.setRate })).toBeVisible();

  // Two forms open with the same values are two expenses; one form whose answer was lost, sent again, stays one.
  const twin = unique("Taxi");
  const twins = `select count(*) from public.expenses where paid_to = '${twin}'`;
  const fill = async (on: typeof page) => {
    await on.goto("/en/app/cash/expenses/new");
    const at = on.getByRole("form", { name: E.new });
    await at.locator("#category").selectOption("office");
    await at.locator("#amount").fill("7");
    await at.locator("#paidTo").fill(twin);
    return () => at.getByRole("button", { name: E.create, exact: true }).click();
  };
  const other = await page.context().newPage();
  const sendOther = await fill(other);
  const sendThis = await fill(page);
  await loseAnswer(page, sendThis);
  await expect(writeError(page)).toHaveText(en.Crm.write.error.unsure);
  expect(count(twins)).toBe(1);
  await sendOther();
  await expect(other).toHaveURL(/\/cash\/expenses$/);
  expect(count(twins)).toBe(2);
  await other.close();
  // The same form with another amount is refused, not taken for the first; with the first values it is answered.
  await form.locator("#amount").fill("8");
  await sendThis();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.conflict);
  await form.locator("#amount").fill("7");
  // Another day is another expense too: a day typed now is not the moment it was saved.
  await form.locator("#paidAt").fill("2026-01-02T10:00");
  await sendThis();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.conflict);
  await form.locator("#paidAt").fill("");
  await sendThis();
  await expect(page).toHaveURL(/\/cash\/expenses$/);
  expect(count(twins)).toBe(2);

  const wrong = unique("Typed twice");
  await spend({ amount: "99", to: wrong });
  await expect(row(wrong)).toHaveCount(1);
  await page.goto(`/en/app/cash/accounts/${boxId}`);
  await expect(page.getByTestId("account-line").filter({ hasText: wrong })).toContainText("650.50");
  await expect(page.getByTestId("account-line").filter({ hasText: shop })).toContainText(en.Accounts.kind.office_expense);

  // Cancelling asks why; the row stays, struck out with its reason, and the box has its money back.
  await page.goto("/en/app/cash/expenses");
  await row(wrong).getByRole("link").click();
  const canceller = page.getByRole("form", { name: E.cancel });
  await canceller.locator("#reason").fill("Recorded two times");
  await canceller.getByRole("button", { name: E.cancelThis, exact: true }).click();
  await expect(canceller).toHaveCount(0);
  await expect(row(wrong)).toHaveAttribute("data-cancelled", "true");
  await expect(row(wrong)).toContainText("Recorded two times");
  await expect(row(wrong).getByRole("link")).toHaveCount(0);
  await expectAccessible(page);
  await page.goto(`/en/app/cash/accounts/${boxId}`);
  await expect(page.getByTestId("account-line")).toHaveCount(2);
  await expect(page.getByTestId("account-line").filter({ hasText: shop })).toContainText("749.50");
  expect(sql(`select string_agg(event_type_code, ',' order by created_at, event_type_code) from public.events where entity_type = 'expense' and entity_id = (select id from public.expenses where paid_to = '${wrong}')`)).toBe(
    "expense_recorded,expense_cancelled",
  );

  // One found on the box's own count can no longer be cancelled, and the refusal says what to do first.
  await page.getByRole("link", { name: en.Accounts.tickOpen, exact: true }).click();
  const ticks = page.getByRole("form", { name: en.Accounts.tickForm });
  await ticks.getByRole("checkbox", { name: shop }).check();
  await ticks.getByRole("button", { name: en.Accounts.tickSave, exact: true }).click();
  await expect(ticks.getByText(en.Accounts.allSeen)).toBeVisible();
  await page.goto("/en/app/cash/expenses");
  await row(shop).getByRole("link").click();
  await canceller.locator("#reason").fill("Not ours");
  await canceller.getByRole("button", { name: E.cancelThis, exact: true }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.onStatement);
  expect(count(`select count(*) from public.expenses where paid_to = '${shop}' and cancelled_at is null and statement_date is not null`)).toBe(1);

  const file = await page.request.get("/en/app/cash/expenses/export");
  expect(file.status()).toBe(200);
  const text = await file.text();
  expect(text).toContain(shop);
  expect(text).toContain("Recorded two times");

  await page.goto("/ar/app/cash/expenses");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(row(shop)).toContainText(ar.Crm.expenseCategory.office);
  await expectAccessible(page);

  // Neither a seller of the same company nor an employee of another one sees an expense or the form.
  for (const who of ["seller", "other"] as const) {
    const context = await browser.newContext();
    const reader = await context.newPage();
    await as(reader, who);
    await reader.goto("/en/app/cash/expenses");
    await expect(reader.getByText(E.noKey)).toBeVisible();
    await expect(reader.getByText(shop)).toHaveCount(0);
    await reader.goto("/en/app/cash/expenses/new");
    await expect(reader.getByText(en.Crm.write.error.denied)).toBeVisible();
    await expect(reader.getByRole("form", { name: E.new })).toHaveCount(0);
    await context.close();
  }
});
