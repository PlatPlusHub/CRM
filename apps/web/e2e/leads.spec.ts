import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, capture, count, leadBody, logInteraction, SINAI, sql, tokenOf, unique, userId, writeError } from "./staff";
import { api, expectAccessible } from "./support";

// FE-4: working a lead (assign, move, close, convert) on the local stack only. Every rule is the database's
// (assign_lead, reassign_lead, advance_lead, convert_lead, record_lead_interaction); the page offers only the moves the
// database would take from this user, and the test checks what the database holds after each one.
const K = en.Crm.work;
type Status = keyof typeof en.Crm.leadStatus;
const moveTo = (status: Status) => K.moveTo.replace("{status}", en.Crm.leadStatus[status]);

/** The previous page of a route stays mounted but hidden; only the shown one counts. */
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
const leadPage = (id: string, locale = "en") => `/${locale}/app/leads/${id}`;
const stateOf = (id: string) => sql(`select concat_ws('|', lead_status_code, assigned_user_id, closure_reason_code) from public.leads where id = '${id}'`);
const eventsOf = (id: string, type: string) => count(`select count(*) from public.events where entity_id = '${id}' and event_type_code = '${type}'`);

test("a manager assigns a lead and its handler works it from first contact to a converted customer", async ({ page, browser, request }) => {
  // One journey of two sessions, seven moves and three accessibility scans: 18 s alone, past 30 s under the full suite's load.
  test.setTimeout(90_000);
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const sellerId = userId("seller");
  const name = unique("Rania Fathy");
  const customer = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
  expect(customer.status()).toBe(200);
  const title = unique("Nile cruise for two");
  const created = await seller.rpc("create_lead", { ...leadBody(title), p_customer_id: await customer.json() });
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();

  // A seller holds no ASSIGN_LEAD: the page offers no assignment and no move, only closing (CLOSE_LEAD).
  await page.goto(leadPage(leadId));
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.locator("#assignee")).toHaveCount(0);
  await expect(button(page, K.close)).toBeVisible();

  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  await as(manager, "manager");
  await manager.goto(leadPage(leadId));
  await manager.locator("#assignee").selectOption(sellerId);
  await button(manager, K.assign).click();
  await expect(button(manager, K.reassign)).toBeVisible();
  await expectAccessible(manager);
  await managerContext.close();
  expect(stateOf(leadId)).toBe(`assigned|${sellerId}`);
  expect(eventsOf(leadId, "lead_assigned")).toBe(1);

  // The handler's first logged contact moves the lead to contacted; each move after it is one click.
  await page.reload();
  await expect(page.getByText(K.contactHint)).toBeVisible();
  await expectAccessible(page);
  await logInteraction(page, "Called; two cabins wanted.");
  await expect(button(page, moveTo("qualified"))).toBeVisible();
  expect(stateOf(leadId)).toBe(`contacted|${sellerId}`);
  await button(page, moveTo("qualified")).click();
  await button(page, moveTo("won")).click();
  await expect(page.getByText(K.convertHint.replace("{name}", name))).toBeVisible();
  await expectAccessible(page);
  await button(page, K.convert).click();
  await expect(page.getByText(K.finished)).toBeVisible();
  // convert_lead closes the lead with its own reason.
  expect(stateOf(leadId)).toBe(`converted|${sellerId}|converted_customer`);
  await expect(page.locator('section[aria-labelledby="details"]').getByText(en.Crm.closureReason.converted_customer)).toBeVisible();
  for (const type of ["lead_qualified", "lead_won", "lead_converted"]) expect(eventsOf(leadId, type), type).toBe(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // The same lead in Arabic reads right to left, with its work section in Arabic.
  await page.goto(leadPage(leadId, "ar"));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 2, name: ar.Crm.work.title, exact: true })).toBeVisible();
  await expect(page.getByText(ar.Crm.work.finished)).toBeVisible();
  await expectAccessible(page);
});

