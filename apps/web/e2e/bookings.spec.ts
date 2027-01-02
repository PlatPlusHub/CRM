import { readFileSync } from "node:fs";
import type { Request } from "@playwright/test";
import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// FE-5: bookings on the local stack. The writer is a Sinai Trips seller (CREATE_BOOKING, CREATE_BOOKING_ITEM and
// UPDATE_BOOKING_ITEM_STATUS); the department manager approves (APPROVE_BOOKING). Every rule is the database's
// (create_booking, create_booking_item, advance_booking, advance_booking_item, link_passenger_to_booking_item, RLS); the
// test checks that the app shows it and that one request leaves one row.
const B = en.Bookings;
const bookingsOf = (customer: string) => count(`select count(*) from public.bookings where customer_id = '${customer}'`);
const bookingOf = (customer: string) => sql(`select id from public.bookings where customer_id = '${customer}'`);
const field = (id: string, column: string) => sql(`select ${column} from public.bookings where id = '${id}'`);
const itemsOf = (id: string) => count(`select count(*) from public.booking_items where booking_id = '${id}'`);
const itemOf = (id: string) => sql(`select id from public.booking_items where booking_id = '${id}'`);
const itemStatus = (item: string) => sql(`select base_status_code from public.booking_items where id = '${item}'`);
const moves = (page: Page) => page.getByRole("form", { name: B.moves });
const move = (page: Page, to: keyof typeof B.move) => moves(page).getByRole("button", { name: B.move[to], exact: true });
const itemMove = (page: Page, to: keyof typeof B.itemMove) => page.getByRole("form", { name: B.itemMoves }).getByRole("button", { name: B.itemMove[to], exact: true });

