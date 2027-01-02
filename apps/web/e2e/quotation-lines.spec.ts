import type { APIRequestContext, Browser, Page } from "@playwright/test";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { expect, test } from "./fixtures";
import { as, capture, count, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
import { api, expectAccessible } from "./support";

// What the database decides (who may add, whose cost it is, the approved price) is proven in
// supabase/tests/237 and 238; these tests check that the screen offers it rightly and that a press reaches it once.

const b = en.Bookings;
const EGP = "Cost (EGP)";
type Db = ReturnType<typeof api>;

const made = async (answer: Awaited<ReturnType<Db["rpc"]>>) => {
  expect(answer.status(), await answer.text()).toBe(200);
  return (await answer.json()) as string;
};

async function signedIn(page: Page, request: APIRequestContext) {
  await as(page, "seller");
  return api(request, await tokenOf(page.context()));
}

async function withStaff<T>(browser: Browser, who: "manager", work: (db: Db, page: Page) => Promise<T>) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await as(page, who);
    return await work(api(page.request, await tokenOf(context)), page);
  } finally {
    await context.close();
  }
}

/** The finance manager approves a price through the same function the screen calls; finance.spec.ts owns that person's sign-in. */
const approvePrice = (request: string) =>
  sql(
    `begin; select set_config('request.jwt.claims', json_build_object('sub', auth_user_id, 'aal', 'aal2')::text, true) from public.users where id = '${userId("cashier")}'; ` +
      `set local role authenticated; select public.review_finance_approval('${request}', 'approved'); commit;`,
  );

/** A booking of the seller's; with prices, on an accepted quotation holding one hotel line per price. */
async function book(db: Db, what: string, prices: number[]) {
  const title = unique(what);
  const customer = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: title, p_branch_id: SINAI.branch }));
  let quotation: string | undefined;
  if (prices.length) {
    quotation = await made(await db.rpc("create_quotation", { p_customer_id: customer, p_currency_code: "EGP" }));
    for (const [i, price] of prices.entries()) {
      await made(
        await db.rpc("add_quotation_item", {
          p_quotation_id: quotation,
          p_service_type_code: "hotel",
          p_unit_price: price,
          p_quantity: 2,
          p_description: `Hotel ${i + 1}`,
        }),
      );
    }
    for (const status of ["sent", "accepted"]) {
      const moved = await db.rpc("advance_quotation", { p_quotation_id: quotation, p_to_status: status });
      expect(moved.ok(), await moved.text()).toBe(true);
    }
  }
  return made(
    await db.rpc("create_booking", {
      p_customer_id: customer,
      p_title: title,
      p_branch_id: SINAI.branch,
      p_department_id: SINAI.sales,
      ...(quotation ? { p_quotation_id: quotation } : {}),
    }),
  );
}

const cancel = async (db: Db, booking: string) => {
  const done = await db.rpc("advance_booking", { p_booking_id: booking, p_to_status: "cancelled", p_reason: "e2e cleanup" });
  expect(done.ok(), await done.text()).toBe(true);
};
const services = (booking: string) =>
  sql(`select string_agg(selling_amount::float8 || '/' || cost_amount::float8, ' ' order by selling_amount) from public.booking_items where booking_id = '${booking}'`);
const events = (item: string, code: string) => count(`select count(*) from public.events where entity_id = '${item}' and event_type_code = '${code}'`);
const addForm = (page: Page) => page.getByRole("form", { name: b.addQuotationLines });

