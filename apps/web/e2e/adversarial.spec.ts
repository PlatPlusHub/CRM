import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type APIRequestContext, type BrowserContext, expect, type Page, test } from "@playwright/test";
import en from "../messages/en.json";
import { accountEmail, TENANTS } from "../scripts/local-fixture.mjs";
import { signIn } from "./support";

// Hostile input against the running app and the local API it uses, as the signed-in user, on the local stack only.
// Every refusal here is the database's or the server's: the app is only expected to show nothing it was not given.
const email = (who: "employee" | "other") => accountEmail(test.info().project.name, who);
const COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

function localEnv() {
  const text = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
  const read = (name: string) => {
    const value = text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim();
    if (!value) throw new Error(`${name} is written by npm run env:local`);
    return value;
  };
  return { url: read("SUPABASE_URL"), key: read("SUPABASE_PUBLISHABLE_KEY") };
}

async function as(page: Page, who: "employee" | "other") {
  await signIn(page, "en", email(who), en.SignIn);
  await expect(page).toHaveURL(/\/en\/app$/);
}

/** The @supabase/ssr session cookie: "base64-" + base64url(JSON), split into name.0, name.1 when long. */
async function readSession(context: BrowserContext) {
  const parts = (await context.cookies()).filter((c) => COOKIE.test(c.name)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (parts.length === 0) throw new Error("no session cookie");
  const raw = parts.map((c) => c.value).join("");
  const base = parts[0].name.replace(/\.\d+$/, "");
  return { base, session: JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString("utf8")) };
}

async function writeSession(context: BrowserContext, base: string, value: string) {
  for (const c of await context.cookies()) if (COOKIE.test(c.name)) await context.clearCookies({ name: c.name });
  const chunks = value.match(/.{1,3000}/g) ?? [""];
  await context.addCookies(chunks.map((chunk, i) => ({ name: `${base}.${i}`, value: chunk, url: "http://127.0.0.1:3100" })));
}

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");

