import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "./fixtures";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, capture, count, leadBody, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

// FE-4d: round-robin lead routing, the assignment history and the customer identity merge, on the local stack only.
// Every rule is the database's (assign_lead_round_robin, reassign_lead, merge_customer_identity); the page offers them
// only to holders of ASSIGN_LEAD and MERGE_CUSTOMER_IDENTITY, and each test checks what the database holds afterwards.
const K = en.Crm.work;
const R = en.Crm.routing;
const M = en.Crm.merge;

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
const leadState = (id: string) => sql(`select concat_ws('|', lead_status_code, assigned_user_id) from public.leads where id = '${id}'`);
const assignments = (id: string) => count(`select count(*) from public.lead_assignments where lead_id = '${id}'`);
const merges = (source: string) => count(`select count(*) from public.customer_identity_merges where source_customer_id = '${source}'`);

async function openDistribute(page: Page) {
  // A closed <details> hides its form from the accessibility tree, so find it by its checkboxes; only the shown copy,
  // never a hidden streamed one.
  const details = page.locator("details").filter({ visible: true }).filter({ has: page.locator('input[name="leadId"]') });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
}

test("a manager hands new leads out round-robin and the lead keeps its assignment history", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const manager = api(request, await tokenOf(page.context()));
  const title = unique("Siwa desert weekend");
  const created = await manager.rpc("create_lead", leadBody(title));
  expect(created.status()).toBe(200);
  const leadId: string = await created.json();

  // Ticked by hand: the form sends only the leads chosen. Its own post, stopped and sent twice more: one assignment (the
  // second send finds the lead no longer new and skips it).
  await page.goto("/en/app/leads");
  await openDistribute(page);
  await expectAccessible(page);
  await page.getByRole("checkbox", { name: title }).check();
  const send = await capture(page, () => button(page, R.send).click());
  for (let i = 0; i < 2; i++) expect((await send(page.request)).status()).toBeLessThan(400);

  const [status, handler] = leadState(leadId).split("|");
  expect(status).toBe("assigned");
  const pool = sql(
    `select string_agg(h::text, ',') from app.eligible_lead_handlers((select tenant_id from public.leads where id = '${leadId}'), '${SINAI.branch}', '${SINAI.sales}', null) as h`,
  ).split(",");
  expect(pool).toContain(handler);
  expect(assignments(leadId)).toBe(1);
  expect(sql(`select assignment_reason from public.lead_assignments where lead_id = '${leadId}' and is_current`)).toBe("round-robin assignment");

  // The lead page lists the hand-over with its reason.
  await page.goto(`/en/app/leads/${leadId}`);
  const history = page.getByTestId("assignment");
  await expect(history).toHaveCount(1);
  await expect(history.first()).toContainText("round-robin assignment");
  await expect(history.first()).toContainText(K.current);
  await expectAccessible(page);

  // A reassignment takes the lead from its handler, so it needs a reason: past the browser's check, the server refuses.
  const other = await page.locator("#assignee option").evaluateAll((options, current) => options.map((o) => (o as HTMLOptionElement).value).find((v) => v && v !== current), handler);
  expect(other).toBeTruthy();
  await page.locator("#assignNote").evaluate((field) => field.removeAttribute("required"));
  await page.locator("#assignee").selectOption(other!);
  await button(page, K.reassign).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(assignments(leadId)).toBe(1);

  const why = unique("Handler on leave");
  await page.locator("#assignee").selectOption(other!);
  await page.locator("#assignNote").fill(why);
  await button(page, K.reassign).click();
  await expect(history).toHaveCount(2);
  expect(leadState(leadId)).toBe(`assigned|${other}`);
  await expect(page.locator('[data-testid="assignment"][data-current="true"]')).toContainText(why);
  await expect(page.locator('[data-testid="assignment"][data-current="false"]')).toContainText(K.ended);
  await expectAccessible(page);
});