test("an accepted quotation's services go into its booking once, at their agreed prices", async ({ page, request, context }) => {
  const db = await signedIn(page, request);
  const booking = await book(db, "Quoted trip", [900, 150]);

  await page.goto(`/en/app/bookings/${booking}`);
  await expect(addForm(page).getByRole("heading")).toHaveText(/^2 services in quotation \S+ not booked yet$/);
  await expect(addForm(page).getByRole("listitem")).toHaveCount(2);
  await expect(addForm(page).getByRole("listitem").first()).toContainText("1,800");
  await expectAccessible(page);
  const stale = await context.newPage();
  await stale.goto(`/en/app/bookings/${booking}`);
  await expect(addForm(stale)).toBeVisible();

  // The same press arriving twice at once, then a press on a page that was open all along: still one set of services.
  const send = await capture(page, () => addForm(page).getByRole("button", { name: b.addQuotationLines }).click());
  for (const answer of await Promise.all([send(page.request), send(page.request)])) expect(answer.status()).toBeLessThan(400);
  expect(services(booking)).toBe("300/0 1800/0");
  await addForm(stale).getByRole("button", { name: b.addQuotationLines }).click();
  await expect(addForm(stale)).toHaveCount(0);
  await expect(writeError(stale)).toHaveCount(0);
  expect(services(booking)).toBe("300/0 1800/0");
  await stale.close();

  await page.goto(`/en/app/bookings/${booking}`);
  await expect(page.getByTestId("booking-item")).toHaveCount(2);
  await expect(page.getByTestId("booking-item").first()).toContainText(b.fromQuotation);
  await expect(addForm(page)).toHaveCount(0);
  await cancel(db, booking);
});

test("a booking with services typed by hand asks which of the quotation's to add, and books none of them twice", async ({ page, request, context }) => {
  const db = await signedIn(page, request);
  const booking = await book(db, "Typed trip", [900, 150]);
  const early = await context.newPage();
  await early.goto(`/en/app/bookings/${booking}`);
  await expect(addForm(early)).toBeVisible();
  await made(await db.rpc("create_booking_item", { p_booking_id: booking, p_service_type_code: "tour_package", p_currency_code: "EGP", p_cost_amount: 0, p_selling_amount: 1800 }));

  // The whole trip was typed as one package. The page opened before that would have booked its hotels again.
  await addForm(early).getByRole("button", { name: b.addQuotationLines }).click();
  await expect(writeError(early)).toHaveText(en.Crm.write.error.stale);
  expect(services(booking)).toBe("1800/0");
  await early.close();

  await page.goto(`/en/app/bookings/${booking}`);
  await expect(addForm(page)).toContainText(b.quotationLinesChoose);
  const ticks = addForm(page).getByRole("checkbox");
  await expect(ticks).toHaveCount(2);
  // No service here has the kind of a quoted line, and still nothing is ticked for the person.
  for (const tick of await ticks.all()) await expect(tick).not.toBeChecked();
  await expectAccessible(page);
  const press = () => addForm(page).getByRole("button", { name: b.addChosenLines }).click();
  await press();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.invalid);
  expect(services(booking)).toBe("1800/0");
  await ticks.nth(1).check();
  await press();
  await expect.poll(() => services(booking)).toBe("300/0 1800/0");
  await expect(ticks).toHaveCount(1);
  await cancel(db, booking);
});

test("the panel is offered only while a booking is open and has a quotation", async ({ page, request }) => {
  const db = await signedIn(page, request);
  const plain = await book(db, "Unquoted trip", []);
  await page.goto(`/en/app/bookings/${plain}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(addForm(page)).toHaveCount(0);
  await cancel(db, plain);

  const ended = await book(db, "Ended trip", [900]);
  await page.goto(`/ar/app/bookings/${ended}`);
  await expect(page.getByRole("form", { name: ar.Bookings.addQuotationLines })).toBeVisible();
  await expectAccessible(page);
  await cancel(db, ended);
  await page.goto(`/ar/app/bookings/${ended}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("form", { name: ar.Bookings.addQuotationLines })).toHaveCount(0);
});

