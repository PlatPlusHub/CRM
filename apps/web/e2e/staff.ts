import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
import en from "../messages/en.json";
import { accountEmail, place } from "../scripts/local-fixture.mjs";
import { type api, readSession, signIn } from "./support";

// The staff write tests' shared helpers. The writers are Sinai Trips staff, so nothing they write changes what the read
// tests count.
type Who = "seller" | "manager" | "newcomer" | "other" | "marketer" | "merger" | "keeper" | "steward" | "cashier" | "admin" | "director" | "reporter" | "controller" | "curator" | "scheduler" | "planner";
const email = (who: Who) => accountEmail(test.info().project.name, who);
export const SINAI = { branch: place("c", "b1"), sales: place("c", "d1") };

/** A title no other run or project has used, so counting it counts this test's writes only. */
export const unique = (what: string) => `${what} ${test.info().project.name} ${randomUUID().slice(0, 8)}`;

/** One value as the database holds it, bypassing RLS: a reading the app under test cannot influence. */
export function sql(query: string) {
  return execFileSync("docker", ["exec", "-i", "supabase_db_ORVION", "psql", "-U", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-c", query], { encoding: "utf8" }).trim();
}
export const count = (query: string) => Number(sql(query));

/**
 * The account's user id in its company, as the database holds it. A linked id never changes within a run, so it is read once
 * per worker: each read is a docker exec that takes seconds under a full parallel run, and a test that read the same id
 * several times could spend its whole timeout on readbacks. An empty answer (an account not yet linked) is not kept.
 */
const ids = new Map<string, string>();
export function userId(who: Who) {
  const key = email(who);
  const known = ids.get(key);
  if (known) return known;
  const id = sql(`select u.id from public.users u join auth.users a on a.id = u.auth_user_id where a.email = '${key}'`);
  if (id) ids.set(key, id);
  return id;
}

export async function as(page: Page, who: Who) {
  await signIn(page, "en", email(who), en.SignIn);
  await expect(page).toHaveURL(/\/en\/app$/);
}

export async function tokenOf(context: BrowserContext) {
  return (await readSession(context)).session.access_token as string;
}

export const leadBody = (title: string, key: string | null = randomUUID()) => ({
  p_branch_id: SINAI.branch,
  p_department_id: SINAI.sales,
  p_lead_source_code: "manual_entry",
  p_title: title,
  p_idempotency_key: key,
});

export async function logInteraction(page: Page, summary: string) {
  await page.locator("#interactionType").selectOption("phone_call");
  await page.getByLabel(en.Crm.write.summary).fill(summary);
  await page.getByRole("button", { name: en.Crm.write.logInteraction }).click();
}

export const writeError = (page: Page) => page.locator("[data-error]");

/** Stops the browser's next server-action POST and returns it, so a test can send it again itself. */
export async function capture(page: Page, send: () => Promise<void>) {
  let captured: { url: string; headers: Record<string, string>; body: Buffer | null } | undefined;
  await page.route("**/*", async (route, request) => {
    if (request.method() !== "POST" || !request.headers()["next-action"]) return route.continue();
    captured = { url: request.url(), headers: await request.allHeaders(), body: request.postDataBuffer() };
    return route.abort();
  });
  await send();
  await expect.poll(() => captured).toBeTruthy();
  await page.unroute("**/*");
  const { url, headers, body } = captured!;
  const keep = Object.fromEntries(Object.entries(headers).filter(([k]) => !k.startsWith(":") && k !== "cookie" && k !== "content-length"));
  // Each send on its own connection: Playwright pools keep-alive sockets and the server closes an idle one after 5 s, so
  // a send landing on that close is reset (ECONNRESET) before it reaches the action. A replay test proves the write, not reuse.
  return (request: APIRequestContext) => request.post(url, { headers: { ...keep, connection: "close" }, data: body ?? undefined, maxRedirects: 0 });
}

/** `press` sends a form; the server does its work, but the answer never reaches the page, as when a phone loses its signal. */
export async function loseAnswer(page: Page, press: () => Promise<void>) {
  let lost = 0;
  await page.route("**/*", async (route, request) => {
    if (request.method() !== "POST" || !request.headers()["next-action"]) return route.continue();
    await route.fetch({ maxRedirects: 0 });
    lost += 1;
    return route.abort("connectionreset");
  });
  await press();
  await expect.poll(() => lost).toBe(1);
  await page.unroute("**/*");
}

/** Opens the folded form of this name inside `scope` (a closed <details> hides its form from the accessibility tree). */
export async function unfold(page: Page, name: string, scope = page.locator("body")) {
  const details = scope.locator("details").filter({ visible: true }).filter({ has: page.locator(`form[aria-label="${name}"]`) });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
  const form = scope.getByRole("form", { name });
  await expect(form).toBeVisible();
  return form;
}

export const SELLING = 4321.5;

/** One sold item, made through the RPCs the app writes with; `cleanup` cancels it, which takes it off every sales page. */
export async function sell(db: ReturnType<typeof api>) {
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
