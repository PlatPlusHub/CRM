import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { COMPANY_LISTS } from "../src/lib/labels";
import { expect, test } from "./fixtures";
import { as, sql, unique, userId, writeError } from "./staff";
import { closeNav, expectAccessible, freshCode, navLink, signIn } from "./support";

// F4: the control panel. Its accounts are CEOs of Sinai Trips (high risk, so TOTP is enrolled inline and each account
// signs in once, in one test). Every write is read back from the database, and a refused one never says it was saved.
const F = en.Features;
const PATH = "/en/app/admin/features";
const L = en.Lists;
const LOG = en.Activity;

async function enrol(page: Page, who: "controller" | "curator") {
  await signIn(page, "en", accountEmail(test.info().project.name, who), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
}

/** The lists the database lets a company change. The app may know one more, a version ahead, and then does not show it. */
const changeable = () => sql("select code from public.catalog_types where ownership_type = 'tenant_extendable_system' and is_active").split(/\r?\n/).sort();

test("every list the database lets a company change has a page and a name", () => {
  const lists = changeable();
  expect(lists.length).toBeGreaterThan(7);
  expect(lists.filter((code) => !Object.hasOwn(COMPANY_LISTS, code))).toEqual([]);
  // The one list named a version early.
  expect(Object.keys(COMPANY_LISTS).filter((code) => !lists.includes(code) && code !== "expense_category")).toEqual([]);
  for (const messages of [en, ar]) expect(lists.filter((code) => !Object.hasOwn(messages.Lists.list, code))).toEqual([]);
});

test("every event the company can record has a name in both languages", () => {
  const codes = sql("select code from public.catalog_values where catalog_type_code = 'event_type' and is_active").split(/\r?\n/);
  for (const messages of [en, ar]) expect(codes.filter((code) => !Object.hasOwn(messages.Crm.event, code))).toEqual([]);
});

/** Every feature a company can switch: the platform keeps its own two, about the subscription. */
const switchable = () =>
  sql("select key from public.permissions where is_active and key not in ('MANAGE_SUBSCRIPTION', 'REVIEW_SUBSCRIPTION_PAYMENT') order by key collate \"C\"").split(/\r?\n/);

test("every permission the app asks for exists, and every feature has a name in both languages", () => {
  const asked = new Set(
    readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.|database\.types/.test(file))
      .flatMap((file) => [...readFileSync(`src/${file}`, "utf8").matchAll(/"([A-Z]+(?:_[A-Z]+)+)"/g)].map(([, key]) => key)),
  );
  // The reading itself works: a page whose keys it missed would pass here without a check.
  expect(asked.size).toBeGreaterThan(50);
  const features = switchable();
  expect([...asked].filter((key) => !features.includes(key)).sort()).toEqual(["MANAGE_SUBSCRIPTION", "REVIEW_SUBSCRIPTION_PAYMENT"]);
  for (const messages of [en, ar]) expect(features.filter((key) => !Object.hasOwn(messages.Permissions, key))).toEqual([]);
});

test("a seller sees who to ask, and nothing to change", async ({ page }) => {
  await as(page, "seller");
  for (const [path, answer] of [["lists", L.noAccess], ["lists?list=lead_source", L.noAccess], ["activity", LOG.noAccess]]) {
    await page.goto(`/en/app/admin/${path}`);
    await expect(page.getByText(answer)).toBeVisible();
    await expect(page.getByRole("main").getByRole("form")).toHaveCount(0);
    await expect(page.getByTestId("activity-entry")).toHaveCount(0);
    await expectAccessible(page);
  }
  const file = await page.request.get("/en/app/export/activity");
  expect(file.status()).toBe(403);
  expect(await file.text()).toBe(LOG.noAccess);
  for (const view of ["", "?view=company", "?view=groups"]) {
    await page.goto(PATH + view);
    await expect(page.getByText(F.noAccess)).toBeVisible();
    await expect(page.getByRole("main").getByRole("checkbox")).toHaveCount(0);
  }
  await expectAccessible(page);
});

