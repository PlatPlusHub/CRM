import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "./fixtures";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible, freshCode, navLink, signIn } from "./support";

// FE-4c: the Google Ads call-quality loop on the local stack. The marketer is the third company's CEO (one account per
// project, used by this test only), the one role besides owner that holds VIEW_MARKETING_DASHBOARD and
// MANAGE_MARKETING_CAMPAIGN. Every refusal is the database's (the unique platform id, the campaign transitions,
// record_offline_conversion's permission check) or the server's parse; the test checks the app shows it and counts rows.
// Nothing is sent to an ad platform: every conversion stays "Not sent".
const M = en.Marketing;
const W = en.Crm.write;

const campaignsNamed = (name: string) => count(`select count(*) from public.marketing_campaigns where campaign_name = $t$${name}$t$`);
const conversionsOn = (leadId: string) => count(`select count(*) from public.offline_conversions where lead_id = '${leadId}'`);
/** A Cairo wall-clock time `days` from now, in the datetime-local form the inputs take, as the database computes it. */
const cairoLocalIn = (days: number) => sql(`select to_char((now() + interval '${days} days') at time zone 'Africa/Cairo', 'YYYY-MM-DD"T"HH24:MI')`);

async function openCampaignForm(page: Page) {
  // A closed <details> hides its form from the accessibility tree, so find it by its label attribute; only the shown
  // copy, never a hidden streamed one.
  const details = page.locator("details").filter({ visible: true }).filter({ has: page.locator(`form[aria-label="${M.new}"]`) });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
  await expect(page.getByRole("form", { name: M.new })).toBeVisible();
}