test("a replayed move writes once, and a page gone stale says so instead of moving", async ({ page, browser, request }) => {
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const sellerId = userId("seller");
  const created = await seller.rpc("create_lead", leadBody(unique("Aswan weekend")));
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();

  const managerContext = await browser.newContext();
  const managerPage = await managerContext.newPage();
  await as(managerPage, "manager");
  const manager = api(request, await tokenOf(managerContext));
  await managerContext.close();
  expect((await manager.rpc("assign_lead", { p_lead_id: leadId, p_assignee_user_id: sellerId })).status()).toBe(200);
  const logged = await seller.rpc("record_lead_interaction", { p_lead_id: leadId, p_interaction_type_code: "phone_call", p_summary: "Called", p_idempotency_key: randomUUID() });
  expect(logged.status()).toBe(200);
  expect(stateOf(leadId)).toBe(`contacted|${sellerId}`);

  // The form's own post, stopped in the browser and sent twice: the second finds the move made and answers as a success.
  await page.goto(leadPage(leadId));
  const replay = await capture(page, () => button(page, moveTo("qualified")).click());
  expect(stateOf(leadId)).toBe(`contacted|${sellerId}`);
  for (let i = 0; i < 2; i++) expect((await replay(page.request)).status()).toBeLessThan(400);
  expect(stateOf(leadId)).toBe(`qualified|${sellerId}`);
  expect(eventsOf(leadId, "lead_qualified")).toBe(1);

  // Two tabs on the qualified lead. The first wins it; the second's closure was meant for a lead that is no longer qualified.
  await page.goto(leadPage(leadId));
  const other = await page.context().newPage();
  await other.goto(leadPage(leadId));
  await button(page, moveTo("won")).click();
  await expect(page.getByText(K.needsCustomer)).toBeVisible();
  await expect(button(page, K.convert)).toHaveCount(0);
  await other.locator("#closeTo").selectOption("lost");
  await other.locator("#closureReason").selectOption("price_rejected");
  await button(other, K.close).click();
  await expect(writeError(other)).toHaveAttribute("data-error", "stale");
  await expectAccessible(other);
  expect(stateOf(leadId)).toBe(`won|${sellerId}`);
  // Its own "Move to Won", already made in the first tab, is not an error.
  await button(other, moveTo("won")).click();
  await expect(other.getByText(K.needsCustomer)).toBeVisible();
  expect(eventsOf(leadId, "lead_won")).toBe(1);
  expect(eventsOf(leadId, "lead_lost")).toBe(0);
});

test("only a holder of ASSIGN_LEAD assigns, and a closure needs its reason", async ({ page, browser, request }) => {
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const sellerId = userId("seller");
  const created = await seller.rpc("create_lead", leadBody(unique("Luxor balloon")));
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();

  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  await as(manager, "manager");
  await manager.goto(leadPage(leadId));
  await manager.locator("#assignee").selectOption(sellerId);
  const replay = await capture(manager, () => button(manager, K.assign).click());

  // The manager's own assignment, sent with the seller's session, is refused by the database.
  await replay(page.request);
  expect(stateOf(leadId)).toBe("new");
  expect(eventsOf(leadId, "lead_assigned")).toBe(0);
  await replay(manager.request);
  expect(stateOf(leadId)).toBe(`assigned|${sellerId}`);

  // A closure with no reason: the browser's own check removed, the database still refuses it.
  await manager.goto(leadPage(leadId));
  await manager.locator("#closeTo").selectOption("lost");
  await manager.locator("#closureReason").evaluate((select) => select.removeAttribute("required"));
  await button(manager, K.close).click();
  await expect(writeError(manager)).toHaveAttribute("data-error", "invalid");
  expect(stateOf(leadId)).toBe(`assigned|${sellerId}`);

  await manager.locator("#closeTo").selectOption("lost");
  await manager.locator("#closureReason").selectOption("no_response");
  await manager.locator("#closeNote").fill("Three calls, no answer.");
  await button(manager, K.close).click();
  await expect(manager.getByText(K.finished)).toBeVisible();
  await expect(manager.locator('section[aria-labelledby="details"]').getByText(en.Crm.closureReason.no_response)).toBeVisible();
  await expect(manager.locator("[data-readiness]").filter({ visible: true })).toHaveAttribute("data-readiness", "lead_closed_negative");
  await expectAccessible(manager);
  await managerContext.close();
  expect(stateOf(leadId)).toBe(`lost|${sellerId}|no_response`);
  expect(eventsOf(leadId, "lead_lost")).toBe(1);
});