function api(request: APIRequestContext, token: string) {
  const { url, key } = localEnv();
  const headers = { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json" };
  return {
    get: (path: string) => request.get(`${url}/rest/v1/${path}`, { headers }),
    rpc: (fn: string, body: object) => request.post(`${url}/rest/v1/rpc/${fn}`, { headers, data: body }),
    post: (path: string, body: object) => request.post(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
    patch: (path: string, body: object) => request.patch(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
    del: (path: string) => request.delete(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" } }),
  };
}

test("hostile search and filter values neither break, leak nor run", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  await as(page, "employee");

  const searches = ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "' OR 1=1--", "%", "*", "),full_name.eq.x", 'x",tenant_id.neq.0', "x".repeat(5000)];
  for (const q of searches) {
    await page.goto(`/en/app/customers?q=${encodeURIComponent(q)}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(en.Error.title)).toHaveCount(0);
    await expect(page.getByText("Hesham Ali")).toHaveCount(0);
    expect(await page.getByTestId("customer-row").count()).toBeLessThanOrEqual(7);
    expect((await page.locator("#q").inputValue()).length).toBeLessThanOrEqual(80);
  }

  // An underscore is a single-character wildcard in ILIKE: it must match a literal underscore only.
  await page.goto(`/en/app/customers?q=_`);
  await expect(page.getByTestId("customer-row")).toHaveCount(0);

  for (const query of ["status=drop%20table", "priority=%27%3B--", "page=-1", "page=99999", "page=abc", "status=closed&page=1e3"]) {
    await page.goto(`/en/app/leads?${query}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(en.Error.title)).toHaveCount(0);
    await expect(page.getByText("Aswan Nile cruise")).toHaveCount(0);
  }

  for (const id of ["1%20or%201%3D1", "..%2F..%2Fadmin", "00000000-0000-0000-0000-000000000000"]) {
    for (const kind of ["customers", "leads"]) {
      // The page streams (Partial Prerender), so Next.js answers 200 and renders the not-found boundary with noindex.
      await page.goto(`/en/app/${kind}/${id}`);
      await expect(page.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    }
  }
  expect(dialogs).toEqual([]);
});

test("the API itself refuses what the screens hide, for the employee's own token", async ({ page, request, browser }) => {
  await as(page, "employee");
  const { session } = await readSession(page.context());
  const db = api(request, session.access_token);

  const customers = await (await db.get("customers?select=id,full_name,tenant_id")).json();
  expect(customers).toHaveLength(7);
  for (const c of customers) expect(c.tenant_id).toBe(TENANTS.a.id);
  expect(await (await db.get(`customers?select=id&tenant_id=eq.${TENANTS.b.id}`)).json()).toEqual([]);

  const mona = customers.find((c: { full_name: string }) => c.full_name === "Mona El-Sayed");
  for (const row of await (await db.rpc("customer_credit", { p_customer_id: mona.id })).json()) {
    expect(row.credit_limit_amount).toBeNull();
    expect(row.exposure).toBeNull();
  }
  const notes = await (await db.get("customer_notes?select=id,is_confidential,tenant_id")).json();
  expect(notes.length).toBeGreaterThan(0);
  for (const n of notes) {
    expect(n.is_confidential).toBe(false);
    expect(n.tenant_id).toBe(TENANTS.a.id);
  }
  expect(await (await db.get("leads?select=id")).json()).toHaveLength(5);

  // The employee may create customers (CREATE_CUSTOMER), so only writes beyond that are tried, and nothing changes.
  const foreignInsert = await db.post("customers", { tenant_id: TENANTS.b.id, customer_type_code: "person", full_name: "Injected" });
  expect(foreignInsert.status()).toBeGreaterThanOrEqual(400);
  expect((await db.patch(`customers?id=eq.${mona.id}`, { credit_limit_amount: 999999 })).status()).toBeGreaterThanOrEqual(400);
  expect((await db.del(`customers?id=eq.${mona.id}`)).status()).toBeGreaterThanOrEqual(400);
  expect(await (await db.get(`customers?select=id&id=eq.${mona.id}`)).json()).toHaveLength(1);

  // The other company's customer, by its exact id, through every read path.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await as(otherPage, "other");
  const other = api(request, (await readSession(otherContext)).session.access_token);
  const [hesham] = await (await other.get("customers?select=id&full_name=eq.Hesham%20Ali")).json();
  await otherContext.close();
  expect(hesham?.id).toBeTruthy();
  expect(await (await db.get(`customers?select=id&id=eq.${hesham.id}`)).json()).toEqual([]);
  expect(await (await db.get(`customer_notes?select=id&customer_id=eq.${hesham.id}`)).json()).toEqual([]);
  const foreignRename = await db.patch(`customers?id=eq.${hesham.id}`, { full_name: "Renamed" });
  if (foreignRename.ok()) expect(await foreignRename.json()).toEqual([]);
  const foreignCredit = await db.rpc("customer_credit", { p_customer_id: hesham.id });
  expect(foreignCredit.status()).toBeGreaterThanOrEqual(400);
  expect(JSON.stringify(await foreignCredit.json())).toContain("not in your tenant");
  const timeline = await db.rpc("customer_timeline", { p_customer_id: hesham.id });
  if (timeline.ok()) expect(await timeline.json()).toEqual([]);
  await page.goto(`/en/app/customers/${hesham.id}`);
  await expect(page.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
  await expect(page.getByText("Hesham Ali")).toHaveCount(0);

  // Without a user token the API grants nothing.
  const { url, key } = localEnv();
  const anon = await request.get(`${url}/rest/v1/customers?select=id`, { headers: { apikey: key } });
  if (anon.ok()) expect(await anon.json()).toEqual([]);
});

test("a forged, unsigned or garbage session cookie is a signed-out visitor", async ({ page }) => {
  await as(page, "employee");
  const context = page.context();
  const { base, session } = await readSession(context);
  const [header, payload, signature] = session.access_token.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  const forged = {
    "another user's id, same signature": `${header}.${b64({ ...claims, sub: "fe1e0000-0000-0000-0000-000000000001", role: "service_role" })}.${signature}`,
    "alg none": `${b64({ alg: "none", typ: "JWT" })}.${b64({ ...claims, role: "service_role" })}.`,
  };
  for (const [, token] of Object.entries(forged)) {
    await writeSession(context, base, `base64-${b64({ ...session, access_token: token, refresh_token: "forged" })}`);
    await page.goto("/en/app/customers");
    await expect(page).toHaveURL(/\/en\/sign-in$/);
    await expect(page.getByText("Mona El-Sayed")).toHaveCount(0);
  }
  for (const garbage of ["base64-!!!", "not-json", "base64-" + b64({ access_token: "x.y.z" })]) {
    await writeSession(context, base, garbage);
    await page.goto("/en/app/leads");
    await expect(page).toHaveURL(/\/en\/sign-in$/);
  }
});

test("a session revoked at the Auth server is signed out in the app, though its JWT has not expired", async ({ page, request }) => {
  await as(page, "employee");
  const { session } = await readSession(page.context());
  const { url, key } = localEnv();
  // scope=local revokes this session only, so the same account's other test sessions keep working.
  const out = await request.post(`${url}/auth/v1/logout?scope=local`, { headers: { apikey: key, authorization: `Bearer ${session.access_token}` } });
  expect(out.status()).toBe(204);
  for (const path of ["/en/app/customers", "/en/app/leads", "/en/app"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/en\/sign-in$/);
    await expect(page.getByText("Mona El-Sayed")).toHaveCount(0);
  }
});

test("a server action replayed from a foreign origin is refused", async ({ page }) => {
  await as(page, "employee");
  // Capture the browser's own sign-out action request, stop it, and replay it with the attacker's Origin.
  let captured: { url: string; headers: Record<string, string>; body: Buffer | null } | undefined;
  await page.route("**/*", async (route, request) => {
    if (request.method() !== "POST") return route.continue();
    captured = { url: request.url(), headers: await request.allHeaders(), body: request.postDataBuffer() };
    return route.abort();
  });
  await page.getByRole("button", { name: en.App.signOut }).click();
  await expect.poll(() => captured).toBeTruthy();
  await page.unroute("**/*");
  const { url, headers, body } = captured!;
  expect(headers["next-action"]).toBeTruthy();
  const keep = Object.fromEntries(Object.entries(headers).filter(([k]) => !k.startsWith(":") && k !== "cookie" && k !== "content-length"));
  const replay = await page.request.post(url, { headers: { ...keep, origin: "https://attacker.example" }, data: body ?? undefined, maxRedirects: 0 });
  expect(replay.status()).toBeGreaterThanOrEqual(400);
  await page.goto("/en/app");
  await expect(page).toHaveURL(/\/en\/app$/);
});

// FINDING CRM-CREDIT-READ (local, 2026-11-29): public.customers grants SELECT on credit_limit_amount and
// credit_limit_currency_code to every authenticated user, so an employee reads a ceiling that customer_credit's
// may_view hides. The screens never select these columns; the fix is a CRM database change of its own. Marked as an
// expected failure so the suite stays honest: it turns red the day the leak is closed and this mark must go.
test("an employee cannot read a credit ceiling straight from the customers table", async ({ page, request }) => {
  test.fail(true, "CRM-CREDIT-READ: open database finding, see the comment above");
  await as(page, "employee");
  const db = api(request, (await readSession(page.context())).session.access_token);
  const rows = await (await db.get("customers?select=full_name,credit_limit_amount&credit_limit_amount=not.is.null")).json();
  expect(rows).toEqual([]);
});
