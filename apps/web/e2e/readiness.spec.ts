import { randomUUID } from "node:crypto";

import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { expect, test, type Page } from "./fixtures";
import { as, count, leadBody, SINAI, sql, tokenOf, unfold, unique } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

// Step 2 of the plan: the readiness light, the deadlines, the next follow-up and branch hours.
// Every test makes its own customer, booking, branch or holiday, so a neighbour cannot change its count.

type Db = ReturnType<typeof api>;
const D = en.Bookings.serviceDetails;
const A = en.Admin;

/** The day in Cairo, n days from now, as a date input writes it. */
const day = (n: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(Date.now() + n * 86_400_000));

const made = async (answer: Awaited<ReturnType<Db["rpc"]>>) => {
  expect(answer.status(), await answer.text()).toBe(200);
  return (await answer.json()) as string;
};

/** A booking with one service line on it, not yet described. */
async function newBooking(db: Db, title: string, service: "hotel" | "flight_ticket") {
  const customer = await made(
    await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: title, p_branch_id: SINAI.branch }),
  );
  const id = await made(
    await db.rpc("create_booking", {
      p_customer_id: customer,
      p_title: title,
      p_branch_id: SINAI.branch,
      p_department_id: SINAI.sales,
    }),
  );
  await made(
    await db.rpc("create_booking_item", {
      p_booking_id: id,
      p_service_type_code: service,
      p_currency_code: "EGP",
      p_cost_amount: 100,
      p_selling_amount: 150,
    }),
  );
  const cancel = () => db.rpc("advance_booking", { p_booking_id: id, p_to_status: "cancelled", p_reason: "e2e cleanup" });
  return { id, item: sql(`select id from public.booking_items where booking_id = '${id}'`), cancel };
}

/** Opens the details form of the booking's only line and fills it. */
async function describe(page: Page, kind: "hotel" | "flight", item: string, values: Record<string, string>) {
  const line = page.getByTestId("booking-item");
  const form = line.getByRole("form", { name: D.add[kind] });
  if (!(await form.isVisible())) await line.locator("summary", { hasText: D.add[kind] }).click();
  for (const [name, value] of Object.entries(values)) {
    const field = form.locator(`[id="${item}-${kind}-${name}"]`);
    if ((await field.evaluate((el) => el.tagName)) === "SELECT") await field.selectOption(value);
    else await field.fill(value);
  }
  await form.getByRole("button", { name: D.add[kind] }).click();
  return form;
}

