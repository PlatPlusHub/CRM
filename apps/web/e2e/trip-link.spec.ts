import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { randomInt } from "node:crypto";
import { expect, scriptless, test } from "./fixtures";
import { as, count, SINAI, sql, tokenOf, unique } from "./staff";
import { api, expectAccessible } from "./support";

const T = en.Trip;
const REFERENCE = "SECRETPNR";
const PRICE = "9876.5";

const day = (n: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(Date.now() + n * 86_400_000));

test("a customer opens the trip link signed out, sees only the trip, and loses it when it is stopped", async ({ page, request, browser }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const made = async (answer: Awaited<ReturnType<typeof db.rpc>>) => {
    expect(answer.status(), await answer.text()).toBe(200);
    return (await answer.json()) as string;
  };
  // A number of this run's own: one that another customer already holds is not this customer's, and gets no message.
  const PHONE = `+2010${randomInt(10_000_000, 99_999_999)}`;
  const name = unique("Hidden Customer");
  const title = unique("Hidden Title");
  const hotel = unique("Sea View");
  const customer = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch }));
  await made(await db.rpc("add_customer_contact_method", { p_customer_id: customer, p_contact_method_type_code: "primary_phone", p_value: PHONE, p_is_primary: true }));
  const booking = await made(
    await db.rpc("create_booking", {
      p_customer_id: customer,
      p_title: title,
      p_branch_id: SINAI.branch,
      p_department_id: SINAI.sales,
      p_travel_start_date: day(20),
      p_travel_end_date: day(25),
      p_destination_country_code: "TR",
      p_destination_city: "Istanbul",
    }),
  );
  for (const service of ["flight_ticket", "hotel"])
    await made(await db.rpc("create_booking_item", { p_booking_id: booking, p_service_type_code: service, p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: Number(PRICE) }));
  const item = (service: string) => `(select id from public.booking_items where booking_id = '${booking}' and service_type_code = '${service}')`;
  sql(`insert into public.booking_item_flight_segments (tenant_id, booking_item_id, segment_number, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, booking_reference)
    select tenant_id, id, 1, 'MS', '737', 'CAI', 'IST', '${day(20)} 13:30 Africa/Cairo', '${REFERENCE}' from public.booking_items where id = ${item("flight_ticket")}`);
  sql(`insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, city, country_code, check_in_on, check_out_on, confirmation_number)
    select tenant_id, id, '${hotel}', 'Istanbul', 'TR', '${day(20)}', '${day(25)}', '${REFERENCE}' from public.booking_items where id = ${item("hotel")}`);

  // The staff side: make one, and its address is shown once.
  await page.goto(`/en/app/bookings/${booking}`);
  const card = page.getByTestId("trip-link");
  await expect(card.getByRole("status")).toHaveText(T.staff.none);
  await expect(card.getByRole("button", { name: T.staff.stop })).toHaveCount(0);
  await card.getByRole("button", { name: T.staff.make }).click();
  const address = card.getByLabel(T.staff.address);
  await expect(address).toHaveValue(/\/en\/trip\/[0-9a-f]{32}$/);
  await expect(card.getByRole("status")).toContainText("One link is working");
  const url = await address.inputValue();
  const code = url.slice(-32);
  expect(count(`select count(*) from public.trip_links where booking_id = '${booking}' and code_hash = extensions.digest('${code}', 'sha256') and stopped_at is null`)).toBe(1);
  for (const [language, label] of Object.entries(T.staff.language)) {
    const href = new URL((await card.getByRole("link", { name: label }).getAttribute("href")) as string);
    expect(href.origin + href.pathname).toBe(`https://wa.me/${PHONE.slice(1)}`);
    expect(href.searchParams.get("text")).toContain(url.replace("/en/trip/", `/${language}/trip/`));
  }
  await expectAccessible(page);
  await page.reload();
  await expect(card.getByRole("status")).toContainText("One link is working");
  await expect(address).toHaveCount(0);

  // The customer's side: another browser with no session, and no JavaScript.
  const visitor = await browser.newContext({ javaScriptEnabled: false });
  const phone = await visitor.newPage();
  scriptless.add(phone);
  const answer = await phone.goto(url);
  expect(answer?.status()).toBe(200);
  // No copy is kept on the way or in the browser, so a stopped link is closed at the next opening.
  expect(answer?.headers()["cache-control"]).toMatch(/no-store/);
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText(/Istanbul/);
  await expect(phone.getByText(hotel)).toBeVisible();
  await expect(phone.getByText("MS737")).toBeVisible();
  await expect(phone.getByText(/1:30\sPM/)).toBeVisible();
  await expect(phone.locator("[data-confirmed]")).toHaveText([T.arranging, T.arranging]);
  await expect(phone.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(phone.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
  // The whole answer, its scripts included, holds nothing the page does not say.
  const sent = (await answer?.text()) ?? "";
  const reference = sql(`select booking_reference from public.bookings where id = '${booking}'`);
  for (const secret of [name, title, REFERENCE, reference, PRICE, "9,876", booking, customer]) expect(sent.includes(secret), secret).toBe(false);
  await phone.goto(url.replace("/en/trip/", "/ar/trip/"));
  await expect(phone.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(phone.getByRole("heading", { level: 2, name: ar.Trip.services })).toBeVisible();
  expect(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // A wrong address and a stopped one say the same thing.
  const closed = async (to: string) => {
    await phone.goto(to);
    await expect(phone.getByTestId("trip-closed")).toContainText(T.closed);
    await expect(phone.getByText(hotel)).toHaveCount(0);
    return phone.getByTestId("trip-closed").innerText();
  };
  const wrong = await closed(url.replace(code, "0".repeat(32)));
  await card.getByRole("button", { name: T.staff.stop }).click();
  await expect(card.getByRole("status")).toHaveText(T.staff.none);
  expect(await closed(url)).toBe(wrong);
  expect(await closed(url.replace(code, "not-a-code"))).toBe(wrong);
  await visitor.close();

  // With JavaScript the public page passes the accessibility check too.
  await card.getByRole("button", { name: T.staff.make }).click();
  await expect(address).toHaveValue(/\/en\/trip\/[0-9a-f]{32}$/);
  await page.goto(await address.inputValue());
  await expect(page.getByText(hotel)).toBeVisible();
  await expectAccessible(page);
  await db.rpc("advance_booking", { p_booking_id: booking, p_to_status: "cancelled", p_reason: "e2e cleanup" });
  await page.reload();
  await expect(page.getByTestId("trip-closed")).toBeVisible();
});

test("a finished trip's link can still be stopped, and a number another customer holds gets no message", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const made = async (answer: Awaited<ReturnType<typeof db.rpc>>) => {
    expect(answer.status(), await answer.text()).toBe(200);
    return (await answer.json()) as string;
  };
  const shared = `+2011${randomInt(10_000_000, 99_999_999)}`;
  const newCustomer = async () => {
    const id = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Family phone"), p_branch_id: SINAI.branch }));
    await made(await db.rpc("add_customer_contact_method", { p_customer_id: id, p_contact_method_type_code: "primary_phone", p_value: shared, p_is_primary: true }));
    return id;
  };
  const [, customer] = [await newCustomer(), await newCustomer()];
  expect(sql(`select primary_phone is null from public.customers where id = '${customer}'`)).toBe("t");
  const booking = await made(
    await db.rpc("create_booking", { p_customer_id: customer, p_title: unique("Finished trip"), p_branch_id: SINAI.branch, p_department_id: SINAI.sales, p_travel_start_date: day(1), p_travel_end_date: day(5) }),
  );
  await page.goto(`/en/app/bookings/${booking}`);
  const card = page.getByTestId("trip-link");
  await card.getByRole("button", { name: T.staff.make }).click();
  await expect(card.getByLabel(T.staff.address)).toHaveValue(/\/en\/trip\/[0-9a-f]{32}$/);
  for (const label of Object.values(T.staff.language)) await expect(card.getByRole("link", { name: label })).toHaveCount(0);
  await expect(page.getByTestId("whatsapp")).toHaveCount(0);

  // Saved as this customer's WhatsApp the number is still the other one's; a WhatsApp number of their own brings the messages back.
  const whatsapp = await made(await db.rpc("add_customer_contact_method", { p_customer_id: customer, p_contact_method_type_code: "whatsapp", p_value: shared, p_is_primary: true }));
  await page.reload();
  await expect(card.getByRole("status")).toContainText("One link is working");
  await expect(page.getByTestId("whatsapp")).toHaveCount(0);
  const own = `+2012${randomInt(10_000_000, 99_999_999)}`;
  sql(`update public.customer_contact_methods set value = '${own}' where id = '${whatsapp}'`);
  await page.reload();
  await page.getByTestId("whatsapp").click();
  const messages = page.getByRole("menuitem");
  await expect(messages.first()).toBeVisible();
  for (const message of await messages.all()) await expect(message).toHaveAttribute("href", new RegExp(`^https://wa\\.me/${own.slice(1)}\\?text=.+`));

  const advance = async (to: string) => {
    const moved = await db.rpc("advance_booking", { p_booking_id: booking, p_to_status: to });
    expect(moved.ok(), await moved.text()).toBe(true);
  };
  await advance("pending_approval");
  sql(`update public.bookings set booking_status_code = 'confirmed' where id = '${booking}'`);
  for (const to of ["in_progress", "completed"]) await advance(to);
  await page.reload();
  await expect(card.getByRole("status")).toContainText("One link is working");
  await expect(card.getByRole("button", { name: T.staff.make })).toHaveCount(0);
  await expectAccessible(page);
  await card.getByRole("button", { name: T.staff.stop }).click();
  await expect(card).toHaveCount(0);
  expect(count(`select count(*) from public.trip_links where booking_id = '${booking}' and stopped_at is null`)).toBe(0);
});
