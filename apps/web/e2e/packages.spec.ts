import type { APIResponse, Page } from "@playwright/test";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { expect, test } from "./fixtures";
import {
  as,
  capture,
  count,
  SINAI,
  sql,
  tokenOf,
  unfold,
  unique,
  writeError,
} from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

const S = en.Settings;
const Q = en.Quotations;

const made = async (answer: APIResponse) => {
  expect(answer.status(), await answer.text()).toBe(200);
  return (await answer.json()) as string;
};
const hotelLine = [
  {
    service_type_code: "hotel",
    price_per_person: "900",
    description: "Two nights",
  },
];
const newPackage = (name: string, lines: object[] = hotelLine) => ({
  p_package_id: null,
  p_name: name,
  p_nights: 2,
  p_currency_code: "EGP",
  p_is_active: true,
  p_lines: lines,
  p_seen_updated_at: null,
});
const versionOf = (id: string) =>
  sql(
    `select to_json(updated_at)#>>'{}' from public.trip_packages where id = '${id}'`,
  );
const packagesNamed = (name: string) =>
  count(`select count(*) from public.trip_packages where name = '${name}'`);
const linesOf = (id: string) =>
  sql(`select string_agg(service_type_code || '|' || coalesce(program_category_code, '-') || '|' || price_per_person::numeric(19,2)
    || '|' || coalesce(description, '-'), ';' order by sort_order) from public.trip_package_lines where package_id = '${id}'`);
const itemsOf = (quotation: string) =>
  sql(`select coalesce(string_agg(service_type_code || '|' || quantity::numeric(19,0) || '|' || unit_price::numeric(19,2), ';'
    order by service_type_code), '') from public.quotation_items where quotation_id = '${quotation}'`);

