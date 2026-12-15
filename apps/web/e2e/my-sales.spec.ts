import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, SINAI, sql, tokenOf, unique } from "./staff";
import { api, expectAccessible } from "./support";

// S5 G5: the employee's own sales and commission. my_sales_performance returns only the caller's sold items (sold_at is
// the item's creation, so an item made now falls in this Cairo month); each test sells one item through the RPCs the app
// writes with, reads it back on the page and in the CSV, and cancels it, which takes it off the page.
const M = en.MySales;
const SELLING = 4321.5;

async function sell(db: ReturnType<typeof api>) {
  const ok = async (made: Awaited<ReturnType<typeof db.rpc>>) => {
    expect(made.status(), await made.text()).toBe(200);
    return (await made.json()) as string;
  };
  const title = unique("Siwa oasis retreat");
  const customerId = await ok(await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Hana Fawzy"), p_branch_id: SINAI.branch }));
  const bookingId = await ok(
    await db.rpc("create_booking", { p_customer_id: customerId, p_title: title, p_branch_id: SINAI.branch, p_department_id: SINAI.sales }),
  );
  const itemId = await ok(
    await db.rpc("create_booking_item", { p_booking_id: bookingId, p_service_type_code: "hotel", p_currency_code: "EGP", p_cost_amount: 1000, p_selling_amount: SELLING }),
  );
  const reference = sql(`select booking_reference from public.bookings where id = '${bookingId}'`);
  const cancelItem = () =>
    db.rpc("advance_booking_item", { p_booking_item_id: itemId, p_to_status: "cancelled", p_reason: "e2e cleanup", p_cancellation_reason_code: "customer_cancelled" });
  const cleanup = async () => {
    await cancelItem();
    await db.rpc("advance_booking", { p_booking_id: bookingId, p_to_status: "cancelled", p_reason: "e2e cleanup" });
  };
  return { title, bookingId, itemId, reference, cancelItem, cleanup };
}

test("a seller sees their sold item and totals this month, exports it and loses it once cancelled", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const made = await sell(db);
  try {
    await page.goto("/en/app/my-sales");
    await expect(page.getByRole("heading", { level: 1, name: M.title })).toBeVisible();
    const row = page.getByTestId("sale-row").filter({ hasText: made.title });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(made.reference);
    await expect(row).toContainText(en.Crm.serviceType.hotel);
    await expect(row.getByRole("link", { name: made.reference })).toHaveAttribute("href", `/en/app/bookings/${made.bookingId}`);
    // The cost the seller entered never reaches the page.
    await expect(row).not.toContainText("1,000");
    const egp = page.locator('[data-testid="sales-totals"] li[data-currency="EGP"]');
    await expect(egp).toBeVisible();
    expect(Number((await egp.getByTestId("total-items").innerText()).replace(/\D/g, ""))).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId("print")).toBeVisible();
    await expectAccessible(page);

    // The CSV holds the same row for the same period, with a BOM so a spreadsheet reads the Arabic, and no cost column.
    const href = await page.getByTestId("export-csv").getAttribute("href");
    expect(href).toMatch(/^\/en\/app\/my-sales\/export\?from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}$/);
    const csv = await page.request.get(href!);
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    expect(csv.headers()["content-disposition"]).toMatch(/^attachment; filename="my-sales-\d{4}-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.csv"$/);
    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await csv.body());
    expect(text.charCodeAt(0)).toBe(0xfeff);
    const [header, ...lines] = text.slice(1).trim().split("\r\n");
    expect(header).toBe(Object.values(M.csv).map((name) => `"${name}"`).join(","));
    const line = lines.find((l) => l.includes(made.title));
    expect(line).toContain(`"${made.reference}"`);
    expect(line).toContain(`,${SELLING},`);
    expect(line).not.toContain("1000");

    // Printing hides the shell and the controls and keeps the figures.
    await page.emulateMedia({ media: "print" });
    await expect(page.getByTestId("print")).toBeHidden();
    await expect(page.getByRole("form", { name: M.custom })).toBeHidden();
    await expect(row).toBeVisible();
    await page.emulateMedia({ media: "screen" });

    expect((await made.cancelItem()).status()).toBe(200);
    await page.reload();
    await expect(page.getByTestId("sale-row").filter({ hasText: made.title })).toHaveCount(0);
  } finally {
    await made.cleanup();
  }
});

test("a colleague never sees another seller's sales, and a bad or past period is handled", async ({ page, browser, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const made = await sell(api(request, await tokenOf(page.context())));
  const other = await browser.newContext();
  try {
    const manager = await other.newPage();
    await as(manager, "manager");
    await manager.goto("/en/app/my-sales");
    await expect(manager.getByTestId("sales-period")).toBeVisible();
    await expect(manager.getByTestId("sale-row").filter({ hasText: made.title })).toHaveCount(0);
    const csv = await manager.request.get(`/en/app/my-sales/export?month=${sql(`select to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM')`)}`);
    expect(csv.status()).toBe(200);
    expect(await csv.text()).not.toContain(made.title);

    // An impossible date is refused and the page falls back to this month.
    const thisMonth = await page.goto("/en/app/my-sales").then(() => page.getByTestId("sales-period").innerText());
    await page.goto("/en/app/my-sales?from=2026-02-30&to=x");
    await expect(page.getByTestId("period-refused")).toBeVisible();
    await expect(page.getByTestId("sales-period")).toHaveText(thisMonth);

    // A chosen period before any sale is empty, and the form keeps it in the address.
    await page.locator("#from").fill("2001-01-01");
    await page.locator("#to").fill("2001-01-31");
    await page.getByRole("button", { name: M.show, exact: true }).click();
    await expect(page).toHaveURL(/\/en\/app\/my-sales\?from=2001-01-01&to=2001-01-31$/);
    await expect(page.getByText(M.empty)).toBeVisible();
    await expect(page.getByTestId("period-refused")).toHaveCount(0);
    await expectAccessible(page);

    // The page reads right to left in Arabic.
    await page.goto("/ar/app/my-sales");
    await expect(page.getByRole("heading", { level: 1, name: ar.MySales.title })).toBeVisible();
    await expect(page.getByTestId("sale-row").filter({ hasText: made.title })).toHaveCount(1);
    await expectAccessible(page);
  } finally {
    await other.close();
    await made.cleanup();
  }
});