test("a marketer adds a campaign, runs it, logs an ad call and records its quality once", async ({ page }) => {
  test.setTimeout(120_000);
  // High risk: the CEO enrols TOTP before the workspace opens. The seed resets the factor every run.
  await signIn(page, "en", accountEmail(test.info().project.name, "marketer"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  await (await navLink(page, en.Nav.marketing)).click();
  await expect(page).toHaveURL(/\/en\/app\/marketing$/);
  await expect(page.getByRole("heading", { level: 1, name: M.title })).toBeVisible();
  await expectAccessible(page);

  // The form's own post, stopped and sent twice more: one campaign (the second send finds the first since the page loaded).
  const name = unique("Sharm summer calls");
  const externalId = randomUUID().replace(/\D/g, "").slice(0, 10).padEnd(10, "7");
  await openCampaignForm(page);
  await page.locator("#campaignName").fill(name);
  await expect(page.locator("#platform")).toHaveValue("google_ads");
  await page.locator("#externalId").fill(externalId);
  const create = await capture(page, () => page.getByRole("button", { name: M.create }).click());
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(campaignsNamed(name)).toBe(1);
  const campaignId = sql(`select id from public.marketing_campaigns where campaign_name = $t$${name}$t$`);

  // The same platform id under another name: the database's unique index refuses it, and the form says why.
  await page.reload();
  const copy = unique("Sharm copy");
  await openCampaignForm(page);
  await page.locator("#campaignName").fill(copy);
  await page.locator("#externalId").fill(externalId);
  await page.getByRole("button", { name: M.create }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "duplicate");
  await expect(page.getByText(M.duplicate)).toBeVisible();
  await expect(page.locator("#campaignName")).toHaveValue(copy);
  expect(campaignsNamed(copy)).toBe(0);

  // A draft runs (advance_marketing_campaign); the page shows the status the database now holds.
  const row = page.getByTestId("campaign").filter({ hasText: name });
  await expect(row.locator("[data-status]")).toHaveAttribute("data-status", "draft");
  await page.getByRole("form", { name: `${M.moves}: ${name}` }).getByRole("button", { name: M.move.active }).click();
  await expect(row.locator("[data-status]")).toHaveAttribute("data-status", "active");
  expect(sql(`select status_code from public.marketing_campaigns where id = '${campaignId}'`)).toBe("active");

  // Log a call: an ad call needs the caller's phone, in the browser and again on the server.
  await page.getByRole("link", { name: M.logCall }).click();
  // G22: a call starts from the customer; an ad caller is new, so the call is logged without one, still as a call.
  await expect(page).toHaveURL(/\/en\/app\/leads\/new\?source=call$/);
  await expect(page.getByRole("heading", { level: 1, name: M.logCall })).toBeVisible();
  await page.getByRole("link", { name: W.withoutCustomer }).click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/new\?source=call&customer=none$/);
  await expect(page.getByRole("heading", { level: 1, name: M.logCall })).toBeVisible();
  await expect(page.locator("#leadSource")).toHaveValue("google_ads_call");
  await expect(page.locator("#customerPhone")).toHaveAttribute("required", "");
  await expectAccessible(page);
  const title = unique("Ad call Hurghada");
  await page.getByLabel(W.title).fill(title);
  await page.locator("#placement").selectOption(`${SINAI.branch}|${SINAI.sales}`);
  await page.locator("#customerPhone").evaluate((input) => input.removeAttribute("required"));
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(count(`select count(*) from public.leads where title = $t$${title}$t$`)).toBe(0);
  await page.locator("#customerPhone").fill("+20 100 555 0199");
  await page.getByRole("button", { name: W.createLead }).click();
  await expect(page).toHaveURL(/\/en\/app\/leads\/[0-9a-f-]{36}$/);
  const leadId = page.url().split("/").pop()!;
  expect(sql(`select lead_source_code from public.leads where id = '${leadId}'`)).toBe("google_ads_call");

  // A call in the future is refused before the database; then one conversion, linked to the campaign, however often sent.
  const form = page.getByRole("form", { name: M.recordTitle });
  await expect(form).toBeVisible();
  await expect(page.locator("#conversionType")).toHaveValue("qualified_phone_call");
  await page.locator("#conversionAt").fill(cairoLocalIn(1));
  await form.getByRole("button", { name: M.record }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(conversionsOn(leadId)).toBe(0);
  await page.locator("#conversionAt").fill("");
  await page.locator("#campaign").selectOption(campaignId);
  const record = await capture(page, () => form.getByRole("button", { name: M.record }).click());
  // The same kind with a value, from a second form opened before the first was sent: a conversion of its own, sent at the end.
  await page.reload();
  await page.locator("#conversionValue").fill("750");
  const valued = await capture(page, () => form.getByRole("button", { name: M.record }).click());
  for (let i = 0; i < 2; i++) expect((await record(page.request)).status()).toBeLessThan(400);
  expect(conversionsOn(leadId)).toBe(1);
  expect(sql(`select marketing_campaign_id from public.offline_conversions where lead_id = '${leadId}'`)).toBe(campaignId);

  await page.reload();
  const recorded = page.getByRole("list", { name: M.recorded }).getByTestId("conversion");
  await expect(recorded).toHaveCount(1);
  await expect(recorded).toContainText(name);
  await expect(recorded).toContainText(M.delivery.none);
  await expectAccessible(page);

  await page.goto("/en/app/marketing");
  const listed = page.getByTestId("conversion").filter({ hasText: title });
  await expect(listed).toHaveCount(1);
  await expect(listed).toContainText(M.delivery.none);

  for (let i = 0; i < 2; i++) expect((await valued(page.request)).status()).toBeLessThan(400);
  expect(sql(`select string_agg(coalesce(trim_scale(conversion_value)::text, '-'), ' ' order by conversion_value) from public.offline_conversions where lead_id = '${leadId}'`)).toBe("750 -");
});

test("a seller sees no marketing and the database refuses their conversion", async ({ page, request }) => {
  await as(page, "seller");
  await expect(page.getByRole("link", { name: en.Nav.marketing })).toHaveCount(0);
  await page.goto("/en/app/marketing");
  await expect(page.getByText(M.noAccess)).toBeVisible();
  await expect(page.getByRole("form", { name: M.new })).toHaveCount(0);

  const db = api(request, await tokenOf(page.context()));
  const title = unique("Seller lead no marketing");
  expect((await db.rpc("create_lead", leadBody(title))).status()).toBe(200);
  const leadId = sql(`select id from public.leads where title = $t$${title}$t$`);
  await page.goto(`/en/app/leads/${leadId}`);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByRole("heading", { name: M.recordTitle })).toHaveCount(0);

  const refused = await db.rpc("record_offline_conversion", { p_conversion_event_type_code: "qualified_phone_call", p_lead_id: leadId });
  expect(refused.status()).toBeGreaterThanOrEqual(400);
  expect(conversionsOn(leadId)).toBe(0);
});
