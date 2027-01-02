import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, count, sell, sql, tokenOf, userId, writeError } from "./staff";
import { api, expectAccessible, expectInSight, freshCode, signIn } from "./support";

// Step 4: what each seller's month earned them and what was paid for it. Each project has a month of its own long past, so
// no other test's sale is read here. The paymaster is a Sinai finance manager (TOTP is enrolled once per seed).
const C = en.Commission;
const TEN_PERCENT = "332.15"; // of the 3,321.50 left between the price and the cost of one `sell`

test("a finance manager pays a month's commission once, the seller sees it, and a cancelled payout can be made again", async ({ page, browser, request }) => {
  test.setTimeout(180_000);
  const month = test.info().project.name === "desktop" ? "2021-04" : "2021-03";
  const email = accountEmail(test.info().project.name, "paymaster");
  const paymaster = sql(`select id from public.users where email = '${email}'`);

  const sellerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  await as(seller, "seller");
  const db = api(request, await tokenOf(sellerContext));
  const [mine, theirs] = [await sell(db), await sell(db)];
  // What an earlier run left in this month goes first, or its sales and payouts would be counted again.
  sql(`delete from public.expenses where commission_month = '${month}-01'`);
  sql(`update public.booking_items set created_at = '2020-01-15 10:00+02' where to_char(created_at at time zone 'Africa/Cairo', 'YYYY-MM') = '${month}'`);
  const past = `commission_rate = 0.1, created_at = '${month}-15 10:00+02'`;
  sql(`update public.booking_items set ${past} where id = '${mine.itemId}'`);
  sql(`update public.booking_items set ${past}, sales_owner_user_id = '${paymaster}' where id = '${theirs.itemId}'`);

  await signIn(page, "en", email, en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  await page.goto("/en/app/team-sales");
  await page.getByRole("link", { name: en.TeamSales.payouts, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: C.title })).toBeVisible();
  const name = sql(`select full_name from public.users where id = '${userId("seller")}'`);
  const here = `/en/app/team-sales/commission?month=${month}`;
  await page.goto(here);
  const row = page.getByTestId("commission-row").filter({ hasText: name });
  const own = page.getByTestId("commission-row").filter({ hasText: "Dalia Mansour" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(TEN_PERCENT);
  await expect(row).toContainText(C.notPaid);
  // The payer's own commission is listed, but only somebody else can record it.
  await expect(own).toContainText(TEN_PERCENT);
  await expect(own.getByRole("link")).toHaveCount(0);
  await page.goto(`${here}&pay=${paymaster}&currency=EGP`);
  await expect(own).toHaveCount(1);
  await expect(page.getByRole("form", { name: C.record })).toHaveCount(0);

  await expectInSight(row.getByRole("link"));
  await row.getByRole("link").click();
  const form = page.getByRole("form", { name: C.record });
  await expect(form.locator("#amount")).toHaveValue(TEN_PERCENT);
  await expectAccessible(page);
  // The same payout open in a second tab.
  const second = await page.context().newPage();
  await second.goto(page.url());
  const late = second.getByRole("form", { name: C.record });
  await expect(late.locator("#amount")).toHaveValue(TEN_PERCENT);

  await form.locator("#amount").fill("300");
  await form.getByRole("button", { name: C.save, exact: true }).click();
  await expect(row).toHaveAttribute("data-paid", "true");
  await expect(row).toContainText("300.00");
  await expect(row).toContainText("32.15");
  await expect(row.getByRole("link")).toHaveCount(0);
  await late.getByRole("button", { name: C.save, exact: true }).click();
  await expect(writeError(second)).toHaveText(en.Crm.write.error.commissionPaid);
  await second.close();
  const paid = `from public.expenses where commission_user_id = '${userId("seller")}' and commission_month = '${month}-01'`;
  expect(sql(`select string_agg(trim_scale(amount) || ' ' || paid_to, ',') ${paid}`)).toBe(`300 ${name}`);

  await seller.goto(`/en/app/my-sales?month=${month}`);
  await expect(seller.getByTestId("my-commission")).toContainText("300.00");
  await expectAccessible(seller);
  await seller.goto(here);
  await expect(seller.getByText(en.TeamSales.noKey)).toBeVisible();
  await expect(seller.getByTestId("commission-row")).toHaveCount(0);

  // It is an office expense like any other, so a wrong one is cancelled there and the month can be paid again.
  await page.goto("/en/app/cash/expenses");
  const expense = page.getByTestId("expense").filter({ hasText: name }).filter({ hasText: month === "2021-04" ? "April 2021" : "March 2021" });
  await expect(expense).toContainText("300.00");
  await expense.getByRole("link").click();
  const canceller = page.getByRole("form", { name: en.Expenses.cancel });
  await canceller.locator("#reason").fill("Paid too little");
  await canceller.getByRole("button", { name: en.Expenses.cancelThis, exact: true }).click();
  await expect(expense).toHaveAttribute("data-cancelled", "true");
  await seller.goto(`/en/app/my-sales?month=${month}`);
  await expect(seller.getByTestId("sale-row")).toHaveCount(1);
  await expect(seller.getByTestId("my-commission")).toHaveCount(0);
  await sellerContext.close();

  await page.goto(`/ar/app/team-sales/commission?month=${month}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await row.getByRole("link", { name: ar.Commission.record }).click();
  await page.getByRole("form", { name: ar.Commission.record }).getByRole("button", { name: ar.Commission.save, exact: true }).click();
  await expect(row).toHaveAttribute("data-paid", "true");
  await expectAccessible(page);
  expect(count(`select count(*) ${paid} and cancelled_at is null and amount = ${TEN_PERCENT}`)).toBe(1);
});
