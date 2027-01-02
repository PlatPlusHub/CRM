import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, count, loseAnswer, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible, expectInSight, freshCode, signIn } from "./support";

// Step 4: what is in each cash box and bank account. The treasurer is a Sinai finance manager with an account of its own
// (TOTP is enrolled once per seed). Every row is named by this run, so no other test's money can change what is read here.
const A = en.Accounts;
const P = en.SupplierPayments;
const R = en.Refunds;

test("a finance manager follows a cash box and a foreign bank account, and puts money with no account right", async ({ page, browser, request }) => {
  test.setTimeout(240_000);
  const managerContext = await browser.newContext();
  await as(await managerContext.newPage(), "manager");
  const supplierName = unique("Delta Hotels");
  const made = await api(request, await tokenOf(managerContext)).rpc("create_supplier", { p_name: supplierName, p_supplier_type_code: "general_supplier" });
  expect(made.status(), await made.text()).toBe(200);
  const supplierId = (await made.json()) as string;
  // Two buyers, each owed a refund later on.
  const buyers: string[] = [];
  for (const who of ["Mona Adel", "Tarek Aziz"]) {
    const buyer = await api(request, await tokenOf(managerContext)).rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique(who), p_branch_id: SINAI.branch });
    expect(buyer.status(), await buyer.text()).toBe(200);
    buyers.push((await buyer.json()) as string);
  }
  await managerContext.close();

  await signIn(page, "en", accountEmail(test.info().project.name, "treasurer"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  await page.goto("/en/app/cash");
  await page.getByRole("link", { name: en.Cash.accounts, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/cash\/accounts$/);
  await expect(page.getByRole("heading", { level: 1, name: A.title })).toBeVisible();

  // Two accounts: a cash box in the company's currency with money in it, and an empty bank account in riyals.
  const box = unique("Cash box");
  const bank = unique("Riyal bank");
  const adder = page.getByRole("form", { name: A.add });
  const add = async (name: string, type: string, currency: string, opening: string) => {
    await adder.locator("#account-name").fill(name);
    await adder.locator("#account-type").selectOption(type);
    await adder.locator("#account-currency").selectOption(currency);
    await adder.locator("#account-opening").fill(opening);
    await adder.getByRole("button", { name: A.add, exact: true }).click();
  };
  const row = (name: string) => page.getByTestId("account-row").filter({ hasText: name });
  await add(box, "cash", "EGP", "1000");
  await expect(row(box)).toHaveCount(1);
  await expect(row(box)).toContainText("1,000.00");
  await expectInSight(row(box).getByRole("cell").last());
  await add(bank, "bank", "SAR", "");
  await expect(row(bank)).toHaveCount(1);
  // The same name, whatever its case, is refused with its reason, and nothing is added.
  await add(box.toUpperCase(), "cash", "EGP", "5");
  await expect(writeError(page)).toHaveText(en.Crm.write.error.nameTaken);
  expect(count(`select count(*) from public.financial_accounts where lower(name) = lower('${box}')`)).toBe(1);
  await expectAccessible(page);

  // A rate from pounds to riyals. It is only ever added, never changed.
  const source = unique("Bank sheet");
  const rate = page.getByRole("form", { name: A.addRate });
  await rate.locator("#rate-from").selectOption("EGP");
  await rate.locator("#rate-to").selectOption("SAR");
  await rate.locator("#rate-rate").fill("0.07");
  await rate.locator("#rate-source").fill(source);
  await rate.getByRole("button", { name: A.addRate, exact: true }).click();
  await expect(page.getByTestId("rate-list").getByRole("listitem").filter({ hasText: source })).toHaveCount(1);

  const boxId = sql(`select id from public.financial_accounts where name = '${box}'`);
  const bankId = sql(`select id from public.financial_accounts where name = '${bank}'`);
  const rateId = sql(`select id from public.exchange_rates where source_note = '${source}'`);
  const pay = page.getByRole("form", { name: P.new });
  const paySupplier = async (amount: string, account: string | null) => {
    await page.goto("/en/app/supplier-payments/new");
    await pay.locator("#supplierId").selectOption(supplierId);
    await pay.locator("#amount").fill(amount);
    await pay.locator("#method").selectOption("cash");
    const ref = unique("MA").replace(/\s+/g, "-");
    await pay.locator("#reference").fill(ref);
    if (account) await pay.locator("#accountId").selectOption(account);
    if (account === bankId) await pay.locator("#rateId").selectOption(rateId);
    await pay.getByRole("button", { name: P.create, exact: true }).click();
    await expect(page).toHaveURL(/\/en\/app\/supplier-payments$/);
    await expect(page.getByTestId("supplier-payment-row").filter({ hasText: ref })).toHaveCount(1);
    return ref;
  };
  const balance = (id: string) => sql(`select round(opening_balance - coalesce((select sum(account_amount) from public.payments where financial_account_id = a.id), 0), 2) from public.financial_accounts a where id = '${id}'`);
  await paySupplier("350", boxId);
  await paySupplier("100", bankId);
  const loose = await paySupplier("120", null);
  expect([balance(boxId), balance(bankId)]).toEqual(["650.00", "-7.00"]);

  await page.goto("/en/app/cash/accounts");
  await expect(row(box)).toContainText("650.00");
  await expect(row(bank)).toContainText("7.00");

  // The payment that named no account is listed apart, and its account can be named afterwards, once.
  await page.getByTestId("account-loose").getByRole("link", { name: A.looseOpen }).click();
  await expect(page.getByRole("heading", { level: 1, name: A.looseTitle })).toBeVisible();
  const line = page.getByTestId("account-line").filter({ hasText: loose });
  await expect(line).toHaveCount(1);
  await line.getByRole("link").click();
  const placer = page.getByRole("form", { name: A.place });
  await placer.locator("#accountId").selectOption(boxId);
  const place = placer.getByRole("button", { name: A.place, exact: true });
  // Corrected by someone else after the form opened, into money coming in or into another amount, currency or day: refused each time.
  const isNow = (direction: string, supplier: string | null, customer: string | null, amount: number, currency: string, days = 0) => {
    const party = (id: string | null) => (id ? `'${id}'` : "null");
    return sql(
      `update public.payments set payment_direction_code = '${direction}', supplier_id = ${party(supplier)}, customer_id = ${party(customer)}, amount = ${amount}, currency_code = '${currency}', paid_at = created_at - interval '${days} days' where reference_number = '${loose}' returning coalesce(financial_account_id::text, 'none')`,
    );
  };
  const corrected: Parameters<typeof isNow>[] = [
    ["customer_payment", null, buyers[0], 120, "EGP"],
    ["supplier_payment", supplierId, null, 121, "EGP"],
    ["supplier_payment", supplierId, null, 120, "SAR"],
    ["supplier_payment", supplierId, null, 120, "EGP", 1],
  ];
  for (const change of corrected) {
    expect(isNow(...change)).toContain("none");
    await place.click();
    await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
    await expect(place).toBeEnabled();
    expect(sql(`select coalesce(financial_account_id::text, 'none') from public.payments where reference_number = '${loose}'`)).toBe("none");
    expect(isNow("supplier_payment", supplierId, null, 120, "EGP")).toContain("none");
    await page.reload();
    await placer.locator("#accountId").selectOption(boxId);
  }
  // An account already named is left alone, even by a press that carries the payment's newest save.
  const named = (accountId: string | null) =>
    sql(`update public.payments set financial_account_id = ${accountId ? `'${accountId}'` : "null"} where reference_number = '${loose}' returning to_json(updated_at) #>> '{}'`).split("\n")[0];
  const newest = named(boxId);
  await placer.locator('input[name="seen"]').evaluate((field: HTMLInputElement, value) => { field.value = value; }, newest);
  await place.click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(sql(`select to_json(updated_at) #>> '{}' from public.payments where reference_number = '${loose}'`)).toBe(newest);
  named(null);
  await page.reload();
  await placer.locator("#accountId").selectOption(boxId);
  await place.click();
  await expect(page).toHaveURL(new RegExp(`/en/app/cash/accounts/${boxId}$`));
  expect(balance(boxId)).toBe("530.00");
  await page.goto("/en/app/cash/accounts/none");
  await expect(page.getByRole("heading", { level: 1, name: A.looseTitle })).toBeVisible();
  await expect(line).toHaveCount(0);

  // The account's own page: what was there before, each movement, and the balance after each one.
  await page.goto(`/en/app/cash/accounts/${boxId}`);
  await expect(page.getByRole("heading", { level: 1, name: box })).toBeVisible();
  await expectInSight(page.getByTestId("account-line").filter({ hasText: loose }).getByRole("cell", { name: /530\.00/ }));
  await expect(page.getByTestId("account-line")).toHaveCount(3);
  await expect(page.locator('[data-testid="account-line"][data-kind="opening"]')).toContainText("1,000.00");
  await expectAccessible(page);
  const file = await page.request.get(`/en/app/cash/accounts/${boxId}/export`);
  expect(file.status()).toBe(200);
  expect(await file.text()).toContain(loose);

  // The box is counted: each line found is ticked, and what the count should say follows the ticks.
  const now = page.getByTestId("statement-now");
  await expect(now).toContainText("1,000.00");
  await page.getByRole("link", { name: A.tickOpen, exact: true }).click();
  await expect(page).toHaveURL(/view=unseen/);
  const ticks = page.getByRole("form", { name: A.tickForm });
  await expect(ticks.getByTestId("unseen-line")).toHaveCount(2);
  await expect(ticks.getByRole("button", { name: A.tickSave, exact: true })).toBeDisabled();
  await ticks.getByRole("checkbox", { name: loose }).check();
  await expect(ticks.getByTestId("statement-after")).toContainText("880.00");
  await ticks.getByRole("button", { name: A.tickAll, exact: true }).click();
  await expect(ticks.getByTestId("statement-after")).toContainText("530.00");
  await expectAccessible(page);
  // Meanwhile the same person marks one of them in a second tab: the first tab's save is refused whole, not in part.
  const marks = () => count(`select count(*) from public.payments where financial_account_id = '${boxId}' and statement_date is not null`);
  const second = await page.context().newPage();
  await second.goto(`/en/app/cash/accounts/${boxId}?view=unseen`);
  const others = second.getByRole("form", { name: A.tickForm });
  await others.getByRole("checkbox", { name: loose }).check();
  await others.getByRole("button", { name: A.tickSave, exact: true }).click();
  await expect(others.getByRole("status")).toHaveText(A.saved);
  await expect(others.getByTestId("unseen-line")).toHaveCount(1);
  await expect(others.getByTestId("statement-after")).toContainText("880.00");
  await second.close();
  await ticks.getByRole("button", { name: A.tickSave, exact: true }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(marks()).toBe(1);
  // Both ticks are still shown, as the total beside them says.
  await expect(ticks.getByRole("checkbox", { checked: true })).toHaveCount(2);
  await expect(ticks.getByTestId("statement-after")).toContainText("530.00");
  await page.reload();
  await expect(ticks.getByTestId("unseen-line")).toHaveCount(1);
  await ticks.getByRole("checkbox").check();
  await ticks.getByRole("button", { name: A.tickSave, exact: true }).click();
  await expect(ticks.getByText(A.allSeen)).toBeVisible();
  await expect(now).toContainText("530.00");
  expect(marks()).toBe(2);
  // Back on the account: each line shows its day, and a mark can be taken off.
  await page.goto(`/en/app/cash/accounts/${boxId}`);
  await expect(now).toContainText(A.allSeen);
  const seen = page.getByTestId("account-line").filter({ hasText: loose });
  await seen.getByRole("button", { name: new RegExp(`^${A.unmark}`) }).click();
  await expect(seen).toContainText(A.notSeen);
  await expectInSight(seen.getByText(A.notSeen).filter({ visible: true }));
  await expect(now).toContainText("650.00");
  expect(marks()).toBe(1);
  await expectAccessible(page);

  // A dated rate whose answer was lost, sent again without its day, asks for another rate: it is not taken for the saved one.
  await page.goto("/en/app/cash/accounts");
  const dated = unique("Dated sheet");
  // One rate per pair and moment in a company, so each run takes its own minute of January.
  const day = new Date(Date.UTC(2026, 0, 2) + Math.floor(Math.random() * 38_880) * 60_000).toISOString().slice(0, 16);
  await rate.locator("#rate-from").selectOption("EGP");
  await rate.locator("#rate-to").selectOption("SAR");
  await rate.locator("#rate-rate").fill("0.06");
  await rate.locator("#rate-at").fill(day);
  await rate.locator("#rate-source").fill(dated);
  const addRate = () => rate.getByRole("button", { name: A.addRate, exact: true }).click();
  await loseAnswer(page, addRate);
  await expect(writeError(page)).toHaveText(en.Crm.write.error.unsure);
  await rate.locator("#rate-at").fill("");
  await addRate();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.conflict);
  await rate.locator("#rate-at").fill(day);
  await addRate();
  await expect(page.getByTestId("rate-list").getByRole("listitem").filter({ hasText: dated })).toHaveCount(1);
  expect(count(`select count(*) from public.exchange_rates where source_note = '${dated}'`)).toBe(1);

  // A newer rate for the same pair, so the list has a first choice that is not the one picked below.
  const newer = unique("Later sheet");
  await rate.locator("#rate-from").selectOption("EGP");
  await rate.locator("#rate-to").selectOption("SAR");
  await rate.locator("#rate-rate").fill("0.08");
  await rate.locator("#rate-source").fill(newer);
  await rate.getByRole("button", { name: A.addRate, exact: true }).click();
  await expect(page.getByTestId("rate-list").getByRole("listitem").filter({ hasText: newer })).toHaveCount(1);
  const bankIs = (open: boolean) => sql(`update public.financial_accounts set is_active = ${open} where id = '${bankId}' returning is_active`);
  const refunds = page.getByRole("form", { name: R.moves });
  const approved = async (customer: string) => {
    const asked = await api(request, await tokenOf(page.context())).rpc("record_refund", { p_customer_id: customer, p_amount: 50, p_currency_code: "EGP", p_refund_reason_code: "other" });
    expect(asked.status(), await asked.text()).toBe(200);
    const id = (await asked.json()) as string;
    await page.goto(`/en/app/refunds/${id}`);
    await refunds.getByRole("button", { name: R.move.approved, exact: true }).click();
    await expect(refunds.getByRole("button", { name: R.move.completed, exact: true })).toBeVisible();
    return id;
  };
  const paidFrom = (id: string) => sql(`select refund_status_code || ' ' || financial_account_id || ' ' || account_amount::numeric(12, 2) from public.refunds where id = '${id}'`);

  // A payment or a refund refused once keeps the account and the rate picked: neither falls back to the first in its list.
  await page.goto("/en/app/supplier-payments/new");
  await pay.locator("#supplierId").selectOption(supplierId);
  await pay.locator("#amount").fill("10");
  await pay.locator("#method").selectOption("cash");
  const kept = async (form: typeof pay, button: string) => {
    await form.locator("#accountId").selectOption(bankId);
    await form.locator("#rateId").selectOption(rateId);
    bankIs(false);
    await form.getByRole("button", { name: button, exact: true }).click();
    await expect(writeError(page)).toHaveText(en.Crm.write.error.accountOff);
    bankIs(true);
    await expect(form.locator("#accountId")).toHaveValue(bankId);
    await expect(form.locator("#rateId")).toHaveValue(rateId);
    await form.getByRole("button", { name: button, exact: true }).click();
  };
  await kept(pay, P.create);
  await expect(page).toHaveURL(/\/en\/app\/supplier-payments$/);
  expect(sql(`select account_amount::numeric(12, 2) from public.payments where financial_account_id = '${bankId}' and amount = 10`)).toBe("0.70");
  const first = await approved(buyers[0]);
  // Its amount was corrected after the page opened: the press pays out nothing, and the page has to be read again.
  const amountIs = (amount: number) => sql(`update public.refunds set amount = ${amount} where id = '${first}' returning refund_status_code || ' ' || coalesce(financial_account_id::text, 'none')`);
  expect(amountIs(55)).toContain("approved none");
  await refunds.locator("#accountId").selectOption(boxId);
  await refunds.getByRole("button", { name: R.move.completed, exact: true }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(amountIs(50)).toContain("approved none");
  await page.reload();
  await kept(refunds, R.move.completed);
  await expect(refunds).toHaveCount(0);
  expect(paidFrom(first)).toBe(`completed ${bankId} 3.50`);
  await expect(page.getByRole("main")).toContainText(bank);

  // Two tabs pay the same refund out of two accounts: one does, and the other is told so instead of being shown a success.
  const twice = await approved(buyers[1]);
  const later = await page.context().newPage();
  await later.goto(`/en/app/refunds/${twice}`);
  await later.getByRole("form", { name: R.moves }).locator("#accountId").selectOption(bankId);
  await refunds.locator("#accountId").selectOption(boxId);
  await refunds.getByRole("button", { name: R.move.completed, exact: true }).click();
  await expect(refunds).toHaveCount(0);
  await later.getByRole("form", { name: R.moves }).getByRole("button", { name: R.move.completed, exact: true }).click();
  await expect(writeError(later)).toHaveText(en.Crm.write.error.stale);
  await later.reload();
  await expect(later.getByRole("main")).toContainText(box);
  await later.close();
  expect(paidFrom(twice)).toBe(`completed ${boxId} 50.00`);

  // The answer to a payout was lost: the same press again finds it done. A colleague's payout of a corrected amount is not that one.
  const payOut = () => refunds.getByRole("button", { name: R.move.completed, exact: true }).click();
  const lost = await approved(buyers[0]);
  await refunds.locator("#accountId").selectOption(boxId);
  await loseAnswer(page, payOut);
  await expect(writeError(page)).toHaveText(en.Crm.write.error.unsure);
  await payOut();
  await expect(refunds).toHaveCount(0);
  expect(paidFrom(lost)).toBe(`completed ${boxId} 50.00`);
  const other = await approved(buyers[1]);
  await refunds.locator("#accountId").selectOption(boxId);
  sql(`update public.refunds set amount = 55 where id = '${other}'`);
  const paid = await api(request, await tokenOf(page.context())).rpc("advance_refund", { p_refund_id: other, p_to_status: "completed", p_financial_account_id: boxId });
  expect(paid.status(), await paid.text()).toBe(200);
  await payOut();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(paidFrom(other)).toBe(`completed ${boxId} 55.00`);

  // A switched-off account keeps its history and is no longer offered for new money.
  await page.goto(`/en/app/cash/accounts/${bankId}`);
  await page.getByRole("form", { name: A.change }).getByRole("button", { name: A.switchOff, exact: true }).click();
  await expect(page.getByRole("button", { name: A.switchOn, exact: true })).toBeVisible();
  await page.goto("/en/app/supplier-payments/new");
  await expect(pay.locator(`#accountId option[value="${boxId}"]`)).toHaveCount(1);
  await expect(pay.locator(`#accountId option[value="${bankId}"]`)).toHaveCount(0);

  await page.goto(`/ar/app/cash/accounts/${boxId}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("account-line").filter({ hasText: loose })).toContainText(ar.Accounts.kind.supplier_payment);
  await expectAccessible(page);

  // Neither a seller of the same company nor an employee of another one sees the account. Both only read.
  for (const who of ["seller", "other"] as const) {
    const context = await browser.newContext();
    const reader = await context.newPage();
    await as(reader, who);
    await reader.goto(`/en/app/cash/accounts/${boxId}`);
    await expect(reader.getByText(A.noKey)).toBeVisible();
    await expect(reader.getByText(box)).toHaveCount(0);
    await context.close();
  }
});
