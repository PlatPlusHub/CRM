import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, leadBody, sell, SELLING, SINAI, sql, tokenOf, unfold, unique } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

// G26 and G27: what someone over every branch sees and does. The director is a Sinai CEO (VIEW_ALL_BRANCHES and
// VIEW_FINANCIAL_DOCUMENTS; high risk, so TOTP is enrolled inline and the account signs in once, in one test). The branch
// shown narrows lists and figures only: what may be read stays the database's decision.
const T = en.TeamSales;
const V = en.BranchView;

test("a director reads the team's sales, shows one branch at a time, and moves and tags a customer", async ({ page, request }) => {
  test.setTimeout(180_000);
  await signIn(page, "en", accountEmail(test.info().project.name, "director"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  const db = api(request, await tokenOf(page.context()));
  const call = async (fn: string, body: object) => {
    const answer = await db.rpc(fn, body);
    expect(answer.status(), fn).toBe(200);
    return (await answer.json()) as string;
  };
  const otherName = unique("Siwa");
  const other = await call("create_branch", { p_name: otherName, p_slug: `siwa-${randomUUID().slice(0, 8)}` });
  const customerName = unique("Farida Adel");
  const customer = await call("create_customer", { p_customer_type_code: "person", p_full_name: customerName, p_branch_id: SINAI.branch });
  const made = await sell(db);
  const me = "Magdy Anwar";
  const show = async (from: string, to: string) => {
    await page.getByRole("button", { name: `${V.label}: ${from}` }).click();
    await page.getByRole("menuitemradio", { name: to }).click();
    await expect(page.getByTestId("branch-switch")).toContainText(to);
  };
  try {
    // Every seller's sales, cost and profit, with this sale in them and in the CSV.
    await page.goto("/en/app/team-sales");
    await expect(page.getByRole("heading", { level: 1, name: T.title })).toBeVisible();
    const row = page.getByTestId("seller-row").filter({ hasText: me });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(SELLING.toLocaleString("en-US"));
    await expect(row).toContainText("1,000");
    await expect(page.getByTestId("team-totals").getByTestId("total-sales").first()).toBeVisible();
    await expectAccessible(page);
    const href = (await page.getByTestId("export-csv").getAttribute("href"))!;
    expect(await (await page.request.get(href)).text()).toContain(me);

    // The new branch alone: no sale, no customer; the figures, the list and the export agree.
    await show(V.all, otherName);
    await expect(page.getByText(T.empty)).toBeVisible();
    await expect(page.getByTestId("sales-period")).toContainText(otherName);
    expect(await (await page.request.get(href)).text()).not.toContain(me);
    const find = `/en/app/customers?q=${encodeURIComponent(customerName)}`;
    const found = page.getByRole("link", { name: customerName });
    await page.goto(find);
    await expect(page.getByTestId("branch-switch")).toContainText(otherName);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(found).toHaveCount(0);

    // The customer moves to that branch and is now on its list.
    await page.goto(`/en/app/customers/${customer}`);
    const move = await unfold(page, en.Crm.write.moveBranch);
    await move.getByLabel(en.Crm.write.newBranch).selectOption(other);
    await move.getByRole("button", { name: en.Crm.write.moveBranch, exact: true }).click();
    await expect.poll(() => sql(`select branch_id from public.customers where id = '${customer}'`)).toBe(other);
    await page.goto(find);
    await expect(found.first()).toBeVisible();

    // Back to the whole company, where the sale is counted again.
    await show(otherName, V.all);
    await page.goto("/en/app/team-sales");
    await expect(row).toHaveCount(1);

    // Tags: one press adds, the next takes off, on a customer and on a lead.
    const lead = await call("create_lead", { ...leadBody(unique("Siwa weekend")) });
    for (const [path, table, column, id] of [
      ["customers", "customer_tags", "customer_id", customer],
      ["leads", "lead_tags", "lead_id", lead],
    ] as const) {
      const held = () => sql(`select count(*) from public.${table} where ${column} = '${id}' and is_active`);
      await page.goto(`/en/app/${path}/${id}`);
      const vip = page.getByRole("form", { name: en.Crm.tags }).getByRole("button", { name: en.Crm.tag.vip });
      await expect(vip).toHaveAttribute("aria-pressed", "false");
      await vip.click();
      await expect(vip).toHaveAttribute("aria-pressed", "true");
      expect(held()).toBe("1");
      await vip.click();
      await expect(vip).toHaveAttribute("aria-pressed", "false");
      expect(held()).toBe("0");
    }
    await expectAccessible(page);

    // The same page in Arabic, right to left.
    await page.goto("/ar/app/team-sales");
    await expect(page.getByRole("heading", { level: 1, name: ar.TeamSales.title })).toBeVisible();
    await expect(page.getByTestId("branch-switch")).toContainText(ar.BranchView.all);
    await expectAccessible(page);
  } finally {
    await made.cleanup();
    await db.rpc("set_branch_active", { p_branch_id: other, p_is_active: false });
  }
});

test("a seller has no branch to choose and no team figures, and a forged choice changes nothing", async ({ page, request }) => {
  await as(page, "seller");
  await expect(page.getByTestId("branch-switch")).toHaveCount(0);
  await page.goto("/en/app/team-sales");
  await expect(page.getByText(T.noKey)).toBeVisible();
  await expect(page.getByTestId("seller-row")).toHaveCount(0);
  const month = new Date().toISOString().slice(0, 7);
  expect((await page.request.get(`/en/app/team-sales/export?month=${month}`)).status()).toBe(403);
  const seller = api(request, await tokenOf(page.context()));
  const refused = await seller.rpc("team_sales_performance", { p_from: `${month}-01`, p_to: `${month}-02` });
  expect(refused.status()).toBe(403);

  // Another branch written into the cookie by hand neither brings the control nor hides this branch's customers.
  // The test makes its own Sinai customer: a shared one may have been moved by another test in the same run.
  const ownEmail = `own-${randomUUID().slice(0, 8)}@example.test`;
  const made = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Salma Fathy"), p_primary_email: ownEmail, p_branch_id: SINAI.branch });
  expect(made.status()).toBe(200);
  const own: string = await made.json();
  const elsewhere = sql(`select id from public.branches where id <> '${SINAI.branch}' limit 1`);
  await page.context().addCookies([{ name: "branch", value: elsewhere, url: new URL(page.url()).origin }]);
  await page.goto(`/en/app/customers?q=${encodeURIComponent(ownEmail)}`);
  await expect(page.getByRole("main").locator(`a[href$="/customers/${own}"]`).first()).toBeVisible();
  await expect(page.getByTestId("branch-switch")).toHaveCount(0);

  // Nor may they move a customer or see where one could go.
  await page.goto(`/en/app/customers/${own}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("summary", { hasText: en.Crm.write.moveBranch })).toHaveCount(0);
});