async function newCustomer(db: ReturnType<typeof api>, name: string) {
  const made = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

async function newBooking(db: ReturnType<typeof api>, customerId: string, title: string) {
  const made = await db.rpc("create_booking", { p_customer_id: customerId, p_title: title, p_branch_id: SINAI.branch, p_department_id: SINAI.sales });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

const cancel = (db: ReturnType<typeof api>, id: string) => db.rpc("advance_booking", { p_booking_id: id, p_to_status: "cancelled", p_reason: "e2e cleanup" });

test("two booking forms open at once make two bookings, and two equal services and two namesakes stay two", async ({ page, browser, request }) => {
  const manager = await browser.newContext();
  await as(await manager.newPage(), "manager");
  const supplier = await api(request, await tokenOf(manager)).rpc("create_supplier", { p_name: unique("Marina Hotels"), p_supplier_type_code: "general_supplier" });
  expect(supplier.status()).toBe(200);
  const supplierId = (await supplier.json()) as string;
  await manager.close();

  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Hala Samir"));
  const sendBoth = async (sends: Awaited<ReturnType<typeof capture>>[]) => {
    for (const send of [...sends, ...sends]) expect((await send(page.request)).status()).toBeLessThan(400);
  };

  const trips = [];
  for (const title of ["Family week", "Honeymoon"]) {
    await page.goto(`/en/app/bookings/new?customer=${customerId}`);
    const form = page.getByRole("form", { name: B.new });
    await form.locator("#title").fill(title);
    trips.push(await capture(page, () => form.getByRole("button", { name: B.create }).click()));
  }
  await sendBoth(trips);
  expect.soft(sql(`select string_agg(title, ',' order by title) from public.bookings where customer_id = '${customerId}'`)).toBe("Family week,Honeymoon");

  const id = sql(`select id from public.bookings where customer_id = '${customerId}' and title = 'Family week'`);
  const services = [];
  for (const chosen of ["", supplierId]) {
    await page.goto(`/en/app/bookings/${id}`);
    const items = page.getByRole("form", { name: B.addItem });
    await items.locator("#serviceType").selectOption("hotel");
    await items.locator("#supplier").selectOption(chosen);
    await items.locator("#costAmount").fill("4000");
    await items.locator("#sellingAmount").fill("5250.75");
    services.push(await capture(page, () => items.getByRole("button", { name: B.addItem }).click()));
  }
  await sendBoth(services);
  expect.soft(itemsOf(id)).toBe(2);

  // A grandfather and a grandson of one name: two travellers, each with his own birth date and passport.
  const item = sql(`select id from public.booking_items where booking_id = '${id}' order by created_at limit 1`);
  const namesakes = [];
  for (const [birthDate, passport] of [["1948-02-03", "A10000001"], ["2011-05-06", "A20000002"]]) {
    await page.goto(`/en/app/bookings/${id}`);
    const line = page.getByTestId("booking-item").filter({ has: page.locator(`[id="${item}-firstName"]`) });
    await line.locator("summary", { hasText: B.addTraveller }).click();
    const traveller = line.getByRole("form", { name: B.addTraveller });
    await traveller.locator(`[id="${item}-firstName"]`).fill("Mahmoud");
    await traveller.locator(`[id="${item}-familyName"]`).fill("Samir");
    await traveller.locator(`[id="${item}-birthDate"]`).fill(birthDate);
    await traveller.locator(`[id="${item}-passportNumber"]`).fill(passport);
    namesakes.push(await capture(page, () => traveller.getByRole("button", { name: B.addTraveller }).click()));
  }
  await sendBoth(namesakes);
  expect(sql(`select string_agg(passport_number, ',' order by passport_number) from public.passengers where customer_id = '${customerId}'`)).toBe("A10000001,A20000002");
  expect(count(`select count(*) from public.booking_item_passengers where booking_item_id = '${item}'`)).toBe(2);
});

test("a seller books a customer from its page once per send, adds a service and a traveller, and a manager approves it", async ({ page, browser, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const name = unique("Yasmin Fathy");
  const customerId = await newCustomer(db, name);

  // The customer's page offers a booking; the new page names the customer and no quotation or lead.
  await page.goto(`/en/app/customers/${customerId}`);
  const section = page.getByRole("region", { name: B.title });
  await expect(section).toBeVisible();
  await expect(section.getByText(B.noneHere)).toBeVisible();
  await section.getByRole("link", { name: B.new }).click();
  const form = page.getByRole("form", { name: B.new });
  await expect(form.getByText(name)).toBeVisible();
  await expect(form.getByText(B.noQuotation)).toBeVisible();
  await expect(form.getByText(B.noLead)).toBeVisible();
  await form.locator("#title").fill("Dahab diving week");
  await form.locator("#city").fill("Dahab");
  await expectAccessible(page);

  // The form's own post, sent twice more after the browser's send was stopped: one draft, the seller's.
  const create = await capture(page, () => form.getByRole("button", { name: B.create }).click());
  expect(bookingsOf(customerId)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(bookingsOf(customerId)).toBe(1);
  const id = bookingOf(customerId);
  expect(sql(`select booking_status_code || ':' || title || ':' || owner_user_id from public.bookings where id = '${id}'`)).toBe(`draft:Dahab diving week:${userId("seller")}`);

  // A service, its post replayed: one line at the company's currency.
  await page.goto(`/en/app/bookings/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: field(id, "booking_reference") })).toBeVisible();
  await expect(page.getByText(B.noItems)).toBeVisible();
  const items = page.getByRole("form", { name: B.addItem });
  await items.locator("#serviceType").selectOption("hotel");
  await items.locator("#costAmount").fill("4000");
  await items.locator("#sellingAmount").fill("5250.75");
  const add = await capture(page, () => items.getByRole("button", { name: B.addItem }).click());
  for (let i = 0; i < 2; i++) expect((await add(page.request)).status()).toBeLessThan(400);
  expect(itemsOf(id)).toBe(1);
  const item = itemOf(id);
  expect(sql(`select currency_code || ':' || cost_amount || ':' || selling_amount from public.booking_items where id = '${item}'`)).toBe("EGP:4000.0000:5250.7500");

  // A new traveller on the service, named on the line.
  await page.goto(`/en/app/bookings/${id}`);
  const line = page.getByTestId("booking-item");
  await expect(line).toHaveCount(1);
  await expect(line.getByText(B.noTravellers)).toBeVisible();
  // The seller added the service, so owns it and sees its cost and profit (financial privacy, booking_item_profit).
  await expect(line.getByText(B.costLabel, { exact: true })).toBeVisible();
  await expect(line.getByText(B.profitLabel, { exact: true })).toBeVisible();
  await line.locator("summary", { hasText: B.addTraveller }).click();
  const traveller = line.getByRole("form", { name: B.addTraveller });
  await traveller.locator(`[id="${item}-firstName"]`).fill("Yasmin");
  await traveller.locator(`[id="${item}-familyName"]`).fill("Fathy");
  await traveller.getByRole("button", { name: B.addTraveller }).click();
  await expect(line.getByTestId("traveller")).toHaveCount(1);
  await expect(line.getByTestId("traveller")).toContainText("Yasmin");
  expect(count(`select count(*) from public.booking_item_passengers where booking_item_id = '${item}'`)).toBe(1);
  await expectAccessible(page);
  // The printed voucher keeps the service, its selling price and the traveller, never the cost, the profit or a form.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("print")).toBeHidden();
  await expect(line.getByText(B.sellingLabel, { exact: true })).toBeVisible();
  await expect(line.getByTestId("traveller")).toBeVisible();
  await expect(line.getByText(B.costLabel, { exact: true })).toBeHidden();
  await expect(line.getByText(B.profitLabel, { exact: true })).toBeHidden();
  await expect(page.locator("main form").first()).toBeHidden();
  await page.emulateMedia({ media: "screen" });

  // The service moves on its own: pending, then confirmed.
  await itemMove(page, "pending").click();
  await expect.poll(() => itemStatus(item)).toBe("pending");
  await itemMove(page, "confirmed").click();
  await expect.poll(() => itemStatus(item)).toBe("confirmed");

  // Sent for approval, the seller may only cancel; the manager approves it.
  await move(page, "pending_approval").click();
  await expect.poll(() => field(id, "booking_status_code")).toBe("pending_approval");
  await expect(move(page, "confirmed")).toHaveCount(0);
  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  await as(manager, "manager");
  await manager.goto(`/en/app/bookings/${id}`);
  // A department manager neither owns the service nor may view financials: the selling price shows, the cost does not.
  await expect(manager.getByTestId("booking-item").getByText(B.sellingLabel, { exact: true })).toBeVisible();
  await expect(manager.getByTestId("booking-item").getByText(B.costLabel, { exact: true })).toHaveCount(0);
  await expect(manager.getByTestId("booking-item").getByText(B.profitLabel, { exact: true })).toHaveCount(0);
  await move(manager, "confirmed").click();
  await expect.poll(() => field(id, "booking_status_code")).toBe("confirmed");
  await managerContext.close();

  // The timeline holds the booking's and its service's events (events under RLS), as many as the database keeps.
  await page.goto(`/en/app/bookings/${id}`);
  const timeline = page.getByRole("region", { name: en.Crm.timeline });
  const events = count(`select count(*) from public.events where (entity_type = 'booking' and entity_id = '${id}') or (entity_type = 'booking_item' and entity_id in (select id from public.booking_items where booking_id = '${id}'))`);
  expect(events).toBeGreaterThanOrEqual(5);
  await expect(timeline.getByTestId("timeline-event")).toHaveCount(events);
  for (const code of ["booking_created", "booking_submitted_for_approval", "booking_confirmed", "booking_item_created", "booking_item_confirmed"] as const)
    await expect(timeline.locator(`[data-event="${code}"]`).first()).toContainText(en.Crm.event[code]);

  // The list, filtered to confirmed, shows it; the customer's page lists it.
  await page.goto(`/en/app/bookings?status=confirmed&q=${encodeURIComponent(field(id, "booking_reference"))}`);
  await expect(page.getByRole("link", { name: en.Crm.bookingStatus.confirmed, exact: true })).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("booking-row").filter({ hasText: field(id, "booking_reference") })).toBeVisible();
  await page.goto(`/en/app/bookings?status=draft&q=${encodeURIComponent(field(id, "booking_reference"))}`);
  await expect(page.getByTestId("booking-row").filter({ hasText: field(id, "booking_reference") })).toHaveCount(0);
  await page.goto(`/en/app/customers/${customerId}`);
  await expect(page.getByRole("region", { name: B.title }).getByTestId("booking-row")).toHaveCount(1);
});

test("a cancel keeps its reason and closes the booking; a lead's booking names the lead; a closed lead or open quotation books nothing", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Omar Lotfy"));
  const title = unique("Luxor family trip");
  const lead = await db.rpc("create_lead", { ...leadBody(title), p_customer_id: customerId });
  expect(lead.status()).toBe(200);
  const leadId: string = await lead.json();

  // From the lead: the form names it and takes its title.
  await page.goto(`/en/app/leads/${leadId}`);
  await page.getByRole("region", { name: B.title }).getByRole("link", { name: B.new }).click();
  const form = page.getByRole("form", { name: B.new });
  await expect(form.getByText(title)).toBeVisible();
  await expect(form.locator("#title")).toHaveValue(title);
  await form.getByRole("button", { name: B.create }).click();
  await expect(page).toHaveURL(/\/en\/app\/bookings\/[0-9a-f-]{36}$/);
  const id = bookingOf(customerId);
  expect(field(id, "lead_id")).toBe(leadId);
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // A cancel without a reason is refused by the database and shown; with one, the booking closes to new lines.
  await move(page, "cancelled").click();
  await expect(moves(page).locator("[data-error]")).toBeVisible();
  expect(field(id, "booking_status_code")).toBe("draft");
  await moves(page).locator("#reason").fill("Customer changed plans");
  await move(page, "cancelled").click();
  await expect.poll(() => field(id, "booking_status_code")).toBe("cancelled");
  expect(sql(`select reason from public.events where entity_id = '${id}' and new_state = 'cancelled'`)).toBe("Customer changed plans");
  await expect(page.getByText(B.itemsClosed)).toBeVisible();
  await expect(page.getByRole("form", { name: B.addItem })).toHaveCount(0);
  await expect(moves(page)).toHaveCount(0);

  // The lead's page lists it.
  await page.goto(`/en/app/leads/${leadId}`);
  await expect(page.getByRole("region", { name: B.title }).getByTestId("booking-row")).toHaveCount(1);

  // A quotation not yet accepted books nothing.
  const quotation = await db.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: "EGP" });
  expect(quotation.status()).toBe(200);
  const quotationId: string = await quotation.json();
  await page.goto(`/en/app/bookings/new?customer=${customerId}&quotation=${quotationId}`);
  await expect(page.getByText(B.unbookable)).toBeVisible();
  await expect(page.getByRole("form", { name: B.new })).toHaveCount(0);
  await db.rpc("advance_quotation", { p_quotation_id: quotationId, p_to_status: "cancelled" });
});

test("a service waiting for finance says so and cannot start", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Rana Samir"));
  const id = await newBooking(db, customerId, "Visa run");
  const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150, p_finance_approval_required: true });
  expect(made.status()).toBe(200);
  const item: string = await made.json();
  for (const to of ["pending", "confirmed"]) expect((await db.rpc("advance_booking_item", { p_booking_item_id: item, p_to_status: to })).status()).toBe(200);

  await page.goto(`/en/app/bookings/${id}`);
  const line = page.getByTestId("booking-item");
  await expect(line.getByText(B.financeBlocked)).toBeVisible();
  await expect(line.getByText(B.financeLabel, { exact: true })).toBeVisible();
  await expect(itemMove(page, "cancelled")).toBeVisible();
  for (const to of ["in_progress", "completed"] as const) await expect(itemMove(page, to)).toHaveCount(0);
  expect((await db.rpc("advance_booking_item", { p_booking_item_id: item, p_to_status: "in_progress" })).status()).toBeGreaterThanOrEqual(400);
  expect(itemStatus(item)).toBe("confirmed");

  // A cancel needs its reason code; with it, the service closes.
  await itemMove(page, "cancelled").click();
  await expect(line.locator("[data-error]")).toBeVisible();
  expect(itemStatus(item)).toBe("confirmed");
  await line.locator(`[id="${item}-cancellationReason"]`).selectOption("customer_cancelled");
  await itemMove(page, "cancelled").click();
  await expect.poll(() => itemStatus(item)).toBe("cancelled");
  await expect(line.getByText(en.Crm.cancellationReason.customer_cancelled)).toBeVisible();
  await cancel(db, id);
});

test("a service under way that comes to need finance approval cannot be completed", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await newBooking(db, await newCustomer(db, unique("Hany Adel")), "Hotel night");
  const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150 });
  expect(made.status()).toBe(200);
  const item: string = await made.json();
  for (const to of ["pending", "confirmed", "in_progress"]) expect((await db.rpc("advance_booking_item", { p_booking_item_id: item, p_to_status: to })).status()).toBe(200);
  await page.goto(`/en/app/bookings/${id}`);
  const line = page.getByTestId("booking-item");
  await expect(itemMove(page, "completed")).toBeVisible();

  // The page offered the move before approval was asked of this service: the database refuses, and the form says why.
  sql(`update public.booking_items set finance_approval_required = true where id = '${item}'`);
  await itemMove(page, "completed").click();
  await expect(line.locator("[data-error]")).toHaveText(en.Crm.write.error.needsApproval);
  expect(itemStatus(item)).toBe("in_progress");

  await page.reload();
  await expect(line.getByText(B.financeBlocked)).toBeVisible();
  await expect(itemMove(page, "completed")).toHaveCount(0);
  await expect(itemMove(page, "cancelled")).toBeVisible();
  await cancel(db, id);
});

test("another company sees, books and moves none of a company's bookings", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Tarek Hosny"));
  const id = await newBooking(db, customerId, "Siwa escape");
  const reference = field(id, "booking_reference");

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto(`/en/app/bookings?q=${encodeURIComponent(reference)}`);
  await expect(other.getByTestId("booking-row").filter({ hasText: reference })).toHaveCount(0);
  // The page streams (Partial Prerender), so Next.js answers 200 and renders the not-found boundary (adversarial.spec).
  await other.goto(`/en/app/bookings/${id}`);
  await expect(other.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
  await expect(other.getByText(reference)).toHaveCount(0);
  await other.goto(`/en/app/bookings/new?customer=${customerId}`);
  await expect(other.getByText(B.unbookable)).toBeVisible();
  await expect(other.getByRole("form", { name: B.new })).toHaveCount(0);
  const foreign = api(request, await tokenOf(otherContext));
  await otherContext.close();

  expect((await foreign.rpc("advance_booking", { p_booking_id: id, p_to_status: "cancelled", p_reason: "foreign" })).status()).toBeGreaterThanOrEqual(400);
  expect((await foreign.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP" })).status()).toBeGreaterThanOrEqual(400);
  expect((await foreign.rpc("create_booking", { p_customer_id: customerId, p_title: "foreign" })).status()).toBeGreaterThanOrEqual(400);
  expect(field(id, "booking_status_code")).toBe("draft");
  expect(itemsOf(id)).toBe(0);
  expect(bookingsOf(customerId)).toBe(1);
  await cancel(db, id);
});

test("bookings read in both languages at this width, and a phone reaches them under More", async ({ page, request }) => {
  // Eight pages with an axe scan each, then the picker: past the default 30 s under a full parallel run.
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Laila Mahmoud"));
  const id = await newBooking(db, customerId, "Red Sea week");

  for (const locale of ["en", "ar"] as const) {
    for (const path of ["/app/bookings", "/app/bookings/new", `/app/bookings/${id}`, `/app/bookings/new?customer=${customerId}`]) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("main h1")).toBeVisible();
      await expectAccessible(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${locale}${path}`).toBeLessThanOrEqual(0);
    }
  }

  // The picker finds the customer by name and opens its form.
  await page.goto("/en/app/bookings/new");
  const fullName = sql(`select full_name from public.customers where id = '${customerId}'`);
  await page.getByRole("searchbox", { name: B.pick }).fill(fullName);
  await page.getByRole("search", { name: B.pick }).getByRole("button", { name: en.Crm.searchSubmit }).click();
  await page.getByTestId("book-customer").filter({ hasText: fullName }).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`customer=${customerId}`));
  await expect(page.getByRole("form", { name: B.new })).toBeVisible();

  if (test.info().project.name === "mobile-390") {
    await page.goto("/en/app");
    await page.getByTestId("nav-more").click();
    const sheet = page.getByRole("dialog", { name: en.Nav.more });
    await sheet.getByRole("link", { name: en.Nav.bookings }).click();
    await expect(page).toHaveURL(/\/en\/app\/bookings$/);
    await expect(page.getByRole("heading", { level: 1, name: B.title })).toBeVisible();
  }
  await cancel(db, id);
});

