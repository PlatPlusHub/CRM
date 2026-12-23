import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, capture, count, leadBody, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
import { api, expectAccessible } from "./support";

// FE-4b: tasks on the local stack. The writers are Sinai Trips staff (seller: CREATE_TASK and COMPLETE_TASK; manager:
// also ASSIGN_TASK). Every refusal is the database's (create_task, advance_task, assign_task, RLS); the test checks that
// the app shows it and that the rows are what one request should leave. Each test cancels the tasks it opened, so the
// seller's own list stays short across runs.
const T = en.Crm.tasks;
const B = en.Crm.bulk;
const tasksTitled = (title: string) => count(`select count(*) from public.tasks where title = $t$${title}$t$`);
const taskOf = (title: string) => sql(`select id from public.tasks where title = $t$${title}$t$`);
const statusOf = (id: string) => sql(`select task_status_code from public.tasks where id = '${id}'`);
const ownerOf = (id: string) => sql(`select owner_user_id from public.tasks where id = '${id}'`);
const eventsOf = (id: string, type: string) => count(`select count(*) from public.events where entity_id = '${id}' and event_type_code = '${type}'`);
const openTasksOf = (user: string) => count(`select count(*) from public.tasks where owner_user_id = '${user}' and not is_archived and task_status_code in ('open', 'in_progress', 'overdue')`);
/** Noon (or another hour) on a Cairo calendar day, `days` from today, as the database computes it. */
const cairoDay = (days: number, hour = "12:00") =>
  sql(`select to_json(((now() at time zone 'Africa/Cairo')::date + ${days} + time '${hour}') at time zone 'Africa/Cairo') #>> '{}'`);
const cairoLocal = (iso: string) => sql(`select to_char(timestamptz '${iso}' at time zone 'Africa/Cairo', 'YYYY-MM-DD"T"HH24:MI')`);
const row = (page: Page, title: string) => page.getByTestId("task-row").filter({ hasText: title });

