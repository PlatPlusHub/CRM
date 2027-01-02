import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, type BrowserContext, expect, type Locator, type Page } from "@playwright/test";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;

function base32(secret: string) {
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const c of secret.replace(/=+$/, "").toUpperCase()) {
    const index = ALPHABET.indexOf(c);
    if (index < 0) throw new Error("not a base32 secret");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
      value &= (1 << bits) - 1;
    }
  }
  return Buffer.from(out);
}

/** RFC 6238 TOTP: HMAC-SHA1, 30-second steps, 6 digits, the authenticator-app default Supabase uses. */
export function totp(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", base32(secret)).update(counter).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/**
 * A code from a step later than `after`, never close to the end of its window, so a code is never reused and never
 * expires in flight.
 */
export async function freshCode(secret: string, after = -1) {
  for (;;) {
    const now = Date.now();
    const step = Math.floor(now / STEP_MS);
    const left = (step + 1) * STEP_MS - now;
    if (step > after && left > 3_000) return { code: totp(secret, step), step };
    await new Promise((r) => setTimeout(r, left + 250));
  }
}

function password() {
  const value = process.env.FE1_PASSWORD;
  if (!value) throw new Error("FE1_PASSWORD is set by e2e/global-setup.ts");
  return value;
}

export async function signIn(page: Page, locale: string, email: string, labels: { email: string; password: string; submit: string }, secret = password()) {
  await page.goto(`/${locale}/sign-in`);
  await page.getByLabel(labels.email).fill(email);
  await page.getByLabel(labels.password).fill(secret);
  await page.getByRole("button", { name: labels.submit }).click();
}

export async function expectAccessible(page: Page) {
  // A client navigation changes the URL before its title arrives; under load axe could scan the moment between the two
  // and report a page with no title. Require the title first, then scan.
  await expect(page).toHaveTitle(/\S/);
  // A colour transition (a badge moving from secondary to default under transition-all) passes through blends below the
  // contrast minimum; axe scanning that frame failed the SPEC-354 preflight. Bring every running finite animation to its
  // end state first, as Playwright's screenshot option animations: "disabled" does, so axe judges what the user sees once
  // it settles. Awaiting them instead hung a test: an animation's finished promise need not settle. A paused or infinite
  // animation (a spinner) stays as the user sees it.
  await page.evaluate(() => {
    for (const animation of document.getAnimations())
      if (animation.playState === "running" && animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
  });
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  // axe measures only the part of a target that shows beside a sticky or fixed bar, so any link scrolled almost under the
  // top bar or the phone menu can fail the size rule (dequelabs/axe-core#3720). WCAG 2.5.8 is about the target's own size
  // and spacing: bring each reported target clear of the bars and keep what the same rule still reports there.
  for (const finding of violations.filter(({ id }) => id === "target-size")) {
    const kept: typeof finding.nodes = [];
    for (const { target } of finding.nodes) {
      const selector = String(target[0]);
      await page.locator(selector).evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
      const clear = await new AxeBuilder({ page }).include(selector).withRules("target-size").analyze();
      kept.push(...clear.violations.flatMap(({ nodes }) => nodes));
    }
    finding.nodes = kept;
  }
  expect(violations.filter(({ nodes }) => nodes.length > 0)).toEqual([]);
}

/**
 * A section's menu link as the viewport shows it: the side menu or a bottom tab, or, on a phone with more sections than
 * tabs, the link in the More sheet, which this opens. A click on a sheet link closes the sheet; to only read the link,
 * call closeNav after.
 */
/** The cell or link lies wholly in the visible part of its table: nobody has to scroll sideways to find it, in either direction. */
export async function expectInSight(target: Locator) {
  await expect(target).toBeVisible();
  const cut = await target.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const frame = node.closest('[data-slot="table-container"]')!.getBoundingClientRect();
    return Math.max(frame.left - box.left, box.right - frame.right, 0);
  });
  expect(cut).toBeLessThanOrEqual(1);
}

export async function navLink(page: Page, name: string) {
  // A sheet still closing from the last click is not a menu to read.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const visible = page.getByRole("link", { name, exact: true }).filter({ visible: true });
  const more = page.getByTestId("nav-more").filter({ visible: true });
  await expect(visible.or(more).first()).toBeVisible();
  if (await visible.count()) return visible.first();
  await more.click();
  return page.getByRole("dialog").getByRole("link", { name, exact: true });
}

/** Closes the More sheet if navLink opened it. */
export async function closeNav(page: Page) {
  if (await page.getByRole("dialog").count()) await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** The local stack's API address and publishable key, as npm run env:local wrote them. */
export function localEnv() {
  const text = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
  const read = (name: string) => {
    const value = text.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim();
    if (!value) throw new Error(`${name} is written by npm run env:local`);
    return value;
  };
  return { url: read("SUPABASE_URL"), key: read("SUPABASE_PUBLISHABLE_KEY") };
}

export const COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

/** The @supabase/ssr session cookie: "base64-" + base64url(JSON), split into name.0, name.1 when long. */
export async function readSession(context: BrowserContext) {
  const parts = (await context.cookies()).filter((c) => COOKIE.test(c.name)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (parts.length === 0) throw new Error("no session cookie");
  const raw = parts.map((c) => c.value).join("");
  const base = parts[0].name.replace(/\.\d+$/, "");
  return { base, session: JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString("utf8")) };
}

/** The local REST API as the holder of `token`: every answer is the database's, under that user's RLS. */
export function api(request: APIRequestContext, token: string) {
  const { url, key } = localEnv();
  const headers = { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json" };
  return {
    get: (path: string) => request.get(`${url}/rest/v1/${path}`, { headers }),
    uploadLink: (path: string) => request.post(`${url}/storage/v1/object/upload/sign/documents/${path}`, { headers, data: {} }),
    storeFile: (path: string, bytes: Buffer, type: string) =>
      request.post(`${url}/storage/v1/object/documents/${path}`, { headers: { ...headers, "content-type": type }, data: bytes }),
    rpc: (fn: string, body: object) => request.post(`${url}/rest/v1/rpc/${fn}`, { headers, data: body }),
    post: (path: string, body: object) => request.post(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
    patch: (path: string, body: object) => request.patch(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" }, data: body }),
    del: (path: string) => request.delete(`${url}/rest/v1/${path}`, { headers: { ...headers, prefer: "return=representation" } }),
  };
}
