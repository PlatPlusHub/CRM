import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, capture, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible } from "./support";

// V1 step 4: a wrong line of a draft quotation is corrected in place or taken off (correct_quotation_item). The database
// decides; the test checks what the seller sees, that the total follows, and that what the line said before is kept.
const Q = en.Quotations;
const field = (id: string, column: string) => sql(`select ${column} from public.quotations where id = '${id}'`);
const itemsOf = (id: string) => count(`select count(*) from public.quotation_items where quotation_id = '${id}'`);
const corrections = (id: string) => count(`select count(*) from public.events where entity_id = '${id}' and event_type_code = 'quotation_line_corrected'`);
const row = (page: Page, text: string) => page.getByTestId("quotation-item").filter({ hasText: text });
const correct = (page: Page, text: string) => row(page, text).getByRole("link", { name: /^Correct: / });
const form = (page: Page) => page.getByRole("form", { name: /^Correct: / });

/** A draft for a new customer: three nights at 1,250.50 and two visas at 900. */
async function draft(db: ReturnType<typeof api>) {
  const customer = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Nadia Fouad"), p_branch_id: SINAI.branch });
  expect(customer.status()).toBe(200);
  const made = await db.rpc("create_quotation", { p_customer_id: await customer.json(), p_currency_code: "EGP" });
  expect(made.status()).toBe(200);
  const id: string = await made.json();
  const lines = [
    { p_service_type_code: "hotel", p_quantity: 3, p_unit_price: 1250.5, p_description: "Three nights in Dahab" },
    { p_service_type_code: "visa", p_quantity: 2, p_unit_price: 900, p_description: "Two visas" },
  ];
  for (const line of lines) expect((await db.rpc("add_quotation_item", { p_quotation_id: id, ...line })).status()).toBe(200);
  return id;
}
const lineOf = (id: string, text: string) => sql(`select id from public.quotation_items where quotation_id = '${id}' and description = '${text}'`);

test("a seller corrects a line of a draft and takes another off; the total follows and the old line is kept", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await draft(db);
  expect(Number(field(id, "total_amount"))).toBe(5551.5);

  // The line opens filled in, in place of the form that adds one.
  await page.goto(`/en/app/quotations/${id}`);
  await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
  await correct(page, "Three nights in Dahab").click();
  await expect(form(page)).toBeVisible();
  await expect(page.getByRole("form", { name: Q.addItem })).toHaveCount(0);
  await expect(form(page).locator("#quantity")).toHaveValue("3");
  await expect(form(page).locator("#unitPrice")).toHaveValue("1250.5");
  await expect(form(page).locator("#description")).toHaveValue("Three nights in Dahab");
  await expectAccessible(page);

  // Corrected, its post sent twice: one change, one event with the line as it was, and the database's total.
  await form(page).locator("#quantity").fill("2");
  await form(page).locator("#unitPrice").fill("1000");
  await form(page).locator("#description").fill("Two nights in Dahab");
  const save = await capture(page, () => form(page).getByRole("button", { name: Q.correctSave }).click());
  for (let i = 0; i < 2; i++) expect((await save(page.request)).status()).toBeLessThan(400);
  expect(itemsOf(id)).toBe(2);
  expect(Number(field(id, "total_amount"))).toBe(3800);
  expect(corrections(id)).toBe(1);
  const was = `select (payload->'before'->>'quantity')::numeric::int || '|' || (payload->'before'->>'unit_price')::numeric(12,2) || '|' || (payload->'before'->>'description')`;
  expect(sql(`${was} from public.events where entity_id = '${id}' and event_type_code = 'quotation_line_corrected'`)).toBe("3|1250.50|Three nights in Dahab");

  // Taken off with one press, back on the quotation with the form that adds a line.
  await page.goto(`/en/app/quotations/${id}`);
  await correct(page, "Two visas").click();
  await form(page).getByRole("button", { name: Q.correctRemove }).click();
  await expect(row(page, "Two visas")).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/en/app/quotations/${id}$`));
  await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
  expect(itemsOf(id)).toBe(1);
  expect(Number(field(id, "total_amount"))).toBe(2000);
  expect(corrections(id)).toBe(2);

  // Leaving it as it is writes nothing; printing drops the links.
  await correct(page, "Two nights in Dahab").click();
  await form(page).getByRole("link", { name: Q.correctLeave }).click();
  await expect(form(page)).toHaveCount(0);
  expect(corrections(id)).toBe(2);
  await page.emulateMedia({ media: "print" });
  await expect(correct(page, "Two nights in Dahab")).toBeHidden();
  await expect(row(page, "Two nights in Dahab")).toBeVisible();
});

test("a sent quotation keeps its lines, also for a page left open; rejected and reopened, it is priced again", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await draft(db);
  const line = lineOf(id, "Two visas");

  // The page was open on the line when the quotation went out.
  await page.goto(`/en/app/quotations/${id}?line=${line}`);
  await expect(form(page)).toBeVisible();
  expect((await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "sent" })).status()).toBe(200);
  await form(page).locator("#unitPrice").fill("1");
  await form(page).getByRole("button", { name: Q.correctSave }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(Number(field(id, "total_amount"))).toBe(5551.5);

  // Sent, it offers no correction, from its own address or straight at the database.
  await page.goto(`/en/app/quotations/${id}?line=${line}`);
  await expect(page.getByText(Q.itemsDraftOnly)).toBeVisible();
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Correct: / })).toHaveCount(0);
  for (const quantity of [1, 0]) {
    const refused = await db.rpc("correct_quotation_item", { p_quotation_item_id: line, p_quantity: quantity, p_unit_price: 1 });
    expect(refused.status()).toBeGreaterThanOrEqual(400);
  }
  expect(itemsOf(id)).toBe(2);

  // The customer finds it dear: rejected, reopened, and the same line gets its new price.
  expect((await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "rejected", p_reason: "Too dear" })).status()).toBe(200);
  expect((await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "draft" })).status()).toBe(200);
  await page.goto(`/en/app/quotations/${id}`);
  await correct(page, "Two visas").click();
  await form(page).locator("#unitPrice").fill("750");
  await form(page).getByRole("button", { name: Q.correctSave }).click();
  await expect(form(page)).toHaveCount(0);
  await expect.poll(() => Number(field(id, "total_amount"))).toBe(5251.5);
  expect(corrections(id)).toBe(1);
});

test("another company corrects none of a company's lines, a wrong address opens the plain page, and Arabic reads well", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await draft(db);
  const line = lineOf(id, "Three nights in Dahab");

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  const foreign = api(request, await tokenOf(otherContext));
  await otherContext.close();
  for (const quantity of [1, 0]) {
    const refused = await foreign.rpc("correct_quotation_item", { p_quotation_item_id: line, p_quantity: quantity, p_unit_price: 1 });
    expect(refused.status()).toBeGreaterThanOrEqual(400);
  }
  expect(itemsOf(id)).toBe(2);
  expect(corrections(id)).toBe(0);
  expect(Number(field(id, "total_amount"))).toBe(5551.5);

  await page.goto(`/en/app/quotations/${id}?line=not-a-line`);
  await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
  await expect(form(page)).toHaveCount(0);

  await page.goto(`/ar/app/quotations/${id}?line=${line}`);
  await expect(page.getByRole("button", { name: ar.Quotations.correctSave })).toBeVisible();
  await expect(page.getByRole("button", { name: ar.Quotations.correctRemove })).toBeVisible();
  await expectAccessible(page);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(wide).toBeLessThanOrEqual(0);
});