async function openTask(db: ReturnType<typeof api>, title: string, extra: Record<string, unknown> = {}) {
  const made = await db.rpc("create_task", { p_title: title, p_task_type_code: "follow_up", ...extra });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

async function cancel(db: ReturnType<typeof api>, ids: string[]) {
  for (const id of ids) await db.rpc("advance_task", { p_task_id: id, p_to_status: "cancelled", p_reason: null });
}

test("a seller adds a task to a lead, a replayed form or move writes once, and the menu counts it", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const seller = userId("seller");
  const made = await db.rpc("create_lead", leadBody(unique("Fayoum weekend")));
  expect(made.status()).toBe(200);
  const leadId: string = await made.json();

  await page.goto(`/en/app/leads/${leadId}`);
  await expect(page.getByRole("heading", { level: 2, name: T.title })).toBeVisible();
  await expect(page.getByText(T.none)).toBeVisible();
  await expectAccessible(page);

  // The form's own post, sent twice more after the browser's send was stopped: one task, due on the Cairo hour typed.
  const title = unique("Send the Fayoum quote");
  const due = cairoLocal(cairoDay(1, "10:30"));
  await page.locator("#taskTitle").fill(title);
  await page.locator("#dueAt").fill(due);
  const create = await capture(page, () => page.getByRole("button", { name: T.add }).click());
  expect(tasksTitled(title)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(tasksTitled(title)).toBe(1);
  const taskId = taskOf(title);
  expect(cairoLocal(sql(`select to_json(due_at) #>> '{}' from public.tasks where id = '${taskId}'`))).toBe(due);
  expect(sql(`select related_entity_type || ':' || related_entity_id || ':' || owner_user_id from public.tasks where id = '${taskId}'`)).toBe(`lead:${leadId}:${seller}`);

  // The menu shows the seller's own open tasks, as the database counts them.
  await page.goto(`/en/app/leads/${leadId}`);
  await expect(row(page, title)).toHaveAttribute("data-status", "open");
  const open = openTasksOf(seller);
  await expect(page.getByRole("link", { name: new RegExp(`\\b${open} open tasks?\\b`) })).toBeVisible();
  // A seller holds no ASSIGN_TASK, so no hand-over is offered.
  await expect(page.getByText(T.handOver)).toHaveCount(0);

  // Completing twice (the second a replay of the first post) moves the task once.
  const complete = await capture(page, () => row(page, title).getByRole("button", { name: T.move.completed }).click());
  for (let i = 0; i < 2; i++) expect((await complete(page.request)).status()).toBeLessThan(400);
  expect(statusOf(taskId)).toBe("completed");
  expect(eventsOf(taskId, "task_completed")).toBe(1);
  await page.goto(`/en/app/leads/${leadId}`);
  await expect(row(page, title)).toHaveAttribute("data-status", "completed");
  await expect(row(page, title).getByRole("button")).toHaveCount(0);
  const left = openTasksOf(seller);
  expect(left).toBe(open - 1);
  if (left) await expect(page.getByRole("link", { name: new RegExp(`\\b${left} open tasks?\\b`) })).toBeVisible();
  else await expect(page.getByTestId("task-badge")).toHaveCount(0);
});

test("a manager sees and hands over a seller's task; another company sees and moves nothing", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const title = unique("Call the Luxor hotel");
  const taskId = await openTask(db, title);
  // Without ASSIGN_TASK the bulk form of the list moves tasks only: it offers nobody to hand them to.
  await page.goto("/en/app/tasks");
  await expect((await unfold(page, B.tasks)).locator("#bulkDo optgroup")).toHaveCount(0);

  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  await as(manager, "manager");
  // A member with no place in the company yet: a new task cannot be theirs, so they are not among the people offered.
  const placing = api(request, await tokenOf(managerContext));
  const member = await placing.rpc("create_tenant_user", { p_full_name: unique("Unplaced member"), p_email: `member-${randomUUID().slice(0, 8)}@example.test` });
  expect(member.status()).toBe(200);
  const unplaced: string = await member.json();
  expect((await placing.rpc("create_task", { p_title: unique("Nobody's desk"), p_task_type_code: "follow_up", p_owner_user_id: unplaced })).status()).toBeGreaterThanOrEqual(400);
  await manager.goto("/en/app/tasks?view=all");
  await expect(row(manager, title)).toBeVisible();
  await expectAccessible(manager);
  await row(manager, title).locator("summary", { hasText: T.handOver }).click();
  await expect(row(manager, title).getByLabel(T.handOverTo).locator(`option[value="${unplaced}"]`)).toHaveCount(0);
  await row(manager, title).getByLabel(T.handOverTo).selectOption(userId("manager"));
  await row(manager, title).getByRole("button", { name: T.handOver }).click();
  await expect.poll(() => ownerOf(taskId)).toBe(userId("manager"));
  await expect(row(manager, title)).toBeVisible();
  const managerDb = api(request, await tokenOf(managerContext));
  await managerContext.close();

  // Another company: the task is not listed, and its moves and hand-over are refused.
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto("/en/app/tasks?view=all");
  await expect(other.getByText(T.empty.all)).toBeVisible();
  await expect(row(other, title)).toHaveCount(0);
  const foreign = api(request, await tokenOf(otherContext));
  await otherContext.close();
  expect((await foreign.rpc("advance_task", { p_task_id: taskId, p_to_status: "completed", p_reason: null })).status()).toBeGreaterThanOrEqual(400);
  expect((await foreign.rpc("assign_task", { p_task_id: taskId, p_owner_user_id: userId("other"), p_owner_department_id: null, p_owner_branch_id: null, p_reason: null })).status()).toBeGreaterThanOrEqual(400);
  const planted = unique("Planted task");
  expect((await foreign.rpc("create_task", { p_title: planted, p_task_type_code: "follow_up", p_related_entity_type: "lead", p_related_entity_id: randomUUID() })).status()).toBeGreaterThanOrEqual(400);
  expect(statusOf(taskId)).toBe("open");
  expect(ownerOf(taskId)).toBe(userId("manager"));
  expect(tasksTitled(planted)).toBe(0);

  // The seller no longer owns it, so it leaves "My tasks" and stays in "All open"; the manager closes it.
  await page.goto("/en/app/tasks");
  await expect(row(page, title)).toHaveCount(0);
  await page.goto("/en/app/tasks?view=all");
  await expect(row(page, title)).toBeVisible();
  await cancel(managerDb, [taskId]);
  expect(statusOf(taskId)).toBe("cancelled");
});

