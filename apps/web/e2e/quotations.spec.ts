import { expect, type Page, test } from "./fixtures";
import en from "../messages/en.json";
import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// FE-5: quotations on the local stack. The writer is a Sinai Trips seller (CREATE, SEND and ACCEPT_QUOTATION); the
// fixture gives every company Egyptian pounds. Every rule is the database's (create_quotation, add_quotation_item,
// advance_quotation, RLS); the test checks that the app shows it and that one request leaves one row.
const Q = en.Quotations;
const quotationsOf = (customer: string) => count(`select count(*) from public.quotations where customer_id = '${customer}'`);
const quotationOf = (customer: string) => sql(`select id from public.quotations where customer_id = '${customer}'`);
const field = (id: string, column: string) => sql(`select ${column} from public.quotations where id = '${id}'`);
const itemsOf = (id: string) => count(`select count(*) from public.quotation_items where quotation_id = '${id}'`);
const moves = (page: Page) => page.getByRole("form", { name: Q.moves });
const move = (page: Page, to: keyof typeof Q.move) => moves(page).getByRole("button", { name: Q.move[to], exact: true });

async function newCustomer(db: ReturnType<typeof api>, name: string) {
  const made = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

test("a seller quotes a customer from its page, prices it once per send, and sends and closes it", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const name = unique("Hany Saad");
  const customerId = await newCustomer(db, name);

  // The customer's page offers a quotation; the new page names the customer and the company currency.
  await page.goto(`/en/app/customers/${customerId}`);
  const section = page.getByRole("region", { name: Q.title });
  await expect(section).toBeVisible();
  await expect(section.getByText(Q.noneHere)).toBeVisible();
  await section.getByRole("link", { name: Q.new }).click();
  const form = page.getByRole("form", { name: Q.new });
  await expect(form.getByText(name)).toBeVisible();
  await expect(form.getByText(Q.validHint.replace("{currency}", "EGP"))).toBeVisible();
  await expectAccessible(page);

  // The form's own post, sent twice more after the browser's send was stopped: one draft in the company's currency.
  const create = await capture(page, () => form.getByRole("button", { name: Q.create }).click());
  expect(quotationsOf(customerId)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(quotationsOf(customerId)).toBe(1);
  const id = quotationOf(customerId);
  expect(sql(`select quotation_status_code || ':' || currency_code || ':' || owner_user_id from public.quotations where id = '${id}'`)).toBe(
    `draft:EGP:${userId("seller")}`,
  );

  // An item, its post replayed: one line, and the database's total.
  await page.goto(`/en/app/quotations/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: field(id, "quotation_number") })).toBeVisible();
  await expect(page.getByText(Q.noItems)).toBeVisible();
  const items = page.getByRole("form", { name: Q.addItem });
  await items.locator("#serviceType").selectOption("hotel");
  await items.locator("#quantity").fill("3");
  await items.locator("#unitPrice").fill("1250.50");
  await items.locator("#description").fill("Three nights in Dahab");
  const add = await capture(page, () => items.getByRole("button", { name: Q.addItem }).click());
  for (let i = 0; i < 2; i++) expect((await add(page.request)).status()).toBeLessThan(400);
  expect(itemsOf(id)).toBe(1);
  expect(Number(field(id, "total_amount"))).toBe(3751.5);
  await page.goto(`/en/app/quotations/${id}`);
  await expect(page.getByTestId("quotation-item")).toHaveCount(1);
  await expect(page.getByTestId("quotation-item")).toContainText("Three nights in Dahab");
  await expectAccessible(page);
  // Printing keeps the quotation and its lines and drops the shell, the button and every form.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("print")).toBeHidden();
  await expect(page.locator("main form").first()).toBeHidden();
  await expect(page.getByTestId("quotation-item")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  // Sent, items close; accepted, no move is left.
  await move(page, "sent").click();
  await expect.poll(() => field(id, "quotation_status_code")).toBe("sent");
  await expect(page.getByText(Q.itemsDraftOnly)).toBeVisible();
  await expect(page.getByRole("form", { name: Q.addItem })).toHaveCount(0);
  await move(page, "accepted").click();
  await expect.poll(() => field(id, "quotation_status_code")).toBe("accepted");
  await expect(moves(page)).toHaveCount(0);

  // The list, filtered to accepted, shows it; the customer's page lists it.
  await page.goto(`/en/app/quotations?status=accepted&q=${encodeURIComponent(field(id, "quotation_number"))}`);
  await expect(page.getByRole("link", { name: en.Crm.quotationStatus.accepted, exact: true })).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("quotation-row").filter({ hasText: field(id, "quotation_number") })).toBeVisible();
  await page.goto(`/en/app/quotations?status=draft&q=${encodeURIComponent(field(id, "quotation_number"))}`);
  await expect(page.getByTestId("quotation-row").filter({ hasText: field(id, "quotation_number") })).toHaveCount(0);
  await page.goto(`/en/app/customers/${customerId}`);
  await expect(page.getByRole("region", { name: Q.title }).getByTestId("quotation-row")).toHaveCount(1);
});

test("quotation forms open at once each make their quotation, and one sent twice makes one", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Nadia Fouad"));
  const sends: Awaited<ReturnType<typeof capture>>[] = [];
  const [may, june] = ["1 May 2031 UTC", "1 Jun 2031 UTC"].map((day) => new Date(day).toISOString().slice(0, 10));
  for (const lastDay of [may, june, may]) {
    await page.goto(`/en/app/quotations/new?customer=${customerId}`);
    const form = page.getByRole("form", { name: Q.new });
    await form.locator("#validUntil").fill(lastDay);
    sends.push(await capture(page, () => form.getByRole("button", { name: Q.create }).click()));
  }
  // Three sends at once, then one more.
  const again = async (send: (typeof sends)[number]) => {
    const answers = await Promise.all(Array.from({ length: 3 }, () => send(page.request)));
    for (const answer of [...answers, await send(page.request)]) expect(answer.status()).toBeLessThan(400);
  };
  const [first, longer, secondOption] = sends;
  await again(first);
  expect(quotationsOf(customerId)).toBe(1);
  const id = quotationOf(customerId);
  await again(longer);
  expect(sql(`select string_agg((valid_until at time zone 'Africa/Cairo')::date::text, ' ' order by valid_until) from public.quotations where customer_id = '${customerId}'`)).toBe(`${may} ${june}`);

  // The first form sent again after its quotation was priced still adds none; a third form with the same last day is another option.
  const priced = await db.rpc("add_quotation_item", { p_quotation_id: id, p_service_type_code: "hotel", p_quantity: 1, p_unit_price: 1500 });
  expect(priced.status(), await priced.text()).toBe(200);
  await again(first);
  expect(quotationsOf(customerId)).toBe(2);
  await again(secondOption);
  expect(quotationsOf(customerId)).toBe(3);
  expect(itemsOf(id)).toBe(1);
});

test("a rejected quotation keeps its reason and reopens as a draft; a lead's quotation names the lead", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Mona Adel"));
  const title = unique("Aswan winter trip");
  const lead = await db.rpc("create_lead", { ...leadBody(title), p_customer_id: customerId });
  expect(lead.status()).toBe(200);
  const leadId: string = await lead.json();

  await page.goto(`/en/app/leads/${leadId}`);
  await page.getByRole("region", { name: Q.title }).getByRole("link", { name: Q.new }).click();
  const form = page.getByRole("form", { name: Q.new });
  await expect(form.getByText(title)).toBeVisible();
  await form.getByRole("button", { name: Q.create }).click();
  await expect(page).toHaveURL(/\/en\/app\/quotations\/[0-9a-f-]{36}$/);
  const id = quotationOf(customerId);
  expect(field(id, "lead_id")).toBe(leadId);
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // An empty draft cannot be sent (advance_quotation): the page says so and offers no Send until it holds an item.
  await expect(moves(page).getByText(Q.sendNeedsItem)).toBeVisible();
  await expect(move(page, "sent")).toHaveCount(0);
  const items = page.getByRole("form", { name: Q.addItem });
  await items.locator("#serviceType").selectOption("hotel");
  await items.locator("#unitPrice").fill("900");
  await items.getByRole("button", { name: Q.addItem }).click();
  await expect.poll(() => itemsOf(id)).toBe(1);
  await expect(moves(page).getByText(Q.sendNeedsItem)).toHaveCount(0);
  await move(page, "sent").click();
  await expect(moves(page).locator("#reason")).toBeVisible();
  await moves(page).locator("#reason").fill("Prices too high");
  await move(page, "rejected").click();
  await expect.poll(() => field(id, "quotation_status_code")).toBe("rejected");
  expect(sql(`select reason from public.events where entity_id = '${id}' and new_state = 'rejected'`)).toBe("Prices too high");
  await move(page, "draft").click();
  await expect.poll(() => field(id, "quotation_status_code")).toBe("draft");
  await expect(page.getByRole("form", { name: Q.addItem })).toBeVisible();
  await move(page, "cancelled").click();
  await expect.poll(() => field(id, "quotation_status_code")).toBe("cancelled");

  // The lead's page lists it.
  await page.goto(`/en/app/leads/${leadId}`);
  await expect(page.getByRole("region", { name: Q.title }).getByTestId("quotation-row")).toHaveCount(1);
});

test("another company sees, prices and moves none of a company's quotations", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Karim Nabil"));
  const made = await db.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: "EGP" });
  expect(made.status()).toBe(200);
  const id: string = await made.json();
  const number = field(id, "quotation_number");

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto(`/en/app/quotations?q=${encodeURIComponent(number)}`);
  await expect(other.getByTestId("quotation-row").filter({ hasText: number })).toHaveCount(0);
  // The page streams (Partial Prerender), so Next.js answers 200 and renders the not-found boundary (adversarial.spec).
  await other.goto(`/en/app/quotations/${id}`);
  await expect(other.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
  await expect(other.getByText(number)).toHaveCount(0);
  await other.goto(`/en/app/quotations/new?customer=${customerId}`);
  await expect(other.getByText(Q.unquotable)).toBeVisible();
  await expect(other.getByRole("form", { name: Q.new })).toHaveCount(0);
  const foreign = api(request, await tokenOf(otherContext));
  await otherContext.close();

  expect((await foreign.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "sent" })).status()).toBeGreaterThanOrEqual(400);
  expect((await foreign.rpc("add_quotation_item", { p_quotation_id: id, p_service_type_code: "hotel", p_unit_price: 1 })).status()).toBeGreaterThanOrEqual(400);
  expect((await foreign.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: "EGP" })).status()).toBeGreaterThanOrEqual(400);
  expect(field(id, "quotation_status_code")).toBe("draft");
  expect(itemsOf(id)).toBe(0);
  expect(quotationsOf(customerId)).toBe(1);
  await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "cancelled" });
});

test("quotations read in both languages at this width, and a phone reaches them under More", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Salma Ezz"));
  const made = await db.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: "EGP" });
  expect(made.status()).toBe(200);
  const id: string = await made.json();

  for (const locale of ["en", "ar"] as const) {
    for (const path of ["/app/quotations", "/app/quotations/new", `/app/quotations/${id}`]) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("main h1")).toBeVisible();
      await expectAccessible(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${locale}${path}`).toBeLessThanOrEqual(0);
    }
  }

  // The picker finds the customer by name and opens its form.
  await page.goto("/en/app/quotations/new");
  const fullName = sql(`select full_name from public.customers where id = '${customerId}'`);
  await page.getByRole("searchbox", { name: Q.pick }).fill(fullName);
  await page.getByRole("search", { name: Q.pick }).getByRole("button", { name: en.Crm.searchSubmit }).click();
  await page.getByTestId("quote-customer").filter({ hasText: fullName }).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`customer=${customerId}`));
  await expect(page.getByRole("form", { name: Q.new })).toBeVisible();

  if (test.info().project.name === "mobile-390") {
    await page.goto("/en/app");
    await page.getByTestId("nav-more").click();
    const sheet = page.getByRole("dialog", { name: en.Nav.more });
    await sheet.getByRole("link", { name: en.Nav.quotations }).click();
    await expect(page).toHaveURL(/\/en\/app\/quotations$/);
    await expect(page.getByRole("heading", { level: 1, name: Q.title })).toBeVisible();
  }
  await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "cancelled" });
});