test("a CEO merges a duplicate customer into the record that stays, once, and its old link leads there", async ({ page, request }) => {
  test.setTimeout(120_000);
  // High risk: the merge needs MERGE_CUSTOMER_IDENTITY (owner and CEO), and a CEO enrols TOTP before the workspace opens.
  await signIn(page, "en", accountEmail(test.info().project.name, "merger"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  // Two records of one person, sharing an email the database matches on.
  const ceo = api(request, await tokenOf(page.context()));
  const email = `merge-${randomUUID().slice(0, 8)}@example.test`;
  const make = async (name: string, allow: boolean) => {
    const response = await ceo.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_primary_email: email, p_branch_id: SINAI.branch, p_allow_duplicate: allow });
    expect(response.status()).toBe(200);
    return (await response.json()) as string;
  };
  const targetName = unique("Mona Saleh");
  const target = await make(targetName, false);
  const source = await make(unique("Mona Saleh copy"), true);

  await page.goto(`/en/app/customers/${source}`);
  await expect(page.getByTestId("duplicate")).toContainText(targetName);
  await expect(page.getByRole("form", { name: M.title })).toBeVisible();
  await expectAccessible(page);

  // Not confirmed: the server refuses and nothing is merged.
  await page.locator("#targetId").selectOption(target);
  await page.locator("#mergeReason").fill("Same person, two sign-ups.");
  await button(page, M.send).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  expect(merges(source)).toBe(0);

  // Confirmed: its own post, stopped and sent twice more: one merge (the second send finds it done and succeeds).
  await page.locator("#targetId").selectOption(target);
  await page.locator("#mergeReason").fill("Same person, two sign-ups.");
  await page.locator("#confirm").check();
  const merge = await capture(page, () => button(page, M.send).click());
  for (let i = 0; i < 2; i++) expect((await merge(page.request)).status()).toBeLessThan(400);
  expect(merges(source)).toBe(1);
  expect(sql(`select target_customer_id from public.customer_identity_merges where source_customer_id = '${source}'`)).toBe(target);
  expect(sql(`select archived_at is not null from public.customers where id = '${source}'`)).toBe("t");
  expect(sql(`select archived_at is null from public.customers where id = '${target}'`)).toBe("t");

  // The archived record's old link leads to the one that kept its history.
  await page.goto(`/en/app/customers/${source}`);
  await expect(page).toHaveURL(new RegExp(`/en/app/customers/${target}$`));
  await expect(page.getByRole("heading", { level: 1, name: targetName })).toBeVisible();
  await expectAccessible(page);
});

test("a seller is offered neither routing nor merging, and the database refuses both", async ({ page, request }) => {
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const lead = await seller.rpc("create_lead", leadBody(unique("Dahab dive trip")));
  expect(lead.status()).toBe(200);
  const leadId: string = await lead.json();
  const email = `seller-${randomUUID().slice(0, 8)}@example.test`;
  const ids: string[] = [];
  for (const allow of [false, true]) {
    const made = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Omar Hany"), p_primary_email: email, p_branch_id: SINAI.branch, p_allow_duplicate: allow });
    expect(made.status()).toBe(200);
    ids.push(await made.json());
  }

  await page.goto("/en/app/leads");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('input[name="leadId"]')).toHaveCount(0);
  await page.goto(`/en/app/customers/${ids[1]}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("duplicate")).toHaveCount(0);
  await expect(page.getByRole("form", { name: M.title })).toHaveCount(0);

  expect((await seller.rpc("assign_lead_round_robin", { p_lead_id: leadId })).status()).toBeGreaterThanOrEqual(400);
  expect((await seller.rpc("merge_customer_identity", { p_source_customer_id: ids[1], p_target_customer_id: ids[0], p_reason: "not mine to merge" })).status()).toBeGreaterThanOrEqual(400);
  expect(leadState(leadId)).toBe("new");
  expect(merges(ids[1])).toBe(0);
});