test("a manager gives one feature or a whole group, switches a feature off for the company, and arranges the groups", async ({ page }) => {
  test.setTimeout(300_000);
  await enrol(page, "controller");
  const tenant = sql(`select tenant_id from public.users where id = '${userId("controller")}'`);
  const save = page.getByRole("button", { name: F.save, exact: true });
  const status = page.getByRole("main").getByRole("status");

  // A person of this test's own, with no role: every feature starts off.
  const name = unique("Hany Adel");
  await page.goto("/en/app/admin/users/new");
  const form = page.getByRole("form", { name: en.Admin.newMember });
  await form.locator("#fullName").fill(name);
  await form.locator("#email").fill(`member-${randomUUID().slice(0, 8)}@example.test`);
  await form.getByRole("button", { name: en.Admin.createMember, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/users\/[0-9a-f-]{36}$/);
  const member = page.url().split("/").pop()!;
  const grants = (where = "true") =>
    sql(
      `select coalesce(string_agg(p.key || ':' || g.effect, ',' order by p.key), '') from public.user_permission_grants g join public.permissions p on p.id = g.permission_id where g.user_id = '${member}' and g.is_active and ${where}`,
    );

  await test.step("people", async () => {
    await (await navLink(page, en.Nav.adminFeatures)).click();
    await expect(page).toHaveURL(new RegExp(`${PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(F.title);
    await closeNav(page);
    const search = page.getByRole("search", { name: F.search });
    await search.locator("#q").fill(unique("Nobody"));
    await search.getByRole("button", { name: F.find }).click();
    await expect(page.getByText(F.noMembers)).toBeVisible();
    await search.locator("#q").fill(name);
    await search.getByRole("button", { name: F.find }).click();
    const table = page.getByRole("form", { name: F.table });
    await expect(table.getByRole("columnheader", { name })).toBeVisible();
    await expect(table.getByRole("columnheader")).toHaveCount(2);
    await expect(save).toBeDisabled();

    // One feature inside a group: the group's own tick is then half on.
    const crm = table.locator('tbody[data-group="CRM"]');
    const group = crm.getByRole("checkbox", { name: F.groupCell.replace("{group}", en.Modules.CRM).replace("{name}", name) });
    const one = crm.locator('[data-permission="CREATE_CUSTOMER"]').getByRole("checkbox");
    await expect(one).toHaveCount(0);
    await crm.getByRole("button", { name: F.open.replace("{group}", en.Modules.CRM) }).click();
    await expect(one).not.toBeChecked();
    await one.check();
    await expect(group).toHaveJSProperty("indeterminate", true);
    await expect(status).toHaveText("1 change not saved");
    await expectAccessible(page);
    await save.click();
    await expect(status).toHaveText(F.saved);
    expect(grants()).toBe("CREATE_CUSTOMER:grant");

    // The whole group at once, then all of it back.
    await group.click();
    await expect(group).toBeChecked();
    await save.click();
    await expect(status).toHaveText(F.saved);
    const size = sql("select count(*) from public.permissions where capability_group = 'CRM' and is_active");
    expect(sql(`select count(*) from public.user_permission_grants g join public.permissions p on p.id = g.permission_id where g.user_id = '${member}' and g.is_active and g.effect = 'grant' and p.capability_group = 'CRM'`)).toBe(size);
    await page.reload();
    await expect(group).toBeChecked();
    await group.click();
    await expect(group).not.toBeChecked();
    await save.click();
    await expect(status).toHaveText(F.saved);
    expect(grants()).toBe("");
  });

  await test.step("a refused save keeps its ticks and does not say saved", async () => {
    const crm = page.getByRole("form", { name: F.table }).locator('tbody[data-group="CRM"]');
    await crm.getByRole("button", { name: F.open.replace("{group}", en.Modules.CRM) }).click();
    const one = crm.locator('[data-permission="CREATE_CUSTOMER"]').getByRole("checkbox");
    await one.check();
    // Their own authority is withdrawn while the page is open: the database refuses the save.
    const me = userId("controller");
    sql(
      `insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect) select '${tenant}', '${me}', id, 'deny' from public.permissions where key = 'MANAGE_PERMISSIONS'`,
    );
    await save.click();
    await expect(writeError(page)).toBeVisible();
    await expect(status).toHaveText("1 change not saved");
    await expect(one).toBeChecked();
    expect(grants()).toBe("");
    sql(`delete from public.user_permission_grants where user_id = '${me}' and effect = 'deny'`);
  });

  await test.step("the company", async () => {
    // One key per project, since both projects share the company; no other test uses either key.
    const key = test.info().project.name === "desktop" ? "ACCESS_API_READ_ONLY" : "ACCESS_API_FULL";
    const isOn = () => sql(`select f.is_enabled from public.tenant_features f join public.permissions p on p.id = f.permission_id where f.tenant_id = '${tenant}' and p.key = '${key}'`);
    await page.getByRole("link", { name: F.company, exact: true }).click();
    await expect(page).toHaveURL(/view=company$/);
    const company = page.getByRole("form", { name: F.company });
    const box = company.locator(`input[type="checkbox"][value="${key}"]`);
    await expect(company.locator('input[value="MANAGE_PERMISSIONS"]')).toBeDisabled();
    await expect(company.locator('[data-permission="MANAGE_PERMISSIONS"]')).toContainText(F.alwaysOn);
    await expect(box).toBeChecked();
    // Every feature has its switch, and only the three that keep the company manageable are held on.
    const ticks = company.locator('[data-permission] input[type="checkbox"]');
    const shown = await ticks.evaluateAll((boxes) => boxes.map((box) => ({ key: (box as HTMLInputElement).value, held: (box as HTMLInputElement).disabled })));
    expect(shown.map(({ key }) => key).sort()).toEqual(switchable());
    expect(shown.filter(({ held }) => held).map(({ key }) => key).sort()).toEqual(["MANAGE_PERMISSIONS", "MANAGE_TENANT_SETTINGS", "MANAGE_USERS"]);
    await expectAccessible(page);
    await box.uncheck();
    await save.click();
    await expect(status).toHaveText(F.saved);
    expect(isOn()).toBe("f");
    await page.goto(`${PATH}?q=${encodeURIComponent(name)}`);
    const api = page.locator('tbody[data-group="API"]');
    await api.getByRole("button", { name: F.open.replace("{group}", en.Modules.API) }).click();
    await expect(api.locator(`[data-permission="${key}"]`)).toContainText(F.offForCompany);
    await expect(api.locator(`[data-permission="${key}"]`).getByRole("checkbox")).toBeDisabled();
    await page.goto(`${PATH}?view=company`);
    await expect(box).not.toBeChecked();
    await box.check();
    await save.click();
    await expect(status).toHaveText(F.saved);
    expect(isOn()).toBe("t");
  });

  await test.step("the groups", async () => {
    const key = test.info().project.name === "desktop" ? "ACCESS_API_READ_ONLY" : "ACCESS_API_FULL";
    const title = unique("Integrations");
    await page.goto(`${PATH}?view=groups`);
    await expect(page.locator('a[data-group="CRM"]')).toBeVisible();
    await expectAccessible(page);
    const add = page.getByRole("form", { name: F.newGroup });
    await add.locator("#new-group-name").fill(title);
    await add.getByRole("button", { name: F.addGroup }).click();
    await expect(page).toHaveURL(/view=groups&group=custom_/);
    const code = new URL(page.url()).searchParams.get("group")!;
    const edit = page.getByRole("form", { name: F.editGroup.replace("{group}", title) });
    await edit.locator(`input[type="checkbox"][value="${key}"]`).check();
    await save.click();
    await expect(status).toHaveText(F.saved);
    const home = () => sql(`select coalesce(f.group_code, p.capability_group) from public.tenant_features f join public.permissions p on p.id = f.permission_id where f.tenant_id = '${tenant}' and p.key = '${key}'`);
    expect(home()).toBe(code);
    await page.goto(`${PATH}?view=groups`);
    await expect(page.locator(`a[data-group="${code}"]`)).toContainText(title);
    await expect(page.locator(`a[data-group="${code}"]`)).toContainText("1 feature");

    // Taking the group away sends its feature home.
    await page.locator(`a[data-group="${code}"]`).click();
    await page.getByRole("form", { name: F.removeGroup }).getByRole("button", { name: F.removeGroup }).click();
    await expect(page).toHaveURL(/view=groups$/);
    await expect(page.locator(`a[data-group="${code}"]`)).toHaveCount(0);
    expect(home()).toBe("API");
  });

  await test.step("Arabic", async () => {
    await page.goto(`/ar/app/admin/features?q=${encodeURIComponent(name)}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Features.title);
    await expect(page.getByRole("columnheader", { name })).toBeVisible();
    await expectAccessible(page);
  });

  await test.step("in Glass, no row shows through the save bar or the fixed first column", async () => {
    await page.evaluate(() => (document.documentElement.dataset.theme = "glass"));
    const pinned = page.locator("main form .sticky");
    expect(await pinned.count()).toBeGreaterThan(1);
    // A colour with an alpha is written with a slash, or as rgba().
    for (const ground of await pinned.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundColor))) {
      expect(ground).not.toMatch(/\/|rgba/);
    }
  });
});

