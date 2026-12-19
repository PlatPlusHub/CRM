import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page, test } from "./fixtures";
import en from "../messages/en.json";
import { place, SINAI_VISA, TENANTS } from "../scripts/local-fixture.mjs";
import { as, capture, count, leadBody, logInteraction, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible, localEnv } from "./support";

// FE-3: the first client writes, on the local stack only. The writers are Sinai Trips staff, so nothing written here
// changes what the read tests count. Every refusal is the database's (create_lead, record_lead_interaction, RLS) or the
// server's; the test only checks that the app shows it and that the row count is what one request should leave.
const SALES_PLACE = `${SINAI.branch}|${SINAI.sales}`;
const W = en.Crm.write;

const leadsTitled = (title: string) => count(`select count(*) from public.leads where title = $t$${title}$t$`);
const interactionsOn = (leadId: string) => count(`select count(*) from public.lead_interactions where lead_id = '${leadId}'`);

async function fillLead(page: Page, title: string, placement = SALES_PLACE) {
  await page.getByLabel(W.title).fill(title);
  await page.locator("#placement").selectOption(placement);
}

test("a seller creates a lead, may not log on it, and their manager logs an interaction", async ({ page, browser, request }) => {
  await as(page, "seller");
  await page.goto("/en/app/leads");
  await page.getByRole("link", { name: en.Crm.newLead }).click();
  // G22: a new lead starts from the customer; this one is a new prospect, so the seller starts without one.
  await expect(page).toHaveURL(/\/en\/app\/leads\/new$/);
  await expect(page.getByRole("search", { name: W.pickCustomer })).toBeVisible();
  await page.getByRole("link", { name: W.withoutCustomer }).click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/new\?customer=none$/);
  await expect(page.getByRole("form", { name: W.newLead })).toBeVisible();
  await expectAccessible(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  const title = unique("Dahab dive week");
  await fillLead(page, title);
  await page.getByLabel(W.customerName).fill("Salma Adel");
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const leadId = page.url().split("/").pop()!;
  expect(leadsTitled(title)).toBe(1);

  // A seller's lead starts unassigned, and only its handler or a holder of ASSIGN_LEAD may log on it (the database's rule).
  // The page says so instead of offering the form, and the same request made past the page is still refused.
  await expect(page.getByText(en.Crm.interactionsBy)).toBeVisible();
  await expect(page.getByRole("button", { name: W.logInteraction })).toHaveCount(0);
  await expectAccessible(page);
  const logging = await api(request, await tokenOf(page.context())).rpc("record_lead_interaction", {
    p_lead_id: leadId,
    p_interaction_type_code: "phone_call",
    p_summary: "Asked for the March price list.",
  });
  expect(logging.ok(), await logging.text()).toBe(false);
  expect(interactionsOn(leadId)).toBe(0);

  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  await as(manager, "manager");
  await manager.goto(`/en/app/leads/${leadId}`);
  await expect(manager.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await logInteraction(manager, "Called back; sending the March price list.");
  await expect(manager.getByTestId("interaction").filter({ hasText: "Called back; sending the March price list." })).toHaveCount(1);
  // The page rendered again with a new key: the next interaction is a new request.
  await logInteraction(manager, "Price list sent.");
  await expect(manager.getByTestId("interaction")).toHaveCount(2);
  await managerContext.close();
  expect(interactionsOn(leadId)).toBe(2);
});

test("a new lead and a logged call start from an existing customer, found by typing the phone's digits", async ({ page, request }) => {
  // G22: the picker narrows as the caller types, with no Search press, and the call keeps being a call through it.
  test.setTimeout(60_000);
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const number = `+2010${randomInt(10_000_000, 99_999_999)}`;
  const name = unique("Hany Samir");
  const created = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_primary_phone: number, p_branch_id: SINAI.branch });
  expect(created.status()).toBe(200);
  const customerId = sql(`select id from public.customers where full_name = $t$${name}$t$`);
  const digits = number.slice(-8);
  const rows = page.getByTestId("lead-customer");

  await page.goto("/en/app/leads");
  await page.getByRole("link", { name: en.Crm.newLead }).click();
  const search = page.getByRole("search", { name: W.pickCustomer });
  await expect(search).toBeVisible();
  await expect(page.getByRole("link", { name: W.withoutCustomer })).toBeVisible();
  await expectAccessible(page);
  await search.getByRole("searchbox").fill(digits);
  await expect(page).toHaveURL(new RegExp(`/en/app/leads/new\\?q=${digits}$`));
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(name);
  await rows.getByRole("link", { name }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/leads/new\\?customer=${customerId}$`));
  await expect(page.getByText(W.forCustomer.replace("{name}", name))).toBeVisible();
  await expect(page.getByLabel(W.customerName)).toHaveCount(0);
  const title = unique("Siwa weekend");
  await fillLead(page, title);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
  const leadId = page.url().split("/").pop()!;
  expect(sql(`select customer_id from public.leads where id = '${leadId}'`)).toBe(customerId);

  // Log a call: the search and the pick both keep source=call, and the customer stands in for the caller's number.
  await page.goto("/en/app/leads/new?source=call");
  await expect(page.getByRole("heading", { level: 1, name: en.Marketing.logCall })).toBeVisible();
  await page.getByRole("search", { name: W.pickCustomer }).getByRole("searchbox").fill(digits);
  await expect(page).toHaveURL(new RegExp(`/en/app/leads/new\\?source=call&q=${digits}$`));
  await expect(rows).toHaveCount(1);
  await rows.getByRole("link", { name }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/leads/new\\?source=call&customer=${customerId}$`));
  await expect(page.getByRole("heading", { level: 1, name: en.Marketing.logCall })).toBeVisible();
  await expect(page.locator("#leadSource")).toHaveValue("google_ads_call");
  const call = unique("Ad call Siwa");
  await fillLead(page, call);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
  const callId = page.url().split("/").pop()!;
  expect(sql(`select customer_id || '|' || lead_source_code from public.leads where id = '${callId}'`)).toBe(`${customerId}|google_ads_call`);

  // An id the seller cannot read opens no form.
  await page.goto(`/en/app/leads/new?customer=${randomUUID()}`);
  await expect(page.getByText(W.unknownCustomer)).toBeVisible();
  await expect(page.getByRole("form", { name: W.newLead })).toHaveCount(0);
});

