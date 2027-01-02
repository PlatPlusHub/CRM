import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, count, leadBody, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// FE-5 S3: the bell and the inbox. A notification is the database's (process_lead_sla every minute after 15 minutes, lead
// reassignment), so a test cannot wait for one: each arranges its own as the producer writes it, inserted as postgres
// about a lead the test creates through the API. Staff read their own under RLS (tenant and target user) and may change
// is_read and read_at alone (202607056100). Other tests write in parallel, so a count shown is checked to lie between the
// database's count read before and after it.
const N = en.Notifications;
const unreadOf = (id: string) => count(`select count(*) from public.notifications where target_user_id = '${id}' and not is_read`);
const isRead = (id: string) => sql(`select is_read and read_at is not null from public.notifications where id = '${id}'`);

/** One unread notification for `target` about `leadId`, written as process_lead_sla writes a manager's. */
function arrange(target: string, leadId: string) {
  return sql(
    `with made as (insert into public.notifications (tenant_id, target_user_id, notification_type_code, title, body, related_entity_type, related_entity_id)
     select l.tenant_id, '${target}', 'lead_sla_warning', 'Team lead SLA warning', 'A lead in your team has breached its SLA window.', 'lead', l.id
     from public.leads l where l.id = '${leadId}' returning id) select id from made`,
  );
}

test("the bell counts a manager's unread notifications and the inbox lists them, all or unread", async ({ page, request }) => {
  const id = userId("manager");
  await as(page, "manager");
  const created = await api(request, await tokenOf(page.context())).rpc("create_lead", leadBody(unique("Fayoum oasis weekend")));
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();
  const before = unreadOf(id);
  const notification = arrange(id, leadId);
  expect(notification).toMatch(/^[0-9a-f-]{36}$/);

  await page.goto("/en/app");
  const badge = page.getByTestId("notifications-badge");
  await expect(badge).toBeVisible();
  const shown = await badge.textContent();
  if (shown !== "99+") {
    expect(Number(shown)).toBeGreaterThanOrEqual(before + 1);
    expect(Number(shown)).toBeLessThanOrEqual(unreadOf(id));
  }

  await page.getByTestId("notifications-bell").click();
  await expect(page).toHaveURL(/\/en\/app\/notifications$/);
  await expect(page.getByRole("heading", { level: 1, name: N.title })).toBeVisible();
  // Newest first. The late-reply job writes every minute too, so only a newer row may stand above the one just written.
  const href = `/en/app/leads/${leadId}`;
  const rows = page.getByTestId("notification-row");
  const row = rows.filter({ has: page.locator(`a[href="${href}"]`) });
  await expect(row).toHaveAttribute("data-read", "false");
  await expect(row.getByRole("link", { name: N.open })).toHaveAttribute("href", href);
  const above = await rows.evaluateAll((all, link) => all.findIndex((one) => one.querySelector(`a[href="${link}"]`)), href);
  const newer = count(
    `select count(*) from public.notifications n join public.notifications mine on mine.target_user_id = n.target_user_id
     where mine.id = '${notification}' and n.created_at > mine.created_at`,
  );
  expect(above).toBeLessThanOrEqual(newer);
  await expect(page.getByRole("button", { name: N.markAllRead })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("link", { name: N.unread, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/notifications\?view=unread$/);
  await expect(page.getByRole("link", { name: N.unread, exact: true })).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("notification-row").first()).toHaveAttribute("data-read", "false");
  expect(await page.locator('[data-testid="notification-row"][data-read="true"]').count()).toBe(0);
});

test("another company's employee sees none of a manager's notifications and can mark none of them read", async ({ page, request }) => {
  await as(page, "manager");
  const created = await api(request, await tokenOf(page.context())).rpc("create_lead", leadBody(unique("Siwa salt lakes")));
  expect(created.status()).toBe(200);
  const theirs = arrange(userId("manager"), await created.json());
  await page.context().clearCookies();

  const other = userId("other");
  await as(page, "other");
  await page.goto("/en/app/notifications");
  await expect(page.getByRole("heading", { level: 1, name: N.title })).toBeVisible();
  if (unreadOf(other) === 0) await expect(page.getByTestId("notifications-badge")).toHaveCount(0);

  const db = api(request, await tokenOf(page.context()));
  const read = await db.get(`notifications?select=id&id=eq.${theirs}`);
  expect(read.ok()).toBe(true);
  expect(await read.json()).toEqual([]);
  // The policy pins every write to the caller's own rows: the manager's stays unread.
  const mark = await db.patch(`notifications?id=eq.${theirs}`, { is_read: true, read_at: new Date().toISOString() });
  expect(mark.ok()).toBe(true);
  expect(await mark.json()).toEqual([]);
  expect(isRead(theirs)).toBe("f");
  // Only is_read and read_at are granted: the text is the database's.
  const rewrite = await db.patch(`notifications?target_user_id=eq.${other}`, { title: "Rewritten" });
  expect(rewrite.ok()).toBe(false);
  expect((await rewrite.json()).code).toBe("42501");
});

test("a seller marks one notification read, then all of them", async ({ page, request }) => {
  const id = userId("seller");
  await as(page, "seller");
  const created = await api(request, await tokenOf(page.context())).rpc("create_lead", leadBody(unique("Marsa Alam reef stay")));
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();
  const older = arrange(id, leadId);
  const newer = arrange(id, leadId);

  await page.goto("/en/app/notifications");
  const rows = page.getByTestId("notification-row");
  const first = rows.first();
  await expect(first).toHaveAttribute("data-read", "false");
  await first.getByRole("button", { name: N.markRead }).click();
  await expect(page).toHaveURL(/\/en\/app\/notifications$/);
  await expect.poll(() => isRead(newer)).toBe("t");
  expect(isRead(older)).toBe("f");
  await expect(rows.first()).toHaveAttribute("data-read", "true");

  await page.getByRole("button", { name: N.markAllRead }).click();
  await expect.poll(() => isRead(older)).toBe("t");
  await expect(page).toHaveURL(/\/en\/app\/notifications$/);
  // The database answers before the page does. Next 16 drops the title when the action's result commits and puts it back
  // when its metadata row arrives (vercel/next.js#103000), so the scan waits for the result itself: nothing left to mark.
  await expect(page.getByRole("button", { name: N.markAllRead })).toHaveCount(0);
  await expectAccessible(page);
});

test("the inbox reads in Arabic at this width", async ({ page }) => {
  await as(page, "manager");
  await page.goto("/ar/app/notifications");
  await expect(page.getByRole("heading", { level: 1, name: ar.Notifications.title })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expectAccessible(page);
});
