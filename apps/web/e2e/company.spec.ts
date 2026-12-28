import type { Browser, Locator, Page } from "@playwright/test";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail, WRITERS } from "../scripts/local-fixture.mjs";
import { expect, test } from "./fixtures";
import { as, loseAnswer, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

// F3: what the company's head sees and sets. The reporter is a Sinai CEO (high risk, so TOTP is enrolled once, in the
// first test, and the later tests carry the same session). A seller sells through the RPCs the app writes with; the
// tests run in order because each reads what the one before it recorded: sold, invoiced, paid, then cancelled.
test.describe.configure({ mode: "serial" });

type Cookies = Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>>;
type Db = ReturnType<typeof api>;

let session: Cookies = [];
const made = { customer: "", customerName: "", booking: "", reference: "", item: "", supplierName: "", invoice: "", receipt: "" };

/** A date `days` from today in Cairo, as the date fields and the database write it. */
const cairo = (days = 0) => new Date(Date.now() + 2 * 3600_000 + days * 86_400_000).toISOString().slice(0, 10);
const project = () => test.info().project.name;
const rowOf = (rows: Locator, text: string) => rows.filter({ hasText: text });
/** An amount as the English page writes it, whatever its fraction digits. */
const amount = (value: string) => new RegExp(value.replace(",", ",?") + "(\\.00)?(?!\\d)");

async function ok(sent: ReturnType<Db["rpc"]>) {
  const answer = await sent;
  expect(answer.status(), await answer.text()).toBe(200);
  return (await answer.json()) as string;
}

/** The page as the reporter, already past the two steps. */
async function enter(page: Page) {
  await page.context().addCookies(session);
  return api(page.request, await tokenOf(page.context()));
}

async function withStaff<T>(browser: Browser, who: "seller" | "manager", work: (db: Db, page: Page) => Promise<T>) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await as(page, who);
    return await work(api(page.request, await tokenOf(context)), page);
  } finally {
    await context.close();
  }
}

/** A CSV the page offers: the file, its name and that nothing keeps a copy. */
async function csv(page: Page, path: string) {
  const file = await page.request.get(path);
  expect(file.status(), path).toBe(200);
  expect(file.headers()["content-type"], path).toBe("text/csv; charset=utf-8");
  expect(file.headers()["content-disposition"], path).toMatch(/^attachment; filename="[A-Za-z0-9-]+\.csv"$/);
  expect(file.headers()["cache-control"], path).toContain("no-store");
  return file.text();
}