test("a placement the database refuses shows the refusal and writes nothing", async ({ page }) => {
  await as(page, "seller");
  await page.goto("/en/app/leads/new?customer=none");
  const title = unique("Visa for Petra");
  // The seller's form offers the branch's Visa department, but RLS lets Sales staff create leads in their own queue only.
  await fillLead(page, title, `${SINAI.branch}|${SINAI_VISA}`);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "denied");
  await expect(page).toHaveURL(/\/en\/app\/leads\/new\?customer=none$/);
  await expect(page.getByLabel(W.title)).toHaveValue(title);
  expect(leadsTitled(title)).toBe(0);

  // A placement of another company, forged into the select, is refused the same way.
  await page.locator("#placement").evaluate((select, value) => {
    const option = document.createElement("option");
    option.value = value;
    option.text = "forged";
    select.append(option);
  }, `${place("b", "b1")}|${place("b", "d1")}`);
  await page.locator("#placement").selectOption({ label: "forged" });
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", /^(denied|invalid)$/);
  expect(leadsTitled(title)).toBe(0);
});

test("a folded field the browser refuses opens its fold and the lead is not sent", async ({ page }) => {
  // G17: optional fields sit in a closed fold; a value there that fails its pattern must not hide the browser's refusal.
  await as(page, "seller");
  await page.goto("/en/app/leads/new?customer=none");
  const title = unique("Folded value");
  await fillLead(page, title);
  await page.getByLabel(W.customerName).fill("Salma Adel");
  const fold = page.getByRole("form", { name: W.newLead }).locator("summary", { hasText: W.moreDetails });
  // G21: the open head of the form is labelled Mandatory and the fold Optional, in words, not colour alone.
  await expect(page.getByRole("form", { name: W.newLead }).locator('[data-need="mandatory"]')).toHaveText(en.App.mandatory);
  await expect(fold.locator('[data-need="optional"]')).toHaveText(en.App.optional);
  const value = page.locator("#expectedValue");
  await expect(value).toBeHidden();
  await fold.click();
  await value.fill("12.345");
  await fold.click();
  await expect(value).toBeHidden();
  // The browser opens the fold itself: no request leaves, so the server's error path cannot be what opened it.
  let posts = 0;
  page.on("request", (r) => void (r.method() === "POST" && posts++));
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(value).toBeVisible();
  expect(await value.evaluate((el: HTMLInputElement) => el.validity.patternMismatch)).toBe(true);
  await expect(page).toHaveURL(/\/en\/app\/leads\/new\?customer=none$/);
  await expect(writeError(page)).toHaveCount(0);
  expect(posts).toBe(0);
  expect(leadsTitled(title)).toBe(0);
});

