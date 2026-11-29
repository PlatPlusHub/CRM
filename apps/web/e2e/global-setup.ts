import { randomBytes } from "node:crypto";
import type { FullConfig } from "@playwright/test";
import { seed } from "../scripts/local-fixture.mjs";
import { totp } from "./support";

export default async function globalSetup(config: FullConfig) {
  // RFC 6238 appendix B, SHA-1 at T = 59 s: 94287082, whose last six digits a 6-digit authenticator shows.
  if (totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 1) !== "287082") throw new Error("the TOTP helper fails its RFC vector");
  // A fresh password per run, handed to the workers through the environment; it is never written anywhere.
  process.env.FE1_PASSWORD = randomBytes(18).toString("base64url");
  await seed({ slots: config.projects.map((p) => p.name), password: process.env.FE1_PASSWORD });
}
