import type { APIResponse, Page } from "@playwright/test";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { expect, test } from "./fixtures";
import { as, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

const T = en.Seasons;
const made = async (answer: APIResponse) => {
  expect(answer.status(), await answer.text()).toBe(200);
  return (await answer.json()) as string;
};
const refused = async (answer: APIResponse) => expect(answer.ok(), await answer.text()).toBe(false);

test("a manager types a season's places, sellers see what the bookings leave, and nothing is typed twice", async ({ page, request, browser }) => {
  test.setTimeout(300_000);
  // Each project has a season of its own, far away, so neither run's pilgrims are counted in the other's.
  const far = test.info().project.name === "desktop" ? 400 : 500;
  const day = (offset: number) => sql(`select (now() at time zone 'Africa/Cairo')::date + ${far + offset}`);
  const season = unique("Season");
  const row = { service_type_code: "umrah", season_label: season, departs_from: day(0), departs_to: day(30), places: 9, source_reference: "Letter 7" };
  const kept = (rest = "") => count(`select count(*) from public.pilgrimage_season_places where season_label = '${season}' ${rest}`);

  // A password alone writes nothing, even for the person who may type the number.
  await signIn(page, "en", accountEmail(test.info().project.name, "registrar"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  const tenant = sql(`select tenant_id from public.branches where id = '${SINAI.branch}'`);
  await refused(await api(request, await tokenOf(page.context())).post("pilgrimage_season_places", { ...row, tenant_id: tenant }));
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
  const db = api(request, await tokenOf(page.context()));

  await page.goto("/en/app/bookings");
  await page.getByRole("link", { name: en.Bookings.seasons }).click();
  await expect(page).toHaveURL(/\/en\/app\/bookings\/seasons$/);
  const form = page.getByRole("form", { name: T.add });
  const press = () => form.getByRole("button", { name: T.add }).click();
  const fill = async (places: string, to = 30) => {
    await form.locator("#places-service").selectOption("umrah");
    await form.locator("#places-season").fill(season);
    await form.locator("#places-count").fill(places);
    await form.locator("#places-from").fill(day(0));
    await form.locator("#places-to").fill(day(to));
    await form.locator("#places-source").fill("Letter 7");
  };

  // A season that ends before it starts is refused, and the form keeps what was typed.
  await fill("3", -1);
  await press();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.invalid);
  await expect(form.locator("#places-season")).toHaveValue(season);
  await expect(form.locator("#places-service")).toHaveValue("umrah");
  expect(kept()).toBe(0);
  await form.locator("#places-to").fill(day(30));
  await press();
  const list = page.getByTestId("season-list");
  const mine = list.getByRole("listitem").filter({ hasText: season });
  await expect(mine).toHaveCount(1);
  const figures = async (where: Page, places: string, confirmed: string, arranging: string, left: string) => {
    const line = where.getByTestId("season-list").getByRole("listitem").filter({ hasText: season });
    await expect(line.getByTestId("season-places")).toHaveText(places);
    await expect(line.getByTestId("season-confirmed")).toHaveText(confirmed);
    await expect(line.getByTestId("season-arranging")).toHaveText(arranging);
    await expect(line.getByTestId("season-left")).toHaveText(left);
  };
  await figures(page, "3", "0", "0", "3");
  await expect(mine).toContainText(T.allCategories);
  await expect(mine).toContainText("Letter 7");
  await expectAccessible(page);

  // The same number sent again is one number; another number for the same season is refused, and says why.
  await fill("3");
  await press();
  await expect(form.getByTestId("settings-saved")).toHaveText(en.Settings.saved);
  await expect(form.locator("#places-season")).toHaveValue("");
  expect(kept()).toBe(1);
  await fill("8");
  await press();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.seasonTaken);
  expect(kept()).toBe(1);

  // Two bookings inside the season: one confirmed with three pilgrims, one still being arranged with one.
  const customer = await made(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Pilgrim family"), p_branch_id: SINAI.branch }));
  const trip = async (offset: number, pilgrims: number) => {
    const booking = await made(
      await db.rpc("create_booking", {
        p_customer_id: customer,
        p_title: unique("Umrah"),
        p_branch_id: SINAI.branch,
        p_department_id: SINAI.sales,
        p_travel_start_date: day(offset),
        p_travel_end_date: day(offset + 7),
      }),
    );
    const item = await made(await db.rpc("create_booking_item", { p_booking_id: booking, p_service_type_code: "umrah", p_currency_code: "EGP", p_cost_amount: 100, p_selling_amount: 150 }));
    for (let i = 0; i < pilgrims; i += 1) {
      const pilgrim = await made(await db.rpc("create_passenger", { p_customer_id: customer, p_first_name: "Pilgrim", p_family_name: unique("Saleh") }));
      // On the service's own list and on a programme row: still one place.
      const linked = await db.rpc("link_passenger_to_booking_item", { p_booking_item_id: item, p_passenger_id: pilgrim });
      expect(linked.ok(), await linked.text()).toBe(true);
      const added = await db.post("booking_item_pilgrimages", { tenant_id: tenant, booking_item_id: item, passenger_id: pilgrim, program_category_code: "economy" });
      expect(added.status(), await added.text()).toBe(201);
    }
    return item;
  };
  const confirmed = await trip(0, 3);
  await trip(30, 1);
  await trip(31, 1);
  await trip(5, 0);
  sql(`update public.booking_items set base_status_code = 'confirmed' where id = '${confirmed}'`);
  await page.reload();
  await figures(page, "3", "3", "1", T.over.replace("{count, number}", "1"));
  await expect(mine).toContainText("1 service is missing a pilgrim's name or category");

  // A seller reads the same board, and has nothing to type or to switch off.
  const context = await browser.newContext();
  const seller = await context.newPage();
  await as(seller, "seller");
  await seller.goto("/en/app/bookings/seasons");
  await figures(seller, "3", "3", "1", T.over.replace("{count, number}", "1"));
  await expect(seller.getByRole("form", { name: T.add })).toHaveCount(0);
  await expect(seller.getByTestId("season-list").getByRole("button")).toHaveCount(0);
  const theirs = api(request, await tokenOf(context));
  await refused(await theirs.post("pilgrimage_season_places", { ...row, season_label: `${season} seller`, tenant_id: tenant }));
  await seller.goto("/ar/app/bookings/seasons");
  await expect(seller.getByRole("heading", { level: 1 })).toHaveText(ar.Seasons.title);
  await expectAccessible(seller);
  await context.close();

  // The wrong number is switched off: it leaves the board, stays on record, and the right one takes its place.
  await mine.getByRole("button").click();
  await expect(mine).toHaveCount(0);
  expect(kept("and not is_active")).toBe(1);
  await fill("8");
  await press();
  await figures(page, "8", "3", "1", "4");
  await mine.getByRole("button").click();
  await expect(mine).toHaveCount(0);
  expect(kept("and is_active")).toBe(0);
});