test("a booking groups its services by type, flights first, and each group folds away", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await newBooking(db, await newCustomer(db, unique("Omar Nabil")), "Luxor and Aswan");
  const add = async (service: string) => {
    const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: service, p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150 });
    expect(made.status(), await made.text()).toBe(200);
  };
  // Made hotel first: the page orders by service, not by when a line was added.
  for (const service of ["hotel", "hotel", "flight_ticket"]) await add(service);

  for (const locale of ["en", "ar"] as const) {
    await page.goto(`/${locale}/app/bookings/${id}`);
    const groups = page.getByTestId("service-group");
    await expect(groups).toHaveCount(2);
    await expect(groups.nth(0)).toHaveAttribute("data-service", "flight_ticket");
    await expect(groups.nth(1)).toHaveAttribute("data-service", "hotel");
    const t = locale === "en" ? en : ar;
    // A service line holds folding parts of its own; the group's header is its direct summary.
    await expect(groups.nth(0).locator(":scope > summary")).toContainText(t.Crm.serviceType.flight_ticket);
    await expect(groups.nth(1).locator(":scope > summary")).toContainText(t.Crm.serviceType.hotel);
    await expect(groups.nth(1).getByTestId("booking-item")).toHaveCount(2);
    await expectAccessible(page);
  }

  // A group folds and opens again from its header, by click and by keyboard.
  await page.goto(`/en/app/bookings/${id}`);
  const hotels = page.locator('[data-testid="service-group"][data-service="hotel"]');
  await expect(hotels.getByTestId("booking-item").first()).toBeVisible();
  await hotels.locator(":scope > summary").click();
  await expect(hotels).not.toHaveAttribute("open");
  await expect(hotels.getByTestId("booking-item").first()).toBeHidden();
  await expect(page.locator('[data-testid="service-group"][data-service="flight_ticket"]').getByTestId("booking-item")).toBeVisible();
  await hotels.locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await expect(hotels.getByTestId("booking-item").first()).toBeVisible();
  await cancel(db, id);
});