test("the light says what the checklist says, from no date to urgent, and goes out with the booking", async ({
  page,
  request,
}) => {
  test.setTimeout(150_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const title = unique("Light");
  const booking = await newBooking(db, title, "hotel");
  const light = page.getByTestId("readiness").first();

  await page.goto(`/en/app/bookings/${booking.id}`);
  await expect(light).toHaveAttribute("data-state", "no_date");
  await expect(light).toHaveText(en.Bookings.readiness.no_date);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1e293b");

  await describe(page, "hotel", booking.item, {
    hotel_name: title,
    check_in_on: day(5),
    check_out_on: day(8),
    room_count: "1",
  });
  await expect(page.locator('li[data-detail-kind="hotel"]')).toHaveCount(1);
  await page.reload();
  await expect(light).toHaveAttribute("data-state", "urgent");

  // The number on the light, the sentence over the checklist and the database are one number.
  const [row] = (await (await db.rpc("bookings_readiness", { p_booking_ids: [booking.id] })).json()) as {
    open_count: number;
    travel_on: string;
  }[];
  expect(row.open_count).toBeGreaterThan(0);
  expect(row.travel_on).toBe(day(5));
  await expect(light).toContainText(String(row.open_count));
  await expect(page.getByTestId("checklist-summary")).toContainText(String(row.open_count));
  await expect(page.getByTestId("checklist-summary")).not.toContainText("Everything is ready");
  await expectAccessible(page);

  await page.goto("/en/app/bookings");
  const inList = page.locator("tr, li").filter({ hasText: title }).getByTestId("readiness").filter({ visible: true });
  await expect(inList.first()).toHaveAttribute("data-state", "urgent");
  await page.goto("/ar/app/bookings");
  await expect(inList.first()).toHaveAttribute("data-state", "urgent");
  await expectAccessible(page);

  expect((await booking.cancel()).status()).toBe(200);
  await page.goto(`/en/app/bookings/${booking.id}`);
  await expect(page.getByTestId("booking-item").first()).toBeVisible();
  await expect(page.getByTestId("readiness")).toHaveCount(0);
  await expect(page.getByTestId("check")).toHaveCount(0);

  // A void or refunded booking is not told to get ready either. No screen makes one from here, so the state is set by hand.
  for (const state of ["void", "refunded"]) {
    sql(`update public.bookings set booking_status_code = '${state}' where id = '${booking.id}'`);
    await page.goto(`/en/app/bookings/${booking.id}`);
    await expect(page.getByTestId("booking-item").first()).toBeVisible();
    await expect(page.getByTestId("readiness")).toHaveCount(0);
    await expect(page.getByTestId("check")).toHaveCount(0);
  }
});

test("travellers of one service on different flights are asked about, in both languages, until the flights are the same", async ({
  page,
  request,
}) => {
  test.setTimeout(150_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const booking = await newBooking(db, unique("Flights"), "flight_ticket");
  const customer = sql(`select customer_id from public.bookings where id = '${booking.id}'`);
  const travellers = await Promise.all(
    ["Omar", "Nour"].map(async (first) => {
      const id = await made(
        await db.rpc("create_passenger", { p_customer_id: customer, p_first_name: first, p_family_name: unique("Saleh") }),
      );
      const linked = await db.rpc("link_passenger_to_booking_item", { p_booking_item_id: booking.item, p_passenger_id: id });
      expect(linked.ok(), await linked.text()).toBe(true);
      return id;
    }),
  );
  const flight = {
    segment_number: "1",
    airline_code: "MS",
    flight_number: "986",
    origin_airport_code: "CAI",
    destination_airport_code: "JED",
  };
  const question = page.getByTestId("check").filter({ hasText: "CAI-JED" }).and(page.locator('[data-ok="false"]'));

  await page.goto(`/en/app/bookings/${booking.id}`);
  await describe(page, "flight", booking.item, { ...flight, departs_at: `${day(30)}T10:00`, passenger_id: travellers[0] });
  await expect(page.locator('li[data-detail-kind="flight"]')).toHaveCount(1);
  await describe(page, "flight", booking.item, { ...flight, departs_at: `${day(31)}T10:00`, passenger_id: travellers[1] });
  await expect(page.locator('li[data-detail-kind="flight"]')).toHaveCount(2);

  // The two flights have no ticket yet, and one more line asks about the difference.
  await page.reload();
  const asked = en.Bookings.checklist.reason.flights_differ;
  await expect(question.filter({ hasText: asked })).toHaveCount(1);
  await expect(question).toHaveCount(3);
  await expectAccessible(page);
  await page.goto(`/ar/app/bookings/${booking.id}`);
  await expect(question.filter({ hasText: ar.Bookings.checklist.reason.flights_differ })).toHaveCount(1);

  sql(`update public.booking_item_flight_segments set departs_at = departs_at - interval '1 day' where booking_item_id = '${booking.item}' and passenger_id = '${travellers[1]}'`);
  await page.goto(`/en/app/bookings/${booking.id}`);
  await expect(question).toHaveCount(2);
  await expect(question.filter({ hasText: asked })).toHaveCount(0);
  expect((await booking.cancel()).status()).toBe(200);
});

test("a hotel deadline after the check-in is refused, a right one is kept and stands on the agenda", async ({
  page,
  request,
}) => {
  test.setTimeout(150_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const title = unique("Deadline");
  const booking = await newBooking(db, title, "hotel");
  const kept = () =>
    sql(
      `select count(*) || '|' || count(option_expires_at) || '|' || count(free_cancellation_ends_at)
         from public.booking_item_hotel_stays where booking_item_id = '${booking.item}'`,
    );

  await page.goto(`/en/app/bookings/${booking.id}`);
  const stay = { hotel_name: title, check_in_on: day(40), check_out_on: day(43), room_count: "1" };
  const form = await describe(page, "hotel", booking.item, {
    ...stay,
    option_expires_at: `${day(1)}T12:00`,
    free_cancellation_ends_at: `${day(41)}T12:00`,
  });
  await expect(form.locator("[data-error]").first()).toBeVisible();
  expect(kept()).toBe("0|0|0");

  await describe(page, "hotel", booking.item, {
    ...stay,
    option_expires_at: `${day(1)}T12:00`,
    free_cancellation_ends_at: `${day(2)}T12:00`,
  });
  await expect(page.locator('li[data-detail-kind="hotel"]')).toHaveCount(1);
  expect(kept()).toBe("1|1|1");

  await page.goto("/en/app/agenda");
  const line = page.locator("tr, li").filter({ hasText: title }).filter({ visible: true });
  await expect(line.filter({ hasText: "Free hotel cancellation ends" }).first()).toBeVisible();
  await booking.cancel();
});

test("the next follow-up of a lead is its earliest open follow-up task, and nothing once it is done", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const title = unique("Follow-up");
  const lead = await made(
    await db.rpc("create_lead", leadBody(title)),
  );
  const follow = async (days: number) =>
    made(
      await db.rpc("create_task", {
        p_title: `${title} +${days}`,
        p_task_type_code: "follow_up",
        p_due_at: `${day(days)}T09:00:00Z`,
        p_related_entity_type: "lead",
        p_related_entity_id: lead,
      }),
    );
  const next = page.locator("dt", { hasText: en.Crm.followUp }).locator("xpath=following-sibling::dd[1]");
  const dayOf = (n: number) => new RegExp(`\\b0?${Number(day(n).slice(8))}\\b`);

  await page.goto(`/en/app/leads/${lead}`);
  const empty = (await next.innerText()).trim();
  const later = await follow(9);
  const sooner = await follow(4);
  await page.reload();
  await expect(next).toHaveText(dayOf(4));

  const finish = async (task: string) => {
    for (const status of ["in_progress", "completed"])
      expect((await db.rpc("advance_task", { p_task_id: task, p_to_status: status })).status()).toBe(204);
  };
  await finish(sooner);
  await page.reload();
  await expect(next).toHaveText(dayOf(9));
  await finish(later);
  await page.reload();
  expect(empty).not.toMatch(/\d/);
  await expect(next).toHaveText(empty);
});

test("the owner sets a branch's hours and a holiday; one factor or an employee cannot", async ({
  browser,
  page,
  request,
}) => {
  test.setTimeout(300_000);
  const holiday = unique("Holiday");
  const branchName = unique("Hours");
  const tenant = sql(`select tenant_id from public.branches where id = '${SINAI.branch}'`);
  const holidays = () => count(`select count(*) from public.holidays where name = '${holiday}'`);
  const entry = { tenant_id: tenant, name: holiday, holiday_date: day(400) };

  await signIn(page, "en", accountEmail(test.info().project.name, "scheduler"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  // The password alone: the same person, before the second step.
  const half = api(request, await tokenOf(page.context()));
  expect((await half.post("holidays", entry)).ok()).toBe(false);
  expect((await half.rpc("set_branch_hours", { p_branch_id: SINAI.branch, p_periods: [] })).ok()).toBe(false);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  const staffContext = await browser.newContext();
  const staffPage = await staffContext.newPage();
  await as(staffPage, "seller");
  const employee = api(request, await tokenOf(staffContext));
  expect((await employee.post("holidays", entry)).ok()).toBe(false);
  expect((await employee.rpc("set_branch_hours", { p_branch_id: SINAI.branch, p_periods: [] })).ok()).toBe(false);
  await staffContext.close();
  expect(holidays()).toBe(0);

  const db = api(request, await tokenOf(page.context()));
  const branch = await made(
    await db.rpc("create_branch", { p_name: branchName, p_slug: `hours-${randomUUID().slice(0, 8)}` }),
  );
  const periods = () => count(`select count(*) from public.branch_business_hours where branch_id = '${branch}'`);
  await page.goto("/en/app/admin/branches");
  const card = page.getByTestId("branch-card").filter({ hasText: branchName });
  const label = A.hoursNamed.replace("{name}", branchName);
  await expect(card.getByTestId("branch-hours")).toContainText(A.hoursNone);

  const hours = card.getByRole("form", { name: label });
  const time = (d: number, edge: string) => hours.locator(`[id="d${d}p0${edge}-${branch}"]`);
  const save = () => hours.getByRole("button", { name: A.saveChanges }).click();
  await unfold(page, label, card);
  await hours.locator('[name="always"]').uncheck();
  await save();
  await expect(hours.locator("[data-error]")).toContainText(A.hoursInvalid);
  expect(periods()).toBe(0);

  // Half a shift is refused. (A shift that closes before it opens is a night shift, so it is allowed.)
  await time(0, "opens").fill("17:00");
  await save();
  await expect(hours.locator("[data-error]")).toContainText(A.hoursInvalid);
  expect(periods()).toBe(0);

  await time(0, "opens").fill("09:00");
  await time(0, "closes").fill("17:00");
  await save();
  await expect(card.getByTestId("branch-hours")).not.toContainText(A.hoursNone);
  expect(periods()).toBe(1);
  await expectAccessible(page);

  await unfold(page, label, card);
  await hours.locator('[name="always"]').check();
  await save();
  await expect(card.getByTestId("branch-hours")).toContainText(A.hoursNone);
  expect(periods()).toBe(0);

  const row = page.getByTestId("holiday-row").filter({ hasText: holiday });
  await unfold(page, A.holidayAdd);
  const add = page.getByRole("form", { name: A.holidayAdd });
  await add.locator("#holidayName").fill(holiday);
  await add.locator("#holidayDate").fill(day(400));
  await add.getByRole("button", { name: A.holidayAdd }).click();
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(A.holidayWholeCompany);
  expect(holidays()).toBe(1);
  // The same day, place and name once more stays one holiday, now every year.
  await page.goto("/en/app/admin/branches");
  await unfold(page, A.holidayAdd);
  await add.locator("#holidayName").fill(holiday);
  await add.locator("#holidayDate").fill(day(400));
  await add.locator("#recurring").check();
  await add.getByRole("button", { name: A.holidayAdd }).click();
  await expect(row).toContainText(A.holidayYearlyMark);
  await expect(row).toHaveCount(1);
  expect(holidays()).toBe(1);
  await page.goto("/ar/app/admin/branches");
  await expect(row).toHaveCount(1);
  await expectAccessible(page);
  await page.goto("/en/app/admin/branches");
  await page.getByRole("button", { name: A.holidayRemoveNamed.replace("{name}", holiday) }).click();
  await expect(row).toHaveCount(0);
  expect(holidays()).toBe(0);

  // History names each change once, with what stood before and after, newest first.
  const told = (about: string) => page.getByTestId("activity-entry").filter({ hasText: about }).getByTestId("activity-field");
  const [F, none] = [en.Activity.field, en.Activity.notSet];
  await page.goto("/en/app/admin/activity?event=branch_hours_changed");
  await expect(told(branchName)).toHaveText([`${F.day_0}: 09:00-17:00 → ${none}`, `${F.day_0}: ${none} → 09:00-17:00`]);
  await page.goto("/en/app/admin/activity?event=holiday_changed");
  await expect(told(holiday).filter({ hasText: holiday })).toHaveText([`${F.name}: ${holiday} → ${none}`, `${F.name}: ${none} → ${holiday}`]);
  await page.goto("/ar/app/admin/activity?event=branch_hours_changed");
  await expect(told(branchName).first().locator("bdi").first()).toHaveText("09:00-17:00");
  await expectAccessible(page);

  // Hours that came in another way, five shifts on one day and one to the second, survive a save that changes nothing.
  const stored = () =>
    sql(
      `select string_agg(opens_at || '-' || closes_at, ' ' order by opens_at)
         from public.branch_business_hours where branch_id = '${branch}'`,
    );
  const shifts = ["06:00:30", "08:00", "10:00", "12:00", "14:00"].map((opens) => ({
    day: 2,
    opens,
    closes: `${opens.slice(0, 2)}:45`,
  }));
  expect((await db.rpc("set_branch_hours", { p_branch_id: branch, p_periods: shifts })).ok()).toBe(true);
  const before = stored();
  expect(before.split(" ")).toHaveLength(5);
  await page.goto("/en/app/admin/branches");
  await unfold(page, label, card);
  const sent = page.waitForResponse((r) => r.request().method() === "POST");
  await save();
  expect((await sent).ok()).toBe(true);
  await expect(hours.locator("[data-error]")).toHaveCount(0);
  expect(stored()).toBe(before);

  // A branch with only a closed day is closed, not always open.
  expect((await db.rpc("set_branch_hours", { p_branch_id: branch, p_periods: [] })).ok()).toBe(true);
  expect((await db.post("branch_business_hours", { tenant_id: tenant, branch_id: branch, day_of_week: 5, is_closed: true })).ok()).toBe(true);
  await page.goto("/en/app/admin/branches");
  await expect(card.getByTestId("branch-hours")).toBeVisible();
  await expect(card.getByTestId("branch-hours")).not.toContainText(A.hoursNone);
});
