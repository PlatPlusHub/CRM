import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, leadBody, SINAI, sql, tokenOf, unique } from "./staff";
import { api, expectAccessible } from "./support";

// FE-5 S3: the calendar. It only reads (tasks, bookings and documents under their own RLS), so each test arranges its own
// dated work through the RPCs the app writes with, in next month so no date guard refuses it on any day of a run: a task
// due at 00:30 Cairo on the 1st (still the previous UTC day, so its day proves the Cairo zone), a booking leaving on the
// 10th and returning on the 12th, and a contract on it expiring on the 20th (kept as the end of that UTC day, as the
// upload form keeps it) with its file stored, plus one whose file never arrived. Each test cancels or archives what it made.
const C = en.Calendar;
const thisMonth = () => sql(`select to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM')`);
const nextMonth = () => sql(`select to_char((now() at time zone 'Africa/Cairo')::date + interval '1 month', 'YYYY-MM')`);
const cairoAt = (local: string) => sql(`select to_json(timestamp '${local}' at time zone 'Africa/Cairo') #>> '{}'`);

async function arrange(db: ReturnType<typeof api>, month: string) {
  const ok = async (made: Awaited<ReturnType<typeof db.rpc>>) => {
    expect(made.status(), await made.text()).toBe(200);
    return (await made.json()) as string;
  };
  const title = unique("Luxor balloon dawn");
  const leadId = await ok(await db.rpc("create_lead", leadBody(title)));
  const customerId = await ok(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Nour Adel"), p_branch_id: SINAI.branch }));
  const bookingId = await ok(
    await db.rpc("create_booking", {
      p_customer_id: customerId,
      p_title: title,
      p_branch_id: SINAI.branch,
      p_department_id: SINAI.sales,
      p_travel_start_date: `${month}-10`,
      p_travel_end_date: `${month}-12`,
    }),
  );
  const due = cairoAt(`${month}-01 00:30`);
  const taskId = await ok(
    await db.rpc("create_task", { p_title: title, p_task_type_code: "follow_up", p_due_at: due, p_related_entity_type: "lead", p_related_entity_id: leadId }),
  );
  const file = Buffer.from("%PDF-1.4\n% contract\n%%EOF\n");
  const contract = async (name: string) =>
    ok(
      await db.rpc("upload_document", {
        p_document_type_code: "contract",
        p_title: name,
        p_file_name: "contract.pdf",
        p_file_type_code: "pdf",
        p_file_size: file.length,
        p_link_target_type: "booking",
        p_link_target_id: bookingId,
        p_expires_at: `${month}-20T23:59:59Z`,
        p_is_confidential: false,
      }),
    );
  const documentId = await contract(title);
  const [versionId, path] = sql(`select id || ' ' || storage_path from public.document_versions where document_id = '${documentId}'`).split(" ");
  const stored = await db.storeFile(path, file, "application/pdf");
  expect(stored.status(), await stored.text()).toBe(200);
  expect(await ok(await db.rpc("confirm_document_file", { p_version_id: versionId }))).toBe("current");
  const waitingTitle = unique("Contract without its file");
  const waitingId = await contract(waitingTitle);
  const reference = sql(`select booking_reference from public.bookings where id = '${bookingId}'`);
  const cleanup = async () => {
    await db.rpc("advance_task", { p_task_id: taskId, p_to_status: "cancelled", p_reason: null });
    for (const id of [documentId, waitingId]) await db.rpc("archive_document", { p_document_id: id, p_reason: "e2e cleanup" });
    await db.rpc("advance_booking", { p_booking_id: bookingId, p_to_status: "cancelled", p_reason: "e2e cleanup" });
  };
  return { title, waitingTitle, leadId, bookingId, documentId, reference, due, cleanup };
}

test("a manager finds next month's task, departure, return and expiry on their days and opens each record", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const db = api(request, await tokenOf(page.context()));
  const month = nextMonth();
  const made = await arrange(db, month);

  await page.goto("/en/app/calendar");
  await expect(page.getByRole("heading", { level: 1, name: C.title })).toBeVisible();
  await expect(page.getByTestId("calendar-day").first()).toHaveAttribute("data-date", `${thisMonth()}-01`);
  await page.getByRole("link", { name: C.next }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/calendar\\?month=${month}$`));
  await expect(page.getByRole("status")).toBeVisible();

  const entry = (day: string, kind: string) =>
    page.locator(`[data-testid="calendar-day"][data-date="${month}-${day}"] [data-testid="calendar-entry"][data-kind="${kind}"]`).filter({ hasText: made.title });
  // 00:30 Cairo on the 1st is the last UTC day of this month: the entry sits on the Cairo day.
  expect(made.due.slice(0, 7)).not.toBe(month);
  await expect(entry("01", "task")).toHaveAttribute("href", `/en/app/leads/${made.leadId}`);
  await expect(entry("01", "task").locator("time")).toHaveAttribute("dateTime", made.due);
  await expect(entry("10", "departure")).toHaveAttribute("href", `/en/app/bookings/${made.bookingId}`);
  await expect(entry("10", "departure")).toContainText(made.reference);
  await expect(entry("12", "return")).toHaveAttribute("href", `/en/app/bookings/${made.bookingId}`);
  await expect(entry("20", "expiry")).toHaveAttribute("href", `/en/app/documents/${made.documentId}`);
  // An upload whose file has not arrived is not yet a document to act on, so its expiry is not on the calendar.
  await expect(page.getByTestId("calendar-entry").filter({ hasText: made.waitingTitle })).toHaveCount(0);
  // The entry names its kind to a screen reader, not by its icon alone.
  await expect(entry("10", "departure")).toHaveAccessibleName(new RegExp(`^${C.departure}: `));
  await expectAccessible(page);

  await entry("20", "expiry").click();
  await expect(page).toHaveURL(new RegExp(`/en/app/documents/${made.documentId}$`));
  await page.goBack();
  await page.getByRole("link", { name: C.prev }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/calendar\\?month=${thisMonth()}$`));
  await expect(page.getByTestId("calendar-entry").filter({ hasText: made.title })).toHaveCount(0);

  // Cancelled work leaves the calendar: the booking that will not travel, the task no longer open, the archived document.
  await made.cleanup();
  await page.goto(`/en/app/calendar?month=${month}`);
  await expect(page.getByTestId("calendar-entry").filter({ hasText: made.title })).toHaveCount(0);
});