test("the workspace shows the company's setup, the day and the figures of every open module", async ({ page, browser }) => {
  test.setTimeout(180_000);
  // The supplier is a manager's (ASSIGN_SUPPLIER); the customer and the booking are the seller's, so the sale is theirs.
  made.supplierName = unique("Sinai Hotels");
  const supplier = await withStaff(browser, "manager", (db) => ok(db.rpc("create_supplier", { p_name: made.supplierName, p_supplier_type_code: "general_supplier" })));
  made.customerName = unique("Salma Adel");
  await withStaff(browser, "seller", async (db) => {
    made.customer = await ok(db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: made.customerName, p_branch_id: SINAI.branch }));
    await ok(db.rpc("add_customer_contact_method", { p_customer_id: made.customer, p_contact_method_type_code: "primary_phone", p_value: "+201001234567", p_is_primary: true }));
    made.booking = await ok(db.rpc("create_booking", { p_customer_id: made.customer, p_title: unique("Nuweiba camp"), p_branch_id: SINAI.branch, p_department_id: SINAI.sales }));
    await ok(db.rpc("create_booking_item", { p_booking_id: made.booking, p_service_type_code: "transport", p_currency_code: "EGP", p_cost_amount: 200, p_selling_amount: 500 }));
  });
  made.reference = sql(`select booking_reference from public.bookings where id = '${made.booking}'`);

  await signIn(page, "en", accountEmail(project(), "reporter"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
  session = await page.context().cookies();
  const db = api(page.request, await tokenOf(page.context()));
  made.item = await ok(
    db.rpc("create_booking_item", {
      p_booking_id: made.booking,
      p_service_type_code: "hotel",
      p_currency_code: "EGP",
      p_cost_amount: 1000,
      p_selling_amount: 2500,
      p_supplier_id: supplier,
    }),
  );

  await page.reload();
  const modules = page.getByTestId("modules");
  await expect(modules).toBeVisible();
  for (const figure of ["overdue", "approvals", "staff", "branches", "segments"]) {
    await expect(modules.locator(`[data-figure="${figure}"]`), figure).toBeVisible();
  }
  // The day belongs to the company, not to this test: past the six entries it shows, the card names the count instead.
  const today = page.getByTestId("today");
  const agenda = today.getByRole("link", { name: new RegExp(`^(${en.Today.open}|${en.Today.all.replace("{count}", "[\\d,]+")})$`) });
  await expect(agenda).toBeVisible();
  const due = Number((await agenda.innerText()).replace(/\D/g, ""));
  const shown = await today.getByRole("listitem").count();
  if (due) expect({ pastSix: due > 6, shown }).toEqual({ pastSix: true, shown: 6 });
  else expect(shown).toBeLessThanOrEqual(6);
  await agenda.click();
  await expect(page).toHaveURL(/\/en\/app\/agenda$/);
  // The app installs from the browser: its manifest and icons are named in the head and are served.
  const manifest = await page.locator('link[rel="manifest"]').getAttribute("href");
  const facts = await (await page.request.get(manifest!)).json();
  expect(facts.display).toBe("standalone");
  for (const src of [...facts.icons.map((icon: { src: string }) => icon.src), await page.locator('link[rel="apple-touch-icon"]').first().getAttribute("href")]) {
    expect((await page.request.get(src)).headers()["content-type"], src).toContain("image/png");
  }
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute("href", /^\/icon\.svg/);
});

test("a booking's price becomes instalments, a payment a printed receipt, and WhatsApp opens with the text written", async ({ page }) => {
  test.setTimeout(120_000);
  const db = await enter(page);
  const P = en.Bookings.payments;
  await page.goto(`/en/app/bookings/${made.booking}`);
  const plan = await unfold(page, P.plan.replace("{currency}", "EGP"));
  const rows = plan.getByTestId("instalment");
  await expect(rows).toHaveCount(2);
  const issue = plan.getByRole("button", { name: P.create });
  await expect(issue).toBeEnabled();
  // Too little, too much and a repeated day are each refused before anything is sent.
  await rows.nth(0).locator('[name="instalment"]').fill("1000");
  await expect(plan.getByTestId("plan-left")).toHaveText(new RegExp(amount("500").source + ".*"));
  await expect(issue).toBeDisabled();
  await rows.nth(0).locator('[name="instalment"]').fill("1500");
  const second = await rows.nth(1).locator('[name="dueDate"]').inputValue();
  await rows.nth(0).locator('[name="dueDate"]').fill(second);
  await expect(plan.getByTestId("plan-left")).toHaveText(P.sameDay);
  await expect(issue).toBeDisabled();
  await plan.getByRole("button", { name: P.addRow }).click();
  await expect(rows).toHaveCount(3);
  await plan.getByRole("button", { name: P.removeRow.replace("{number}", "3") }).click();
  await plan.locator("#plan-EGP-count").fill("3");
  await plan.locator("#plan-EGP-first").fill(cairo(1));
  await plan.getByRole("button", { name: P.split }).click();
  await expect(rows).toHaveCount(3);
  await issue.click();
  const schedule = page.getByTestId("schedule-row");
  await expect(schedule).toHaveCount(3);
  await expect(page.getByRole("form", { name: P.plan.replace("{currency}", "EGP") })).toHaveCount(0);
  expect(sql(`select count(*) || '|' || sum(total_amount)::numeric(12,2) || '|' || min(due_date) from public.invoices where booking_id = '${made.booking}' and status_code = 'issued'`)).toBe(
    `3|3000.00|${cairo(1)}`,
  );

  made.invoice = sql(`select id from public.invoices where booking_id = '${made.booking}' order by due_date limit 1`);
  const payment = await ok(db.rpc("record_payment", { p_invoice_id: made.invoice, p_amount: 1000, p_payment_method_code: "cash", p_paid_at: new Date().toISOString() }));
  made.receipt = await ok(db.rpc("issue_receipt", { p_payment_id: payment }));
  await page.goto(`/en/app/receipts/${made.receipt}`);
  await expect(page.getByTestId("receipt-amount")).toHaveText(amount("1,000"));
  await expect(page.getByTestId("letterhead")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("letterhead")).toBeVisible();
  // A printed document names itself in both languages, whichever one the staff member works in.
  await expect(page.getByTestId("letterhead")).toContainText(en.Letterhead.kind.receipt);
  await expect(page.getByTestId("letterhead")).toContainText(ar.Letterhead.kind.receipt);
  await expect(page.getByTestId("total-in-words")).toContainText(/one thousand/i);
  await page.emulateMedia({ media: "screen" });

  await page.goto(`/en/app/customers/${made.customer}`);
  await page.getByTestId("whatsapp").click();
  const links = page.getByRole("menuitem");
  await expect(links.first()).toBeVisible();
  for (const link of await links.all()) {
    expect(await link.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/201001234567\?text=.+/);
    expect(await link.getAttribute("target")).toBe("_blank");
  }
});

