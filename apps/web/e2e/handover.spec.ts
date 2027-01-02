import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, count, sell, SINAI, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// Step 4: an employee leaves, and their department manager hands what they have open to a colleague from their page.
const A = en.Admin;

test("a manager hands a leaver's open work to a colleague once; the sale stays the leaver's", async ({ page, browser, request }) => {
  test.setTimeout(120_000);
  const sellerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  await as(seller, "seller");
  const sold = await sell(api(request, await tokenOf(sellerContext)));

  // The leaver: an employee of Sinai sales with no sign-in, who sold that service and holds one task.
  const [leaver, name, tenant] = [randomUUID(), unique("Karim Leaver"), sql(`select tenant_id from public.users where id = '${userId("seller")}'`)];
  sql(`insert into public.users (id, tenant_id, full_name, email, is_active) values ('${leaver}', '${tenant}', '${name}', '${leaver}@e2e.test', true);
    insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values ('${tenant}', '${leaver}', '${SINAI.branch}', '${SINAI.sales}', true);
    insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
      select '${tenant}', '${leaver}', id, 'department', '${SINAI.branch}', '${SINAI.sales}' from public.roles where code = 'employee';
    update public.bookings set owner_user_id = '${leaver}' where id = '${sold.bookingId}';
    update public.booking_items set owner_user_id = '${leaver}', sales_owner_user_id = '${leaver}', operational_owner_user_id = null where id = '${sold.itemId}';
    insert into public.tasks (tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title)
      values ('${tenant}', '${leaver}', '${SINAI.sales}', '${SINAI.branch}', 'follow_up', 'open', 'Call the hotel')`);
  const owners = `select b.owner_user_id || ' ' || i.owner_user_id || ' ' || i.sales_owner_user_id || ' ' || t.owner_user_id from public.bookings b
    join public.booking_items i on i.booking_id = b.id join public.tasks t on t.title = 'Call the hotel' and t.tenant_id = b.tenant_id
    where b.id = '${sold.bookingId}' and t.owner_user_id in ('${leaver}', '${userId("seller")}') order by t.created_at desc limit 1`;
  const here = `/en/app/admin/users/${leaver}`;

  // Whoever may not manage them is not offered it.
  await seller.goto(here);
  await expect(seller.locator("#handover")).toHaveCount(0);

  await as(page, "manager");
  await page.goto(`/en/app/admin/users/${userId("admin")}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#handover")).toHaveCount(0);

  await page.goto(`/ar/app/admin/users/${leaver}`);
  await expect(page.getByRole("form", { name: ar.Admin.handover })).toBeVisible();
  await expectAccessible(page);

  await page.goto(here);
  const work = page.getByTestId("open-work").getByRole("listitem");
  await expect(work).toHaveText([`${en.Nav.bookings}: 1`, `${en.Bookings.items}: 1`, `${en.Nav.tasks}: 1`]);
  const late = await page.context().newPage();
  await late.goto(here);

  const hand = async (tab: typeof page) => {
    const form = tab.getByRole("form", { name: A.handover });
    await expect(form.locator("#toUserId option", { hasText: name })).toHaveCount(0);
    await form.locator("#toUserId").selectOption(userId("seller"));
    await form.getByLabel(A.handoverReason).fill("Karim leaves on Thursday");
    await form.getByRole("button", { name: A.handoverSave, exact: true }).click();
    await expect(tab.getByTestId("no-open-work")).toBeVisible();
  };
  await hand(page);
  await expectAccessible(page);
  const to = userId("seller");
  expect(sql(owners)).toBe(`${to} ${to} ${leaver} ${to}`);
  // A tab left open on the old page finds nothing more to move, and says the same.
  await hand(late);
  await late.close();
  const moved = `from public.events where event_type_code = 'work_handed_over' and entity_id = '${leaver}'`;
  expect(sql(`select reason || ' ' || (actor_user_id = '${userId("manager")}') ${moved}`)).toBe("Karim leaves on Thursday true");
  expect(count(`select count(*) ${moved}`)).toBe(1);

  await seller.goto(`/en/app/bookings/${sold.bookingId}`);
  await expect(seller.getByRole("main")).toContainText(sold.title);
  sql(`update public.tasks set task_status_code = 'cancelled' where title = 'Call the hotel' and owner_user_id = '${to}' and task_status_code = 'open'; update public.users set is_active = false where id = '${leaver}'`);
  await sold.cleanup();
  await sellerContext.close();
});