test("a newcomer joins the company that invited their email, and only then may write", async ({ page, request }) => {
  await as(page, "newcomer");
  await expect(page.getByRole("status").filter({ hasText: en.App.noMembership })).toBeVisible();
  await expect(page.getByTestId("modules")).toHaveCount(0);
  await expectAccessible(page);

  const db = api(request, await tokenOf(page.context()));
  const before = unique("Before joining");
  expect((await db.rpc("create_lead", leadBody(before))).status()).toBeGreaterThanOrEqual(400);
  expect(leadsTitled(before)).toBe(0);

  await page.getByRole("button", { name: en.App.claim }).click();
  await expect(page.getByTestId("modules")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dina Samir");
  // Claiming again is harmless: the membership is already this account's.
  await page.goto("/en/app");
  await expect(page.getByTestId("modules")).toBeVisible();

  const after = unique("After joining");
  const created = await db.rpc("create_lead", leadBody(after));
  expect(created.status()).toBe(200);
  expect(leadsTitled(after)).toBe(1);
});

test("one idempotency key writes once: a replay, a race and a resent form", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));

  // The same request twice returns the first answer; the same key with other data is refused.
  const title = unique("Siwa retreat");
  const body = leadBody(title);
  const first = await db.rpc("create_lead", body);
  expect(first.status()).toBe(200);
  const id = await first.json();
  const again = await db.rpc("create_lead", body);
  expect(again.status()).toBe(200);
  expect(await again.json()).toBe(id);
  const changed = await db.rpc("create_lead", { ...body, p_title: `${title} changed` });
  expect(changed.status()).toBeGreaterThanOrEqual(400);
  const reason = await changed.json();
  expect(reason.code).toBe("22023");
  expect(reason.message).toContain("idempotency key reused");
  expect(leadsTitled(title)).toBe(1);
  expect(leadsTitled(`${title} changed`)).toBe(0);

  // Eight simultaneous sends of one request: one row, one id.
  const raced = unique("Raced lead");
  const raceBody = leadBody(raced);
  const answers = await Promise.all(Array.from({ length: 8 }, () => db.rpc("create_lead", raceBody)));
  expect(answers.map((a) => a.status())).toEqual(Array(8).fill(200));
  expect(new Set(await Promise.all(answers.map((a) => a.json()))).size).toBe(1);
  expect(leadsTitled(raced)).toBe(1);

  // The form's own post, sent twice more after the browser's send was stopped: one lead.
  await page.goto("/en/app/leads/new?customer=none");
  const replayed = unique("Replayed form");
  await fillLead(page, replayed);
  const replay = await capture(page, () => page.getByRole("button", { name: W.createLead }).click());
  expect(leadsTitled(replayed)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await replay(page.request)).status()).toBeLessThan(400);
  expect(leadsTitled(replayed)).toBe(1);

  // A form whose key was already used for another request shows the conflict and writes nothing new.
  await page.goto("/en/app/leads/new?customer=none");
  const key = await page.locator('input[name="idempotencyKey"]').inputValue();
  const taken = unique("Taken key");
  expect((await db.rpc("create_lead", leadBody(taken, key))).status()).toBe(200);
  const second = unique("Second request");
  await fillLead(page, second);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "conflict");
  await expectAccessible(page);
  expect(leadsTitled(second)).toBe(0);
  expect(leadsTitled(taken)).toBe(1);
});

