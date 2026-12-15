import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { FullConfig } from "@playwright/test";
import { seed } from "../scripts/local-fixture.mjs";
import { stackStatus } from "../scripts/local-stack.mjs";
import { totp } from "./support";

export default async function globalSetup(config: FullConfig) {
  // RFC 6238 appendix B, SHA-1 at T = 59 s: 94287082, whose last six digits a 6-digit authenticator shows.
  if (totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 1) !== "287082") throw new Error("the TOTP helper fails its RFC vector");
  // The app reads its stack from .env.local; one written for another port signs nobody in, and every test fails at
  // sign-in with the generic refusal after the whole run (S8, 2026-12-08). Refuse before the run instead.
  const env = readFileSync(join(dirname(config.configFile ?? "."), ".env.local"), "utf8");
  const app = /^SUPABASE_URL=(.*)$/m.exec(env)?.[1]?.trim();
  const { apiUrl } = stackStatus();
  if (app !== apiUrl) throw new Error(`.env.local names ${app}, the stack is at ${apiUrl}: run npm run env:local (with start-local's SUPABASE_*_PORT variables when the stack runs on 55320-55329), then build.`);
  // A fresh password per run, handed to the workers through the environment; it is never written anywhere.
  process.env.FE1_PASSWORD = randomBytes(18).toString("base64url");
  await seed({ slots: config.projects.map((p) => p.name), password: process.env.FE1_PASSWORD });
}