test("sales, margins, cash and lead sources read the sale and each gives its file", async ({ page }) => {
  test.setTimeout(120_000);
  await enter(page);
  const month = `from=${cairo().slice(0, 8)}01&to=${cairo()}`;
  await page.goto("/en/app/team-sales");
  await expect(page.getByRole("row").filter({ hasText: WRITERS.seller.name }).first()).toBeVisible();
  expect(await csv(page, "/en/app/team-sales/export")).toContain(WRITERS.seller.name);
  // A period that ends before it starts is refused, and says so.
  await page.goto(`/en/app/team-sales?from=${cairo()}&to=${cairo(-5)}`);
  await expect(page.getByTestId("period-refused")).toBeVisible();
  const period = page.getByRole("form", { name: en.MySales.custom });
  await period.locator("#from").fill(cairo(-3));
  await period.locator("#to").fill(cairo());
  await period.getByRole("button", { name: en.MySales.show }).click();
  await expect(page).toHaveURL(new RegExp(`from=${cairo(-3)}`));
  await expect(page.getByTestId("period-refused")).toHaveCount(0);

  await page.goto("/en/app/margins");
  const groups = page.getByTestId("margin-row");
  await expect(rowOf(groups, made.reference)).toContainText(amount("3,000"));
  await page.getByRole("link", { name: en.Margins.group.supplier, exact: true }).click();
  await expect(rowOf(groups, made.supplierName)).toContainText(amount("1,500"));
  await page.getByRole("link", { name: en.Margins.group.seller, exact: true }).click();
  await expect(rowOf(groups, WRITERS.seller.name).first()).toBeVisible();
  await page.getByRole("link", { name: en.Margins.group.month, exact: true }).click();
  await expect(groups.first()).toBeVisible();
  expect(await csv(page, `/en/app/margins/export?by=supplier&${month}`)).toContain(made.supplierName);

  await page.goto("/en/app/cash");
  await expect(rowOf(page.getByTestId("cash-row"), "EGP").first()).toBeVisible();
  const today = await page.getByTestId("cash-day").textContent();
  await page.getByRole("link", { name: en.Cash.prev, exact: true }).click();
  await expect(page.getByTestId("cash-day")).not.toHaveText(today!);
  const choose = page.getByRole("form", { name: en.Cash.choose });
  await choose.locator("#date").fill(cairo());
  await choose.getByRole("button", { name: en.Cash.show }).click();
  await expect(page.getByTestId("cash-day")).toHaveText(today!);
  await page.goto("/en/app/cash?date=2026-02-31");
  await expect(page.getByTestId("day-refused")).toBeVisible();
  expect(await csv(page, `/en/app/cash/export?date=${cairo()}`)).toContain("EGP");

  await page.goto("/en/app/conversion");
  await expect(page.getByTestId("conversion-leads")).toBeVisible();
  await csv(page, "/en/app/conversion/export");
  await csv(page, "/en/app/my-sales/export");

  // Every list, each with the key it needs, and the record made above in the lists that hold it.
  for (const list of ["customers", "leads", "bookings", "quotations", "invoices", "refunds", "supplier-payments"]) {
    const text = await csv(page, `/en/app/export/${list}`);
    if (list === "customers" || list === "invoices") expect(text, list).toContain(made.customerName);
    if (list === "bookings") expect(text, list).toContain(made.reference);
  }
  expect((await page.request.get("/en/app/export/salaries")).status()).toBe(404);
  await page.goto(`/en/app/statements/customer/${made.customer}?currency=EGP`);
  await expect(page.getByTestId("statement-line").first()).toBeVisible();
  await csv(page, `/en/app/statements/customer/${made.customer}/export?currency=EGP`);

  // Unpaid past its day is overdue, on the list and in its filter, though no job ever writes that status.
  sql(`update public.invoices set invoice_date = '${cairo(-9)}', due_date = '${cairo(-2)}' where id = (select id from public.invoices where booking_id = '${made.booking}' and status_code = 'issued' order by due_date limit 1)`);
  await page.goto("/en/app/invoices?status=overdue");
  await expect(page.getByRole("main")).toContainText(made.customerName);
});