/** The planner signs in and turns on the second step, which every write in Settings and Quotations asks for. */
async function enrol(
  page: Page,
  project: string,
  halfway: () => Promise<void>,
) {
  await signIn(page, "en", accountEmail(project, "planner"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await halfway();
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
}

test("a manager prices a trip once, a draft quotation takes it whole, and nothing is added twice", async ({
  page,
  request,
  browser,
}) => {
  test.setTimeout(300_000);
  const name = unique("Dahab weekend");
  const refused = unique("Refused");

  // A password alone writes nothing, even for the person who may keep packages.
  await enrol(page, test.info().project.name, async () => {
    const half = api(request, await tokenOf(page.context()));
    const answer = await half.rpc("save_trip_package", newPackage(refused));
    expect(answer.ok(), await answer.text()).toBe(false);
  });
  const db = api(request, await tokenOf(page.context()));

  // Three lines, the last one a pilgrimage with its category.
  await page.goto("/en/app/settings");
  const add = await unfold(page, S.packageAdd);
  await add.getByLabel(S.packageName).fill(name);
  await add.getByLabel(S.packageNights).fill("2");
  await add.locator("#package-new-l0-service").selectOption("flight_ticket");
  await add.locator("#package-new-l0-price").fill("1500.50");
  await add.getByRole("button", { name: S.packageAddLine }).click();
  await add.locator("#package-new-l1-service").selectOption("hotel");
  await add.locator("#package-new-l1-price").fill("900");
  await add.locator("#package-new-l1-text").fill("Two nights, breakfast");
  await add.getByRole("button", { name: S.packageAddLine }).click();
  await expect(add.locator("#package-new-l2-category")).toHaveCount(0);
  await add.locator("#package-new-l2-service").selectOption("umrah");
  await add.locator("#package-new-l2-category").selectOption("standard");
  await add.locator("#package-new-l2-price").fill("100");
  await add.getByRole("button", { name: S.packageSave }).click();

  const row = page
    .getByTestId("settings-packages")
    .locator("details")
    .filter({ hasText: name });
  await expect(row).toBeVisible();
  expect(packagesNamed(name)).toBe(1);
  const id = sql(`select id from public.trip_packages where name = '${name}'`);
  expect(linesOf(id)).toBe(
    "flight_ticket|-|1500.50|-;hotel|-|900.00|Two nights, breakfast;umrah|standard|100.00|-",
  );
  await expect(row.locator("summary")).toContainText("2 nights");
  await expect(row.locator("summary")).toContainText("2,500.50");
  await expect(add.getByLabel(S.packageName)).toHaveValue("");
  await expectAccessible(page);

  // The same page open twice: the first save wins, the second is told and changes nothing.
  const other = await page.context().newPage();
  await other.goto("/en/app/settings");
  const late = await unfold(other, name);
  const form = await unfold(page, name);
  await form
    .getByRole("button", { name: S.packageRemoveLine.replace("{number}", "3") })
    .click();
  await form.getByRole("button", { name: S.packageSave }).click();
  await expect(row.locator("summary")).toContainText("2,400.50");
  expect(linesOf(id)).toBe(
    "flight_ticket|-|1500.50|-;hotel|-|900.00|Two nights, breakfast",
  );
  await late.getByLabel(S.packageNights).fill("9");
  await late.getByRole("button", { name: S.packageSave }).click();
  await expect(writeError(other)).toHaveText(en.Crm.write.error.stale);
  await other.close();
  expect(
    sql(`select nights from public.trip_packages where id = '${id}'`),
  ).toBe("2");
  expect(linesOf(id).split(";")).toHaveLength(2);

  // A draft takes the package for three travellers; the same press sent again adds nothing more.
  const customer = await made(
    await db.rpc("create_customer", {
      p_customer_type_code: "person",
      p_full_name: unique("Package buyer"),
      p_branch_id: SINAI.branch,
    }),
  );
  const draft = async () =>
    made(
      await db.rpc("create_quotation", {
        p_customer_id: customer,
        p_currency_code: "EGP",
      }),
    );
  const quotation = await draft();
  await page.goto(`/en/app/quotations/${quotation}`);
  const use = page.getByRole("form", { name: Q.usePackage });
  await use.locator("#use-package").selectOption(id);
  await use.locator("#use-travellers").fill("3");
  await expectAccessible(page);
  const press = await capture(page, () =>
    use.getByRole("button", { name: Q.usePackageAdd }).click(),
  );
  expect(itemsOf(quotation)).toBe("");
  for (let i = 0; i < 2; i++)
    expect((await press(page.request)).status()).toBeLessThan(400);
  expect(itemsOf(quotation)).toBe("flight_ticket|3|1500.50;hotel|3|900.00");
  await page.reload();
  await expect(page.getByTestId("quotation-item")).toHaveCount(2);
  await expect(
    page
      .getByTestId("quotation-item")
      .filter({ hasText: "Two nights, breakfast" }),
  ).toHaveCount(1);

  // A draft left open while the package's price changes: the old price on the screen is not taken for the new one.
  const waiting = await draft();
  await page.goto(`/en/app/quotations/${waiting}`);
  await use.locator("#use-package").selectOption(id);
  const seen = versionOf(id);
  const dearer = await db.rpc("save_trip_package", {
    ...newPackage(name, [
      { service_type_code: "flight_ticket", price_per_person: "1500.50" },
      {
        service_type_code: "hotel",
        price_per_person: "950",
        description: "Two nights, breakfast",
      },
    ]),
    p_package_id: id,
    p_seen_updated_at: seen,
  });
  expect(dearer.ok(), await dearer.text()).toBe(true);
  expect(versionOf(id)).not.toBe(seen);
  await use.getByRole("button", { name: Q.usePackageAdd }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(itemsOf(waiting)).toBe("");
  await page.reload();
  await use.locator("#use-package").selectOption(id);
  await use.getByRole("button", { name: Q.usePackageAdd }).click();
  await expect
    .poll(() => itemsOf(waiting))
    .toBe("flight_ticket|1|1500.50;hotel|1|950.00");

  // The seller may use a package but not keep one; another company can do neither, nor see it.
  for (const who of ["seller", "other"] as const) {
    const context = await browser.newContext();
    const theirs = await context.newPage();
    await as(theirs, who);
    const them = api(request, await tokenOf(context));
    const saved = await them.rpc("save_trip_package", newPackage(refused));
    expect(saved.ok(), `${who} saved a package`).toBe(false);
    if (who === "other") {
      const seen = await them.get(`trip_packages?id=eq.${id}&select=id`);
      expect(await seen.json()).toEqual([]);
      const used = await them.rpc("add_package_to_quotation", {
        p_quotation_id: quotation,
        p_package_id: id,
        p_travellers: 1,
        p_lines_seen: 2,
        p_package_seen: versionOf(id),
      });
      expect(used.ok(), "another company used the package").toBe(false);
      expect(await used.text()).toContain("not in your tenant");
    }
    await context.close();
  }
  expect(packagesNamed(refused)).toBe(0);
  expect(itemsOf(quotation)).toBe("flight_ticket|3|1500.50;hotel|3|900.00");

  // Retired: it says so in Settings, a new draft no longer offers it, and a direct call is refused.
  await page.goto("/en/app/settings");
  const retire = await unfold(page, name);
  await retire.getByLabel(S.packageActive).uncheck();
  await retire.getByRole("button", { name: S.packageSave }).click();
  await expect(row.locator("summary")).toContainText(S.packageRetired);
  const second = await draft();
  await page.goto(`/en/app/quotations/${second}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.locator("#use-package option").filter({ hasText: name }),
  ).toHaveCount(0);
  const direct = await db.rpc("add_package_to_quotation", {
    p_quotation_id: second,
    p_package_id: id,
    p_travellers: 1,
    p_lines_seen: 0,
    p_package_seen: versionOf(id),
  });
  expect(direct.ok()).toBe(false);
  expect(await direct.text()).toContain("retired");
  expect(itemsOf(second)).toBe("");

  await page.goto("/ar/app/settings");
  await expect(
    page.getByRole("heading", { name: ar.Settings.packages }),
  ).toBeVisible();
  await expect(
    page
      .getByTestId("settings-packages")
      .locator("details")
      .filter({ hasText: name }),
  ).toContainText(ar.Settings.packageRetired);
  await expectAccessible(page);
});