test("a seller records a hotel stay on a hotel service, a wrong stay writes nothing, and a removal hides it", async ({ page, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await newBooking(db, await newCustomer(db, unique("Mona Adel")), "Luxor nights");
  const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150, p_finance_approval_required: false });
  expect(made.status()).toBe(200);
  const item = itemOf(id);
  const stays = (live: boolean) => count(`select count(*) from public.booking_item_hotel_stays where booking_item_id = '${item}' and is_active = ${live}`);
  const D = B.serviceDetails;

  // A hotel service offers a hotel stay and nothing else; none is recorded yet.
  await page.goto(`/en/app/bookings/${id}`);
  const line = page.getByTestId("booking-item");
  await expect(line.getByText(D.none)).toBeVisible();
  await expect(line.locator("summary", { hasText: D.add.flight })).toHaveCount(0);
  await line.locator("summary", { hasText: D.add.hotel }).click();
  const form = line.getByRole("form", { name: D.add.hotel });
  const input = (name: string) => form.locator(`[id="${item}-hotel-${name}"]`);

  // Check-out on the check-in day: refused before the database, nothing written.
  await input("hotel_name").fill("Winter Palace");
  await input("check_in_on").fill("2026-12-10");
  await input("check_out_on").fill("2026-12-10");
  await input("room_count").fill("2");
  await form.getByRole("button", { name: D.add.hotel }).click();
  await expect(form.locator("[data-error]")).toBeVisible();
  expect(stays(true)).toBe(0);

  // The right stay: one live row, shown on the line with its labels.
  await input("check_out_on").fill("2026-12-13");
  await form.getByRole("button", { name: D.add.hotel }).click();
  const row = line.locator('li[data-detail-kind="hotel"]');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Winter Palace");
  await expect(row.getByText(D.fields.room_count)).toBeVisible();
  expect(stays(true)).toBe(1);
  await expectAccessible(page);

  // Removal keeps the row, inactive, and the line shows none again.
  await row.getByRole("button", { name: new RegExp(`^${D.remove}`) }).click();
  await expect(row).toHaveCount(0);
  await expect(line.getByText(D.none)).toBeVisible();
  expect(stays(true)).toBe(0);
  expect(stays(false)).toBe(1);
  await cancel(db, id);
});