test("today is marked, the month menu leads back to it, and a month outside the calendar's range opens this month", async ({ page }) => {
  await as(page, "seller");
  const today = sql(`select to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM-DD')`);
  for (const bad of ["2026-13", "1999-12", "x"]) {
    await page.goto(`/en/app/calendar?month=${bad}`);
    await expect(page.getByTestId("calendar-day").first()).toHaveAttribute("data-date", `${thisMonth()}-01`);
  }
  const marked = page.locator('[data-testid="calendar-day"][aria-current="date"]');
  await expect(marked).toHaveAttribute("data-date", today);
  if (test.info().project.name === "desktop") {
    await expect(marked).toBeVisible();
    await expect(page.locator('[data-testid="calendar-day"]:visible')).toHaveCount(Number(sql(`select extract(day from (date_trunc('month', now() at time zone 'Africa/Cairo') + interval '1 month - 1 day'))`)));
  }
  await page.goto("/en/app/calendar?month=2000-01");
  await expect(page.getByRole("link", { name: C.prev })).toHaveCount(0);
  await page.getByRole("link", { name: C.today }).click();
  await expect(page).toHaveURL(/\/en\/app\/calendar$/);
  await expect(marked).toHaveAttribute("data-date", today);
});

test("another company's employee sees none of a manager's dated work", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const month = nextMonth();
  const made = await arrange(api(request, await tokenOf(page.context())), month);
  await page.context().clearCookies();

  await as(page, "other");
  await page.goto(`/en/app/calendar?month=${month}`);
  await expect(page.getByRole("heading", { level: 1, name: C.title })).toBeVisible();
  await expect(page.getByTestId("calendar-day").first()).toHaveAttribute("data-date", `${month}-01`);
  await expect(page.getByTestId("calendar-entry").filter({ hasText: made.title })).toHaveCount(0);
  const db = api(request, await tokenOf(page.context()));
  for (const table of ["tasks", "bookings", "documents"]) {
    const read = await db.get(`${table}?select=id&title=eq.${encodeURIComponent(made.title)}`);
    expect(read.ok()).toBe(true);
    expect(await read.json()).toEqual([]);
  }
  await page.context().clearCookies();
  await as(page, "manager");
  await made.cleanup();
});

test("the calendar reads in Arabic at this width", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const month = nextMonth();
  const made = await arrange(api(request, await tokenOf(page.context())), month);
  await page.goto(`/ar/app/calendar?month=${month}`);
  await expect(page.getByRole("heading", { level: 1, name: ar.Calendar.title })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("calendar-entry").filter({ hasText: made.title }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expectAccessible(page);
  await made.cleanup();
});
