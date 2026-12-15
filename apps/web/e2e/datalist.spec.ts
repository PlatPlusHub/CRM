import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible } from "./support";

// S2: list search and order, the global search, and the two pipeline boards on the local stack. The writer is a Sinai
// Trips seller; "other" is staff of another company. Every move is the database's (advance_quotation, advance_booking,
// RLS); the board only chooses which columns a card may be dropped on.
const B = en.Board;
const quotation = (id: string, column: string) => sql(`select ${column} from public.quotations where id = '${id}'`);
const booking = (id: string, column: string) => sql(`select ${column} from public.bookings where id = '${id}'`);
const phone = () => test.info().project.name === "mobile-390";

async function newCustomer(db: ReturnType<typeof api>, name: string) {
  const made = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

async function newQuotation(db: ReturnType<typeof api>, customerId: string) {
  const made = await db.rpc("create_quotation", { p_customer_id: customerId, p_currency_code: "EGP" });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

const card = (page: Page, status: string, id: string) => page.getByTestId(`column-${status}`).locator(`[data-card="${id}"]`);
const handleOf = (page: Page, id: string, label: string) => page.locator(`[data-card="${id}"]`).getByRole("button", { name: B.handle.replace("{card}", label) });
const liveRegion = (page: Page) => page.locator('[id^="DndLiveRegion"]');

/** The handle is inert until the board hydrates; Space lifts the card once it can move. */
async function lift(page: Page, handle: Locator) {
  await expect(handle).toBeEnabled();
  await handle.focus();
  await page.keyboard.press("Space");
}

/** A pointer drag from the handle to a column's middle, in small steps so the 8 px activation distance is crossed first. */
async function drag(page: Page, handle: Locator, column: Locator) {
  await expect(handle).toBeEnabled();
  const from = await handle.boundingBox();
  const to = await column.boundingBox();
  if (!from || !to) throw new Error("the handle or the column is not on screen");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + from.height / 2, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + Math.min(to.height / 2, 120), { steps: 12 });
  await page.mouse.up();
}

test("a list keeps its filter through a search and an order, and the global search finds only what the caller may read", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const name = unique("Rana Lotfy");
  const customerId = await newCustomer(db, name);
  const id = await newQuotation(db, customerId);
  const number = quotation(id, "quotation_number");

  // A search on the drafts keeps the status; an order keeps both; clearing the search keeps the rest.
  await page.goto("/en/app/quotations?status=draft");
  const search = page.locator("main").getByRole("search");
  await search.locator("#q").fill(number);
  await search.getByRole("button", { name: en.Crm.searchSubmit }).click();
  await expect(page).toHaveURL(/status=draft/);
  await expect(page).toHaveURL(new RegExp(`q=${number}`));
  await expect(page.getByTestId("quotation-row")).toHaveCount(1);
  const sorts = page.getByRole("group", { name: en.Crm.sortBy });
  await sorts.getByRole("link", { name: en.Crm.sort.value }).click();
  await expect(page).toHaveURL(/sort=value/);
  await expect(page).toHaveURL(/status=draft/);
  await expect(page).toHaveURL(new RegExp(`q=${number}`));
  await expect(sorts.getByRole("link", { name: en.Crm.sort.value })).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("quotation-row")).toHaveCount(1);
  await search.getByRole("link", { name: en.Crm.clear }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(page).toHaveURL(/sort=value/);
  await expect(page).toHaveURL(/status=draft/);

  // The global search: the customer by name, its quotation by the customer's name too, in both languages.
  await page.goto(`/en/app/search?q=${encodeURIComponent(name)}`);
  await expect(page.getByTestId("hit-customers").filter({ hasText: name })).toHaveCount(1);
  await expect(page.getByTestId("hit-quotations").filter({ hasText: number })).toHaveCount(1);
  await expectAccessible(page);
  await page.goto(`/ar/app/search?q=${encodeURIComponent(name)}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("hit-customers").filter({ hasText: name })).toHaveCount(1);
  await expectAccessible(page);

  // Another company finds none of it, by name or by number.
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  for (const term of [name, number]) {
    await other.goto(`/en/app/search?q=${encodeURIComponent(term)}`);
    await expect(other.getByText(en.Search.nothing.replace("{q}", term))).toBeVisible();
    await expect(other.locator('[data-testid^="hit-"]')).toHaveCount(0);
  }
  await otherContext.close();
  await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "cancelled" });
});

test("a quotation moves on its board only where its moves allow, and the database's refusal puts the card back", async ({ page, browser, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Omar Zaki"));
  const id = await newQuotation(db, customerId);
  const number = quotation(id, "quotation_number");

  await page.goto("/en/app");
  await page.goto("/en/app/quotations");
  await page.locator("main").getByRole("link", { name: en.Quotations.board }).click();
  await expect(page).toHaveURL(/\/en\/app\/quotations\/board$/);
  await expect(page.getByRole("heading", { level: 1, name: en.Quotations.boardTitle })).toBeVisible();
  await expect(card(page, "draft", id)).toBeVisible();
  await expectAccessible(page);

  // Lifted, the draft may go to Sent only: cancelling stays on the record, and nothing else follows a draft.
  const handle = handleOf(page, id, number);
  await lift(page, handle);
  await expect(page.getByTestId("column-draft")).toHaveAttribute("data-drop", "home");
  await expect(page.getByTestId("column-sent")).toHaveAttribute("data-drop", "open");
  for (const closed of ["accepted", "rejected", "expired", "cancelled"]) await expect(page.getByTestId(`column-${closed}`)).toHaveAttribute("data-drop", "closed");
  await page.keyboard.press("ArrowRight");
  await expect(liveRegion(page)).toContainText(B.over.replace("{card}", number).replace("{column}", en.Crm.quotationStatus.sent));
  await page.keyboard.press("Space");

  // An empty draft cannot be sent (advance_quotation): the card goes back and the board says why.
  await expect(writeError(page)).toBeVisible();
  await expect(card(page, "draft", id)).toBeVisible();
  expect(quotation(id, "quotation_status_code")).toBe("draft");
  await expect(page.getByTestId("column-sent")).toHaveAttribute("data-drop", "idle");

  // With an item it goes: by pointer on a desk, by keyboard on a phone, where the column sits off screen.
  expect((await db.rpc("add_quotation_item", { p_quotation_id: id, p_service_type_code: "hotel", p_unit_price: 900 })).status()).toBe(200);
  await page.reload();
  if (phone()) {
    await lift(page, handleOf(page, id, number));
    await expect(page.getByTestId("column-sent")).toHaveAttribute("data-drop", "open");
    await page.keyboard.press("ArrowRight");
    await expect(liveRegion(page)).toContainText(B.over.replace("{card}", number).replace("{column}", en.Crm.quotationStatus.sent));
    await page.keyboard.press("Space");
  } else {
    await drag(page, handleOf(page, id, number), page.getByTestId("column-sent"));
  }
  await expect.poll(() => quotation(id, "quotation_status_code")).toBe("sent");
  await expect(card(page, "sent", id)).toBeVisible();
  await expect(page).toHaveURL(/\/en\/app\/quotations\/board$/);
  await expect(writeError(page)).toHaveCount(0);

  // A sent quotation never goes back to draft from the board; Escape drops nothing.
  await lift(page, handleOf(page, id, number));
  await expect(page.getByTestId("column-draft")).toHaveAttribute("data-drop", "closed");
  await expect(page.getByTestId("column-accepted")).toHaveAttribute("data-drop", "open");
  await expect(page.getByTestId("column-cancelled")).toHaveAttribute("data-drop", "closed");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("column-accepted")).toHaveAttribute("data-drop", "idle");
  expect(quotation(id, "quotation_status_code")).toBe("sent");

  // Another company's board holds none of it.
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto("/en/app/quotations/board");
  await expect(other.getByRole("heading", { level: 1, name: en.Quotations.boardTitle })).toBeVisible();
  await expect(other.getByTestId("column-sent")).toBeVisible();
  await expect(other.locator(`[data-card="${id}"]`)).toHaveCount(0);
  await otherContext.close();
  await db.rpc("advance_quotation", { p_quotation_id: id, p_to_status: "cancelled" });
});

test("the booking board reads right to left in Arabic, where the arrow keys follow the columns on screen", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Hoda Fouad"));
  const made = await db.rpc("create_booking", { p_customer_id: customerId, p_title: "Siwa oasis weekend", p_branch_id: SINAI.branch, p_department_id: SINAI.sales });
  expect(made.status()).toBe(200);
  const id: string = await made.json();
  const reference = booking(id, "booking_reference");

  for (const locale of ["en", "ar"] as const) {
    for (const path of ["/app/quotations/board", "/app/bookings/board"]) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("main h1")).toBeVisible();
      await expectAccessible(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${locale}${path}`).toBeLessThanOrEqual(0);
    }
  }

  // Arabic draws Draft at the right, so ArrowLeft reaches Pending approval; Escape puts the card back unmoved.
  await expect(card(page, "draft", id)).toBeVisible();
  const handle = page.locator(`[data-card="${id}"]`).getByRole("button", { name: ar.Board.handle.replace("{card}", reference) });
  await lift(page, handle);
  await expect(page.getByTestId("column-pending_approval")).toHaveAttribute("data-drop", "open");
  await expect(page.getByTestId("column-confirmed")).toHaveAttribute("data-drop", "closed");
  await expect(page.getByTestId("column-cancelled")).toHaveAttribute("data-drop", "closed");
  await page.keyboard.press("ArrowLeft");
  await expect(liveRegion(page)).toContainText(ar.Board.over.replace("{card}", reference).replace("{column}", ar.Crm.bookingStatus.pending_approval));
  await page.keyboard.press("Escape");
  await expect(liveRegion(page)).toContainText(ar.Board.cancelled.replace("{card}", reference));
  await expect(card(page, "draft", id)).toBeVisible();
  expect(booking(id, "booking_status_code")).toBe("draft");
  await db.rpc("advance_booking", { p_booking_id: id, p_to_status: "cancelled", p_reason: "e2e cleanup" });
});