test("a manager words a list the company's way, and reads who changed what in the activity log", async ({ page }) => {
  test.setTimeout(300_000);
  await enrol(page, "curator");
  const me = userId("curator");
  const tenant = sql(`select tenant_id from public.users where id = '${me}'`);
  const sources = "/en/app/admin/lists?list=lead_source";
  const status = page.getByRole("main").getByRole("status");
  // One built-in source per project, since both projects share the company; no other test reads either name.
  const [builtIn, original] = test.info().project.name === "desktop" ? ["repeat_customer", en.Crm.leadSource.repeat_customer] : ["meta_ads", en.Crm.leadSource.meta_ads];
  // A run that stopped half way leaves its own word in force; this project's source starts with the built-in one.
  sql(
    `update public.catalog_values v set label = b.label from public.catalog_values b where v.tenant_id = '${tenant}' and b.tenant_id is null and v.catalog_type_code = 'lead_source' and b.catalog_type_code = v.catalog_type_code and b.code = v.code and v.code = '${builtIn}'`,
  );
  // More choices than the API answers at once: a thousand retired tags, then one in use. What comes after them still shows.
  sql(
    `insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system) select '${tenant}', 'record_tag', 'old_' || n, case n when 1001 then 'Newest tag' else 'Old tag ' || n end, 0, n = 1001, false from generate_series(1, 1001) n on conflict do nothing`,
  );
  const choice = (code: string) => page.locator(`form[data-choice="${code}"]`);
  const stored = (code: string) =>
    sql(`select label, sort_order, is_active from public.catalog_values where tenant_id = '${tenant}' and catalog_type_code = 'lead_source' and code = '${code}'`);
  /** What a seller is offered as the source of a new lead, in order. */
  const offered = async () => {
    await page.goto("/en/app/leads/new?customer=none");
    await expect(page.locator("#leadSource")).toBeVisible();
    return (await page.locator("#leadSource option").allTextContents()).map((label) => label.trim());
  };
  const recorded = () => Number(sql(`select count(*) from public.events where actor_user_id = '${me}' and event_type_code = 'list_value_changed'`));
  const earlier = recorded();
  const renamed = unique("Came back");
  const own = unique("Travel fair");
  let code = "";

  await test.step("exactly the lists the database lets a company change", async () => {
    await (await navLink(page, en.Nav.adminLists)).click();
    await expect(page).toHaveURL(/\/en\/app\/admin\/lists$/);
    await closeNav(page);
    await expect(page.locator("a[data-list]").first()).toBeVisible();
    expect((await page.locator("a[data-list]").evaluateAll((all) => all.map((a) => a.getAttribute("data-list")))).sort()).toEqual(changeable());
    await expectAccessible(page);
    await page.locator('a[data-list="lead_source"]').click();
    await expect(choice(builtIn).getByLabel(L.name)).toHaveValue(original);
    await expectAccessible(page);
  });

  await test.step("a new name shows where the choice is made, and clearing it brings the original back", async () => {
    await choice(builtIn).getByLabel(L.name).fill(renamed);
    await choice(builtIn).getByRole("button", { name: L.save }).click();
    await expect(status).toHaveText(L.saved);
    expect(stored(builtIn)).toMatch(new RegExp(`^${renamed}\\|\\d+\\|t$`));
    let list = await offered();
    expect(list).toContain(renamed);
    expect(list).not.toContain(original);

    await page.goto(sources);
    await expect(choice(builtIn)).toContainText(L.original.replace("{name}", original));
    await choice(builtIn).getByLabel(L.name).fill("");
    await choice(builtIn).getByRole("button", { name: L.save }).click();
    await expect(status).toHaveText(L.saved);
    await expect(choice(builtIn).getByLabel(L.name)).toHaveValue(original);
    list = await offered();
    expect(list).toContain(original);
    expect(list).not.toContain(renamed);
  });

  await test.step("a choice past the first thousand is offered by its name", async () => {
    await page.goto("/en/app/segments");
    await expect(page.locator('label:has(input[name="tag"][value="old_1001"])')).toHaveText("Newest tag");
    await expect(page.locator('input[name="tag"][value="old_1"]')).toHaveCount(0);
  });

  await test.step("the company's own choice, in its place", async () => {
    await page.goto(sources);
    const add = page.getByRole("form", { name: L.new });
    await add.getByLabel(L.name).fill(own);
    await add.getByLabel(L.position).fill("0");
    await add.getByRole("button", { name: L.add }).click();
    await expect(status).toHaveText(L.added);
    code = sql(`select code from public.catalog_values where tenant_id = '${tenant}' and catalog_type_code = 'lead_source' and label = '${own}'`);
    expect(code).not.toBe("");
    expect(stored(code)).toBe(`${own}|0|t`);
    await expect(choice(code)).toContainText(L.own);
    const list = await offered();
    expect(list).toContain(own);
    expect(list.indexOf(own)).toBeLessThan(list.indexOf(original));
  });

  await test.step("a name the list already offers is refused, and nothing says it was saved", async () => {
    await page.goto(sources);
    const add = page.getByRole("form", { name: L.new });
    await add.getByLabel(L.name).fill(own);
    await add.getByRole("button", { name: L.add }).click();
    await expect(writeError(page)).toHaveText(L.duplicate);
    await expect(add.getByLabel(L.name)).toHaveValue(own);
    await expect(status).toHaveCount(0);
    expect(sql(`select count(*) from public.catalog_values where tenant_id = '${tenant}' and label = '${own}'`)).toBe("1");
  });

  await test.step("a save the database refuses keeps what was typed", async () => {
    await page.goto(sources);
    // Their own authority is withdrawn while the page is open.
    sql(
      `insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect) select '${tenant}', '${me}', id, 'deny' from public.permissions where key = 'MANAGE_TENANT_SETTINGS'`,
    );
    const before = stored(code);
    await choice(code).getByLabel(L.name).fill(`${own} again`);
    await choice(code).getByRole("button", { name: L.save }).click();
    await expect(writeError(page)).toBeVisible();
    await expect(status).toHaveCount(0);
    expect(stored(code)).toBe(before);
    sql(`delete from public.user_permission_grants where user_id = '${me}' and effect = 'deny'`);
  });

  await test.step("a choice no longer offered leaves the form", async () => {
    await page.goto(sources);
    await choice(code).getByLabel(L.offered).uncheck();
    await choice(code).getByRole("button", { name: L.save }).click();
    await expect(status).toHaveText(L.saved);
    expect(stored(code)).toBe(`${own}|0|f`);
    expect(await offered()).not.toContain(own);
  });

  await test.step("the activity log says who, what, and from what to what", async () => {
    await (await navLink(page, en.Nav.adminActivity)).click();
    await expect(page).toHaveURL(/\/en\/app\/admin\/activity$/);
    await closeNav(page);
    const filters = page.getByRole("form", { name: LOG.filters });
    await filters.getByLabel(LOG.person).selectOption(me);
    await filters.getByLabel(LOG.event).selectOption("list_value_changed");
    await filters.getByRole("button", { name: LOG.show }).click();
    await expect(page).toHaveURL(new RegExp(`person=${me}`));
    const entries = page.getByTestId("activity-entry");
    // Newest first: no longer offered, added, original name back, renamed. The refused saves left nothing.
    expect(recorded()).toBe(earlier + 4);
    await expect(entries).toHaveCount(Math.min(earlier + 4, 50));
    await expect(entries.nth(0)).toContainText(en.Crm.transition.replace("{from}", own).replace("{to}", `${own} (${LOG.notOffered})`));
    await expect(entries.nth(0)).toContainText("Samia Refaat");
    await expect(entries.nth(1)).toContainText(own);
    await expect(entries.nth(3)).toContainText(renamed);
    for (const entry of await entries.all()) await expect(entry).toHaveAttribute("data-event", "list_value_changed");
    await expectAccessible(page);

    const file = await page.request.get((await page.getByTestId("export-csv").getAttribute("href"))!);
    expect(file.status()).toBe(200);
    const rows = (await file.text()).trim().split(/\r?\n/);
    expect(rows).toHaveLength(1 + earlier + 4);
    expect(rows[1]).toContain(`${own} (${LOG.notOffered})`);

    await page.getByRole("link", { name: LOG.clear }).click();
    await expect(page).toHaveURL(/\/en\/app\/admin\/activity$/);
    await expect(filters.getByLabel(LOG.event)).toHaveValue("");
  });

  await test.step("older entries, and back to the newest", async () => {
    // More than one page of a kind no other test records for a list choice, written by the system in this test's own name.
    sql(
      `select app.record_event('${tenant}', 'document_archived', 'catalog_value', (select id from public.catalog_values where tenant_id = '${tenant}' and code = '${code}'), null, null, null, null, '{}'::jsonb) from generate_series(1, 51)`,
    );
    await page.goto("/en/app/admin/activity?event=document_archived&kind=catalog_value");
    const entries = page.getByTestId("activity-entry");
    await expect(entries).toHaveCount(50);
    const seq = async () => Number(await entries.last().getAttribute("data-seq"));
    const last = await seq();
    await page.getByRole("link", { name: LOG.older }).click();
    await expect(page).toHaveURL(new RegExp(`before=${last}`));
    await expect.poll(seq).toBeLessThan(last);
    await page.getByRole("link", { name: LOG.newest }).click();
    await expect(page).not.toHaveURL(/before=/);
    await expect(entries).toHaveCount(50);
  });

  await test.step("Arabic", async () => {
    for (const [path, title] of [["lists", ar.Lists.title], ["lists?list=lead_source", ar.Lists.list.lead_source], [`activity?person=${me}`, ar.Activity.title]]) {
      await page.goto(`/ar/app/admin/${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expectAccessible(page);
    }
    await expect(page.getByTestId("activity-entry").first()).toBeVisible();
  });
});