test("a seller enters the cost of a service they booked, a manager its supplier, and each change is recorded", async ({ page, request, browser }) => {
  const db = await signedIn(page, request);
  const name = unique("Nile Hotel");
  const supplier = await withStaff(browser, "manager", async (manager) =>
    made(await manager.rpc("create_supplier", { p_name: name, p_supplier_type_code: "general_supplier" })),
  );
  const booking = await book(db, "Costed trip", [900]);
  await page.goto(`/en/app/bookings/${booking}`);
  await addForm(page).getByRole("button", { name: b.addQuotationLines }).click();
  await expect(addForm(page)).toHaveCount(0);
  const item = sql(`select id from public.booking_items where booking_id = '${booking}'`);
  const saved = () => sql(`select cost_amount::float8 || '/' || coalesce(supplier_id::text, '') from public.booking_items where id = '${item}'`);
  const card = page.getByTestId("booking-item");

  let form = await unfold(page, b.costAndSupplier, card);
  await expect(form.getByLabel(EGP)).toHaveValue("0");
  await form.getByLabel(EGP).fill("1500.5");
  await form.getByRole("button", { name: b.saveCost }).click();
  await expect.poll(saved).toBe("1500.5/");
  expect(events(item, "booking_item_cost_entered")).toBe(1);
  expect(events(item, "booking_item_supplier_assigned")).toBe(0);

  // Choosing the supplier is not the seller's: the page does not offer it and the database refuses it.
  await page.goto(`/en/app/bookings/${booking}`);
  form = await unfold(page, b.costAndSupplier, card);
  await expect(form.getByLabel(EGP)).toHaveValue("1500.5");
  await expect(form.getByLabel(b.supplier)).toHaveCount(0);
  const refused = await db.patch(`booking_items?id=eq.${item}&select=id`, { supplier_id: supplier });
  expect(refused.status(), await refused.text()).toBe(403);
  expect(saved()).toBe("1500.5/");

  await withStaff(browser, "manager", async (_, theirs) => {
    const line = theirs.getByTestId("booking-item");
    await theirs.goto(`/en/app/bookings/${booking}`);
    form = await unfold(theirs, b.costAndSupplier, line);
    await form.getByLabel(b.supplier).selectOption({ label: name });
    await form.getByRole("button", { name: b.saveCost }).click();
    await expect.poll(saved).toBe(`1500.5/${supplier}`);
    expect(events(item, "booking_item_cost_entered")).toBe(1);
    expect(events(item, "booking_item_supplier_assigned")).toBe(1);
    await theirs.goto(`/ar/app/bookings/${booking}`);
    form = await unfold(theirs, ar.Bookings.costAndSupplier, line);
    await expect(form.getByLabel(ar.Bookings.supplier)).toHaveValue(supplier);
    await expectAccessible(theirs);
  });
  await cancel(db, booking);
});

test("another person's cost and an approved cost are not offered, and the database refuses them", async ({ page, request, browser }) => {
  const db = await signedIn(page, request);
  const booking = await book(db, "Guarded trip", [900]);
  await made(await db.rpc("add_quotation_lines_to_booking", { p_booking_id: booking }));
  const item = sql(`select id from public.booking_items where booking_id = '${booking}'`);
  const cost = () => sql(`select cost_amount::float8 from public.booking_items where id = '${item}'`);

  await withStaff(browser, "manager", async (manager, theirs) => {
    await theirs.goto(`/en/app/bookings/${booking}`);
    await expect(theirs.getByTestId("booking-item")).toHaveCount(1);
    await expect(theirs.locator(`[id="${item}-cost-amount"]`)).toHaveCount(0);
    const refused = await manager.patch(`booking_items?id=eq.${item}&select=id`, { cost_amount: 5 });
    expect(refused.status(), await refused.text()).toBe(403);
  });
  expect(cost()).toBe("0");

  // Control: the same change by the person who booked it goes through until the price is approved.
  expect((await db.patch(`booking_items?id=eq.${item}&select=id`, { cost_amount: 1500 })).status()).toBe(200);
  await page.goto(`/en/app/bookings/${booking}`);
  await expect(page.locator(`[id="${item}-cost-amount"]`)).toHaveCount(1);
  const asked = await made(await db.rpc("request_finance_approval", { p_booking_item_id: item, p_reason: "Supplier prepayment" }));
  approvePrice(asked);
  expect(sql(`select cost_locked_at is not null from public.booking_items where id = '${item}'`)).toBe("t");
  await page.goto(`/en/app/bookings/${booking}`);
  await expect(page.getByTestId("booking-item")).toHaveCount(1);
  await expect(page.locator(`[id="${item}-cost-amount"]`)).toHaveCount(0);
  const late = await db.patch(`booking_items?id=eq.${item}&select=id`, { cost_amount: 5 });
  expect(late.status(), await late.text()).toBe(403);
  expect(cost()).toBe("1500");
  await cancel(db, booking);
});