test("a manager sets an employee's target, the employee sees only their own, and it can be removed", async ({ page, browser }) => {
  await enter(page);
  const T = en.Targets;
  // Each project works in a month of its own: both share the company and its employees.
  const year = Number(cairo().slice(0, 4)) + 1;
  const month = project() === "desktop" ? `${year}-03` : `${year}-04`;
  await page.goto(`/en/app/targets?month=${month}`);
  const form = page.getByRole("form", { name: T.set });
  await form.locator("#userId").selectOption(userId("seller"));
  await form.locator("#amount").fill("50000");
  await form.getByRole("button", { name: T.save }).click();
  const row = rowOf(page.getByTestId("target-row"), WRITERS.seller.name);
  await expect(row.getByTestId("target-target")).toHaveText(amount("50,000"));
  await form.locator("#userId").selectOption(userId("seller"));
  await form.locator("#amount").fill("60000");
  await form.getByRole("button", { name: T.save }).click();
  await expect(row.getByTestId("target-target")).toHaveText(amount("60,000"));
  await expect(row).toHaveCount(1);
  await withStaff(browser, "seller", async (_db, seller) => {
    await seller.goto(`/en/app/targets?month=${month}`);
    await expect(seller.getByTestId("target-row")).toHaveCount(1);
    await expect(seller.getByRole("form", { name: T.set })).toHaveCount(0);
    await expect(seller.getByRole("button", { name: T.removeOf.replace("{name}", WRITERS.seller.name) })).toHaveCount(0);
  });
  await row.getByRole("button", { name: T.removeOf.replace("{name}", WRITERS.seller.name) }).click();
  await expect(row).toHaveCount(0);
});

test("a customer group finds who fits, refuses a taken name, gives its file and leaves the list", async ({ page }) => {
  await enter(page);
  const S = en.Segments;
  const name = unique("Paying guests");
  const create = async () => {
    await page.goto("/en/app/segments");
    const form = page.getByRole("form", { name: S.new });
    if (!(await form.isVisible())) await unfold(page, S.new);
    await form.locator("#segmentName").fill(name);
    await form.locator("#minSpend").fill("1000");
    await form.getByRole("button", { name: S.create }).click();
  };
  await create();
  await expect(page).toHaveURL(/\/en\/app\/segments\/[0-9a-f-]{36}$/);
  const path = new URL(page.url()).pathname;
  await expect(rowOf(page.getByTestId("segment-customer"), made.customerName)).toHaveCount(1);
  expect(await csv(page, `${path}/export`)).toContain(made.customerName);
  await create();
  await expect(page.getByText(S.nameTaken)).toBeVisible();
  await page.goto(path);
  const edit = page.getByRole("form", { name: S.edit });
  if (!(await edit.isVisible())) await unfold(page, S.edit);
  await edit.locator("#minSpend").fill("999999999");
  // Every tick stays when the answer is lost, so sending it again saves the same group.
  const months = edit.locator('input[name="month"]');
  for (const month of [0, 4]) await months.nth(month).check();
  const save = () => edit.getByRole("button", { name: S.save, exact: true }).click();
  await loseAnswer(page, save);
  await expect(edit.getByText(en.Crm.write.error.unsure)).toBeVisible();
  for (const month of [0, 4]) await expect(months.nth(month)).toBeChecked();
  await expect(months.nth(1)).not.toBeChecked();
  await save();
  await expect(page.getByTestId("segment-customer")).toHaveCount(0);
  await (await unfold(page, S.archive)).getByRole("button", { name: S.archive }).click();
  await expect(page).toHaveURL(/\/en\/app\/segments$/);
  await expect(rowOf(page.getByTestId("segment-row"), name)).toHaveCount(0);
});

