import { createHmac } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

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
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(result.violations).toEqual([]);
}
