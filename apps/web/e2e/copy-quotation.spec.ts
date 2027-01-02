import { expect, test } from "./fixtures";
import en from "../messages/en.json";
import { as, capture, count, SINAI, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// Copying a quotation (copy_quotation): chosen lines of an earlier one become one new draft, all of them or nothing. Every
// rule is the database's; these tests check what the screen offers, sends and says.
const Q = en.Quotations;
const PRICE = Q.unitPrice.replace("{currency}", "EGP");
const quotationsOf = (customer: string) => count(`select count(*) from public.quotations where customer_id = '${customer}'`);
const field = (id: string, column: string) => sql(`select ${column} from public.quotations where id = '${id}'`);
const lines = (id: string) =>
  sql(`select string_agg(service_type_code || '|' || quantity::float8 || '|' || unit_price::float8 || '|' || coalesce(description, ''), ';' order by created_at, id) from public.quotation_items where quotation_id = '${id}'`);

async function customer(db: ReturnType<typeof api>, name: string, branch: string = SINAI.branch) {
  const made = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: branch });
  expect(made.status(), await made.text()).toBe(200);
  return (await made.json()) as string;
}

/** A draft of these lines for a customer, made as the caller. */
async function quotation(db: ReturnType<typeof api>, customerId: string, currency: string, items: [string, number, number, string][]) {
  const made = await db.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: currency });
  expect(made.status(), await made.text()).toBe(200);
  const id: string = await made.json();
  for (const [service, quantity, price, text] of items) {
    const added = await db.rpc("add_quotation_item", { p_quotation_id: id, p_service_type_code: service, p_quantity: quantity, p_unit_price: price, p_description: text });
    expect(added.status(), await added.text()).toBe(200);
  }
  return id;
}

test("a seller copies a quotation for another customer, choosing and pricing each line", async ({ page, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const fullName = unique("Tarek Zaki");
  const [first, second] = [await customer(db, unique("Salma Adel")), await customer(db, fullName)];
  const id = await quotation(db, first, "EGP", [
    ["hotel", 3, 1000, "Dahab hotel"],
    ["flight_ticket", 2, 500, "Return flights"],
    ["transport", 1, 200, "Airport car"],
  ]);
  const source = `${lines(id)} ${field(id, "total_amount")} ${field(id, "updated_at")}`;

  // Copy keeps the customer and offers every line; "Another customer" keeps the lines through the search and the pick.
  await page.goto(`/en/app/quotations/${id}`);
  await page.getByRole("link", { name: Q.copy, exact: true }).click();
  await expect(page.getByText(Q.copyFrom.replace("{number}", field(id, "quotation_number")))).toBeVisible();
  const copied = page.getByTestId("copied-line");
  await expect(copied).toHaveCount(3);
  await page.getByRole("link", { name: Q.copyOther }).click();
  await page.getByRole("searchbox", { name: Q.pick }).fill(fullName);
  await page.getByRole("search", { name: Q.pick }).getByRole("button", { name: en.Crm.searchSubmit }).click();
  await page.getByTestId("quote-customer").filter({ hasText: fullName }).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`from=${id}`));
  const form = page.getByRole("form", { name: Q.new });
  await expect(form.getByText(fullName)).toBeVisible();
  await expect(copied).toHaveCount(3);
  await expectAccessible(page);

  // One line left out, one price changed; the post sent twice: one draft, the two lines in order and their total.
  await copied.nth(1).getByRole("checkbox", { name: Q.copyUse }).uncheck();
  await expect(copied.nth(1).getByLabel(PRICE)).toBeDisabled();
  await copied.nth(0).getByLabel(PRICE).fill("1100.50");
  const create = await capture(page, () => form.getByRole("button", { name: Q.create }).click());
  // The dearer option, prepared in another form before this one is sent.
  await page.goto(page.url());
  await copied.nth(0).getByLabel(PRICE).fill("1900");
  const dearer = await capture(page, () => form.getByRole("button", { name: Q.create }).click());
  expect(quotationsOf(second)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(quotationsOf(second)).toBe(1);
  const copy = sql(`select id from public.quotations where customer_id = '${second}'`);
  expect(lines(copy)).toBe("hotel|3|1100.5|Dahab hotel;transport|1|200|Airport car");
  expect(`${field(copy, "quotation_status_code")} ${Number(field(copy, "total_amount"))}`).toBe("draft 3501.5");
  for (let i = 0; i < 2; i++) expect((await dearer(page.request)).status()).toBeLessThan(400);
  expect.soft(sql(`select string_agg(trim_scale(total_amount)::text, ' ' order by total_amount) from public.quotations where customer_id = '${second}'`)).toBe("3501.5 6900");
  expect(`${lines(id)} ${field(id, "total_amount")} ${field(id, "updated_at")}`).toBe(source);

  // The new draft shows its lines in that order.
  await page.goto(`/en/app/quotations/${copy}`);
  await expect(page.getByTestId("quotation-item")).toHaveCount(2);
  await expect(page.getByTestId("quotation-item").first()).toContainText("Dahab hotel");

  // Arabic, at this width.
  await page.goto(`/ar/app/quotations/new?from=${id}&customer=${first}`);
  await expect(copied).toHaveCount(3);
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("a copy with one refused line, or with no line, makes no quotation and keeps what was typed", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const buyer = await customer(db, unique("Mona Hafez"));
  const id = await quotation(db, buyer, "EGP", [["hotel", 1, 1000, "Dahab hotel"], ["visa", 1, 900, "Tourist visa"], ["transport", 1, 200, "Airport car"]]);
  await page.goto(`/en/app/quotations/new?from=${id}&customer=${buyer}`);
  const form = page.getByRole("form", { name: Q.new });
  const copied = page.getByTestId("copied-line");
  const send = () => form.getByRole("button", { name: Q.create }).click();

  // The database cannot hold this line's total: the two good lines are not kept either.
  await copied.nth(2).getByRole("checkbox", { name: Q.copyUse }).uncheck();
  await copied.nth(1).getByLabel(Q.quantity).fill("10000");
  await copied.nth(1).getByLabel(PRICE).fill("999999999999");
  await send();
  await expect(form.locator("[data-error]")).toBeVisible();
  expect(quotationsOf(buyer)).toBe(1);
  await expect(copied.nth(1).getByLabel(PRICE)).toHaveValue("999999999999");
  await expect(copied.nth(2).getByRole("checkbox", { name: Q.copyUse })).not.toBeChecked();

  // Nothing ticked: nothing to copy.
  for (const line of [0, 1]) await copied.nth(line).getByRole("checkbox", { name: Q.copyUse }).uncheck();
  await send();
  await expect(form.locator('[data-error="invalid"]')).toBeVisible();
  expect(quotationsOf(buyer)).toBe(1);

  // Corrected, the same form makes the copy.
  await copied.nth(0).getByRole("checkbox", { name: Q.copyUse }).check();
  await send();
  await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("quotation-item")).toHaveCount(1);
  expect(quotationsOf(buyer)).toBe(2);
});