test("the company's settings, reminders and price caps are kept, and a cap binds the quotation", async ({ page }) => {
  test.setTimeout(120_000);
  const db = await enter(page);
  const S = en.Settings;
  // The logo is one of the company's own pictures, uploaded as any document is.
  const picture = unique("Company logo");
  await page.goto("/en/app/documents");
  await page.getByRole("link", { name: en.Documents.new }).click();
  const upload = page.getByRole("form", { name: en.Documents.new });
  await upload.locator("#targetId").selectOption((await upload.locator("#targetId option:not([disabled])").first().getAttribute("value"))!);
  await upload.locator("#file").setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: await (await page.request.get("/icons/icon-192.png")).body(),
  });
  await upload.locator("#documentType").selectOption("other");
  await upload.locator("#title").fill(picture);
  await upload.getByRole("button", { name: en.Documents.upload }).click();
  // The list opens once the picture itself has reached storage.
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  expect(sql(`select count(*) from public.documents where title = '${picture}'`)).toBe("1");
  await page.goto("/en/app/settings");
  // Both projects write the same company, so they write the same licence.
  const company = page.getByRole("form", { name: S.companySettings });
  // Each setting the database keeps for a company has its control here; one added without a control fails.
  const controls = {
    expiry_lead_days: "#expiryDays",
    licence_number: "#licenceNumber",
    logo_path: "#logo",
    minimum_markup_percent: "#markup",
    payment_lead_days: "#paymentDays",
    quotation_lead_days: "#quotationDays",
  };
  expect(
    sql(
      `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'tenant_settings'
        and column_name not in ('id', 'tenant_id', 'created_by', 'created_at', 'updated_by', 'updated_at') order by column_name collate "C"`,
    ).split(/\r?\n/),
  ).toEqual(Object.keys(controls));
  for (const control of Object.values(controls)) await expect(page.locator(control)).toBeEditable();
  await company.locator("#logo").selectOption({ label: picture });
  await company.locator("#licenceNumber").fill("TA-2041");
  await company.getByRole("button", { name: S.save }).click();
  await expect(company.getByTestId("settings-saved")).toHaveText(S.saved);
  await expect(company.locator("#licenceNumber")).toHaveValue("TA-2041");
  await expect(company.locator("#logo").locator("option:checked")).toHaveText(picture);
  const cap = page.getByRole("form", { name: S.capAdd });
  await cap.locator("#cap-source").fill("Half typed");
  const reminders = page.getByRole("form", { name: S.reminders });
  const kind = reminders.getByLabel(S.reminder.ticketing_deadline);
  // On first, whatever an earlier run left, so switching it off is a real change.
  await kind.check();
  await reminders.getByRole("button").click();
  await expect(reminders.getByTestId("settings-saved")).toHaveText(S.saved);
  await kind.uncheck();
  // The first answer is lost: the choice stays as it was made, and sending it again settles it.
  await loseAnswer(page, () => reminders.getByRole("button").click());
  await expect(reminders.getByText(en.Crm.write.error.unsure)).toBeVisible();
  await expect(kind).not.toBeChecked();
  await reminders.getByRole("button").click();
  await expect(reminders.getByTestId("settings-saved")).toHaveText(S.saved);
  await expect(kind).not.toBeChecked();
  // Saving one form leaves what is typed in another as it is.
  await expect(cap.locator("#cap-source")).toHaveValue("Half typed");
  await page.goto("/en/app/settings");
  await expect(kind).not.toBeChecked();
  // Who the company is: one project writes it, gives back what it found, and the change is in the company's log.
  const details = page.getByRole("form", { name: S.companyDetails });
  await expect(details.locator("#companyName")).toHaveValue(/\S/);
  if (project() === "desktop") {
    const tenant = `(select tenant_id from public.branches where id = '${SINAI.branch}')`;
    const kept = () => sql(`select concat_ws('|', name, legal_name, primary_phone, primary_email) from public.tenants where id = ${tenant}`);
    const logged = () => Number(sql(`select count(*) from public.events where entity_id = ${tenant} and event_type_code = 'company_details_changed'`));
    const fields = ["#companyName", "#legalName", "#companyPhone", "#companyEmail"];
    const before = await Promise.all(fields.map((field) => details.locator(field).inputValue()));
    const events = logged();
    const legal = unique("Legal name");
    for (const [i, typed] of [legal, "+20 69 360 0101", "Office@Sinai.example"].entries()) await details.locator(fields[i + 1]).fill(typed);
    await details.getByRole("button", { name: S.save }).click();
    await expect(details.getByTestId("settings-saved")).toHaveText(S.saved);
    expect(kept()).toBe([before[0], legal, "+20693600101", "office@sinai.example"].join("|"));
    expect(logged()).toBeGreaterThan(events);
    // The company's log tells which detail changed, on the page and in its file.
    const log = await page.context().newPage();
    await log.goto("/en/app/admin/activity?event=company_details_changed");
    const latest = log.getByTestId("activity-entry").first();
    await expect(latest.getByTestId("activity-field").filter({ hasText: en.Activity.field.legal_name })).toHaveText(
      `${en.Activity.field.legal_name}: ${before[1] || en.Activity.notSet} → ${legal}`,
    );
    const written = await log.request.get((await log.getByTestId("export-csv").getAttribute("href"))!);
    expect((await written.text()).split(/\r?\n/)[1]).toContain(`${en.Activity.field.legal_name}: ${legal}`);
    await log.goto("/ar/app/admin/activity?event=company_details_changed");
    await expect(log.getByTestId("activity-field").first().locator("bdi")).toHaveCount(2);
    await log.close();
    await details.locator("#companyPhone").fill("12");
    await details.getByRole("button", { name: S.save }).click();
    await expect(details.getByRole("alert")).toBeVisible();
    for (const [i, value] of before.entries()) await details.locator(fields[i]).fill(value);
    await details.getByRole("button", { name: S.save }).click();
    await expect.poll(kept).toBe(before.filter((value, i) => i === 0 || value).join("|"));
  }
  // The rule binds every price of the company, so one project writes it, at the value no other test's price is under.
  if (project() === "desktop") {
    const kept = () => sql(`select coalesce(minimum_markup_percent::text, 'none') from public.branches b left join public.tenant_settings s using (tenant_id) where b.id = '${SINAI.branch}'`);
    const markup = page.getByRole("form", { name: S.markup });
    for (const [typed, stored] of [["0", "0.00"], ["", "none"]] as const) {
      await markup.locator("#markup").fill(typed);
      await markup.getByRole("button", { name: S.save }).click();
      await expect.poll(kept).toBe(stored);
      await expect(markup.getByTestId("settings-saved")).toHaveText(S.saved);
      await expect(markup.locator("#markup")).toHaveValue(typed);
    }
  }

  // A cap per project's own category, so neither project's quotation meets the other's cap.
  const category = project() === "desktop" ? "premium" : "economy";
  const season = unique("Season");
  // A run that stopped half way leaves its cap in force; this project's own category starts without one.
  sql(`update public.pilgrimage_price_caps set is_active = false where program_category_code = '${category}' and season_label like 'Season ${project()} %'`);
  await cap.locator("#cap-service").selectOption("umrah");
  await cap.locator("#cap-category").selectOption(category);
  await cap.locator("#cap-season").fill(season);
  await cap.locator("#cap-amount").fill("30000");
  await cap.locator("#cap-from").fill(cairo());
  await cap.locator("#cap-to").fill(cairo(-1));
  await cap.locator("#cap-source").fill("Ministry circular 7");
  await cap.getByRole("button").click();
  await expect(writeError(page)).toBeVisible();
  // A refused form keeps every value, the chosen options too.
  await expect(cap.locator("#cap-service")).toHaveValue("umrah");
  await expect(cap.locator("#cap-category")).toHaveValue(category);
  await cap.locator("#cap-to").fill(cairo(60));
  await cap.getByRole("button").click();
  const caps = page.getByTestId("price-caps").getByRole("listitem").filter({ hasText: season });
  await expect(caps).toHaveCount(1);
  await expect(cap.getByTestId("settings-saved")).toHaveText(S.saved);
  await expect(cap.locator("#cap-season")).toHaveValue("");
  await expect(cap.locator("#cap-category")).toHaveValue("");

  const quotation = await ok(db.rpc("create_quotation", { p_customer_id: made.customer, p_currency_code: "EGP", p_valid_until: `${cairo(5)}T21:59:59Z` }));
  // The customer still owes on this booking's invoices: over the limit, whoever quotes and may read the figures is told.
  const limit = (value: string) => sql(`update public.customers set credit_limit_amount = ${value}, credit_limit_currency_code = ${value === "null" ? value : "'EGP'"} where id = '${made.customer}' returning 1`);
  const warning = page.getByTestId("credit-warning");
  limit("1234");
  await page.goto(`/en/app/quotations/new?customer=${made.customer}`);
  await expect(warning).toContainText(amount("1,234"));
  await page.goto(`/en/app/quotations/${quotation}`);
  await expect(warning).toContainText(amount("1,234"));
  await page.emulateMedia({ media: "print" });
  await expect(warning).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  limit("null");
  await page.reload();
  const line = page.getByRole("form", { name: en.Quotations.addItem });
  await expect(line).toBeVisible();
  await expect(warning).toHaveCount(0);
  await expect(line.locator("#category")).toHaveCount(0);
  await line.locator("#serviceType").selectOption("umrah");
  await line.locator("#category").selectOption(category);
  await line.locator("#quantity").fill("1");
  await line.locator("#unitPrice").fill("30001");
  await expect(page.getByTestId("cap-hint")).toContainText(amount("30,000"));
  const add = line.getByRole("button", { name: en.Quotations.addItem, exact: true });
  await add.click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.priceCap);
  await expect(page.getByTestId("quotation-item")).toHaveCount(0);
  await line.locator("#unitPrice").fill("30000");
  await add.click();
  await expect(page.getByTestId("quotation-item")).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("letterhead")).toContainText("TA-2041");
  await expect(page.getByTestId("letterhead").locator("img")).toBeVisible();
  await expect(page.getByTestId("total-in-words")).toContainText(/thirty thousand/i);
  await page.emulateMedia({ media: "screen" });

  // A sent quotation is extended, with its prices as they were.
  await page.getByRole("form", { name: en.Quotations.moves }).getByRole("button", { name: en.Quotations.move.sent }).click();
  const renew = page.getByRole("form", { name: en.Quotations.renew });
  await renew.locator("#validUntil").fill(cairo(30));
  await renew.getByRole("button").click();
  await expect.poll(() => sql(`select (valid_until at time zone 'Africa/Cairo')::date from public.quotations where id = '${quotation}'`)).toBe(cairo(30));

  await page.goto("/en/app/settings");
  await caps.getByRole("button").click();
  await expect(caps).toHaveCount(0);
  await expect(page.getByTestId("settings-saved").filter({ hasText: S.saved })).toHaveCount(1);
});