test("another company and an anonymous caller write nothing", async ({ page, request, browser, playwright }) => {
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const title = unique("Sinai only");
  const created = await seller.rpc("create_lead", leadBody(title));
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await as(otherPage, "other");
  await otherPage.goto(`/en/app/leads/${leadId}`);
  await expect(otherPage.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
  await expect(otherPage.getByText(title)).toHaveCount(0);
  const other = api(request, await tokenOf(otherContext));
  await otherContext.close();
  const foreignLog = await other.rpc("record_lead_interaction", { p_lead_id: leadId, p_interaction_type_code: "phone_call", p_summary: "Injected", p_idempotency_key: randomUUID() });
  expect(foreignLog.status()).toBeGreaterThanOrEqual(400);
  const foreignLead = unique("Planted lead");
  expect((await other.rpc("create_lead", leadBody(foreignLead))).status()).toBeGreaterThanOrEqual(400);
  expect(interactionsOn(leadId)).toBe(0);
  expect(leadsTitled(foreignLead)).toBe(0);
  expect(count(`select count(*) from public.leads where id = '${leadId}' and tenant_id = '${TENANTS.c.id}'`)).toBe(1);

  // The publishable key alone is not a user.
  const { url, key } = localEnv();
  const anonymous = unique("Anonymous lead");
  const anon = await request.post(`${url}/rest/v1/rpc/create_lead`, { headers: { apikey: key, "content-type": "application/json" }, data: leadBody(anonymous) });
  expect(anon.status()).toBeGreaterThanOrEqual(400);
  expect(leadsTitled(anonymous)).toBe(0);

  // The seller's own form post, sent with no session cookie, writes nothing.
  await page.goto("/en/app/leads/new?customer=none");
  const cookieless = unique("Cookieless form");
  await fillLead(page, cookieless);
  const replay = await capture(page, () => page.getByRole("button", { name: W.createLead }).click());
  const bare = await playwright.request.newContext();
  await replay(bare);
  await bare.dispose();
  expect(leadsTitled(cookieless)).toBe(0);
});

test("hostile write input is stored as text or refused, never run", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  await as(page, "manager");
  await page.goto("/en/app/leads/new?customer=none");
  const title = unique("<img src=x onerror=alert(1)>");
  await fillLead(page, title);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const summary = "<script>alert(2)</script> & \"quoted\"\nsecond line";
  await logInteraction(page, summary);
  await expect(page.getByTestId("interaction").filter({ hasText: "<script>alert(2)</script>" })).toHaveCount(1);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(leadsTitled(title)).toBe(1);

  // Past the browser's own limits: a 201-character title and a control character are refused before any write.
  await page.goto("/en/app/leads/new?customer=none");
  const long = `Oversize ${randomUUID()} ${"x".repeat(160)}`.padEnd(201, "x");
  await page.locator("#title").evaluate((input) => input.removeAttribute("maxlength"));
  await fillLead(page, long);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(leadsTitled(long)).toBe(0);

  const bell = unique("Bell");
  await page.locator("#title").evaluate((input: HTMLInputElement, value) => {
    input.value = value;
  }, `${bell}\u0007`);
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(count(`select count(*) from public.leads where title like $t$${bell}%$t$`)).toBe(0);
  expect(dialogs).toEqual([]);
});