test("a quotation in another currency is copied without its prices", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const buyer = await customer(db, unique("Nader Fouad"));
  const id = await quotation(db, buyer, "SAR", [["hotel", 2, 400, "Makkah hotel"]]);
  // The database's clock may run ahead of the web server's: the original then looks newer than the page, and is still not the copy.
  sql(`update public.quotations set created_at = now() + interval '5 seconds' where id = '${id}'`);
  await page.goto(`/en/app/quotations/new?from=${id}&customer=${buyer}`);
  await expect(page.getByText(Q.copyCurrency.replace("{number}", field(id, "quotation_number")).replace("{currency}", "SAR"))).toBeVisible();
  const line = page.getByTestId("copied-line");
  await expect(line.getByLabel(PRICE)).toHaveValue("");
  await expect(line.getByLabel(Q.quantity)).toHaveValue("2");
  await line.getByLabel(PRICE).fill("5200");
  const form = page.getByRole("form", { name: Q.new });
  // A page opened before the company's currency changed: the price typed under the old one is not saved as the new one's.
  const shown = form.locator('[name="currency"]');
  await expect(shown).toHaveValue("EGP");
  const opened = await capture(page, async () => {
    await shown.evaluate((input: HTMLInputElement) => (input.value = "SAR"));
    await form.getByRole("button", { name: Q.create }).click();
  });
  expect(await (await opened(page.request)).text()).toContain('"stale"');
  expect(quotationsOf(buyer)).toBe(1);
  await page.goto(page.url());
  await line.getByLabel(PRICE).fill("5200");
  await form.getByRole("button", { name: Q.create }).click();
  await expect(page).toHaveURL(/\/quotations\/[0-9a-f-]{36}$/);
  const copy = page.url().split("/").pop() as string;
  expect(`${field(copy, "currency_code")} ${lines(copy)}`).toBe("EGP hotel|2|5200|Makkah hotel");
});

test("another company is offered none of a quotation's lines and cannot name it", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await quotation(db, await customer(db, unique("Karim Nassar")), "EGP", [["hotel", 1, 777, "Dahab hotel"]]);
  const item = sql(`select id from public.quotation_items where quotation_id = '${id}'`);
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  // Its own seeded customer: a customer added here would break the test that counts exactly one in that company.
  const own = sql(`select c.id from public.customers c join public.users u on u.tenant_id = c.tenant_id where u.id = '${userId("other")}' order by c.created_at, c.id limit 1`);
  const before = quotationsOf(own);
  await other.goto(`/en/app/quotations/new?customer=${own}&from=${id}`);
  const form = other.getByRole("form", { name: Q.new });
  await expect(form).toBeVisible();
  await expect(other.getByTestId("copied-line")).toHaveCount(0);
  await expect(other.getByText(field(id, "quotation_number"))).toHaveCount(0);

  // A post that names it, with its line, is refused by the database and makes nothing.
  await form.evaluate((node, fields) => {
    for (const [name, value] of fields) node.append(Object.assign(document.createElement("input"), { type: "hidden", name, value }));
  }, [["from", id], ["use", item], [`quantity-${item}`, "1"], [`unitPrice-${item}`, "1"], [`description-${item}`, ""]]);
  await form.getByRole("button", { name: Q.create }).click();
  await expect(form.locator("[data-error]")).toBeVisible();
  expect(quotationsOf(own)).toBe(before);
  await otherContext.close();
});
