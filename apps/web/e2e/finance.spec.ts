import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, SINAI, sql, tokenOf, unique } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

// FE-6 S5: the finance desk. The cashier is a Sinai finance manager (high risk, so TOTP is enrolled inline; the seed
// resets the factor every run, so the cashier signs in once, in one test). A seller makes the customer and the booking
// through the RPCs the app writes with (a finance manager holds no CREATE_CUSTOMER); every figure is the database's.
const I = en.Invoices;
const R = en.Refunds;
const P = en.SupplierPayments;
const S = en.Statements;
const C = en.Crm;

test("a cashier invoices, takes a payment with a receipt, voids, refunds, pays a supplier and reads the balances", async ({ page, browser, request }) => {
  test.setTimeout(240_000);
  // The seller's customer and booking, in Sinai's Cairo branch and Sales department.
  const sellerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  await as(seller, "seller");
  const db = api(request, await tokenOf(sellerContext));
  const ok = async (made: Awaited<ReturnType<typeof db.rpc>>) => {
    expect(made.status(), await made.text()).toBe(200);
    return (await made.json()) as string;
  };
  const name = unique("Nour Hamdy");
  const customerId = await ok(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch }));
  const bookingId = await ok(
    await db.rpc("create_booking", { p_customer_id: customerId, p_title: unique("Dahab dive week"), p_branch_id: SINAI.branch, p_department_id: SINAI.sales }),
  );
  const reference = sql(`select booking_reference from public.bookings where id = '${bookingId}'`);
  await sellerContext.close();
  // The supplier this test pays, made by a Sinai department manager (ASSIGN_SUPPLIER), so the test owns its data and
  // never depends on another test having added one first.
  const managerContext = await browser.newContext();
  await as(await managerContext.newPage(), "manager");
  const supplierName = unique("Red Sea Coaches");
  const supplierId = await ok(
    await api(request, await tokenOf(managerContext)).rpc("create_supplier", { p_name: supplierName, p_supplier_type_code: "general_supplier" }),
  );
  await managerContext.close();

  await signIn(page, "en", accountEmail(test.info().project.name, "cashier"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  // A finance manager holds ASSIGN_SUPPLIER but neither CREATE_LEAD nor CREATE_BOOKING: the command menu offers only what
  // they may start, and the address of a form they may not use refuses.
  const menu = page.getByRole("dialog", { name: en.Command.title });
  await expect(async () => {
    if (!(await menu.isVisible())) await page.keyboard.press("Control+k");
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(menu.getByRole("option", { name: C.newSupplier })).toBeVisible();
  await expect(menu.getByRole("option", { name: C.newLead })).toHaveCount(0);
  await expect(menu.getByRole("option", { name: C.newBooking })).toHaveCount(0);
  await page.goto("/en/app/leads/new");
  await expect(page.getByText(C.write.error.denied)).toBeVisible();
  await expect(page.getByRole("main").locator("form")).toHaveCount(0);

  // A draft invoice on the booking: the currency is the company's, never the browser's.
  await page.goto(`/en/app/invoices/new?customer=${customerId}`);
  const form = page.getByRole("form", { name: I.new });
  await expect(form).toContainText(name);
  await form.locator("#bookingId").selectOption(bookingId);
  await form.locator("#totalAmount").fill("1500");
  await form.getByRole("button", { name: I.create, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/invoices\/[0-9a-f-]{36}$/);
  const invoiceId = page.url().split("/").pop()!;
  expect(sql(`select status_code || ':' || currency_code || ':' || round(total_amount, 2) || ':' || booking_id from public.invoices where id = '${invoiceId}'`)).toBe(
    `draft:EGP:1500.00:${bookingId}`,
  );
  await expect(page.getByText(I.draftNote)).toBeVisible();
  await expect(page.getByRole("form", { name: I.pay })).toHaveCount(0);
  await expect(page.getByRole("link", { name: reference })).toHaveAttribute("href", `/en/app/bookings/${bookingId}`);

  // Issued, then a part payment and its receipt.
  await page.getByRole("form", { name: I.move.issued }).getByRole("button", { name: I.move.issued, exact: true }).click();
  await expect(page.getByText(C.invoiceStatus.issued, { exact: true }).first()).toBeVisible();
  const pay = page.getByRole("form", { name: I.pay });
  await pay.locator("#amount").fill("900");
  await pay.locator("#method").selectOption("bank_transfer");
  await pay.locator("#reference").fill("TRX-77812");
  await pay.getByRole("button", { name: I.pay, exact: true }).click();
  const payment = page.getByTestId("payment-row");
  await expect(payment).toHaveCount(1);
  await expect(payment).toContainText(C.paymentMethod.bank_transfer);
  await expect(page.getByTestId("invoice-paid")).toContainText("900.00");
  await expect(page.getByTestId("invoice-outstanding")).toContainText("600.00");
  await expect(page.getByText(C.invoiceStatus.partially_paid, { exact: true }).first()).toBeVisible();
  await payment.getByRole("button", { name: I.issueReceipt, exact: true }).click();
  await expect(page.getByTestId("payment-receipt")).toContainText(I.receipt);
  const receipt = sql(`select r.receipt_number from public.receipts r join public.payment_allocations a on a.payment_id = r.payment_id where a.invoice_id = '${invoiceId}'`);
  expect(receipt).not.toBe("");
  await expect(page.getByTestId("payment-receipt")).toContainText(receipt);
  // A paid invoice is corrected by a refund: the database refuses its void, so the page says so and offers none.
  await expect(page.getByRole("form", { name: I.move.voided })).toHaveCount(0);
  await expect(page.getByTestId("void-note")).toHaveText(I.voidPaid);
  const voiding = await api(request, await tokenOf(page.context())).rpc("void_invoice", { p_invoice_id: invoiceId, p_reason: "Try" });
  expect(await voiding.text()).toContain("partially_paid -> voided is not a permitted transition");
  expect(sql(`select status_code from public.invoices where id = '${invoiceId}'`)).toBe("partially_paid");
  // More than is still owed is the database's refusal, shown on the form; nothing is written.
  await pay.locator("#amount").fill("601");
  await pay.locator("#method").selectOption("cash");
  await pay.getByRole("button", { name: I.pay, exact: true }).click();
  await expect(pay.locator("[data-error]")).toBeVisible();
  expect(sql(`select count(*) from public.payment_allocations where invoice_id = '${invoiceId}'`)).toBe("1");
  await expectAccessible(page);

  // Printing hides the shell, the actions and the forms and keeps the figures.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("print")).toBeHidden();
  await expect(pay).toBeHidden();
  await expect(page.getByTestId("invoice-outstanding")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  // The list and the customer's balance: invoiced 1,500, paid 900, 600 still owed.
  await page.goto(`/en/app/invoices?status=partially_paid&q=${encodeURIComponent(name)}`);
  await expect(page.getByTestId("invoice-row").filter({ hasText: name })).toHaveCount(1);
  await page.goto(`/en/app/statements?q=${encodeURIComponent(name)}`);
  const balance = page.locator('[data-testid="customer-balance"][data-currency="EGP"]').filter({ hasText: name });
  await expect(balance).toHaveCount(1);
  await expect(balance.getByTestId("balance")).toContainText("600.00");
  await expectAccessible(page);

  // 600 owed against a limit of 500 is said where more would be sold, to people who read the figures, and never on paper.
  const limit = (amount: number) =>
    sql(`update public.customers set credit_limit_amount = ${amount}, credit_limit_currency_code = 'EGP' where id = '${customerId}' returning 1`);
  const warning = page.getByTestId("credit-warning");
  limit(500);
  await page.goto(`/en/app/bookings/${bookingId}`);
  await expect(warning).toContainText("600.00");
  await expect(warning).toContainText("500.00");
  await expectAccessible(page);
  await page.emulateMedia({ media: "print" });
  await expect(warning).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  limit(5000);
  await page.goto(`/en/app/bookings/${bookingId}`);
  await expect(page.getByRole("heading", { level: 1, name: reference })).toBeVisible();
  await expect(warning).toHaveCount(0);

  // A second draft, voided: the reason is required and kept.
  await page.goto(`/en/app/invoices/new?customer=${customerId}`);
  await page.locator("#totalAmount").fill("250");
  await page.getByRole("button", { name: I.create, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/invoices\/[0-9a-f-]{36}$/);
  const voided = page.url().split("/").pop()!;
  const voidForm = page.getByRole("form", { name: I.move.voided });
  await voidForm.locator("#voidReason").fill("Duplicate of the first invoice");
  await voidForm.getByRole("button", { name: I.move.voided, exact: true }).click();
  await expect(page.getByText(C.invoiceStatus.voided, { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Duplicate of the first invoice")).toBeVisible();
  expect(sql(`select status_code || ':' || void_reason from public.invoices where id = '${voided}'`)).toBe("voided:Duplicate of the first invoice");
  await expect(page.getByRole("form", { name: I.move.voided })).toHaveCount(0);

  // A refund request against the payment, approved and paid out.
  await page.goto(`/en/app/refunds/new?customer=${customerId}`);
  const refund = page.getByRole("form", { name: R.new });
  await refund.locator("#amount").fill("200");
  await refund.locator("#refundReason").selectOption("price_difference");
  await refund.locator("#bookingId").selectOption(bookingId);
  await refund.getByRole("button", { name: R.create, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/refunds\/[0-9a-f-]{36}$/);
  const refundId = page.url().split("/").pop()!;
  await expect(page.getByText(C.refundStatus.requested, { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: R.move.approved, exact: true }).click();
  await expect(page.getByText(C.refundStatus.approved, { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: R.move.completed, exact: true }).click();
  await expect(page.getByText(C.refundStatus.completed, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("form", { name: R.moves })).toHaveCount(0);
  expect(sql(`select refund_status_code || ':' || round(amount, 2) || ':' || currency_code from public.refunds where id = '${refundId}'`)).toBe("completed:200.00:EGP");
  await page.goto(`/en/app/refunds?q=${encodeURIComponent(name)}`);
  await expect(page.getByTestId("refund-row").filter({ hasText: name })).toHaveCount(1);

  // The customer's history names the refund's reason in the reader's language, never as its code.
  await page.goto(`/ar/app/customers/${customerId}`);
  const asked = page.locator('[data-testid="timeline-event"][data-event="refund_requested"]');
  await expect(asked.first()).toContainText(ar.Crm.refundReason.price_difference);
  await expect(asked.first()).not.toContainText("price_difference");

  // A supplier payment: the row carries the supplier, the method and the reference.
  await page.goto("/en/app/supplier-payments/new");
  const supplierForm = page.getByRole("form", { name: P.new });
  await expect(supplierForm.locator(`#supplierId option[value="${supplierId}"]`)).toHaveText(supplierName);
  await supplierForm.locator("#supplierId").selectOption(supplierId);
  await supplierForm.locator("#amount").fill("350");
  await supplierForm.locator("#method").selectOption("cash");
  const ref = unique("SP").replace(/\s+/g, "-");
  await supplierForm.locator("#reference").fill(ref);
  await supplierForm.getByRole("button", { name: P.create, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/supplier-payments$/);
  const paid = page.getByTestId("supplier-payment-row").filter({ hasText: ref });
  await expect(paid).toHaveCount(1);
  await expect(paid).toContainText(supplierName);
  await expect(paid).toContainText(C.paymentMethod.cash);
  await page.goto(`/en/app/statements?view=suppliers&q=${encodeURIComponent(supplierName)}`);
  await expect(page.getByRole("heading", { level: 1, name: S.title })).toBeVisible();
  await expect(page.getByTestId("supplier-balance").filter({ hasText: supplierName }).first()).toBeVisible();

  // The invoice reads right to left in Arabic.
  await page.goto(`/ar/app/invoices/${invoiceId}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: ar.Invoices.payments })).toBeVisible();
  await expectAccessible(page);
});

test("a seller holds no finance writes: each form refuses and the database agrees", async ({ page, request }) => {
  await as(page, "seller");
  for (const [path, title] of [
    ["/en/app/invoices/new", I.new],
    ["/en/app/refunds/new", R.new],
    ["/en/app/supplier-payments/new", P.new],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(C.write.error.denied)).toBeVisible();
    await expect(page.getByRole("form", { name: title })).toHaveCount(0);
  }
  const db = api(request, await tokenOf(page.context()));
  const supplier = sql(`select id from public.suppliers where tenant_id = 'fe2c0000-0000-0000-0000-000000000000' and not is_archived limit 1`);
  const refused = await db.rpc("record_supplier_payment", { p_supplier_id: supplier, p_amount: 10, p_currency_code: "EGP", p_payment_method_code: "cash" });
  expect(refused.status()).toBeGreaterThanOrEqual(400);
  await expectAccessible(page);
});
