import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, leadBody, SINAI, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// FE-5 S3: the workspace charts. They only read the reporting views under the reader's RLS, so a test arranges its own
// lead and booking through the RPCs the app writes with and proves each lands in its bar; Sinai Trips is shared with
// parallel writers, so there a bar is held to "at least ours", and the exact sums are proved for the other company,
// which no test writes to. Each test cancels what it made.
const C = en.Charts;
const shown = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true });
const utcToday = () => sql(`select to_char(now() at time zone 'UTC', 'YYYY-MM-DD')`);

async function arrange(db: ReturnType<typeof api>) {
  const ok = async (made: Awaited<ReturnType<typeof db.rpc>>) => {
    expect(made.status(), await made.text()).toBe(200);
    return (await made.json()) as string;
  };
  const title = unique("Siwa oasis retreat");
  await ok(await db.rpc("create_lead", leadBody(title)));
  const customerId = await ok(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Omar Saleh"), p_branch_id: SINAI.branch }));
  const bookingId = await ok(
    await db.rpc("create_booking", { p_customer_id: customerId, p_title: title, p_branch_id: SINAI.branch, p_department_id: SINAI.sales }),
  );
  return { cleanup: () => db.rpc("advance_booking", { p_booking_id: bookingId, p_to_status: "cancelled", p_reason: "e2e cleanup" }) };
}

/** The figures table of a chart, read as { row label: number }. */
async function figures(page: Page, id: string) {
  const chart = shown(page, `chart-${id}`);
  const details = chart.locator("details");
  const rows = chart.getByTestId(`chart-${id}-table`).locator("tbody tr");
  // Opened once and read only when open: in CI a closed table read as no rows at all (SPEC-364). The click is made
  // only while it is closed, since a second click would close it, and is retried if the chart renders anew.
  await expect(async () => {
    if ((await details.getAttribute("open")) === null) await chart.locator("summary").click();
    await expect(details).toHaveAttribute("open", "", { timeout: 2_000 });
    await expect(rows.first()).toBeVisible({ timeout: 2_000 });
  }).toPass();
  const read: Record<string, number> = {};
  for (const row of await rows.all()) read[(await row.locator("th").innerText()).trim()] = Number((await row.locator("td").innerText()).replace(/[^\d]/g, ""));
  return read;
}

test("a manager's new lead and booking show in the stage, status and day charts", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const made = await arrange(api(request, await tokenOf(page.context())));
  await page.goto("/en/app");
  await expect(page.getByRole("heading", { level: 2, name: C.heading })).toBeVisible();
  for (const [id, title] of [
    ["leads-by-stage", C.leadsTitle],
    ["bookings-by-status", C.bookingsTitle],
    ["bookings-per-day", C.dailyTitle],
  ]) {
    const chart = shown(page, `chart-${id}`);
    await expect(chart).toHaveAccessibleName(title);
    // The bars are drawn, and hidden from assistive technology: the table under them carries the numbers.
    await expect(chart.locator(".recharts-rectangle, [data-slot=chart-bar]").first()).toBeVisible();
    await expect(chart.locator("[data-slot=chart]")).toHaveAttribute("aria-hidden", "true");
  }
  expect((await figures(page, "leads-by-stage"))[en.Crm.leadStatus.new]).toBeGreaterThanOrEqual(1);
  expect((await figures(page, "bookings-by-status"))[en.Crm.bookingStatus.draft]).toBeGreaterThanOrEqual(1);
  const days = await figures(page, "bookings-per-day");
  expect(Object.keys(days)).toHaveLength(30);
  // The last bar is today's UTC day, the day the view dates the booking by.
  const [, todayCount] = Object.entries(days).at(-1)!;
  expect(todayCount).toBeGreaterThanOrEqual(1);
  await expect(shown(page, "chart-bookings-per-day").locator("tbody tr").last().locator("th")).toHaveText(
    new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${utcToday()}T00:00:00Z`)),
  );
  await expectAccessible(page);
  await made.cleanup();
});

test("another company's employee sees only their own company's figures, to the exact count", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "other");
  const db = api(request, await tokenOf(page.context()));
  const tenant = sql(`select tenant_id from public.users where id = '${userId("other")}'`);
  const rows = async <T,>(path: string) => {
    const read = await db.get(path);
    expect(read.ok(), await read.text()).toBe(true);
    return (await read.json()) as (T & { tenant_id: string })[];
  };
  const leads = await rows<{ lead_status_code: string; lead_count: number }>("lead_performance?select=tenant_id,lead_status_code,lead_count");
  const pipeline = await rows<{ booking_status_code: string; booking_count: number }>("booking_pipeline?select=tenant_id,booking_status_code,booking_count");
  for (const row of [...leads, ...pipeline]) expect(row.tenant_id).toBe(tenant);

  await page.goto("/en/app");
  const open = new Set<string>(["new", "assigned", "contacted", "qualified", "quotation_sent", "negotiation"]);
  const expected: Record<string, number> = {};
  for (const r of leads) if (open.has(r.lead_status_code)) {
    const label = en.Crm.leadStatus[r.lead_status_code as keyof typeof en.Crm.leadStatus];
    expected[label] = (expected[label] ?? 0) + Number(r.lead_count);
  }
  if (Object.keys(expected).length) expect(await figures(page, "leads-by-stage")).toEqual(expected);
  else await expect(shown(page, "chart-leads-by-stage").getByRole("status")).toHaveText(C.leadsEmpty);
  if (pipeline.length === 0) {
    await expect(shown(page, "chart-bookings-by-status").getByRole("status")).toHaveText(C.bookingsEmpty);
    await expect(shown(page, "chart-bookings-per-day").getByRole("status")).toHaveText(C.dailyEmpty.replace("{days}", "30"));
  } else {
    const total = pipeline.reduce((sum, r) => sum + Number(r.booking_count), 0);
    expect(Object.values(await figures(page, "bookings-by-status")).reduce((a, b) => a + b, 0)).toBe(total);
  }
  await expectAccessible(page);
});

test("the charts read in Arabic, mirrored, at this width", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const made = await arrange(api(request, await tokenOf(page.context())));
  await page.goto("/ar/app");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 2, name: ar.Charts.heading })).toBeVisible();
  await expect(shown(page, "chart-bookings-by-status")).toHaveAccessibleName(ar.Charts.bookingsTitle);
  await expect(shown(page, "chart-bookings-by-status").locator("[data-slot=chart-bar]").first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("dashboard-ar.png"), fullPage: true });
  // Mirrored: each status label sits to the right of its bar, clear of it, and the day chart's oldest day is on the right.
  const status = shown(page, "chart-bookings-by-status");
  for (const row of await status.locator("[data-slot=chart-bar]").all()) {
    const bar = (await row.boundingBox())!;
    const label = (await row.locator("xpath=../../*[@data-slot='chart-label']").boundingBox())!;
    expect(label.x).toBeGreaterThanOrEqual(bar.x + bar.width);
  }
  const ticks = shown(page, "chart-bookings-per-day").locator(".recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value");
  expect((await ticks.first().boundingBox())!.x).toBeGreaterThan((await ticks.last().boundingBox())!.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expectAccessible(page);
  await made.cleanup();
});