// The picture is nobody's document: a drawn page with invented details (e2e/specimen-passport.txt, a JPEG kept as
// base64 text).
test("a passport picture or its two lines fill the traveller form on this device, and a doubtful one fills nothing", async ({ page, request }) => {
  test.setTimeout(180_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const id = await newBooking(db, await newCustomer(db, unique("Nour Amin")), "Sharm trip");
  const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150, p_finance_approval_required: false });
  expect(made.status()).toBe(200);
  const item = itemOf(id);
  const R = B.passportReader;

  await page.goto(`/en/app/bookings/${id}`);
  const line = page.getByTestId("booking-item");
  await line.locator("summary", { hasText: B.addTraveller }).click();
  const form = line.getByRole("form", { name: B.addTraveller });
  await form.locator("summary", { hasText: R.title }).click();
  const input = (name: string) => form.locator(`[id="${item}-${name}"]`);
  const status = form.getByTestId("passport-status");
  const holds = async (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) await expect(input(name), name).toHaveValue(value);
  };
  const lines = (number: string) => `P<EGYSPECIMEN<<NOUR<AMIN<<<<<<<<<<<<<<<<<<<<\n${number}9EGY9002144F3511303<<<<<<<<<<<<<<<2`;

  // A wrong sign in the number and in the birth date: the check digits refuse the line, and what was typed by hand stays.
  await input("firstName").fill("Typed by hand");
  await input("passport-lines").fill(lines("A41937266").replace("9002144", "9002145"));
  await form.getByRole("button", { name: R.useLines }).click();
  await expect(status).toHaveText(R.failed);
  await holds({ firstName: "Typed by hand", familyName: "", birthDate: "", passportNumber: "", passportExpiry: "" });

  // A file that is no picture is refused the same way.
  await input("passport-picture").setInputFiles({ name: "page.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a picture") });
  await expect(status).toHaveText(R.failed);
  await holds({ firstName: "Typed by hand", passportNumber: "" });

  // The right two lines fill every field.
  const passportExpiry = new Date("30 Nov 2035 UTC").toISOString().slice(0, 10);
  const details = { firstName: "NOUR AMIN", familyName: "SPECIMEN", birthDate: "1990-02-14", nationality: "EG", passportNumber: "A41937265", passportExpiry };
  await input("passport-lines").fill(lines("A41937265"));
  await form.getByRole("button", { name: R.useLines }).click();
  await expect(status).toHaveText(R.read);
  await holds(details);
  await expectAccessible(page);

  // So does the picture, and nothing leaves this device while it is read: only the reader's own files are fetched.
  for (const name of ["firstName", "familyName", "birthDate", "passportNumber", "passportExpiry"]) await input(name).fill("");
  const asked: string[] = [];
  const note = (sent: Request) => void asked.push(`${sent.method()} ${new URL(sent.url()).origin}${sent.postData() ? " with a body" : ""}`);
  page.on("request", note);
  await input("passport-picture").setInputFiles({
    name: "passport.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(readFileSync("e2e/specimen-passport.txt", "utf8"), "base64"),
  });
  await expect(status).toHaveText(R.read, { timeout: 60_000 });
  page.off("request", note);
  await holds(details);
  const own = new URL(page.url()).origin;
  expect(asked.filter((sent) => sent !== `GET ${own}` && sent !== "GET null")).toEqual([]);

  // Compared and saved by the person: the traveller is stored with these details, and the next form starts empty.
  await form.getByRole("button", { name: B.addTraveller }).click();
  await expect(line.getByTestId("traveller")).toHaveCount(1);
  await expect(form).toBeHidden();
  await line.locator("summary", { hasText: B.addTraveller }).click();
  await holds({ firstName: "", familyName: "", birthDate: "", passportNumber: "", passportExpiry: "", "passport-lines": "" });
  await expect(status).toBeEmpty();
  const stored = "p.first_name, p.family_name, p.date_of_birth, p.nationality_code, p.passport_number, p.passport_expiry_date";
  expect(sql(`select concat_ws('|', ${stored}) from public.passengers p join public.booking_item_passengers i on i.passenger_id = p.id where i.booking_item_id = '${item}'`)).toBe(
    ["NOUR AMIN", "SPECIMEN", "1990-02-14", "EG", "A41937265", passportExpiry].join("|"),
  );

  // In Arabic the panel reads right to left, its two lines stay left to right, and nothing runs off the screen.
  await page.goto(`/ar/app/bookings/${id}`);
  await line.locator("summary", { hasText: ar.Bookings.addTraveller }).click();
  const arabic = line.getByRole("form", { name: ar.Bookings.addTraveller });
  const panel = arabic.locator("details", { hasText: ar.Bookings.passportReader.title });
  if (!(await panel.evaluate((box: HTMLDetailsElement) => box.open))) await panel.locator("summary").click();
  await expect(arabic.locator(`[id="${item}-passport-lines"]`)).toHaveAttribute("dir", "ltr");
  await expect(arabic.getByRole("button", { name: ar.Bookings.passportReader.useLines })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expectAccessible(page);
  await cancel(db, id);
});