test("a manager hands over and closes several tasks at once, and one that changed meanwhile is named", async ({ page, request }) => {
  await as(page, "manager");
  const db = api(request, await tokenOf(page.context()));
  const titles = ["Visa photos", "Hotel voucher", "Flight times"].map(unique);
  const ids: string[] = [];
  for (const title of titles) ids.push(await openTask(db, title));

  await page.goto("/en/app/tasks?view=all");
  await unfold(page, B.tasks);
  const form = page.getByRole("form", { name: B.tasks });
  const send = form.getByRole("button", { name: B.apply });
  await expect(send).toBeDisabled();
  // A tick box is a small target in a close list: it keeps the full 24 px WCAG 2.5.8 asks for, not only the spacing.
  expect((await form.getByRole("checkbox").first().boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await expectAccessible(page);
  const report = page.getByRole("status").filter({ hasText: "changed" });

  // Two of the three to the seller: each has one hand-over of its own in the log, and the third keeps its owner.
  for (const title of titles.slice(0, 2)) await form.getByRole("checkbox", { name: title }).check();
  await form.getByLabel(B.do).selectOption(`owner:${userId("seller")}`);
  await send.click();
  await expect(report).toContainText("2 changed");
  await expect(form.getByRole("checkbox", { checked: true })).toHaveCount(0);
  expect(ids.map(ownerOf)).toEqual([userId("seller"), userId("seller"), userId("manager")]);
  expect(ids.map((id) => eventsOf(id, "task_assigned"))).toEqual([1, 1, 0]);

  // One is finished behind the open page: the database refuses to cancel it, the other two go through.
  for (const title of titles) await form.getByRole("checkbox", { name: title }).check();
  expect((await db.rpc("advance_task", { p_task_id: ids[2], p_to_status: "completed", p_reason: null })).status()).toBeLessThan(300);
  await form.getByLabel(B.do).selectOption("status:cancelled");
  await send.click();
  await expect(report).toContainText("1 refused");
  await expect(report).toContainText("2 changed");
  await expect(report.locator("[data-error]")).toHaveCount(1);
  await expect(report.locator('[data-error="stale"]')).toContainText(titles[2]);
  expect(ids.map(statusOf)).toEqual(["cancelled", "cancelled", "completed"]);
  await expectAccessible(page);
});

test("a forged type or date is refused with what was typed kept", async ({ page }) => {
  await as(page, "seller");
  await page.goto("/en/app/tasks");
  await page.getByText(T.new).click();
  const title = unique("Forged type");
  await page.locator("#taskTitle").fill(title);
  await page.locator("#taskType").evaluate((select: HTMLSelectElement) => {
    select.options[0].value = "forged_type";
    select.value = "forged_type";
  });
  await page.getByRole("button", { name: T.add }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  await expect(page.locator("#taskTitle")).toHaveValue(title);
  await expectAccessible(page);
  expect(tasksTitled(title)).toBe(0);

  await page.goto("/en/app/tasks");
  await page.getByText(T.new).click();
  const dated = unique("Forged date");
  await page.locator("#taskTitle").fill(dated);
  await page.locator("#dueAt").evaluate((input: HTMLInputElement) => {
    input.type = "text";
    input.value = "2026-02-30T25:00";
  });
  await page.getByRole("button", { name: T.add }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(tasksTitled(dated)).toBe(0);
});

test("open tasks fall on Cairo days, in both languages, at this width", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const days = { overdue: -1, today: 0, tomorrow: 1 } as const;
  const titles = { overdue: unique("Yesterday"), today: unique("Today"), tomorrow: unique("Tomorrow"), none: unique("Someday") };
  const ids = [
    ...(await Promise.all(Object.entries(days).map(([key, d]) => openTask(db, titles[key as keyof typeof days], { p_due_at: cairoDay(d) })))),
    await openTask(db, titles.none),
  ];

  for (const locale of ["en", "ar"] as const) {
    await page.goto(`/${locale}/app/tasks`);
    for (const [group, title] of Object.entries(titles)) {
      await expect(page.locator(`section[aria-labelledby="group-${group}"]`).getByTestId("task-row").filter({ hasText: title })).toBeVisible();
    }
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await expectAccessible(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // The tasks and their count keep their place in the menu; on a phone the agenda is one tap away under "More".
    const nav = (locale === "ar" ? ar : en).Nav;
    const menu = page.getByRole("navigation", { name: nav.label, exact: true });
    const tasks = menu.locator(`a[href="/${locale}/app/tasks"]`);
    await expect(tasks).toBeInViewport({ ratio: 1 });
    await expect(tasks).toContainText(new RegExp(`(^|\\D)${openTasksOf(userId("seller"))}(\\D|$)`));
    const phone = (page.viewportSize()?.width ?? 0) < 768;
    if (phone) await menu.getByTestId("nav-more").click();
    const agenda = (phone ? page.getByRole("dialog", { name: nav.more }) : menu).locator(`a[href="/${locale}/app/agenda"]`);
    await expect(agenda).toBeInViewport({ ratio: 1 });
    await agenda.click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/agenda$`));
  }
  await cancel(db, ids);
  await page.goto("/en/app/tasks?view=done");
  await expect(row(page, titles.today)).toHaveAttribute("data-status", "cancelled");
});