test("a cancelled service records both refunds and what the company keeps", async ({ page }) => {
  await enter(page);
  const S = en.Bookings.settlement;
  await page.goto(`/en/app/bookings/${made.booking}`);
  const id = (name: string) => `[id="${made.item}-settle-${name}"]`;
  // The form's own fold is the innermost one; the service's card may fold around it.
  await page.locator("details").filter({ has: page.locator(id("customer")) }).last().locator("summary").click();
  const form = page.getByRole("form", { name: S.cancel }).filter({ has: page.locator(id("customer")) });
  await form.locator(id("customer")).fill("2000");
  await form.locator(id("supplier")).fill("600");
  await expect(form.getByTestId("agency-keeps")).toHaveText(new RegExp(amount("100").source));
  await form.locator(id("reason-code")).selectOption("customer_cancelled");
  await form.getByRole("button", { name: S.cancel }).click();
  const row = page.getByTestId("settlement-row");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(amount("2,000"));
  expect(sql(`select string_agg(payment_direction_code || ':' || amount::numeric(12,2) || ':' || refund_status_code, ',' order by amount desc) from public.refunds where booking_item_id = '${made.item}'`)).toMatch(
    /^\w+:2000\.00:requested,\w+:600\.00:requested$/,
  );
});

test("a seller holds none of the company's figures, files or settings", async ({ page }) => {
  await as(page, "seller");
  for (const [path, text] of [
    ["team-sales", en.TeamSales.noKey],
    ["cash", en.Cash.noKey],
    ["margins", en.Margins.noKey],
    ["conversion", en.Conversion.noKey],
    ["segments", en.Segments.noKey],
  ]) {
    await page.goto(`/en/app/${path}`);
    await expect(page.getByRole("main").getByText(text), path).toBeVisible();
    if (path !== "segments") expect((await page.request.get(`/en/app/${path}/export`)).status(), path).toBe(403);
  }
  // What they may read they may also take with them, and no more: every invoice in the file is one their own sign-in can read.
  await csv(page, "/en/app/export/leads");
  const taken = (await csv(page, "/en/app/export/invoices")).trimEnd().split(/\r?\n/).slice(1).map((line) => line.split(",")[0].replaceAll('"', ""));
  const readable = await api(page.request, await tokenOf(page.context())).get("invoices?select=invoice_number");
  expect(readable.status()).toBe(200);
  const theirs = ((await readable.json()) as { invoice_number: string | null }[]).map((row) => row.invoice_number ?? "");
  expect(taken.length).toBeGreaterThan(0);
  expect(theirs).toEqual(expect.arrayContaining(taken));
  await page.goto("/en/app/settings");
  await expect(page.getByRole("form", { name: en.Settings.reminders })).toBeVisible();
  await expect(page.getByRole("form", { name: en.Settings.ownPhone })).toBeVisible();
  await expect(page.getByRole("form", { name: en.Settings.companyDetails })).toHaveCount(0);
  await expect(page.getByRole("form", { name: en.Settings.companySettings })).toHaveCount(0);
  await expect(page.getByRole("form", { name: en.Settings.capAdd })).toHaveCount(0);
  await expect(page.getByRole("form", { name: en.Settings.markup })).toHaveCount(0);
  // Their own access, read by themselves: the count and the reasons, and nothing to change.
  const access = page.getByTestId("settings-access");
  await access.locator("summary").click();
  await expect(access.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
  await expect(access.locator('[data-permission="MANAGE_TENANT_SETTINGS"]')).toHaveAttribute("data-effective", "false");
  await expect(access.locator("summary")).toHaveText(
    en.Settings.accessCount.replace("{usable}", String(await access.locator('[data-effective="true"]').count())).replace("{all}", String(await access.locator("[data-permission]").count())),
  );
  await expect(access.locator("input")).toHaveCount(0);
  await page.goto(`/en/app/bookings/${made.booking}`);
  await expect(page.getByRole("heading", { level: 1, name: made.reference })).toBeVisible();
  await expect(page.locator(`form[aria-label="${en.Bookings.settlement.cancel}"], form[aria-label^="Create an instalment plan"]`)).toHaveCount(0);
});

test("every page of the company's head reads in both languages, on this width, without a barrier", async ({ page }) => {
  test.setTimeout(300_000);
  await enter(page);
  for (const locale of ["ar", "en"]) {
    for (const path of ["", "/agenda", "/team-sales", "/margins", "/cash", "/conversion", "/targets", "/segments", "/settings", "/invoices", `/bookings/${made.booking}`, `/receipts/${made.receipt}`]) {
      await page.goto(`/${locale}/app${path}`);
      await expect(page.locator("html"), path).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("main h1").first(), path).toBeVisible();
      await expectAccessible(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${locale}${path}`).toBeLessThanOrEqual(0);
      await page.screenshot({ path: test.info().outputPath(`${locale}${path.split("/")[1] ? `-${path.split("/")[1]}` : "-home"}.png`), fullPage: true });
    }
  }
});