test("a branch manager issues, reissues and voids a booking; a seller is neither offered nor allowed the issue", async ({ page, browser, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const advance = (to: string) => db.rpc("advance_booking", { p_booking_id: id, p_to_status: to });
  const status = () => field(id, "booking_status_code");
  const id = await newBooking(db, await newCustomer(db, unique("Hoda Selim")), "Luxor weekend");
  expect((await advance("pending_approval")).ok()).toBe(true);

  // The branch manager (APPROVE_BOOKING, ISSUE_BOOKING, REISSUE_BOOKING, CANCEL_BOOKING) approves it on its page.
  const stewardContext = await browser.newContext();
  const steward = await stewardContext.newPage();
  await as(steward, "steward");
  await steward.goto(`/en/app/bookings/${id}`);
  await move(steward, "confirmed").click();
  await expect.poll(status).toBe("confirmed");

  // The seller starts the work; issuing it is not offered on the page, and the database refuses it when asked directly.
  await page.goto(`/en/app/bookings/${id}`);
  await move(page, "in_progress").click();
  await expect.poll(status).toBe("in_progress");
  await expect(move(page, "in_progress")).toHaveCount(0);
  await expect(move(page, "issued")).toHaveCount(0);
  expect((await advance("issued")).ok()).toBe(false);
  expect(status()).toBe("in_progress");

  // Issued, reopened for a reissue, issued again, then voided: each step from the page, one at a time.
  await steward.goto(`/en/app/bookings/${id}`);
  for (const to of ["issued", "reissue", "issued", "void"] as const) {
    await move(steward, to).click();
    await expect.poll(status).toBe(to);
    await expect(move(steward, to)).toHaveCount(0);
  }
  const events = (type: string) => count(`select count(*) from public.events where entity_type = 'booking' and entity_id = '${id}' and event_type_code = '${type}'`);
  expect(events("booking_issued")).toBe(2);
  expect(events("booking_reissue_started")).toBe(1);

  // A voided booking can only be closed, and a seller may do that.
  await page.goto(`/en/app/bookings/${id}`);
  await expect(moves(page).getByRole("button")).toHaveText([B.move.completed]);
  await stewardContext.close();
});

test("the travel itinerary prints the live services without retyping, and never a price, a cost or a cancelled service", async ({ page, browser, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customer = unique("Laila Nabil");
  const customerId = await newCustomer(db, customer);
  const id = await newBooking(db, customerId, "Aswan winter trip");
  const add = async (service: string) => {
    const made = await db.rpc("create_booking_item", { p_booking_id: id, p_service_type_code: service, p_currency_code: "EGP", p_cost_amount: 1843297, p_selling_amount: 2956183, p_finance_approval_required: false });
    expect(made.status()).toBe(200);
    return (await made.json()) as string;
  };
  const hotel = await add("hotel");
  const transport = await add("transport");
  const dropped = await add("visa");
  for (const to of ["pending", "confirmed"]) expect((await db.rpc("advance_booking_item", { p_booking_item_id: hotel, p_to_status: to })).status()).toBe(200);
  expect((await db.rpc("advance_booking_item", { p_booking_item_id: dropped, p_to_status: "cancelled", p_reason: "e2e", p_cancellation_reason_code: "customer_cancelled" })).status()).toBe(200);
  const family = unique("Nabil");
  const traveller = await db.rpc("create_passenger", { p_customer_id: customerId, p_first_name: "Laila", p_family_name: family });
  expect(traveller.status()).toBe(200);
  expect((await db.rpc("link_passenger_to_booking_item", { p_booking_item_id: hotel, p_passenger_id: await traveller.json() })).ok()).toBe(true);

  // The hotel stay is typed once, on the booking.
  await page.goto(`/en/app/bookings/${id}`);
  const D = B.serviceDetails;
  const line = page.getByTestId("booking-item").filter({ has: page.locator("summary", { hasText: D.add.hotel }) });
  await line.locator("summary", { hasText: D.add.hotel }).click();
  const form = line.getByRole("form", { name: D.add.hotel });
  const input = (name: string) => form.locator(`[id="${hotel}-hotel-${name}"]`);
  await input("hotel_name").fill("Old Cataract");
  await input("check_in_on").fill("2026-12-10");
  await input("check_out_on").fill("2026-12-13");
  await input("room_count").fill("1");
  await input("confirmation_number").fill("OC-77812");
  await form.getByRole("button", { name: D.add.hotel }).click();
  await expect.poll(() => count(`select count(*) from public.booking_item_hotel_stays where booking_item_id = '${hotel}' and is_active`)).toBe(1);

  // The booking opens its itinerary: two live services, the traveller and the hotel's own confirmation number.
  await page.goto(`/en/app/bookings/${id}`);
  await page.getByRole("link", { name: B.itinerary.title }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/bookings/${id}/itinerary$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(field(id, "booking_reference"));
  const services = page.getByTestId("itinerary-service");
  await expect(services).toHaveCount(2);
  // This booking has no dates and no destination yet: the customer's paper leaves those lines out.
  const facts = page.getByRole("region", { name: B.details }).filter({ visible: true });
  await expect(facts).toContainText(customer);
  await expect(facts.locator("dt")).toHaveText([B.customer]);
  const stay = services.filter({ hasText: "Old Cataract" });
  await expect(stay).toContainText("OC-77812");
  await expect(stay.getByRole("list", { name: B.travellers })).toContainText(family);
  await expect(stay.getByTestId("not-confirmed")).toHaveCount(0);
  // The service nobody confirmed says so: a customer must not read it as booked.
  await expect(services.getByTestId("not-confirmed")).toHaveText([B.itinerary.notConfirmed]);

  // Nothing about money reaches the page, not even in the data behind it. The page is asked for afresh: after a click the
  // document still holds the booking page's own data, where the seller may see the price.
  const answer = await page.request.get(page.url());
  expect(answer.status()).toBe(200);
  const source = await answer.text();
  expect(source).toContain("OC-77812");
  const money = [/1,?843,?297/, /2,?956,?183/];
  for (const amount of money) expect(source).not.toMatch(amount);
  await expectAccessible(page);

  // On paper it carries the company's head and names itself in both languages; the screen's buttons stay off it.
  const head = page.getByTestId("letterhead");
  await expect(head).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(head).toContainText(en.Letterhead.kind.itinerary);
  await expect(head).toContainText(ar.Letterhead.kind.itinerary);
  // The booking page left behind by the click stays in the document, hidden: neither its button nor its price is printed.
  await expect(page.getByTestId("print").filter({ visible: true })).toHaveCount(0);
  const paper = await page.locator("body").innerText();
  expect(paper).toContain("OC-77812");
  for (const amount of money) expect(paper).not.toMatch(amount);
  await page.emulateMedia({ media: "screen" });
  await expect(page.getByTestId("print").filter({ visible: true })).toHaveCount(1);

  // The hotel's own voucher: only the confirmed service offers one, and it says nothing of the rest of the trip.
  const voucher = services.getByRole("link", { name: B.itinerary.voucher });
  await expect(voucher).toHaveCount(1);
  await voucher.click();
  await expect(page).toHaveURL(new RegExp(`/itinerary\\?service=${hotel}$`));
  const vouched = page.getByTestId("itinerary-service").filter({ visible: true });
  await expect(vouched).toHaveCount(1);
  await expect(vouched).toContainText("Old Cataract");
  await expect(vouched).toContainText("OC-77812");
  await expect(vouched).toContainText(family);
  const slip = await (await page.request.get(page.url())).text();
  expect(slip).toContain("OC-77812");
  for (const secret of [...money, transport]) expect(slip).not.toMatch(secret);
  await expectAccessible(page);
  // A service nobody confirmed, a cancelled one and a made-up one have no voucher, even by address.
  for (const none of [transport, dropped, id]) {
    await page.goto(`/en/app/bookings/${id}/itinerary?service=${none}`);
    await expect(page.getByText(B.itinerary.noVoucher)).toBeVisible();
    await expect(page.getByTestId("itinerary-service")).toHaveCount(0);
    await expect(page.getByTestId("print")).toHaveCount(0);
  }

  // Another company finds no such page.
  const stranger = await browser.newContext();
  const other = await stranger.newPage();
  await as(other, "other");
  for (const address of ["", `?service=${hotel}`]) {
    await other.goto(`/en/app/bookings/${id}/itinerary${address}`);
    await expect(other.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
  }
  await stranger.close();

  // A cancelled booking prints nothing.
  expect((await cancel(db, id)).status()).toBe(200);
  await page.goto(`/en/app/bookings/${id}/itinerary`);
  await expect(page.getByText(B.itinerary.nothing)).toBeVisible();
  await expect(services).toHaveCount(0);
  await expect(page.getByTestId("print")).toHaveCount(0);
  await page.goto(`/en/app/bookings/${id}`);
  await expect(page.getByRole("link", { name: B.itinerary.title })).toHaveCount(0);
});
