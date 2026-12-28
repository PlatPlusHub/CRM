import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import { as, count, loseAnswer, SINAI, sql, tokenOf, unique } from "./staff";
import { api, navLink } from "./support";

// A weak phone signal, in Arabic: the server saves and its answer is lost, the send never leaves, or everything is slow.
// Each time the form keeps what was typed, says what is known, and the same send again leaves one record.
const UNSURE = ar.Crm.write.error.unsure;
type Db = ReturnType<typeof api>;

async function start(page: Page, request: Parameters<typeof api>[0]) {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customer = await ok(db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Weak Signal"), p_branch_id: SINAI.branch }));
  return { db, customer };
}

async function ok(call: ReturnType<Db["rpc"]>) {
  const answer = await call;
  expect(answer.status(), await answer.text()).toBe(200);
  return (await answer.json()) as string;
}

test("a booking whose answer is lost stays as typed, and sent again is one booking", async ({ page, request }) => {
  const { customer } = await start(page, request);
  const bookings = () => count(`select count(*) from public.bookings where customer_id = '${customer}'`);
  await page.goto(`/ar/app/bookings/new?customer=${customer}`);
  const form = page.getByRole("form", { name: ar.Bookings.new });
  const send = () => form.getByRole("button", { name: ar.Bookings.create }).click();
  await form.locator("#title").fill("أسبوع في الأقصر");
  await loseAnswer(page, send);
  await expect(form.getByText(UNSURE)).toBeVisible();
  await expect(form.locator("#title")).toHaveValue("أسبوع في الأقصر");
  expect(bookings()).toBe(1);
  await send();
  await expect(page).toHaveURL(/\/ar\/app\/bookings\/[0-9a-f-]{36}$/);
  expect(bookings()).toBe(1);
});

test("a booking that never left the phone is sent once the signal is back", async ({ page, request }) => {
  const { customer } = await start(page, request);
  const bookings = () => count(`select count(*) from public.bookings where customer_id = '${customer}'`);
  await page.goto(`/ar/app/bookings/new?customer=${customer}`);
  const form = page.getByRole("form", { name: ar.Bookings.new });
  const send = () => form.getByRole("button", { name: ar.Bookings.create }).click();
  await form.locator("#title").fill("رحلة نيلية");
  await page.context().setOffline(true);
  await send();
  await expect(form.getByText(UNSURE)).toBeVisible();
  await expect(form.locator("#title")).toHaveValue("رحلة نيلية");
  expect(bookings()).toBe(0);
  await page.context().setOffline(false);
  await send();
  await expect(page).toHaveURL(/\/ar\/app\/bookings\/[0-9a-f-]{36}$/);
  expect(bookings()).toBe(1);
});

test("a long message whose answer is lost keeps every letter, and sent again is one message", async ({ page, request }) => {
  const { db, customer } = await start(page, request);
  const talk = await ok(db.rpc("start_conversation", { p_channel_code: "whatsapp", p_customer_id: customer }));
  const long = "مرحبا بكم ".repeat(400).trimEnd().padEnd(4000, "ا");
  await page.goto(`/ar/app/conversations/${talk}`);
  const form = page.getByRole("form", { name: ar.Conversations.send });
  const send = () => form.getByRole("button", { name: ar.Conversations.send }).click();
  await form.locator("#body").fill(long);
  await loseAnswer(page, send);
  await expect(form.getByText(UNSURE)).toBeVisible();
  await expect(form.locator("#body")).toHaveValue(long);
  await send();
  await expect(form.locator("#body")).toHaveValue("");
  expect(sql(`select count(*) || ':' || max(length(message_text)) from public.conversation_messages where conversation_id = '${talk}'`)).toBe("1:4000");
});

test("on a slow phone the Arabic menu, a form and a double press still give one booking", async ({ page, request }) => {
  test.setTimeout(180_000);
  const { customer } = await start(page, request);
  const chrome = await page.context().newCDPSession(page);
  await chrome.send("Network.enable");
  await chrome.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
  await chrome.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("/ar/app", { timeout: 60_000 });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await (await navLink(page, ar.Nav.bookings)).click();
  await expect(page).toHaveURL(/\/ar\/app\/bookings$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Bookings.title, { timeout: 30_000 });
  await page.goto(`/ar/app/bookings/new?customer=${customer}`, { timeout: 60_000 });
  const form = page.getByRole("form", { name: ar.Bookings.new });
  await form.locator("#title").fill("أسبوع في أسوان");
  await form.getByRole("button", { name: ar.Bookings.create }).dblclick({ timeout: 30_000 });
  await expect(form.getByRole("button", { name: ar.Crm.write.pending })).toBeDisabled();
  await expect(page).toHaveURL(/\/ar\/app\/bookings\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(page.getByRole("main").getByText("أسبوع في أسوان").first()).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(count(`select count(*) from public.bookings where customer_id = '${customer}'`)).toBe(1);
});
