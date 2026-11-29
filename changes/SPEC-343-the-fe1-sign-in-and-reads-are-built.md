# Change Request — SPEC-343

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Build the FE-1 authenticated read-only foundation exactly as the owner approved on 2026-11-29 ("FE-1, including sign-in, TOTP, and data reads on the local stack only"). `apps/web` adds `@supabase/ssr` email and password sign-in, an aal2 TOTP enrol and challenge step for the canon 20 high-risk roles (Owner, CEO, Finance Manager, System Administrator), and a workspace page that reads the staff record, `my_memberships` and `effective_permissions` as the signed-in user, so row-level security decides what comes back. `supabase/config.toml` turns on TOTP enrol and verify for the local stack only. `.github/workflows/web-ci.yml` starts the local stack with the root CLI and runs Vitest, Knip and the real-stack Playwright and axe tests. The plan records the dated header and a recorded exception. Nothing writes business data from the client, and nothing is hosted, deployed or keyed.

## Business Reason

APP-1 needs a staff user who can sign in safely before any screen is useful, and every later FE-2 read journey reuses this session, TOTP and data-access layer, so building and proving it once against real Auth and RLS avoids rework (DEC-30). The owner approved FE-1 on 2026-11-29 and delegated the frontend to a complete local prototype. The smallest change that proves sign-in, the database's MFA rule and tenancy end to end is a server-only data-access layer over the existing read functions, with no new database object (DEC-33 rule 3).

## Risks

Sign-in is a security boundary. The server trusts only `auth.getClaims()` (the JWT is verified against the stack's signing keys) and `auth.mfa.listFactors()` (answered by the Auth server); it never trusts the user object stored in the session cookie, and it fails closed when the factors cannot be read. The database stays the enforcer: `app.requires_mfa()` and `app.authorize()` refuse a high-risk role at aal1 whatever the interface does. The high-risk role list in `src/lib/mfa.ts` mirrors canon 20 because `app.requires_mfa()` is deliberately not an RPC (API-1); a drift would only change which screen the interface shows first, never what the database returns. The TOTP setting in `supabase/config.toml` changes the local stack only; no `supabase config push` runs, so no hosted project changes. The hosted workflow has never started the stack on Linux; it is proven locally on Windows only, and the first push proves it. OD-5 (MFA for all staff in production) stays the owner's.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-342 (Complete and released at 4dbb9bafcc479894033bda6b39ca1994c583a525), ADR-0032, migration `202607044100_mfa_requirement_enforcement.sql` and migration `202607055500_api_surface.sql`. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-343-the-fe1-sign-in-and-reads-are-built.md`
- `_ORVION_CANONICAL/manifest.md`
- `.github/workflows/web-ci.yml`
- `apps/web/e2e/auth.spec.ts`
- `apps/web/e2e/global-setup.ts`
- `apps/web/e2e/support.ts`
- `apps/web/eslint.config.mjs`
- `apps/web/knip.json`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `apps/web/playwright.config.ts`
- `apps/web/README.md`
- `apps/web/scripts/local-env.mjs`
- `apps/web/scripts/local-fixture.mjs`
- `apps/web/scripts/local-stack.mjs`
- `apps/web/scripts/seed-local.mjs`
- `apps/web/src/app/[locale]/app/page.tsx`
- `apps/web/src/app/[locale]/mfa/page.tsx`
- `apps/web/src/app/[locale]/page.tsx`
- `apps/web/src/app/[locale]/sign-in/page.tsx`
- `apps/web/src/app/actions/auth.ts`
- `apps/web/src/components/auth/auth-shell.tsx`
- `apps/web/src/components/auth/sign-in-form.tsx`
- `apps/web/src/components/auth/totp-forms.tsx`
- `apps/web/src/components/ui/alert.tsx`
- `apps/web/src/components/ui/card.tsx`
- `apps/web/src/components/ui/field.tsx`
- `apps/web/src/components/ui/input.tsx`
- `apps/web/src/components/ui/label.tsx`
- `apps/web/src/components/ui/separator.tsx`
- `apps/web/src/lib/dal.ts`
- `apps/web/src/lib/database.types.ts`
- `apps/web/src/lib/env.ts`
- `apps/web/src/lib/mfa.test.ts`
- `apps/web/src/lib/mfa.ts`
- `apps/web/src/lib/supabase/proxy.ts`
- `apps/web/src/lib/supabase/server.ts`
- `apps/web/src/proxy.ts`
- `apps/web/vitest.config.ts`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `supabase/config.toml`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `GOVERNANCE.md`
- `reports/master/MASTER_API_CONTRACT.md`
- `scripts/check_repository_consistency.ps1`
- `scripts/check_agent_continuity.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `scripts/readiness_population.ps1`
- `.github/workflows/repository-consistency.yml`

Migrations, every `supabase/` file other than the `[auth.mfa.totp]` section of `supabase/config.toml`, any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, client writes, `ENABLE-CLIENT-WRITES`, OD-5, n8n, Phase 8 transport, FE-2 screens and any owner decision beyond the FE-1 approval are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9.
- `reports/architecture-decision-records.md`: ADR-0032.
- `reports/master/MASTER_EXECUTION_PLAN.md`: the boundary table (`ENABLE-CLIENT-WRITES`), OD-5 and the recorded exceptions.
- `supabase/migrations/202607044100_mfa_requirement_enforcement.sql` and `supabase/migrations/202607055500_api_surface.sql`.
- `apps/web/AGENTS.md` and `apps/web/README.md`.

## Runtime Checkpoint

Resume Step: DONE
Blocker: None
Recovery Attempt: 0

## Required Capabilities

- docker
- supabase-local
- github

## Additional Verification

- pwsh -NoProfile -File scripts/verify_api_end_to_end.ps1
- pwsh -NoProfile -File scripts/test_future_date_guard.ps1
- pwsh -NoProfile -File scripts/test_status_contradiction_guard.ps1
- pwsh -NoProfile -File scripts/test_primary_ledger_guard.ps1
- pwsh -NoProfile -File scripts/test_cold_start_state_guard.ps1
- pwsh -NoProfile -File scripts/readiness_selftest.ps1
- npm --prefix apps/web ci --no-audit --no-fund
- npm --prefix apps/web run lint
- npm --prefix apps/web run typecheck
- npm --prefix apps/web test
- npm --prefix apps/web run knip
- npm --prefix apps/web run env:local
- npm --prefix apps/web run build
- npm --prefix apps/web exec -- playwright install chromium
- npm --prefix apps/web run test:e2e

## Pre-Approval Evidence

Change Class: Significant

### Draft Assurance

Pass 1 Design: Forty-one literal steps, each file bound by its exact Git blob: the sign-in, TOTP and workspace pages with their server actions; the server-only data-access layer `src/lib/dal.ts`; the canon 20 role list and its Vitest tests; the Supabase server and proxy clients; six shadcn components; the local fixture scripts; the Playwright suite; the workflow; the TOTP section of `supabase/config.toml`; and the plan's dated header and recorded exception, with the older header kept as `Previously:`. The design was built and proven in an isolated sandbox clone at 4dbb9bafcc479894033bda6b39ca1994c583a525 before this Draft (Workbench `data/records/batch6/fe1/PROTOTYPE.md`).

Pass 2 Adversarial Review: Reading the session cookie's user object on the server was rejected: the server trusts only `getClaims()`, verified against the stack's keys, and `mfa.listFactors()`. A mocked API (MSW) was rejected because the checks run against the real local Auth and RLS. Storybook waits for FE-2's shared components. One shared set of test accounts was rejected because the two Playwright projects would share one MFA state; each project seeds its own accounts, and every seed resets passwords and removes factors. A fixed demo password was rejected; it is random per run unless `FE1_DEMO_PASSWORD` is set, and no key is written outside the gitignored `.env.local`. The first plan header named a table the change does not read and was corrected before this Draft. The TOTP lines of `supabase/config.toml` also exist as comments in the baseline, so the step marker is a new comment line. The SPEC-339 lesson holds: the Finish runs `supabase db reset` before the suites, so the suites' fixture checks pass, and the web lines run after them. The causal negative was run: with `mfaStep` never asking a high-risk role to enrol, Vitest failed 2 of 7 and the owner journey failed in both Playwright projects; the revert restored 7 of 7 and that journey's pass.

Pass 3 Evidence Refresh: 2026-11-29. In the isolated clone at 4dbb9bafcc479894033bda6b39ca1994c583a525 carrying the 41-path payload (temporary-index tree 760ec37c606108a719d6963f55389475dbf805e4), run in the Finish order on the local stack: `npx supabase db reset`, `npx supabase test db`, `scripts/verify_api_end_to_end.ps1`, `npx supabase test db` again, `scripts/verify_database.sql` and `scripts/check_database_parity_evidence.ps1` exit 0; then `npm ci`, lint, typecheck, Vitest (7 passed), Knip, `env:local`, build and the Playwright install exit 0, and the end-to-end suite passes 34 of 34. Native repository consistency exits 0 on that tree. The hosted workflow has not run.

Selected Version: SPEC-343; selected: add FE-1 in apps/web exactly as approved: password sign-in, TOTP enrol and challenge for the canon high-risk roles, and a workspace page that reads the tenant and the role modules through the existing RLS and read functions, with TOTP turned on for the local stack only, Vitest, Knip and the Playwright suite run against the real local stack in the check workflow, writing no business data and adding no grant, policy or migration

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `[auth.mfa.totp]` enrol and verify on | The local stack, `supabase db reset`, Migration CI and the database suites | WRITE | Local Auth configuration only; no migration; `supabase test db`, `verify_api_end_to_end.ps1` and `verify_database.sql` pass on the new tree. |
| `[auth.mfa.totp]` enrol and verify on | Hosted Primary and Secondary Auth | UNAFFECTED | `config.toml` reaches a hosted project only through `supabase config push`, which is out of scope and never run. |
| New sign-in, TOTP and read code in `apps/web` | Repository root tooling | UNAFFECTED | The root `package.json` and lockfile keep their baseline blobs. |
| `.github/workflows/web-ci.yml` starts the local stack and also runs on `supabase/**` | GitHub Actions and branch protection | WRITE | `contents: read`; the stack is stopped in an `always()` step; protection unchanged. |
| Reads of the staff record, `my_memberships` and `effective_permissions` | RLS and the read functions | UNAFFECTED | Existing functions called as the signed-in user; no new grant, policy or function; the API contract keeps its baseline blob. |
| Plan dated header and recorded exception | Check 21 and agent cold start | WRITE | One new dated line; the older header becomes `Previously:`; the candidate tree is CLEAN. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, tests | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Frozen source anchors and exact payloads | BEFORE_IMPLEMENTATION | NONE | NONE | NONE |
| Repository consistency, the database suites, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 42 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `.github/workflows/web-ci.yml` (SPEC-342) and the database's own MFA enforcement, `app.requires_mfa()` and `app.authorize()` (migration `202607044100`).

Added Property: The workflow now also starts the local stack and fails any change that lets a signed-out visitor in, distinguishes a wrong password from an unknown account, shows a high-risk role anything before aal2, shows a module without its permissions, or shows one company's data to another company's user; Vitest pins the canon 20 role list and the TOTP step.

Causal Negative: If `mfaStep` in `apps/web/src/lib/mfa.ts` returns `ok` for a high-risk role without a factor, Vitest fails two tests and the owner's enrol journey fails in both Playwright projects, so a regression that lets a high-risk role in at aal1 cannot pass.

Positive Test Design: On the new tree, Vitest passes 7 of 7 and the Playwright suite passes 34 of 34 with zero axe violations in both locales at 390 px and on desktop.

Negative Test Design: The mutation above, run in the sandbox, made exactly the expected tests fail (Vitest 2 of 7; the owner journey in both projects, 2 failed); the revert restored Vitest 7 of 7 and that journey's 2 passes.

Non-Empty Population Obligation: The suite runs both Playwright projects and both locales and covers the signed-out redirect, the generic sign-in error, an employee, another company's employee and the owner's enrol, wrong code, aal1 refusal and challenge (34 tests).

Mutation Obligation: The mutation must fail as stated, and the revert must return the full pass.

Post-Implementation Proof Obligation: The native Finish runs the repository guard, the database suites, the five guard suites and the web checks through Additional Verification with zero failures, and the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `.github/workflows/web-ci.yml` contains `- "supabase/**"`; if so record Already Applied when its Git blob is f9c2c5d83278db2c6157fe55c98cade0877a3791, and otherwise stop and report. Otherwise make exactly these 5 edits (the web check workflow now starts the local Supabase stack with the root CLI and runs the unit, Knip and end-to-end checks against it), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     push:
       paths:
         - "apps/web/**"
   ```
   insert
   ```text
         - "supabase/**"
   ```

   b) immediately after the lines
   ```text
     pull_request:
       paths:
         - "apps/web/**"
   ```
   insert
   ```text
         - "supabase/**"
   ```

   c) immediately after the line
   ```text
           run: npm run typecheck
   ```
   insert
   ```text
         - name: Unit tests
           run: npm test
         - name: Unused files, exports and dependencies
           run: npm run knip
         # Sign-in, TOTP and data reads are tested against the local Supabase stack only, started with the
         # lockfile's CLI exactly as Migration CI does. Services the web app never calls are left out.
         - name: Install the pinned Supabase CLI
           working-directory: .
           run: npm ci --no-audit --no-fund
         - name: Start the local Supabase stack
           working-directory: .
           run: node_modules/.bin/supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,realtime,storage-api,mailpit
         - name: Point the app at the local stack
           run: npm run env:local
   ```

   d) replace the line
   ```text
         - name: Arabic RTL and English, 390 px and desktop, axe WCAG A/AA
   ```
   with
   ```text
         - name: Sign-in, TOTP and tenancy, Arabic RTL and English, 390 px and desktop, axe WCAG A/AA
   ```

   e) immediately after the line
   ```text
           run: npm run test:e2e
   ```
   insert
   ```text
         - name: Stop the local Supabase stack
           if: always()
           working-directory: .
           run: node_modules/.bin/supabase stop || true
   ```

   The resulting file's Git blob is f9c2c5d83278db2c6157fe55c98cade0877a3791.

2. Check whether `apps/web/e2e/auth.spec.ts` contains `import { expect, test } from "@playwright/test";`; if so record Already Applied when its Git blob is 824c6129f5618a32ee1bea1ca3de7e2f20299d86, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/e2e/auth.spec.ts), and change nothing else:

   ```text
   import { expect, test } from "@playwright/test";
   import ar from "../messages/ar.json";
   import en from "../messages/en.json";
   import { accountEmail, TENANTS } from "../scripts/local-fixture.mjs";
   import { expectAccessible, freshCode, signIn } from "./support";

   const messages = { ar, en } as const;
   const labels = (locale: keyof typeof messages) => messages[locale].SignIn;
   const email = (who: "owner" | "employee" | "other") => accountEmail(test.info().project.name, who);

   test("a signed-out visitor is sent to sign in", async ({ page }) => {
     await page.goto("/en/app");
     await expect(page).toHaveURL(/\/en\/sign-in$/);
   });

   for (const locale of ["ar", "en"] as const) {
     test(`${locale}: sign-in is accessible and refuses a wrong password with one generic message`, async ({ page }) => {
       await page.goto(`/${locale}/sign-in`);
       await expectAccessible(page);
       await signIn(page, locale, email("employee"), labels(locale), "not-the-password");
       await expect(page.locator('[data-slot="alert"]')).toHaveText(messages[locale].SignIn.error);
       await signIn(page, locale, "nobody@fe1.test", labels(locale), "not-the-password");
       await expect(page.locator('[data-slot="alert"]')).toHaveText(messages[locale].SignIn.error);
       await expect(page).toHaveURL(new RegExp(`/${locale}/sign-in$`));
     });
   }

   test("an employee lands on their modules without TOTP and sees no Finance or Organization", async ({ page }) => {
     await signIn(page, "en", email("employee"), labels("en"));
     await expect(page).toHaveURL(/\/en\/app$/);
     await expect(page.getByTestId("tenant-name")).toHaveText(TENANTS.a.name);
     const modules = page.getByTestId("modules");
     for (const m of ["CRM", "Booking", "Documents"]) await expect(modules.locator(`[data-module="${m}"]`)).toBeVisible();
     for (const m of ["Finance", "Organization", "Subscription"]) await expect(modules.locator(`[data-module="${m}"]`)).toHaveCount(0);
     await expectAccessible(page);
     await page.goto("/ar/app");
     await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
     await expect(page.getByRole("heading", { level: 3, name: ar.Modules.CRM })).toBeVisible();
     await expectAccessible(page);
   });

   test("another company's employee sees only their own company", async ({ page }) => {
     await signIn(page, "en", email("other"), labels("en"));
     await expect(page).toHaveURL(/\/en\/app$/);
     await expect(page.getByTestId("tenant-name")).toHaveText(TENANTS.b.name);
     await expect(page.getByText(TENANTS.a.name)).toHaveCount(0);
   });

   test("an owner must enrol TOTP, is challenged on the next sign-in, and then sees Finance and Organization", async ({ page }) => {
     test.setTimeout(120_000);
     await signIn(page, "en", email("owner"), labels("en"));
     await expect(page).toHaveURL(/\/en\/mfa$/);
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.Mfa.enrollTitle);

     // aal1 cannot reach the workspace by typing its address.
     await page.goto("/en/app");
     await expect(page).toHaveURL(/\/en\/mfa$/);

     await page.getByRole("button", { name: en.Mfa.start }).click();
     const secret = await page.getByTestId("totp-secret").inputValue();
     await expectAccessible(page);

     await page.getByLabel(en.Mfa.code).fill("000000");
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page.locator('[data-slot="alert"]')).toHaveText(en.Mfa.errorCode);

     const first = await freshCode(secret);
     await page.getByLabel(en.Mfa.code).fill(first.code);
     await page.getByRole("button", { name: en.Mfa.confirm }).click();
     await expect(page).toHaveURL(/\/en\/app$/);
     const modules = page.getByTestId("modules");
     for (const m of ["CRM", "Finance", "Organization"]) await expect(modules.locator(`[data-module="${m}"]`)).toBeVisible();

     await page.getByRole("button", { name: en.App.signOut }).click();
     await expect(page).toHaveURL(/\/en\/sign-in$/);

     await signIn(page, "ar", email("owner"), labels("ar"));
     await expect(page).toHaveURL(/\/ar\/mfa$/);
     await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Mfa.challengeTitle);
     await expectAccessible(page);
     const second = await freshCode(secret, first.step);
     await page.getByLabel(ar.Mfa.code).fill(second.code);
     await page.getByRole("button", { name: ar.Mfa.verify }).click();
     await expect(page).toHaveURL(/\/ar\/app$/);
     await expect(page.getByTestId("tenant-name")).toHaveText(TENANTS.a.name);
     await expect(modules.locator('[data-module="Finance"]')).toBeVisible();
   });

   ```

   The resulting file's Git blob is 824c6129f5618a32ee1bea1ca3de7e2f20299d86.

3. Check whether `apps/web/e2e/global-setup.ts` contains `import { randomBytes } from "node:crypto";`; if so record Already Applied when its Git blob is 0f54a6955b1521f71f5b2f97cad8ad672c16555b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/e2e/global-setup.ts), and change nothing else:

   ```text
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
   ```

   The resulting file's Git blob is 0f54a6955b1521f71f5b2f97cad8ad672c16555b.

4. Check whether `apps/web/e2e/support.ts` contains `import { createHmac } from "node:crypto";`; if so record Already Applied when its Git blob is 8663fcbceeb95f5ccbff83304cfff4b3670ef8b5, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/e2e/support.ts), and change nothing else:

   ```text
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
   ```

   The resulting file's Git blob is 8663fcbceeb95f5ccbff83304cfff4b3670ef8b5.

5. Check whether `apps/web/eslint.config.mjs` contains `"src/lib/database.types.ts",`; if so record Already Applied when its Git blob is 6b16748b8ad7d83e9c72db71f8cc9675a07c06e2, and otherwise stop and report. Otherwise make exactly this one edit (the FE-1 file apps/web/eslint.config.mjs), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "next-env.d.ts",
   ```
   insert
   ```text
       // Generated by `npm run types:db` (supabase gen types); never edited by hand.
       "src/lib/database.types.ts",
   ```

   The resulting file's Git blob is 6b16748b8ad7d83e9c72db71f8cc9675a07c06e2.

6. Check whether `apps/web/knip.json` contains `"$schema": "https://unpkg.com/knip@6/schema.json",`; if so record Already Applied when its Git blob is 95cdb49bf72ccd7d9b005072566dc22e7acf5a94, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/knip.json), and change nothing else:

   ```text
   {
     "$schema": "https://unpkg.com/knip@6/schema.json",
     "entry": ["scripts/*.mjs", "e2e/**/*.ts"],
     "ignore": ["src/lib/database.types.ts"],
     "ignoreBinaries": ["supabase"],
     "ignoreIssues": {
       "src/components/ui/**": ["exports"],
       "src/i18n/navigation.ts": ["exports"],
       "src/lib/utils.ts": ["files"]
     }
   }
   ```

   The resulting file's Git blob is 95cdb49bf72ccd7d9b005072566dc22e7acf5a94.

7. Check whether `apps/web/messages/ar.json` contains `"switch": "English",`; if so record Already Applied when its Git blob is 28205210e3c8398c6f40f6f1921d7933e8f59e6c, and otherwise stop and report. Otherwise make exactly this one edit (the FE-1 file apps/web/messages/ar.json), each matched once, and change nothing else:

   a) replace the line
   ```text
   { "Home": { "title": "أورفيون", "subtitle": "إدارة العملاء", "switch": "English" } }
   ```
   with
   ```text
   {
     "Home": {
       "title": "أورفيون",
       "subtitle": "إدارة العملاء",
       "switch": "English",
       "signIn": "تسجيل الدخول"
     },
     "SignIn": {
       "title": "تسجيل الدخول إلى أورفيون",
       "description": "استخدم البريد الإلكتروني وكلمة المرور التي أعطاك إياها المسؤول.",
       "email": "البريد الإلكتروني",
       "password": "كلمة المرور",
       "submit": "تسجيل الدخول",
       "pending": "جارٍ تسجيل الدخول…",
       "error": "البريد الإلكتروني أو كلمة المرور غير صحيحة."
     },
     "Mfa": {
       "enrollTitle": "إعداد التحقق بخطوتين",
       "enrollDescription": "يتطلب دورك تطبيق مصادقة. امسح الرمز ثم أدخل الرمز المكوّن من 6 أرقام الذي يظهره.",
       "start": "إعداد تطبيق المصادقة",
       "starting": "جارٍ التحضير…",
       "qrAlt": "رمز QR لتطبيق المصادقة",
       "secret": "أو أدخل هذا المفتاح يدويًا",
       "challengeTitle": "التحقق بخطوتين",
       "challengeDescription": "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.",
       "code": "رمز من 6 أرقام",
       "confirm": "تأكيد",
       "verify": "تحقق",
       "pending": "جارٍ التحقق…",
       "errorCode": "هذا الرمز غير صالح. انتظر الرمز التالي وحاول مرة أخرى.",
       "errorFailed": "حدث خطأ. سجّل الدخول مرة أخرى ثم أعد المحاولة."
     },
     "App": {
       "title": "مساحة العمل",
       "signOut": "تسجيل الخروج",
       "loading": "جارٍ تحميل مساحة العمل…",
       "greeting": "مرحبًا، {name}",
       "modules": "وحداتك",
       "modulesEmpty": "لا يملك دورك أي وحدات بعد. اطلب الصلاحية من المسؤول.",
       "permissions": "{count, plural, zero {لا صلاحيات} one {صلاحية واحدة} two {صلاحيتان} few {# صلاحيات} many {# صلاحية} other {# صلاحية}}",
       "noMembership": "لا يملك هذا الحساب عضوية نشطة في أي شركة.",
       "memberships": "شركاتك",
       "active": "نشطة",
       "inactive": "غير نشطة"
     },
     "Modules": {
       "CRM": "العملاء والفرص",
       "Booking": "الحجوزات",
       "Documents": "وثائق السفر",
       "Finance": "المالية",
       "Marketing": "التسويق",
       "Organization": "المؤسسة",
       "Subscription": "الاشتراك"
     }
   }
   ```

   The resulting file's Git blob is 28205210e3c8398c6f40f6f1921d7933e8f59e6c.

8. Check whether `apps/web/messages/en.json` contains `"switch": "العربية",`; if so record Already Applied when its Git blob is 7735af3633998ed9e078e80d53ab1a0a29a33343, and otherwise stop and report. Otherwise make exactly this one edit (the FE-1 file apps/web/messages/en.json), each matched once, and change nothing else:

   a) replace the line
   ```text
   { "Home": { "title": "ORVION", "subtitle": "Customer management", "switch": "العربية" } }
   ```
   with
   ```text
   {
     "Home": {
       "title": "ORVION",
       "subtitle": "Customer management",
       "switch": "العربية",
       "signIn": "Sign in"
     },
     "SignIn": {
       "title": "Sign in to ORVION",
       "description": "Use the email and password your administrator gave you.",
       "email": "Email",
       "password": "Password",
       "submit": "Sign in",
       "pending": "Signing in…",
       "error": "The email or password is not correct."
     },
     "Mfa": {
       "enrollTitle": "Set up two-step verification",
       "enrollDescription": "Your role needs an authenticator app. Scan the code, then enter the 6-digit code it shows.",
       "start": "Set up authenticator",
       "starting": "Preparing…",
       "qrAlt": "QR code for your authenticator app",
       "secret": "Or enter this key by hand",
       "challengeTitle": "Two-step verification",
       "challengeDescription": "Enter the 6-digit code from your authenticator app.",
       "code": "6-digit code",
       "confirm": "Confirm",
       "verify": "Verify",
       "pending": "Checking…",
       "errorCode": "That code is not valid. Wait for the next code and try again.",
       "errorFailed": "Something went wrong. Sign in again and retry."
     },
     "App": {
       "title": "Workspace",
       "signOut": "Sign out",
       "loading": "Loading your workspace…",
       "greeting": "Welcome, {name}",
       "modules": "Your modules",
       "modulesEmpty": "Your role has no modules yet. Ask your administrator for access.",
       "permissions": "{count, plural, one {# permission} other {# permissions}}",
       "noMembership": "This account has no active membership in any company.",
       "memberships": "Your companies",
       "active": "Active",
       "inactive": "Inactive"
     },
     "Modules": {
       "CRM": "Customers and leads",
       "Booking": "Bookings",
       "Documents": "Travel documents",
       "Finance": "Finance",
       "Marketing": "Marketing",
       "Organization": "Organization",
       "Subscription": "Subscription"
     }
   }
   ```

   The resulting file's Git blob is 7735af3633998ed9e078e80d53ab1a0a29a33343.

9. Check whether `apps/web/package-lock.json` contains `"@supabase/ssr": "0.12.7",`; if so record Already Applied when its Git blob is e28ce53003b4a7743b4968789b3c5fe87b962c50, and otherwise stop and report. Otherwise make exactly these 26 edits (the web lockfile resolving the Supabase clients, Vitest and Knip at their exact pins), each matched once, and change nothing else:

   a) replace the lines
   ```text
           "class-variance-authority": "0.7.1",
           "cn": "0.5.2",
           "lucide-react": "1.83.0",
           "next": "16.4.6",
           "next-intl": "4.16.2",
           "radix-ui": "1.8.1",
           "react": "19.3.0",
           "react-dom": "19.3.0",
           "shadcn": "4.23.1",
           "tw-animate-css": "1.4.0"
         },
         "devDependencies": {
           "@axe-core/playwright": "4.14.1",
           "@playwright/test": "1.65.1",
           "@tailwindcss/turbopack": "4.3.3",
           "@types/node": "20.19.43",
           "@types/react": "19.3.3",
           "@types/react-dom": "19.3.0",
           "eslint": "9.39.5",
           "eslint-config-next": "16.4.6",
           "tailwindcss": "4.3.3",
           "typescript": "5.9.3"
   ```
   with
   ```text
           "@supabase/ssr": "0.12.7",
           "@supabase/supabase-js": "2.119.0",
           "class-variance-authority": "0.7.1",
           "cn": "0.5.2",
           "lucide-react": "1.83.0",
           "next": "16.4.6",
           "next-intl": "4.16.2",
           "radix-ui": "1.8.1",
           "react": "19.3.0",
           "react-dom": "19.3.0",
           "server-only": "0.0.1",
           "shadcn": "4.23.1",
           "tw-animate-css": "1.4.0"
         },
         "devDependencies": {
           "@axe-core/playwright": "4.14.1",
           "@playwright/test": "1.65.1",
           "@tailwindcss/turbopack": "4.3.3",
           "@types/node": "20.19.43",
           "@types/react": "19.3.3",
           "@types/react-dom": "19.3.0",
           "eslint": "9.39.5",
           "eslint-config-next": "16.4.6",
           "knip": "6.45.1",
           "tailwindcss": "4.3.3",
           "typescript": "5.9.3",
           "vitest": "4.1.12"
   ```

   b) replace the lines
   ```text
       "node_modules/@emnapi/runtime": {
         "version": "1.11.3",
         "resolved": "https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.3.tgz",
         "integrity": "sha512-Xz4Tpyki7XyrpbUK1jR1AhdAdaXyhhY4lZ3neLodmhpuWfy2PAQN5B46sAiU4liOXGLkHypn/qU+jvfWSCYYLA==",
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "tslib": "^2.4.0"
         }
       },
   ```
   with
   ```text
       "node_modules/@emnapi/core": {
         "version": "1.11.2",
         "resolved": "https://registry.npmjs.org/@emnapi/core/-/core-1.11.2.tgz",
         "integrity": "sha512-TC8MkTuZUtcTSiFeuC0ksCh9QIJ5+F21MvZ4Wn4ORfYaFJ/0dsiudv5tVkejgwZlwQ39jL9WWDe2lz8x0WglOA==",
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "@emnapi/wasi-threads": "1.2.2",
           "tslib": "^2.4.0"
         }
       },
       "node_modules/@emnapi/runtime": {
         "version": "1.11.3",
         "resolved": "https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.3.tgz",
         "integrity": "sha512-Xz4Tpyki7XyrpbUK1jR1AhdAdaXyhhY4lZ3neLodmhpuWfy2PAQN5B46sAiU4liOXGLkHypn/qU+jvfWSCYYLA==",
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "tslib": "^2.4.0"
         }
       },
       "node_modules/@emnapi/wasi-threads": {
         "version": "1.2.2",
         "resolved": "https://registry.npmjs.org/@emnapi/wasi-threads/-/wasi-threads-1.2.2.tgz",
         "integrity": "sha512-c95qOXkHdydNKhscBTebqEC1CVAZpyqOfVfBzQ1qgzyl3gfeldUjIggDbIZgDKsHLgnsM+igH7TJ/eAasaVuMA==",
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "tslib": "^2.4.0"
         }
       },
   ```

   c) immediately after the lines
   ```text
           "@modelcontextprotocol/core": "2.4.0",
           "zod": "^4.2.0"
         },
         "engines": {
           "node": ">=20"
         }
       },
   ```
   insert
   ```text
       "node_modules/@napi-rs/wasm-runtime": {
         "version": "1.2.7",
         "resolved": "https://registry.npmjs.org/@napi-rs/wasm-runtime/-/wasm-runtime-1.2.7.tgz",
         "integrity": "sha512-zJccwplOAbgfZju95IUHazLnx9RAPtPN2YGJXI6UbrgeaR9QfPjGrQL6ERkSAtnVCA4Q+83ApGyaX5zdpCaKkQ==",
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "@tybys/wasm-util": "^0.10.3"
         },
         "engines": {
           "node": "^20.19.0 || ^22.13.0 || >=23.5.0"
         },
         "funding": {
           "type": "github",
           "url": "https://github.com/sponsors/Brooooooklyn"
         },
         "peerDependencies": {
           "@emnapi/core": "^1.7.1 || 2.0.0-beta.2 || 2.0.0-beta.3",
           "@emnapi/runtime": "^1.7.1 || 2.0.0-beta.2 || 2.0.0-beta.3"
         }
       },
   ```

   d) replace the lines
   ```text
       "node_modules/@parcel/watcher": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher/-/watcher-2.6.0.tgz",
         "integrity": "sha512-7FNeNl8NCE7aINx7WXiKQrPYZWC/hvrTsmk6zmxbI7LTXE7hVek/n8AfVgpe2y82zl3w0HvCHN0bVKMBoJcC0w==",
         "hasInstallScript": true,
         "license": "MIT",
         "dependencies": {
           "detect-libc": "^2.0.3",
           "is-glob": "^4.0.3",
           "node-addon-api": "^7.0.0",
           "picomatch": "^4.0.4"
         },
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         },
         "optionalDependencies": {
           "@parcel/watcher-android-arm64": "2.6.0",
           "@parcel/watcher-darwin-arm64": "2.6.0",
           "@parcel/watcher-darwin-x64": "2.6.0",
           "@parcel/watcher-freebsd-x64": "2.6.0",
           "@parcel/watcher-linux-arm-glibc": "2.6.0",
           "@parcel/watcher-linux-arm-musl": "2.6.0",
           "@parcel/watcher-linux-arm64-glibc": "2.6.0",
           "@parcel/watcher-linux-arm64-musl": "2.6.0",
           "@parcel/watcher-linux-x64-glibc": "2.6.0",
           "@parcel/watcher-linux-x64-musl": "2.6.0",
           "@parcel/watcher-win32-arm64": "2.6.0",
           "@parcel/watcher-win32-x64": "2.6.0"
         }
       },
       "node_modules/@parcel/watcher-android-arm64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-android-arm64/-/watcher-android-arm64-2.6.0.tgz",
         "integrity": "sha512-trgpLSCKRC/huFjXX/Smh+0sWe4+YtKfktIToiMl59ghz7z+qkH6kMvNnUbLyRs9N11t8l4svSCs1+5B3rOAhA==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-darwin-arm64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-darwin-arm64/-/watcher-darwin-arm64-2.6.0.tgz",
         "integrity": "sha512-Y3QV0gl7Q1zbfueunkWIERICbEojQFCgpyG7YqOGNFLsckXyI1xu9mAIUpKY9QBYzBtSkN8dBPwd3yiAO9ovMw==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-darwin-x64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-darwin-x64/-/watcher-darwin-x64-2.6.0.tgz",
         "integrity": "sha512-Ohv6OpzhUfKYD7Beb8kDvG0jbIxORCYY1JRdZnaBtnjjkJxgD7ZVL0nw2sCYd0yTMKTvz3nnTnOF3cDifK+kvw==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-freebsd-x64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-freebsd-x64/-/watcher-freebsd-x64-2.6.0.tgz",
         "integrity": "sha512-5HmXvDgs8VK+74jF9y9/2FE3/OnlcKmc56tjmSrEuZjpSZOGL+fvAu+HKJBdPs9uwoP2hE6TlSUpXZ/C5jUFmQ==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "freebsd"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm-glibc": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm-glibc/-/watcher-linux-arm-glibc-2.6.0.tgz",
         "integrity": "sha512-Ps/hui3A+vMbjdqlqAowK2ZL8+BO8dBjxeWXj6npTBs3jx4wWmbPpaLuqwrQrSqIVMCnpWo238bJ1U37GhQOYg==",
         "cpu": [
           "arm"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm-musl": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm-musl/-/watcher-linux-arm-musl-2.6.0.tgz",
         "integrity": "sha512-9c6AUHgHoG+IY88MRIHupztQiQnrbqHYQjkM2btA+Bf/wQnQMuiD0Wfk1EVv3TlNT3x41uU71rn6E4xh/+zvkw==",
         "cpu": [
           "arm"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm64-glibc": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm64-glibc/-/watcher-linux-arm64-glibc-2.6.0.tgz",
         "integrity": "sha512-yHRqS2owEXe6Hic9z6Mh1ECsCd+ODVOGvZDyciqRd21+v+o+DnXMOrw50DSpIG2sb8GPEaPPmfeCAWKPJdq46g==",
         "cpu": [
           "arm64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm64-musl": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm64-musl/-/watcher-linux-arm64-musl-2.6.0.tgz",
         "integrity": "sha512-WhB2e/V7rqdHHWZusBSPuy5Ei8S6lSz6FE5TKKQz5h3a0O+C+mhY7vxU9b/stqvMb8beLnPY82ZrFTLKs+SrKA==",
         "cpu": [
           "arm64"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-x64-glibc": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-x64-glibc/-/watcher-linux-x64-glibc-2.6.0.tgz",
         "integrity": "sha512-ulGE6x6Oz6iAwg75T8YQSoguBWasniIbX+QWpaYPcCnDOpdWX3k+4xbEYPZVLxOuoJI+svJJPD3sEj8G7lrQ3A==",
         "cpu": [
           "x64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-x64-musl": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-x64-musl/-/watcher-linux-x64-musl-2.6.0.tgz",
         "integrity": "sha512-tkBYKt7YQrjIJWYDnto2YgO8MRkjlMTSNoRHzsXinBqbLdeOM3L32wPZJvIZxqaLMfSlS/4sUjH/6STVP/XDLw==",
         "cpu": [
           "x64"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-win32-arm64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-win32-arm64/-/watcher-win32-arm64-2.6.0.tgz",
         "integrity": "sha512-gIZAP23jaHjGWasY/TY6yL7NHFClf0Ga7FN+iINvk+KN94rhm94lYZhFsbYFNcA04/onvGD9kKmiJLJB2HbNwQ==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-win32-x64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-win32-x64/-/watcher-win32-x64-2.6.0.tgz",
         "integrity": "sha512-cA+/pXV2YkfxlIcXOQ5fSWqAzzPyD78/x5qbK/I0vUkrlYHA8TIz+MXjAbGouguKVSI4bOmkTSJ1/poVSsgt+A==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "license": "MIT",
   ```
   with
   ```text
       "node_modules/@oxc-parser/binding-android-arm-eabi": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-android-arm-eabi/-/binding-android-arm-eabi-0.156.0.tgz",
         "integrity": "sha512-RMq7DKNzEp1T51QKNLTn0NryNEt2IYfh7mZBlIdi2Ju52ltOEDMeIXv0XBpA6dL7j7ChjlcovtGcc1Jv4qMipg==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-android-arm64": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-android-arm64/-/binding-android-arm64-0.156.0.tgz",
         "integrity": "sha512-mwkWKhOBpmh8fWc3m4MiLsmEAtx0YuHmvyo9ff557cnb3QZ2kt2eauSz75wCGIpiZG3gUsJ4WwzEjm4R4/BHig==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-darwin-arm64": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-darwin-arm64/-/binding-darwin-arm64-0.156.0.tgz",
         "integrity": "sha512-6pGR5fUszM9M4eBBapqpGjCRJolFwuCldx8bRQjqXyM09cQysBTWVF2Ttg4UNJVxYSaw5RRINbveCOOCrsuGvA==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-darwin-x64": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-darwin-x64/-/binding-darwin-x64-0.156.0.tgz",
         "integrity": "sha512-M9QghL7uCAqMKjYJv1rDGblfEvkeQu3QzTPd7Uwo16gG3uO7m9ikVQ9OL8FZTnKzU4vbCEby6kTlEkqN+JeEMA==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-freebsd-x64": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-freebsd-x64/-/binding-freebsd-x64-0.156.0.tgz",
         "integrity": "sha512-lX0ANxSwAOrpOT7NHB+YsrBqDJ8sOVon5m7GS9eQtkuUeNzQMMGpFsJLsStawTbrdwOF5KDVxgPWcKmt/DIZUQ==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "freebsd"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-arm-gnueabihf": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-arm-gnueabihf/-/binding-linux-arm-gnueabihf-0.156.0.tgz",
         "integrity": "sha512-iPgYpasRcqk7X3TGncQg7B+6RotDvG8weug0UrgF+FXLf4KmaNDyT91BKONlqbHcNgK9Nryp7AEZGuQn32fP6g==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-arm-musleabihf": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-arm-musleabihf/-/binding-linux-arm-musleabihf-0.156.0.tgz",
         "integrity": "sha512-sJqJDEZevtkEfoxrXfaRTkSt6Itckr549cIfBbs11UgXv8bFyqQsXTQa6iKm8mTiWYmCDDFJf7TLnqxcbqzPOw==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-arm64-gnu": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-arm64-gnu/-/binding-linux-arm64-gnu-0.156.0.tgz",
         "integrity": "sha512-mrQs5OdRiqKskRuWEORPKT6YGIFhrpVvCvL9hqVaIh60EzgR4qjPvSsV6hWZcOfyWHBTbdEvfnDJPh/eQlxPRQ==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-arm64-musl": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-arm64-musl/-/binding-linux-arm64-musl-0.156.0.tgz",
         "integrity": "sha512-ZtPqgCU3+wpU7dvX7YbaEiw71r0UdguzuPhcx4PIEZSs4XFqc6F5wXCtNdb6M7m3DMErlxrwosryoXrzYOY/Gg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-ppc64-gnu": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-ppc64-gnu/-/binding-linux-ppc64-gnu-0.156.0.tgz",
         "integrity": "sha512-ZuGRT/adReZZJn3PYNneb1HQIOH0iIZ2fzFgC1/XJYpMQ5KsRKmWIEzy3wEFsUwIOTomCmnmTZ/zbFYo9z9VeA==",
         "cpu": [
           "ppc64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-riscv64-gnu": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-riscv64-gnu/-/binding-linux-riscv64-gnu-0.156.0.tgz",
         "integrity": "sha512-T+iWCeAOoEAJpHqr6/pogHIv98g9p8Ctccysm/h962hG4ayX5OL2c0Ih4oYe+JuFndLXy/OASvwMlTPe76sIiw==",
         "cpu": [
           "riscv64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-riscv64-musl": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-riscv64-musl/-/binding-linux-riscv64-musl-0.156.0.tgz",
         "integrity": "sha512-wL55bI2kVKfwdxScbw60zVgzAqbQbmE5zpSPWPZoZ9RSG8egm6ITE/UWE5mDWlglxz1QElJCcUbpaJCtHD11BQ==",
         "cpu": [
           "riscv64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-s390x-gnu": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-s390x-gnu/-/binding-linux-s390x-gnu-0.156.0.tgz",
         "integrity": "sha512-+D+JilhLqwrDLODYEl4qtovVwgxKALb23FkAWBiPvgmUWYgjCV83KKuwwxZJM8GCdKlNA1vt3iKtow8HUFjXtg==",
         "cpu": [
           "s390x"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-x64-gnu": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-x64-gnu/-/binding-linux-x64-gnu-0.156.0.tgz",
         "integrity": "sha512-jRfwpN4xKrsEpC+SgrUPY5k0mINYZn7aLrt22I3uQFoumiSgHgsLYgS9f84ntbkvSydH4HiwGuDa2b1XCHaJzw==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-linux-x64-musl": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-linux-x64-musl/-/binding-linux-x64-musl-0.156.0.tgz",
         "integrity": "sha512-P/ajnypgLmxmuRRyCIZcp2o4lOwmCaXYH5+eqDTcCW+MCTI+csKSw/Zc6GB67jZoVa4ey3q1jXEt7S60adBEMQ==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-openharmony-arm64": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-openharmony-arm64/-/binding-openharmony-arm64-0.156.0.tgz",
         "integrity": "sha512-WSN6rQZZc9KqgZ4lMfjVDvqKhVOCjey/YEZIPisGXmwBqwgWOzru207dyiH50LHcf1n9LO2oceGk/id6RL9v0g==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "openharmony"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-win32-arm64-msvc": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-win32-arm64-msvc/-/binding-win32-arm64-msvc-0.156.0.tgz",
         "integrity": "sha512-l21Tz6tjraGBC3JefVeJZ9pojD0fCiB62PydAv+i9nrqJX7z/pDmyDNYLamDr/PRcQ4UQbFwkSnz7NKBB9UMLw==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-win32-ia32-msvc": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-win32-ia32-msvc/-/binding-win32-ia32-msvc-0.156.0.tgz",
         "integrity": "sha512-CUq0ZFl/RODqPiIgfNNSamkpTj5x8AjBTkR/y1DNVIQiTGnmWqjHcn3o08ZW3q/LgkI4g9G9g6UirmmQFvuOZw==",
         "cpu": [
           "ia32"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-parser/binding-win32-x64-msvc": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-parser/binding-win32-x64-msvc/-/binding-win32-x64-msvc-0.156.0.tgz",
         "integrity": "sha512-dcpx5Y1x2v/cs7U/q3SZMvmxfyXjVvqC86jMuw2ZZUbHDd7W2cW7uSMQfg3GLVaE68Su3H9xd/Pc4v6QNyeSRg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@oxc-project/types": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/@oxc-project/types/-/types-0.156.0.tgz",
         "integrity": "sha512-1Duyg48TdJNdyhEB8Xn1L36bT9Pv6GUtlKjHxOys8xkaF/rQq3XJE+bAurSK/AgIz5mGFsb77cn9Pb20+WCScw==",
         "dev": true,
         "license": "MIT",
         "funding": {
           "url": "https://github.com/sponsors/oxc-project"
         }
       },
       "node_modules/@oxc-resolver/binding-android-arm-eabi": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-android-arm-eabi/-/binding-android-arm-eabi-11.24.2.tgz",
         "integrity": "sha512-y09e0L0SRI2OA2tUIrjBgoV3eH5hvUKXNkJqXmNo5V2WxIjyC7I7aJfRLMEVpA8yi95f90gFDvO0VMgrDw+vwA==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ]
       },
       "node_modules/@oxc-resolver/binding-android-arm64": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-android-arm64/-/binding-android-arm64-11.24.2.tgz",
         "integrity": "sha512-cl4icWaZFnLdg8m6qtnh5rBMuGbxc/ptStFHLeCNwr+2cZjkjNwQu/jYRS0CHlnPecOJMpuS5M6/BH+0J/YkEg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ]
       },
       "node_modules/@oxc-resolver/binding-darwin-arm64": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-darwin-arm64/-/binding-darwin-arm64-11.24.2.tgz",
         "integrity": "sha512-At29QEMF6HajbQvgY8K6OXnHD1x9rad74xBEfmCB6ZqCGsdq75aK7tOYcTbOanMy8qdIBrfL3SMr3p/lfSlb9w==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ]
       },
       "node_modules/@oxc-resolver/binding-darwin-x64": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-darwin-x64/-/binding-darwin-x64-11.24.2.tgz",
         "integrity": "sha512-A5Kqr1EUj4oIL5CF4WRssq/o5P0Y11cwoFouMRmQ7YnC/A8V93nv1nb7aSU8HwcgmXropjLNkVTl4MN87cu28Q==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ]
       },
       "node_modules/@oxc-resolver/binding-freebsd-x64": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-freebsd-x64/-/binding-freebsd-x64-11.24.2.tgz",
         "integrity": "sha512-R5xkRBRRz7ceH/P5Jrc6G7FmdUdgpLYyESFAUDVTNQ9K0sGPxcp4ljiwEwEqsvNcQ4sYbMRrWcHHBCu7ksAJVw==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "freebsd"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-arm-gnueabihf": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-arm-gnueabihf/-/binding-linux-arm-gnueabihf-11.24.2.tgz",
         "integrity": "sha512-k/RuYL4L/R58IBn3wT5ma3Wh4k62bp1eYCFRWCmMsasUOqL+H6sW0VGFadEzKWXFFlz+2uIMoeMk9ySSZJHgbg==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-arm-musleabihf": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-arm-musleabihf/-/binding-linux-arm-musleabihf-11.24.2.tgz",
         "integrity": "sha512-bnHAak3ujYfH5pKk4NieFNbvYvernfoQDgwLddbZ3OtMYrem87/qjlA+u+aKG0oZcqSLGCful/6/CEA+aeAgaA==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-arm64-gnu": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-arm64-gnu/-/binding-linux-arm64-gnu-11.24.2.tgz",
         "integrity": "sha512-vDT3KHgzYp47gmtNOqL2VNhCyl5Zv643eyxm//A68J8DeUGXrvD1pZFiaT4jSfe+RInfnn1R2yVHye4enx6RnA==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-arm64-musl": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-arm64-musl/-/binding-linux-arm64-musl-11.24.2.tgz",
         "integrity": "sha512-+kMlQvbzfyEYtu5FcjE4p+ttBLpKW4d/AsAsuE69BxV6V4twZJeIQZFfD8gh/wqglY0MkPSezWXQH0jBV13MUw==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-ppc64-gnu": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-ppc64-gnu/-/binding-linux-ppc64-gnu-11.24.2.tgz",
         "integrity": "sha512-shjfMhmZ3gq9fv/w7bi3PnZlgOPG+2QAOFf0BJF0EgBSIGZ6PMLN2zbGEblTUYB/NKVDRyYhE2ff3dJ1QqNPkA==",
         "cpu": [
           "ppc64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-riscv64-gnu": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-riscv64-gnu/-/binding-linux-riscv64-gnu-11.24.2.tgz",
         "integrity": "sha512-zGelwFR5oRo+b69k8Lrzun86DyUHzfKN6cnjbR9l7Z7NIRznOE/2ZvPa1IUKqAL2PzAXOdwkfVqNvO1H2RlpAw==",
         "cpu": [
           "riscv64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-riscv64-musl": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-riscv64-musl/-/binding-linux-riscv64-musl-11.24.2.tgz",
         "integrity": "sha512-qxZ1SWCXJY0eyhAlP6Lmo9F2Nrtx7EkYj9oCgL8apDPCwXwCEDA2U697bbT81JIc2IrVjxO4KX6WU2N+oN9Z4w==",
         "cpu": [
           "riscv64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-s390x-gnu": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-s390x-gnu/-/binding-linux-s390x-gnu-11.24.2.tgz",
         "integrity": "sha512-sGCecF3cx2DFlH4t/z7ApnOnXqN48p5p5mlHDEnHTAukQa2P+qMVE4CwyWE9W+q/m3QJ7kKfGrIjax31f44oFQ==",
         "cpu": [
           "s390x"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-x64-gnu": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-x64-gnu/-/binding-linux-x64-gnu-11.24.2.tgz",
         "integrity": "sha512-k/VlMMcSzMlahb3/fENM4rTlsJ0s3fFROA0KXPBmKggqmTSaE383sl8F3KCOXPLmVsYfW6hCitMhXCEtNeZxxg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-linux-x64-musl": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-linux-x64-musl/-/binding-linux-x64-musl-11.24.2.tgz",
         "integrity": "sha512-8hbnZyNi97b/8wapYaIF9+t9GmZKBW2vunaOc3h9HGJptH7b7XpvZqOTBSm/MpTjr7H497BlgOaSfLUdhmy2bw==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ]
       },
       "node_modules/@oxc-resolver/binding-openharmony-arm64": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-openharmony-arm64/-/binding-openharmony-arm64-11.24.2.tgz",
         "integrity": "sha512-MvyGik3a6pVgZ0t/kWlbmFxFLmXQJwgLsY2eYFHLpy0wGwRbfzeIGgDwQ3kXqE30z+kSXennRkCrT7TUvkptNg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "openharmony"
         ]
       },
       "node_modules/@oxc-resolver/binding-wasm32-wasi": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-wasm32-wasi/-/binding-wasm32-wasi-11.24.2.tgz",
         "integrity": "sha512-vHcssMPwO08RTvj/c0iOBz90attxyG3wQJ0dTcyEQK43LRpcdLWZlV5feBhv6Isn6ahbQIzHbCgfa81+RiML0Q==",
         "cpu": [
           "wasm32"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "@emnapi/core": "1.11.2",
           "@emnapi/runtime": "1.11.2",
           "@napi-rs/wasm-runtime": "^1.1.6"
         },
         "engines": {
           "node": ">=14.0.0"
         }
       },
       "node_modules/@oxc-resolver/binding-wasm32-wasi/node_modules/@emnapi/runtime": {
         "version": "1.11.2",
         "resolved": "https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.2.tgz",
         "integrity": "sha512-kyOl3X0DuTiT1h2ft8r2fYO8JYtU9a9Xis/zBSiGArNaagCOWx90N1k2wxp18czFDH+OgcWGb5ZP/XMt3dcyPA==",
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "tslib": "^2.4.0"
         }
       },
       "node_modules/@oxc-resolver/binding-win32-arm64-msvc": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-win32-arm64-msvc/-/binding-win32-arm64-msvc-11.24.2.tgz",
         "integrity": "sha512-uokJqro2iBqkFvJdKQLP7d8/BUmFwESQFVmIJUQKj1Xn1a/LysJoe1vmeECLF5b3jsV8CAL5sEMJXX6SdK9Nhg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ]
       },
       "node_modules/@oxc-resolver/binding-win32-x64-msvc": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/@oxc-resolver/binding-win32-x64-msvc/-/binding-win32-x64-msvc-11.24.2.tgz",
         "integrity": "sha512-UqGPmo56KDfLlfXFAFIrNflHT8tFxWGEivWg3Zeyp4Uy2NlKN1FGPr6/BxcLGG3+kZ6Wp14g5Uj+n71boqZfiw==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ]
       },
       "node_modules/@parcel/watcher": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher/-/watcher-2.6.0.tgz",
         "integrity": "sha512-7FNeNl8NCE7aINx7WXiKQrPYZWC/hvrTsmk6zmxbI7LTXE7hVek/n8AfVgpe2y82zl3w0HvCHN0bVKMBoJcC0w==",
         "hasInstallScript": true,
         "license": "MIT",
         "dependencies": {
           "detect-libc": "^2.0.3",
           "is-glob": "^4.0.3",
           "node-addon-api": "^7.0.0",
           "picomatch": "^4.0.4"
         },
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         },
         "optionalDependencies": {
           "@parcel/watcher-android-arm64": "2.6.0",
           "@parcel/watcher-darwin-arm64": "2.6.0",
           "@parcel/watcher-darwin-x64": "2.6.0",
           "@parcel/watcher-freebsd-x64": "2.6.0",
           "@parcel/watcher-linux-arm-glibc": "2.6.0",
           "@parcel/watcher-linux-arm-musl": "2.6.0",
           "@parcel/watcher-linux-arm64-glibc": "2.6.0",
           "@parcel/watcher-linux-arm64-musl": "2.6.0",
           "@parcel/watcher-linux-x64-glibc": "2.6.0",
           "@parcel/watcher-linux-x64-musl": "2.6.0",
           "@parcel/watcher-win32-arm64": "2.6.0",
           "@parcel/watcher-win32-x64": "2.6.0"
         }
       },
       "node_modules/@parcel/watcher-android-arm64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-android-arm64/-/watcher-android-arm64-2.6.0.tgz",
         "integrity": "sha512-trgpLSCKRC/huFjXX/Smh+0sWe4+YtKfktIToiMl59ghz7z+qkH6kMvNnUbLyRs9N11t8l4svSCs1+5B3rOAhA==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-darwin-arm64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-darwin-arm64/-/watcher-darwin-arm64-2.6.0.tgz",
         "integrity": "sha512-Y3QV0gl7Q1zbfueunkWIERICbEojQFCgpyG7YqOGNFLsckXyI1xu9mAIUpKY9QBYzBtSkN8dBPwd3yiAO9ovMw==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-darwin-x64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-darwin-x64/-/watcher-darwin-x64-2.6.0.tgz",
         "integrity": "sha512-Ohv6OpzhUfKYD7Beb8kDvG0jbIxORCYY1JRdZnaBtnjjkJxgD7ZVL0nw2sCYd0yTMKTvz3nnTnOF3cDifK+kvw==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-freebsd-x64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-freebsd-x64/-/watcher-freebsd-x64-2.6.0.tgz",
         "integrity": "sha512-5HmXvDgs8VK+74jF9y9/2FE3/OnlcKmc56tjmSrEuZjpSZOGL+fvAu+HKJBdPs9uwoP2hE6TlSUpXZ/C5jUFmQ==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "freebsd"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm-glibc": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm-glibc/-/watcher-linux-arm-glibc-2.6.0.tgz",
         "integrity": "sha512-Ps/hui3A+vMbjdqlqAowK2ZL8+BO8dBjxeWXj6npTBs3jx4wWmbPpaLuqwrQrSqIVMCnpWo238bJ1U37GhQOYg==",
         "cpu": [
           "arm"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm-musl": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm-musl/-/watcher-linux-arm-musl-2.6.0.tgz",
         "integrity": "sha512-9c6AUHgHoG+IY88MRIHupztQiQnrbqHYQjkM2btA+Bf/wQnQMuiD0Wfk1EVv3TlNT3x41uU71rn6E4xh/+zvkw==",
         "cpu": [
           "arm"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm64-glibc": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm64-glibc/-/watcher-linux-arm64-glibc-2.6.0.tgz",
         "integrity": "sha512-yHRqS2owEXe6Hic9z6Mh1ECsCd+ODVOGvZDyciqRd21+v+o+DnXMOrw50DSpIG2sb8GPEaPPmfeCAWKPJdq46g==",
         "cpu": [
           "arm64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-arm64-musl": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-arm64-musl/-/watcher-linux-arm64-musl-2.6.0.tgz",
         "integrity": "sha512-WhB2e/V7rqdHHWZusBSPuy5Ei8S6lSz6FE5TKKQz5h3a0O+C+mhY7vxU9b/stqvMb8beLnPY82ZrFTLKs+SrKA==",
         "cpu": [
           "arm64"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-x64-glibc": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-x64-glibc/-/watcher-linux-x64-glibc-2.6.0.tgz",
         "integrity": "sha512-ulGE6x6Oz6iAwg75T8YQSoguBWasniIbX+QWpaYPcCnDOpdWX3k+4xbEYPZVLxOuoJI+svJJPD3sEj8G7lrQ3A==",
         "cpu": [
           "x64"
         ],
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-linux-x64-musl": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-linux-x64-musl/-/watcher-linux-x64-musl-2.6.0.tgz",
         "integrity": "sha512-tkBYKt7YQrjIJWYDnto2YgO8MRkjlMTSNoRHzsXinBqbLdeOM3L32wPZJvIZxqaLMfSlS/4sUjH/6STVP/XDLw==",
         "cpu": [
           "x64"
         ],
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-win32-arm64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-win32-arm64/-/watcher-win32-arm64-2.6.0.tgz",
         "integrity": "sha512-gIZAP23jaHjGWasY/TY6yL7NHFClf0Ga7FN+iINvk+KN94rhm94lYZhFsbYFNcA04/onvGD9kKmiJLJB2HbNwQ==",
         "cpu": [
           "arm64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher-win32-x64": {
         "version": "2.6.0",
         "resolved": "https://registry.npmjs.org/@parcel/watcher-win32-x64/-/watcher-win32-x64-2.6.0.tgz",
         "integrity": "sha512-cA+/pXV2YkfxlIcXOQ5fSWqAzzPyD78/x5qbK/I0vUkrlYHA8TIz+MXjAbGouguKVSI4bOmkTSJ1/poVSsgt+A==",
         "cpu": [
           "x64"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">= 10.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/@parcel/watcher/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "license": "MIT",
   ```

   e) replace the lines
   ```text
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-toolbar": {
         "version": "1.2.1",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-toolbar/-/react-toolbar-1.2.1.tgz",
         "integrity": "sha512-Cm8m7JTEeUdbfA6T9xgyu8HfOpyvSx8pB/wj0DlEuWaJe9FilIs4Az9wci/lU9RbthV/UkltszMw5WnnD+m/Ug==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/primitive": "1.2.0",
           "@radix-ui/react-context": "1.3.0",
           "@radix-ui/react-direction": "1.2.0",
           "@radix-ui/react-primitive": "2.2.0",
           "@radix-ui/react-roving-focus": "1.2.1",
           "@radix-ui/react-separator": "1.2.0",
           "@radix-ui/react-toggle-group": "1.2.1"
         },
         "peerDependencies": {
           "@types/react": "*",
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-tooltip": {
         "version": "1.4.1",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-tooltip/-/react-tooltip-1.4.1.tgz",
         "integrity": "sha512-NxLFGSFtZ78zVfcoOhTwR1xwqo5qx1Jh8Pw6FMZ9McCaqfRzz7/gIRahs2Oy5XlPgQ+8QkUcKbN5B0U44J/kCg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/primitive": "1.2.0",
           "@radix-ui/react-compose-refs": "1.1.5",
           "@radix-ui/react-context": "1.3.0",
           "@radix-ui/react-dismissable-layer": "1.2.1",
           "@radix-ui/react-focus-scope": "1.3.1",
           "@radix-ui/react-id": "1.1.4",
           "@radix-ui/react-popper": "1.4.0",
           "@radix-ui/react-portal": "1.2.0",
           "@radix-ui/react-presence": "1.1.11",
           "@radix-ui/react-primitive": "2.2.0",
           "@radix-ui/react-slot": "1.5.0",
           "@radix-ui/react-use-controllable-state": "1.3.0",
           "@radix-ui/react-use-layout-effect": "1.1.4",
           "@radix-ui/react-visually-hidden": "1.2.13"
         },
         "peerDependencies": {
           "@types/react": "*",
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-callback-ref": {
         "version": "1.1.5",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-callback-ref/-/react-use-callback-ref-1.1.5.tgz",
         "integrity": "sha512-Y5GBf4NKeADoXI1geiMlMuMoURT3k9MizzzKhGb/m55H94aGigZ01PIpkvsO6lML13BA6XYAXSJ6gza7vTn5nw==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-controllable-state": {
         "version": "1.3.0",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-controllable-state/-/react-use-controllable-state-1.3.0.tgz",
         "integrity": "sha512-TAcBI7bw2ljYCbv4+zuTSd6zICu8pRt6SDN2vJ/Z06K2MXh6I9WYFe/A9ovlFDtR5HVHGm5iDxDoABm/++dbKg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/primitive": "1.2.0",
           "@radix-ui/react-use-effect-event": "0.0.5",
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-effect-event": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-effect-event/-/react-use-effect-event-0.0.5.tgz",
         "integrity": "sha512-7cshFL8HGS/7HEiHH+9kL9HBwp2sa9yX18Knwek6KYWmXwM7pegMgta2AXMQKI+rq3JnfSj9x8wYqFMTdG1Jgg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-escape-keydown": {
         "version": "1.1.6",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-escape-keydown/-/react-use-escape-keydown-1.1.6.tgz",
         "integrity": "sha512-9cRullnQRv+kqnRmFlmh0WC3kAPuGmHiQ9VwsXdrYk//sBhgCKEttcpPEPgIQbyx6TGUmooVEHYTyohwz/lSJg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-callback-ref": "1.1.5"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-is-hydrated": {
         "version": "0.1.3",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-is-hydrated/-/react-use-is-hydrated-0.1.3.tgz",
         "integrity": "sha512-umO/aJ+82CpOnhDZUTbILCQf7kU/g0iv+oGs/Q8jw7IkhWBzaEP4sA268PhFAJTFetbwp3ICc6ktpI4TqtxcIw==",
         "license": "MIT",
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-layout-effect": {
         "version": "1.1.4",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-layout-effect/-/react-use-layout-effect-1.1.4.tgz",
         "integrity": "sha512-K20DkRkUwDnxEYMBPcg3Y6voLkEy5p5QQmszZgLngKKiC7dzBR/aEuK3w1qlx2JWDUNH6FluahYdgR3BP+QbYw==",
         "license": "MIT",
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-previous": {
         "version": "1.1.4",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-previous/-/react-use-previous-1.1.4.tgz",
         "integrity": "sha512-XoSLhbRbqxFtgJoi2fNHA3C6pDlY34x508vUpUGoFZfvePfHXHbE1lC4FYFMnJWgiCRroSTw6fOsXQoVS9RwZg==",
         "license": "MIT",
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-rect": {
         "version": "1.1.4",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-rect/-/react-use-rect-1.1.4.tgz",
         "integrity": "sha512-cSOCh6JlkmfjLyNcLiu2nB4v+nm+dkZ+Q5KHWk/soo4U7ZLiEQFKHK9/YmtBHjfCEaU43IBKQOc4/uJmCaiCTQ==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/rect": "1.1.3"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-size": {
         "version": "1.1.5",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-size/-/react-use-size-1.1.5.tgz",
         "integrity": "sha512-V1McDQkMGzgivwqdu7u96APs7oi0Jvj9LTzgq3WWrDZqxWdAqU9yZnZQqk5OizGFR8badUQwZsrlao7MOlWYOA==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-visually-hidden": {
         "version": "1.2.13",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-visually-hidden/-/react-visually-hidden-1.2.13.tgz",
         "integrity": "sha512-feijiN1oPk4rck4u9Dm9tsU4mT6Wp9oeEEhaz1WUEs1VuqLf8xzsFG+Qk+uWq6TnMH9O+WRECRg0NftyP9E4Fw==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-primitive": "2.2.0"
         },
         "peerDependencies": {
           "@types/react": "*",
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/rect": {
         "version": "1.1.3",
         "resolved": "https://registry.npmjs.org/@radix-ui/rect/-/rect-1.1.3.tgz",
         "integrity": "sha512-JtyZR+mqgBibTo8xea3B6ZRmzZiM/YeVBtUkas6zMuXjAlfIFIW2FgqeM9eLyvEaYX66vr6DJMK+4U6LV0KhNw==",
   ```
   with
   ```text
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-toolbar": {
         "version": "1.2.1",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-toolbar/-/react-toolbar-1.2.1.tgz",
         "integrity": "sha512-Cm8m7JTEeUdbfA6T9xgyu8HfOpyvSx8pB/wj0DlEuWaJe9FilIs4Az9wci/lU9RbthV/UkltszMw5WnnD+m/Ug==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/primitive": "1.2.0",
           "@radix-ui/react-context": "1.3.0",
           "@radix-ui/react-direction": "1.2.0",
           "@radix-ui/react-primitive": "2.2.0",
           "@radix-ui/react-roving-focus": "1.2.1",
           "@radix-ui/react-separator": "1.2.0",
           "@radix-ui/react-toggle-group": "1.2.1"
         },
         "peerDependencies": {
           "@types/react": "*",
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-tooltip": {
         "version": "1.4.1",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-tooltip/-/react-tooltip-1.4.1.tgz",
         "integrity": "sha512-NxLFGSFtZ78zVfcoOhTwR1xwqo5qx1Jh8Pw6FMZ9McCaqfRzz7/gIRahs2Oy5XlPgQ+8QkUcKbN5B0U44J/kCg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/primitive": "1.2.0",
           "@radix-ui/react-compose-refs": "1.1.5",
           "@radix-ui/react-context": "1.3.0",
           "@radix-ui/react-dismissable-layer": "1.2.1",
           "@radix-ui/react-focus-scope": "1.3.1",
           "@radix-ui/react-id": "1.1.4",
           "@radix-ui/react-popper": "1.4.0",
           "@radix-ui/react-portal": "1.2.0",
           "@radix-ui/react-presence": "1.1.11",
           "@radix-ui/react-primitive": "2.2.0",
           "@radix-ui/react-slot": "1.5.0",
           "@radix-ui/react-use-controllable-state": "1.3.0",
           "@radix-ui/react-use-layout-effect": "1.1.4",
           "@radix-ui/react-visually-hidden": "1.2.13"
         },
         "peerDependencies": {
           "@types/react": "*",
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-callback-ref": {
         "version": "1.1.5",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-callback-ref/-/react-use-callback-ref-1.1.5.tgz",
         "integrity": "sha512-Y5GBf4NKeADoXI1geiMlMuMoURT3k9MizzzKhGb/m55H94aGigZ01PIpkvsO6lML13BA6XYAXSJ6gza7vTn5nw==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-controllable-state": {
         "version": "1.3.0",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-controllable-state/-/react-use-controllable-state-1.3.0.tgz",
         "integrity": "sha512-TAcBI7bw2ljYCbv4+zuTSd6zICu8pRt6SDN2vJ/Z06K2MXh6I9WYFe/A9ovlFDtR5HVHGm5iDxDoABm/++dbKg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/primitive": "1.2.0",
           "@radix-ui/react-use-effect-event": "0.0.5",
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-effect-event": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-effect-event/-/react-use-effect-event-0.0.5.tgz",
         "integrity": "sha512-7cshFL8HGS/7HEiHH+9kL9HBwp2sa9yX18Knwek6KYWmXwM7pegMgta2AXMQKI+rq3JnfSj9x8wYqFMTdG1Jgg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-escape-keydown": {
         "version": "1.1.6",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-escape-keydown/-/react-use-escape-keydown-1.1.6.tgz",
         "integrity": "sha512-9cRullnQRv+kqnRmFlmh0WC3kAPuGmHiQ9VwsXdrYk//sBhgCKEttcpPEPgIQbyx6TGUmooVEHYTyohwz/lSJg==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-callback-ref": "1.1.5"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-is-hydrated": {
         "version": "0.1.3",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-is-hydrated/-/react-use-is-hydrated-0.1.3.tgz",
         "integrity": "sha512-umO/aJ+82CpOnhDZUTbILCQf7kU/g0iv+oGs/Q8jw7IkhWBzaEP4sA268PhFAJTFetbwp3ICc6ktpI4TqtxcIw==",
         "license": "MIT",
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-layout-effect": {
         "version": "1.1.4",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-layout-effect/-/react-use-layout-effect-1.1.4.tgz",
         "integrity": "sha512-K20DkRkUwDnxEYMBPcg3Y6voLkEy5p5QQmszZgLngKKiC7dzBR/aEuK3w1qlx2JWDUNH6FluahYdgR3BP+QbYw==",
         "license": "MIT",
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-previous": {
         "version": "1.1.4",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-previous/-/react-use-previous-1.1.4.tgz",
         "integrity": "sha512-XoSLhbRbqxFtgJoi2fNHA3C6pDlY34x508vUpUGoFZfvePfHXHbE1lC4FYFMnJWgiCRroSTw6fOsXQoVS9RwZg==",
         "license": "MIT",
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-rect": {
         "version": "1.1.4",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-rect/-/react-use-rect-1.1.4.tgz",
         "integrity": "sha512-cSOCh6JlkmfjLyNcLiu2nB4v+nm+dkZ+Q5KHWk/soo4U7ZLiEQFKHK9/YmtBHjfCEaU43IBKQOc4/uJmCaiCTQ==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/rect": "1.1.3"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-use-size": {
         "version": "1.1.5",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-use-size/-/react-use-size-1.1.5.tgz",
         "integrity": "sha512-V1McDQkMGzgivwqdu7u96APs7oi0Jvj9LTzgq3WWrDZqxWdAqU9yZnZQqk5OizGFR8badUQwZsrlao7MOlWYOA==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-use-layout-effect": "1.1.4"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/react-visually-hidden": {
         "version": "1.2.13",
         "resolved": "https://registry.npmjs.org/@radix-ui/react-visually-hidden/-/react-visually-hidden-1.2.13.tgz",
         "integrity": "sha512-feijiN1oPk4rck4u9Dm9tsU4mT6Wp9oeEEhaz1WUEs1VuqLf8xzsFG+Qk+uWq6TnMH9O+WRECRg0NftyP9E4Fw==",
         "license": "MIT",
         "dependencies": {
           "@radix-ui/react-primitive": "2.2.0"
         },
         "peerDependencies": {
           "@types/react": "*",
           "@types/react-dom": "*",
           "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
           "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           },
           "@types/react-dom": {
             "optional": true
           }
         }
       },
       "node_modules/@radix-ui/rect": {
         "version": "1.1.3",
         "resolved": "https://registry.npmjs.org/@radix-ui/rect/-/rect-1.1.3.tgz",
         "integrity": "sha512-JtyZR+mqgBibTo8xea3B6ZRmzZiM/YeVBtUkas6zMuXjAlfIFIW2FgqeM9eLyvEaYX66vr6DJMK+4U6LV0KhNw==",
         "license": "MIT"
       },
       "node_modules/@rolldown/binding-android-arm-eabi": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-android-arm-eabi/-/binding-android-arm-eabi-1.3.4.tgz",
         "integrity": "sha512-xCW8CkL/ualx/SbYqeG9iK87lJCZGDQ0soE+kaORJ0Bd+pHALyE4qK7BStmEAyYWLEzZ3/biSIpA6/7GDFvzIg==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-android-arm64": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-android-arm64/-/binding-android-arm64-1.3.4.tgz",
         "integrity": "sha512-5lifIO+b/prcM9sx/bkPN4w6UEToEfQ3gjhx0+0neuL+dkYskI792CfAq03T51jc8JFcaYXs2hi3l8RjiH/VWQ==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-darwin-arm64": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-darwin-arm64/-/binding-darwin-arm64-1.3.4.tgz",
         "integrity": "sha512-RCgxTI4AJQxhVF//BI3ImQOsXTHrF4Eg+f99jBy8WoETA2kSEGFxpnrVmW0leQq/2aBR4R5AC6csmy3rc66e3Q==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-darwin-x64": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-darwin-x64/-/binding-darwin-x64-1.3.4.tgz",
         "integrity": "sha512-zNPJVVPUaDEj+L0lImoK3rFv2b+Z5gNijI6DWu/fcD3/1TfmRXKb9ZyxbSN+2AhlctqjbNzUvCsMa+EBhnEM4Q==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-freebsd-x64": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-freebsd-x64/-/binding-freebsd-x64-1.3.4.tgz",
         "integrity": "sha512-upP6g7ZIRy5by1RDQ/EphHIdJ5xK0eUD7sUgfZFWJ49s4XdbYsIvIlAPtrFpayR70Hhf9J22lb4Pm8/9FhrZmg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "freebsd"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-arm-gnueabihf": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm-gnueabihf/-/binding-linux-arm-gnueabihf-1.3.4.tgz",
         "integrity": "sha512-SAX5C5+poMLCxu8dkPF6h5yst40rkzs+9Y3cbPn2OFSydmHjAEprrGi64zGgnYyPIVZfdGUFqJ2fJbfbnHI+mA==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-arm64-gnu": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm64-gnu/-/binding-linux-arm64-gnu-1.3.4.tgz",
         "integrity": "sha512-nwHqdlRZS6GWBef3dG5/pMY6RNTBBUjj7s0Da+m6xsFpe7jx6IC46SLZcCu8f46JOfCovZmwnrz51EzGE+7Fyw==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-arm64-musl": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm64-musl/-/binding-linux-arm64-musl-1.3.4.tgz",
         "integrity": "sha512-Gr78X2ur/AgLCkmZgHffk/FerIX8S5zb/eII4bCcvJo0ANzeXhTShahdNbpnY6bpiszIAgIfiuKS9ziziWsamw==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-ppc64-gnu": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-ppc64-gnu/-/binding-linux-ppc64-gnu-1.3.4.tgz",
         "integrity": "sha512-o9Wcn8nWrsQasaBRYM4d//FwhlBsTJYWkPVlhlt6FwzpwEoovY4IopRZjk5Fq3+ntRuSDORJjF/nA8sFeF2q6w==",
         "cpu": [
           "ppc64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-s390x-gnu": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-s390x-gnu/-/binding-linux-s390x-gnu-1.3.4.tgz",
         "integrity": "sha512-UDWu4jkVcx2kiBKm3Ec//4lVCbeTWj8gmJ9SyLWCdLWtTlyq7fQVeVV/14nXvRtSLErvJ2+yA/Ux5taS31Y17Q==",
         "cpu": [
           "s390x"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-x64-gnu": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-x64-gnu/-/binding-linux-x64-gnu-1.3.4.tgz",
         "integrity": "sha512-W9mGtTa0w4fWh8RLMNPyaEhhcuqUfO07Q4I1bBc4PDMNg7gQSw0yPQNQ3D0qwbkXwxbyL4YrIzc8n6k1vuFExQ==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-linux-x64-musl": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-x64-musl/-/binding-linux-x64-musl-1.3.4.tgz",
         "integrity": "sha512-8B+ofyQZ7/aCmkqnyMonPr5zKLqMVNczhRGFNtdIuItiwNn8iQWJawMq2E58r7bxD1XEbtRRsULY/eCWwZQ01Q==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MIT",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-openharmony-arm64": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-openharmony-arm64/-/binding-openharmony-arm64-1.3.4.tgz",
         "integrity": "sha512-TlD0FSZaC7o2B4NCe9V5N11ugTnhzTM9ksj4sgRLvrKosDzjEkvlsTX3ehkw4ZlPv8AADimZZTvJGEa16pfXug==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "openharmony"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-wasm32-wasi": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-wasm32-wasi/-/binding-wasm32-wasi-1.3.4.tgz",
         "integrity": "sha512-jwO8P3o53ygo7b5061B7BeaJ1BGv3BKZ6jroFdw/01qWry7Z+qNBlDvulzbTle5s/A0Fc1FRgsTxrke9DvsSbA==",
         "cpu": [
           "wasm32"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "@oxc-project/types": "0.160.0"
         },
         "engines": {
           "node": "^20.19.0 || ^22.13.0 || >=23.5.0"
         }
       },
       "node_modules/@rolldown/binding-wasm32-wasi/node_modules/@oxc-project/types": {
         "version": "0.160.0",
         "resolved": "https://registry.npmjs.org/@oxc-project/types/-/types-0.160.0.tgz",
         "integrity": "sha512-gw4k9syEmnckbOgw2A2FU1TBDdX9hfwV9jEn/uio65pguPzwWiXQS3OIJDMEhv9m06tj9XiEe6RoD0YA+LgreA==",
         "dev": true,
         "license": "MIT",
         "optional": true,
         "funding": {
           "url": "https://github.com/sponsors/oxc-project"
         }
       },
       "node_modules/@rolldown/binding-win32-arm64-msvc": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-win32-arm64-msvc/-/binding-win32-arm64-msvc-1.3.4.tgz",
         "integrity": "sha512-8adGMrNtrdzi2WD1ozhYapER59gD8Q/DV6SCKJlyG2HqULPdeQUBvMa33lTsiEYwIqTZUaIU2MmvPp5f1wbtXA==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/binding-win32-x64-msvc": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/@rolldown/binding-win32-x64-msvc/-/binding-win32-x64-msvc-1.3.4.tgz",
         "integrity": "sha512-rIMjtESdXJCIoOiUTroQ1Y1rjVDZkuUVRUxs3APX2vNv175D7TDWvzdELiIhzGq9cUNUFat+co+PTmPHPqSREg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/@rolldown/pluginutils": {
         "version": "1.1.1",
         "resolved": "https://registry.npmjs.org/@rolldown/pluginutils/-/pluginutils-1.1.1.tgz",
         "integrity": "sha512-glFIJDvLNDtJhT9qrMFWLPbvS+skxgt4L0K8Ei2YtnhPysAJnsI7nyxSJxKj4ADeKX0OLjC4ntRkwpLOoS3rwA==",
         "dev": true,
   ```

   f) replace the lines
   ```text
           "@nodelib/fs.stat": "^2.0.2",
           "@nodelib/fs.walk": "^1.2.3",
           "glob-parent": "^5.1.2",
           "merge2": "^1.3.0",
           "micromatch": "^4.0.8"
         },
         "engines": {
           "node": ">=8.6.0"
         }
       },
       "node_modules/@shadcn/registry/node_modules/glob-parent": {
         "version": "5.1.2",
         "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-5.1.2.tgz",
         "integrity": "sha512-AOIgSQCepiJYwP3ARnGx+5VnTu2HBYdzbGP45eLw1vr3zB3vZLeyed1sC9hnbcOc9/SrMyM5RPQrkGz4aS9Zow==",
         "license": "ISC",
         "dependencies": {
           "is-glob": "^4.0.1"
         },
         "engines": {
           "node": ">= 6"
         }
       },
       "node_modules/@shadcn/registry/node_modules/tsconfig-paths": {
         "version": "4.2.0",
         "resolved": "https://registry.npmjs.org/tsconfig-paths/-/tsconfig-paths-4.2.0.tgz",
         "integrity": "sha512-NoZ4roiN7LnbKn9QqE1amc9DJfzvZXxF4xDavcOWt1BPkdx+m+0gJuPM+S0vCe7zTJMYUP0R8pO2XMr+Y8oLIg==",
         "license": "MIT",
         "dependencies": {
           "json5": "^2.2.2",
           "minimist": "^1.2.6",
           "strip-bom": "^3.0.0"
         },
         "engines": {
           "node": ">=6"
         }
       },
       "node_modules/@sindresorhus/merge-streams": {
         "version": "4.0.0",
         "resolved": "https://registry.npmjs.org/@sindresorhus/merge-streams/-/merge-streams-4.0.0.tgz",
         "integrity": "sha512-tlqY9xq5ukxTUZBmoOp+m61cqwQD5pHJtFY3Mn8CA8ps6yghLH/Hw8UPdqg4OLmFW3IFlcXnQNmo/dh8HzXYIQ==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
   ```
   with
   ```text
           "@nodelib/fs.stat": "^2.0.2",
           "@nodelib/fs.walk": "^1.2.3",
           "glob-parent": "^5.1.2",
           "merge2": "^1.3.0",
           "micromatch": "^4.0.8"
         },
         "engines": {
           "node": ">=8.6.0"
         }
       },
       "node_modules/@shadcn/registry/node_modules/glob-parent": {
         "version": "5.1.2",
         "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-5.1.2.tgz",
         "integrity": "sha512-AOIgSQCepiJYwP3ARnGx+5VnTu2HBYdzbGP45eLw1vr3zB3vZLeyed1sC9hnbcOc9/SrMyM5RPQrkGz4aS9Zow==",
         "license": "ISC",
         "dependencies": {
           "is-glob": "^4.0.1"
         },
         "engines": {
           "node": ">= 6"
         }
       },
       "node_modules/@shadcn/registry/node_modules/tsconfig-paths": {
         "version": "4.2.0",
         "resolved": "https://registry.npmjs.org/tsconfig-paths/-/tsconfig-paths-4.2.0.tgz",
         "integrity": "sha512-NoZ4roiN7LnbKn9QqE1amc9DJfzvZXxF4xDavcOWt1BPkdx+m+0gJuPM+S0vCe7zTJMYUP0R8pO2XMr+Y8oLIg==",
         "license": "MIT",
         "dependencies": {
           "json5": "^2.2.2",
           "minimist": "^1.2.6",
           "strip-bom": "^3.0.0"
         },
         "engines": {
           "node": ">=6"
         }
       },
       "node_modules/@sindresorhus/merge-streams": {
         "version": "4.0.0",
         "resolved": "https://registry.npmjs.org/@sindresorhus/merge-streams/-/merge-streams-4.0.0.tgz",
         "integrity": "sha512-tlqY9xq5ukxTUZBmoOp+m61cqwQD5pHJtFY3Mn8CA8ps6yghLH/Hw8UPdqg4OLmFW3IFlcXnQNmo/dh8HzXYIQ==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/@standard-schema/spec": {
         "version": "1.1.0",
         "resolved": "https://registry.npmjs.org/@standard-schema/spec/-/spec-1.1.0.tgz",
         "integrity": "sha512-l2aFy5jALhniG5HgqrD6jXLi/rUWrKvqN/qJx6yoJsgKhblVd+iqqU4RCXavm/jPityDo5TCvKMnpjKnOriy0w==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/@supabase/auth-js": {
         "version": "2.119.0",
         "resolved": "https://registry.npmjs.org/@supabase/auth-js/-/auth-js-2.119.0.tgz",
         "integrity": "sha512-WI7KqJRxqZjm77PlRO/VfKretL4SG8g8stWfBmpyx9To+fFapZlSbXA8QkduoMvr72rRpIF24ZLrjktBrp+ZFA==",
         "license": "MIT",
         "dependencies": {
           "tslib": "2.8.1"
         },
         "engines": {
           "node": ">=22.0.0"
         }
       },
       "node_modules/@supabase/auth-js/node_modules/tslib": {
         "version": "2.8.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.8.1.tgz",
         "integrity": "sha512-oJFu94HQb+KVduSUQL7wnpmqnfmLsOA/nAh6b6EH0wCEoK0/mPeXU6c3wKDV83MkOuHPRHtSXKKU99IBazS/2w==",
         "license": "0BSD"
       },
       "node_modules/@supabase/functions-js": {
         "version": "2.119.0",
         "resolved": "https://registry.npmjs.org/@supabase/functions-js/-/functions-js-2.119.0.tgz",
         "integrity": "sha512-0aOdF/Y4lA+62K02nwZClfAthXmFEml0od42q3yy/9t3bBitomAOYEatTFSnxT/5UeeIDNn2DOnXTdAP0sqGNQ==",
         "license": "MIT",
         "dependencies": {
           "tslib": "2.8.1"
         },
         "engines": {
           "node": ">=22.0.0"
         }
       },
       "node_modules/@supabase/functions-js/node_modules/tslib": {
         "version": "2.8.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.8.1.tgz",
         "integrity": "sha512-oJFu94HQb+KVduSUQL7wnpmqnfmLsOA/nAh6b6EH0wCEoK0/mPeXU6c3wKDV83MkOuHPRHtSXKKU99IBazS/2w==",
         "license": "0BSD"
       },
       "node_modules/@supabase/phoenix": {
         "version": "0.4.5",
         "resolved": "https://registry.npmjs.org/@supabase/phoenix/-/phoenix-0.4.5.tgz",
         "integrity": "sha512-aAn9H9ovVyeApKy11OWOrrOGq8DV68yWeH4ud2lN9fzn4aO8Zb5GLL9m1pUg9nLqIcT+ZDfAcsZe0E/nqdv2lw==",
         "license": "MIT"
       },
       "node_modules/@supabase/postgrest-js": {
         "version": "2.119.0",
         "resolved": "https://registry.npmjs.org/@supabase/postgrest-js/-/postgrest-js-2.119.0.tgz",
         "integrity": "sha512-qBmcjEFO7Ptyf5qvOXYJa1s4bfA4zsMIFf2i+h2zd6RRTDLwquX8z1mnS9djNOJjbiO1OGFh5Y2Lc2k2pA8TMw==",
         "license": "MIT",
         "dependencies": {
           "tslib": "2.8.1"
         },
         "engines": {
           "node": ">=22.0.0"
         }
       },
       "node_modules/@supabase/postgrest-js/node_modules/tslib": {
         "version": "2.8.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.8.1.tgz",
         "integrity": "sha512-oJFu94HQb+KVduSUQL7wnpmqnfmLsOA/nAh6b6EH0wCEoK0/mPeXU6c3wKDV83MkOuHPRHtSXKKU99IBazS/2w==",
         "license": "0BSD"
       },
       "node_modules/@supabase/realtime-js": {
         "version": "2.119.0",
         "resolved": "https://registry.npmjs.org/@supabase/realtime-js/-/realtime-js-2.119.0.tgz",
         "integrity": "sha512-fPzxt+SAYweqsZUCSZma2dvN+HT6lVjwWj8BbkVwapW6wNf1odUi+ATYN7svX4Zm9vt0kz0l0VzINAUAA38FEg==",
         "license": "MIT",
         "dependencies": {
           "@supabase/phoenix": "0.4.5",
           "tslib": "2.8.1"
         },
         "engines": {
           "node": ">=22.0.0"
         }
       },
       "node_modules/@supabase/realtime-js/node_modules/tslib": {
         "version": "2.8.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.8.1.tgz",
         "integrity": "sha512-oJFu94HQb+KVduSUQL7wnpmqnfmLsOA/nAh6b6EH0wCEoK0/mPeXU6c3wKDV83MkOuHPRHtSXKKU99IBazS/2w==",
         "license": "0BSD"
       },
       "node_modules/@supabase/ssr": {
         "version": "0.12.7",
         "resolved": "https://registry.npmjs.org/@supabase/ssr/-/ssr-0.12.7.tgz",
         "integrity": "sha512-wiBtEie1KkRJi9RrZWY3R2imRhX1JY7qMyUCH2z9AUk15gQebNEplM+urbCKamdxaTJLXUU6LlpkJsaxhojCEg==",
         "license": "MIT",
         "dependencies": {
           "cookie": "^1.0.2"
         },
         "peerDependencies": {
           "@supabase/supabase-js": "^2.114.0"
         }
       },
       "node_modules/@supabase/storage-js": {
         "version": "2.119.0",
         "resolved": "https://registry.npmjs.org/@supabase/storage-js/-/storage-js-2.119.0.tgz",
         "integrity": "sha512-htx1dSCnSJVPlx2BNSgLSUDvLMxuGbYa6pUPl5xoCs4as4cIhBVwuxj78zbggCyPHxLnEXjsV/qvlDsVjpodKw==",
         "license": "MIT",
         "dependencies": {
           "iceberg-js": "^0.8.1",
           "tslib": "2.8.1"
         },
         "engines": {
           "node": ">=22.0.0"
         }
       },
       "node_modules/@supabase/storage-js/node_modules/tslib": {
         "version": "2.8.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.8.1.tgz",
         "integrity": "sha512-oJFu94HQb+KVduSUQL7wnpmqnfmLsOA/nAh6b6EH0wCEoK0/mPeXU6c3wKDV83MkOuHPRHtSXKKU99IBazS/2w==",
         "license": "0BSD"
       },
       "node_modules/@supabase/supabase-js": {
         "version": "2.119.0",
         "resolved": "https://registry.npmjs.org/@supabase/supabase-js/-/supabase-js-2.119.0.tgz",
         "integrity": "sha512-MKP49G6bJbPhvsZDegZ/IXS/ITApPgplDCF5+F65KZ5kIArS5Y90WFxwvWYALx2bsxdrSuHvkCiXHYr3dU8+sw==",
         "license": "MIT",
         "dependencies": {
           "@supabase/auth-js": "2.119.0",
           "@supabase/functions-js": "2.119.0",
           "@supabase/postgrest-js": "2.119.0",
           "@supabase/realtime-js": "2.119.0",
           "@supabase/storage-js": "2.119.0"
         },
         "engines": {
           "node": ">=22.0.0"
         },
         "peerDependencies": {
           "@opentelemetry/api": ">=1.0.0"
         },
         "peerDependenciesMeta": {
           "@opentelemetry/api": {
             "optional": true
           }
   ```

   g) immediately after the lines
   ```text
         "integrity": "sha512-KCFkfyjqerNlSstjlhIGNXIKZGA/6O4V4RlhZ+Dsr621SPPw0mzlypE9D9ZOoPiVefHID+j7/XuMMlqfD/F60Q==",
         "license": "BlueOak-1.0.0",
         "dependencies": {
           "@isaacs/nonrecursive-glob-match": "^1.1.0",
           "brace-expansion": "^5.0.12"
         },
         "engines": {
           "node": "20 || >=22"
         },
         "funding": {
           "url": "https://github.com/sponsors/isaacs"
         }
       },
   ```
   insert
   ```text
       "node_modules/@tybys/wasm-util": {
         "version": "0.10.5",
         "resolved": "https://registry.npmjs.org/@tybys/wasm-util/-/wasm-util-0.10.5.tgz",
         "integrity": "sha512-dOGOPxlaNV+G046mZzN+9C0dAcQZeSKcXiVaM0TYy/LM4ttTmgSBDxYfovcYI8Em3+eAbiAYpvWLOv8+ZVRJKA==",
         "dev": true,
         "license": "MIT",
         "optional": true,
         "dependencies": {
           "tslib": "^2.4.0"
         }
       },
       "node_modules/@types/chai": {
         "version": "5.2.3",
         "resolved": "https://registry.npmjs.org/@types/chai/-/chai-5.2.3.tgz",
         "integrity": "sha512-Mw558oeA9fFbv65/y4mHtXDs9bPnFMZAL/jxdPFUpOHHIXX91mcgEHbS5Lahr+pwZFR8A7GQleRWeI6cGFC2UA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@types/deep-eql": "*",
           "assertion-error": "^2.0.1"
         }
       },
       "node_modules/@types/deep-eql": {
         "version": "4.0.2",
         "resolved": "https://registry.npmjs.org/@types/deep-eql/-/deep-eql-4.0.2.tgz",
         "integrity": "sha512-c9h9dVVMigMPc4bwTvC5dxqtqJZwQPePsWjPlpSOnojbor6pGqdk541lfA7AqFQr5pB1BRdq0juY9db81BwyFw==",
         "dev": true,
         "license": "MIT"
       },
   ```

   h) immediately after the lines
   ```text
         "integrity": "sha512-DpLMlAqlrk4zBVK3DiDjwKD0oq7pZNy+8BiIBRuByqb6dm5jsdoLMhIiyh/xR7+WejaW/1Ui+XgbgMNa4+zWJg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ]
       },
   ```
   insert
   ```text
       "node_modules/@vitest/expect": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/expect/-/expect-4.1.12.tgz",
         "integrity": "sha512-vFlTt+YEu9WBpNjdGayNmlMVzrWPi1+sv853/7t2FU7hpO5gAFBKHzQmkCq5Xjpr+evegF2994LQT3hF3mRlqQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@standard-schema/spec": "^1.1.0",
           "@types/chai": "^5.2.2",
           "@vitest/spy": "4.1.12",
           "@vitest/utils": "4.1.12",
           "chai": "^6.2.2",
           "tinyrainbow": "^3.1.0"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         }
       },
       "node_modules/@vitest/mocker": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/mocker/-/mocker-4.1.12.tgz",
         "integrity": "sha512-fKShNpKZzupWZuY0z7egydvL0sqW4INEZBEExMBMAa6izlENEVHwoXgdaTCaBZ5fwlr4xf2o1wXC83n9RpO+NA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@vitest/spy": "4.1.12",
           "estree-walker": "^3.0.3",
           "magic-string": "^0.30.21"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         },
         "peerDependencies": {
           "msw": "^2.4.9",
           "vite": "^6.0.0 || ^7.0.0 || ^8.0.0"
         },
         "peerDependenciesMeta": {
           "msw": {
             "optional": true
           },
           "vite": {
             "optional": true
           }
         }
       },
       "node_modules/@vitest/pretty-format": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/pretty-format/-/pretty-format-4.1.12.tgz",
         "integrity": "sha512-XW9O8+Mxx4VpCtkYdMJLZQQwsVryP9wk7cPKDxtXFfwSak6yRh5+2fep/Y0XF/ElBvJHq8bcYdi6aeuai0opZA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "tinyrainbow": "^3.1.0"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         }
       },
       "node_modules/@vitest/runner": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/runner/-/runner-4.1.12.tgz",
         "integrity": "sha512-NKlVKCr5QnCe8jijdMnmkpHHU+WTqiLFR6G0pHji9uRjXK9xJl1k1nTw6F3pOOj2PDcsDt2GKQMI7wIsaT491w==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@vitest/utils": "4.1.12",
           "pathe": "^2.0.3"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         }
       },
       "node_modules/@vitest/snapshot": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/snapshot/-/snapshot-4.1.12.tgz",
         "integrity": "sha512-ko1y1Qgb/slzQ9mr+b89Cuqud8WG1TKtsPD8r7ZUBdvVOGt85Af2HwCqHujrhwJq95hs/9RM7fcAPg57o1vlzw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@vitest/pretty-format": "4.1.12",
           "@vitest/utils": "4.1.12",
           "magic-string": "^0.30.21",
           "pathe": "^2.0.3"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         }
       },
       "node_modules/@vitest/spy": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/spy/-/spy-4.1.12.tgz",
         "integrity": "sha512-RGq9x4JNGNTZHEJxvN0oSiJjeSCExm0n2gZKKJZHY9cX5AVA6M7VJILBT3ZJ/tJ/0J9uWT7fETV9/btoi//vSg==",
         "dev": true,
         "license": "MIT",
         "funding": {
           "url": "https://opencollective.com/vitest"
         }
       },
       "node_modules/@vitest/utils": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/@vitest/utils/-/utils-4.1.12.tgz",
         "integrity": "sha512-Q3awXrwOfEV+qc3WmO5ONyE0yO7Q1gQ9/oyHxGLZ/pl7N3NO/ZztqQwKLuwMkV+CA1JYSIeO3gkHnRDIo4AVaA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@vitest/pretty-format": "4.1.12",
           "convert-source-map": "^2.0.0",
           "tinyrainbow": "^3.1.0"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         }
       },
   ```

   i) immediately after the lines
   ```text
           "is-array-buffer": "^3.0.4"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
   ```
   insert
   ```text
       "node_modules/assertion-error": {
         "version": "2.0.1",
         "resolved": "https://registry.npmjs.org/assertion-error/-/assertion-error-2.0.1.tgz",
         "integrity": "sha512-Izi8RQcffqCeNVgFigKli1ssklIbpHnCYc6AknXGYoB6grJqyeby7jv12JUQgmTAnIDnbck1uxksT4dzN3PWBA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=12"
         }
       },
   ```

   j) immediately after the lines
   ```text
         "license": "CC-BY-4.0"
       },
   ```
   insert
   ```text
       "node_modules/chai": {
         "version": "6.3.0",
         "resolved": "https://registry.npmjs.org/chai/-/chai-6.3.0.tgz",
         "integrity": "sha512-XWAtwJ6OHO+tj0EKCs0Y2UamnyOxseZWltU4x2U2wh8g4AigdjwvtUjvLP2tqkA/avxHEtzxNaqGq/YGNwckKg==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=18"
         }
       },
   ```

   k) immediately after the lines
   ```text
         "integrity": "sha512-Kvp459HrV2FEJ1CAsi1Ku+MY3kasH19TFykTz2xWmMeq6bk2NU3XXvfJ+Q61m0xktWwt+1HSYf3JZsTms3aRJg==",
         "license": "MIT"
       },
   ```
   insert
   ```text
       "node_modules/cookie": {
         "version": "1.1.1",
         "resolved": "https://registry.npmjs.org/cookie/-/cookie-1.1.1.tgz",
         "integrity": "sha512-ei8Aos7ja0weRpFzJnEA9UHJ/7XQmqglbRwnf2ATjcB9Wq874VKH9kfjjirM6UhU2/E5fFYadylyhFldcqSidQ==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/express"
         }
       },
   ```

   l) immediately after the lines
   ```text
           "math-intrinsics": "^1.1.0"
         },
         "engines": {
           "node": ">= 0.4"
         }
       },
   ```
   insert
   ```text
       "node_modules/es-module-lexer": {
         "version": "2.3.2",
         "resolved": "https://registry.npmjs.org/es-module-lexer/-/es-module-lexer-2.3.2.tgz",
         "integrity": "sha512-poHGpORABojJJucnV9KbOavETW8lBVnphkW77ER5/BQ5Fz7oXSoCNek7IH3vR5nRjdsEz926ibFYX8KtLQmdyw==",
         "dev": true,
         "license": "MIT"
       },
   ```

   m) replace the lines
   ```text
       "node_modules/esutils": {
         "version": "2.0.3",
         "resolved": "https://registry.npmjs.org/esutils/-/esutils-2.0.3.tgz",
         "integrity": "sha512-kVscqXk4OCp68SZ0dkgEKVi6/8ij300KBWTJq32P/dYeWTSwK41WyTxalN1eRmA5Z9UU/LX9D7FWSmV9SAYx6g==",
         "dev": true,
         "license": "BSD-2-Clause",
         "engines": {
           "node": ">=0.10.0"
         }
       },
       "node_modules/execa": {
         "version": "9.6.1",
         "resolved": "https://registry.npmjs.org/execa/-/execa-9.6.1.tgz",
         "integrity": "sha512-9Be3ZoN4LmYR90tUoVu2te2BsbzHfhJyfEiAVfz7N5/zv+jduIfLrV2xdQXOHbaD6KgpGdO9PRPM1Y4Q9QkPkA==",
         "license": "MIT",
         "dependencies": {
           "@sindresorhus/merge-streams": "^4.0.0",
           "cross-spawn": "^7.0.6",
           "figures": "^6.1.0",
           "get-stream": "^9.0.0",
           "human-signals": "^8.0.1",
           "is-plain-obj": "^4.1.0",
           "is-stream": "^4.0.1",
           "npm-run-path": "^6.0.0",
           "pretty-ms": "^9.2.0",
           "signal-exit": "^4.1.0",
           "strip-final-newline": "^4.0.0",
           "yoctocolors": "^2.1.1"
         },
         "engines": {
           "node": "^18.19.0 || >=20.5.0"
         },
         "funding": {
           "url": "https://github.com/sindresorhus/execa?sponsor=1"
         }
       },
   ```
   with
   ```text
       "node_modules/estree-walker": {
         "version": "3.0.3",
         "resolved": "https://registry.npmjs.org/estree-walker/-/estree-walker-3.0.3.tgz",
         "integrity": "sha512-7RUKfXgSMMkzt6ZuXmqapOurLGPPfgj6l9uRZ7lRGolvk0y2yocc35LdcxKC5PQZdn2DMqioAQ2NoWcrTKmm6g==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@types/estree": "^1.0.0"
         }
       },
       "node_modules/esutils": {
         "version": "2.0.3",
         "resolved": "https://registry.npmjs.org/esutils/-/esutils-2.0.3.tgz",
         "integrity": "sha512-kVscqXk4OCp68SZ0dkgEKVi6/8ij300KBWTJq32P/dYeWTSwK41WyTxalN1eRmA5Z9UU/LX9D7FWSmV9SAYx6g==",
         "dev": true,
         "license": "BSD-2-Clause",
         "engines": {
           "node": ">=0.10.0"
         }
       },
       "node_modules/execa": {
         "version": "9.6.1",
         "resolved": "https://registry.npmjs.org/execa/-/execa-9.6.1.tgz",
         "integrity": "sha512-9Be3ZoN4LmYR90tUoVu2te2BsbzHfhJyfEiAVfz7N5/zv+jduIfLrV2xdQXOHbaD6KgpGdO9PRPM1Y4Q9QkPkA==",
         "license": "MIT",
         "dependencies": {
           "@sindresorhus/merge-streams": "^4.0.0",
           "cross-spawn": "^7.0.6",
           "figures": "^6.1.0",
           "get-stream": "^9.0.0",
           "human-signals": "^8.0.1",
           "is-plain-obj": "^4.1.0",
           "is-stream": "^4.0.1",
           "npm-run-path": "^6.0.0",
           "pretty-ms": "^9.2.0",
           "signal-exit": "^4.1.0",
           "strip-final-newline": "^4.0.0",
           "yoctocolors": "^2.1.1"
         },
         "engines": {
           "node": "^18.19.0 || >=20.5.0"
         },
         "funding": {
           "url": "https://github.com/sindresorhus/execa?sponsor=1"
         }
       },
       "node_modules/expect-type": {
         "version": "1.4.0",
         "resolved": "https://registry.npmjs.org/expect-type/-/expect-type-1.4.0.tgz",
         "integrity": "sha512-KfYbmpRm0VbLjEvVa9yGwCi9GI34xvi7A/HXYWQO65CSD2u3MczUJSuwXKFIxlGsgBQizV9q5J9NHj4VG0n+pA==",
         "dev": true,
         "license": "Apache-2.0",
         "engines": {
           "node": ">=12.0.0"
         }
       },
   ```

   n) immediately after the lines
   ```text
           "reusify": "^1.0.4"
         }
       },
   ```
   insert
   ```text
       "node_modules/fd-package-json": {
         "version": "2.0.0",
         "resolved": "https://registry.npmjs.org/fd-package-json/-/fd-package-json-2.0.0.tgz",
         "integrity": "sha512-jKmm9YtsNXN789RS/0mSzOC1NUq9mkVd65vbSSVsKdjGvYXBuE4oWe2QOEoFeRmJg+lPuZxpmrfFclNhoRMneQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "walk-up-path": "^4.0.0"
         }
       },
   ```

   o) replace the lines
   ```text
       "node_modules/fs-extra": {
         "version": "11.4.1",
         "resolved": "https://registry.npmjs.org/fs-extra/-/fs-extra-11.4.1.tgz",
         "integrity": "sha512-KYAb4c9BJQI6QqGKthV68OHe0badztdXJWKo0WtBA9IuCFPTKvE5ZdUBglP833aMjhaSPNO4A5j/EkzZtGlKjA==",
         "license": "MIT",
         "dependencies": {
           "graceful-fs": "^4.2.0",
           "jsonfile": "^6.0.1",
           "universalify": "^2.0.0"
         },
         "engines": {
           "node": ">=14.14"
         }
       },
   ```
   with
   ```text
       "node_modules/formatly": {
         "version": "0.11.4",
         "resolved": "https://registry.npmjs.org/formatly/-/formatly-0.11.4.tgz",
         "integrity": "sha512-TeCC10lP8KCgoX+Fe5lryILIT0/Dy+nP0OSVnsuB5CwXoLuOdqxCYlPFF1inR8S/zTy1ec7TjhS2TeRKWzzImA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "fd-package-json": "^2.0.0",
           "package-manager-detector": "^1.8.0"
         },
         "bin": {
           "formatly": "bin/index.mjs"
         },
         "engines": {
           "node": ">=18.14.0"
         }
       },
       "node_modules/fs-extra": {
         "version": "11.4.1",
         "resolved": "https://registry.npmjs.org/fs-extra/-/fs-extra-11.4.1.tgz",
         "integrity": "sha512-KYAb4c9BJQI6QqGKthV68OHe0badztdXJWKo0WtBA9IuCFPTKvE5ZdUBglP833aMjhaSPNO4A5j/EkzZtGlKjA==",
         "license": "MIT",
         "dependencies": {
           "graceful-fs": "^4.2.0",
           "jsonfile": "^6.0.1",
           "universalify": "^2.0.0"
         },
         "engines": {
           "node": ">=14.14"
         }
       },
       "node_modules/fsevents": {
         "version": "2.3.3",
         "resolved": "https://registry.npmjs.org/fsevents/-/fsevents-2.3.3.tgz",
         "integrity": "sha512-5xoDfX+fL7faATnagmWPpbFtwh/R77WmMMqqHGS65C3vvB0YHrgF+B1YmZ3441tMj5n63k0212XNoJwzlhffQw==",
         "dev": true,
         "hasInstallScript": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": "^8.16.0 || ^10.6.0 || >=11.0.0"
         }
       },
   ```

   p) immediately after the lines
   ```text
         "integrity": "sha512-eKCa6bwnJhvxj14kZk5NCPc6Hb6BdsU9DZcOnmQKSnO1VKrfV0zCvtttPZUsBvjmNDn8rpcJfpwSYnHBjc95MQ==",
         "license": "Apache-2.0",
         "engines": {
           "node": ">=18.18.0"
         }
       },
   ```
   insert
   ```text
       "node_modules/iceberg-js": {
         "version": "0.8.1",
         "resolved": "https://registry.npmjs.org/iceberg-js/-/iceberg-js-0.8.1.tgz",
         "integrity": "sha512-1dhVQZXhcHje7798IVM+xoo/1ZdVfzOMIc8/rgVSijRK38EDqOJoGula9N/8ZI5RD8QTxNQtK/Gozpr+qUqRRA==",
         "license": "MIT",
         "engines": {
           "node": ">=20.0.0"
         }
       },
   ```

   q) immediately after the lines
   ```text
         "integrity": "sha512-o+NO+8WrRiQEE4/7nwRJhN1HWpVmJm511pBHUxPLtp0BUISzlBplORYSmTclCnJvQq2tKu/sgl3xVpkc7ZWuQQ==",
         "license": "MIT",
         "engines": {
           "node": ">=6"
         }
       },
   ```
   insert
   ```text
       "node_modules/knip": {
         "version": "6.45.1",
         "resolved": "https://registry.npmjs.org/knip/-/knip-6.45.1.tgz",
         "integrity": "sha512-zp3zXKy2cZWiIttdlWU5fisKxVQaLSU6471ej0KGz1GdHdaHxpzTAO/LIyFNc3gU3v1W7LJaqvYumoO3l/u+6A==",
         "dev": true,
         "funding": [
           {
             "type": "github",
             "url": "https://github.com/sponsors/webpro"
           },
           {
             "type": "opencollective",
             "url": "https://opencollective.com/knip"
           }
         ],
         "license": "ISC",
         "dependencies": {
           "formatly": "^0.11.4",
           "get-tsconfig": "4.14.3",
           "jiti": "^2.7.0",
           "oxc-parser": "^0.156.0",
           "oxc-resolver": "11.24.2",
           "picomatch": "^4.0.7",
           "smol-toml": "^1.9.1",
           "strip-json-comments": "5.0.3",
           "tinyglobby": "^0.2.17",
           "unbash": "^6.0.4",
           "yaml": "^2.9.1"
         },
         "bin": {
           "knip": "bin/knip.js",
           "knip-bun": "bin/knip-bun.js"
         },
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         }
       },
       "node_modules/knip/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/jonschlinkert"
         }
       },
       "node_modules/knip/node_modules/strip-json-comments": {
         "version": "5.0.3",
         "resolved": "https://registry.npmjs.org/strip-json-comments/-/strip-json-comments-5.0.3.tgz",
         "integrity": "sha512-1tB5mhVo7U+ETBKNf92xT4hrQa3pm0MZ0PQvuDnWgAAGHDsfp4lPSpiS6psrSiet87wyGPh9ft6wmhOMQ0hDiw==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=14.16"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
   ```

   r) immediately after the lines
   ```text
           "url": "https://opencollective.com/napi-postinstall"
         }
       },
   ```
   insert
   ```text
       "node_modules/napi-windows-process-start-time": {
         "version": "0.1.0",
         "resolved": "https://registry.npmjs.org/napi-windows-process-start-time/-/napi-windows-process-start-time-0.1.0.tgz",
         "integrity": "sha512-zHxhzKsIFu3elch3eFw69WEUGc79DFhbc3nD/WEOzWL/pFFLZRW13EHnuO0c+0YjncE5uCaS9ICHxOBXkb6vPw==",
         "cpu": [
           "x64",
           "arm64"
         ],
         "dev": true,
         "license": "MIT",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">=20"
         }
       },
   ```

   s) immediately after the lines
   ```text
           "call-bound": "^1.0.3",
           "define-properties": "^1.2.1",
           "es-object-atoms": "^1.0.0"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
   ```
   insert
   ```text
       "node_modules/obug": {
         "version": "2.2.1",
         "resolved": "https://registry.npmjs.org/obug/-/obug-2.2.1.tgz",
         "integrity": "sha512-XrsrhT5sybtKI6wakr2SPOlGZWWYbUXZ7a0jT8/QOeAPau+1X/bSegNe5YR75oJmEZQbKningirmGOEJCIk61Q==",
         "dev": true,
         "funding": [
           "https://github.com/sponsors/sxzz",
           "https://opencollective.com/debug"
         ],
         "license": "MIT",
         "engines": {
           "node": ">=12.20.0"
         }
       },
   ```

   t) replace the lines
   ```text
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/p-limit": {
         "version": "3.1.0",
         "resolved": "https://registry.npmjs.org/p-limit/-/p-limit-3.1.0.tgz",
         "integrity": "sha512-TYOanM3wGwNGsZN2cVTYPArw454xnXj5qmWF1bEoAc4+cU/ol7GVh7odevjp1FNHduHc3KZMcFduxU5Xc6uJRQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "yocto-queue": "^0.1.0"
         },
         "engines": {
           "node": ">=10"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/p-locate": {
         "version": "5.0.0",
         "resolved": "https://registry.npmjs.org/p-locate/-/p-locate-5.0.0.tgz",
         "integrity": "sha512-LaNjtRWUBY++zB5nE/NwcaoMylSPk+S+ZHNB1TzdbMJMny6dynpAGt7X/tl/QYq3TIeE6nxHppbo2LGymrG5Pw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "p-limit": "^3.0.2"
         },
         "engines": {
           "node": ">=10"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/p-try": {
         "version": "2.2.0",
         "resolved": "https://registry.npmjs.org/p-try/-/p-try-2.2.0.tgz",
         "integrity": "sha512-R4nPAVTAU0B9D35/Gk3uJf/7XYbQcyohSKdvAxIRSNghFl4e71hVoGnBNQz9cWaXxO2I10KTC+3jMdvvoKw6dQ==",
         "license": "MIT",
         "engines": {
           "node": ">=6"
         }
       },
   ```
   with
   ```text
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/oxc-parser": {
         "version": "0.156.0",
         "resolved": "https://registry.npmjs.org/oxc-parser/-/oxc-parser-0.156.0.tgz",
         "integrity": "sha512-7JhjgOfZjrIFJH5TlHrpRua864Si5GvwrPr5+eIRCY2sszhKXo6pyhP0HQKOGTtfO4UowwZ72XTGba0+lZphOQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@oxc-project/types": "^0.156.0"
         },
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         },
         "funding": {
           "url": "https://github.com/sponsors/oxc-project"
         },
         "optionalDependencies": {
           "@oxc-parser/binding-android-arm-eabi": "0.156.0",
           "@oxc-parser/binding-android-arm64": "0.156.0",
           "@oxc-parser/binding-darwin-arm64": "0.156.0",
           "@oxc-parser/binding-darwin-x64": "0.156.0",
           "@oxc-parser/binding-freebsd-x64": "0.156.0",
           "@oxc-parser/binding-linux-arm-gnueabihf": "0.156.0",
           "@oxc-parser/binding-linux-arm-musleabihf": "0.156.0",
           "@oxc-parser/binding-linux-arm64-gnu": "0.156.0",
           "@oxc-parser/binding-linux-arm64-musl": "0.156.0",
           "@oxc-parser/binding-linux-ppc64-gnu": "0.156.0",
           "@oxc-parser/binding-linux-riscv64-gnu": "0.156.0",
           "@oxc-parser/binding-linux-riscv64-musl": "0.156.0",
           "@oxc-parser/binding-linux-s390x-gnu": "0.156.0",
           "@oxc-parser/binding-linux-x64-gnu": "0.156.0",
           "@oxc-parser/binding-linux-x64-musl": "0.156.0",
           "@oxc-parser/binding-openharmony-arm64": "0.156.0",
           "@oxc-parser/binding-win32-arm64-msvc": "0.156.0",
           "@oxc-parser/binding-win32-ia32-msvc": "0.156.0",
           "@oxc-parser/binding-win32-x64-msvc": "0.156.0"
         }
       },
       "node_modules/oxc-resolver": {
         "version": "11.24.2",
         "resolved": "https://registry.npmjs.org/oxc-resolver/-/oxc-resolver-11.24.2.tgz",
         "integrity": "sha512-FY91FiDBj7ls5MsFS9jN3tjz2o0/zsdSsymlakySaBwVJZorHhkWyICLZMKxlu1R9vYo+sd3z1jwb4J8x7bNDw==",
         "dev": true,
         "license": "MIT",
         "funding": {
           "url": "https://github.com/sponsors/Boshen"
         },
         "optionalDependencies": {
           "@oxc-resolver/binding-android-arm-eabi": "11.24.2",
           "@oxc-resolver/binding-android-arm64": "11.24.2",
           "@oxc-resolver/binding-darwin-arm64": "11.24.2",
           "@oxc-resolver/binding-darwin-x64": "11.24.2",
           "@oxc-resolver/binding-freebsd-x64": "11.24.2",
           "@oxc-resolver/binding-linux-arm-gnueabihf": "11.24.2",
           "@oxc-resolver/binding-linux-arm-musleabihf": "11.24.2",
           "@oxc-resolver/binding-linux-arm64-gnu": "11.24.2",
           "@oxc-resolver/binding-linux-arm64-musl": "11.24.2",
           "@oxc-resolver/binding-linux-ppc64-gnu": "11.24.2",
           "@oxc-resolver/binding-linux-riscv64-gnu": "11.24.2",
           "@oxc-resolver/binding-linux-riscv64-musl": "11.24.2",
           "@oxc-resolver/binding-linux-s390x-gnu": "11.24.2",
           "@oxc-resolver/binding-linux-x64-gnu": "11.24.2",
           "@oxc-resolver/binding-linux-x64-musl": "11.24.2",
           "@oxc-resolver/binding-openharmony-arm64": "11.24.2",
           "@oxc-resolver/binding-wasm32-wasi": "11.24.2",
           "@oxc-resolver/binding-win32-arm64-msvc": "11.24.2",
           "@oxc-resolver/binding-win32-x64-msvc": "11.24.2"
         }
       },
       "node_modules/p-limit": {
         "version": "3.1.0",
         "resolved": "https://registry.npmjs.org/p-limit/-/p-limit-3.1.0.tgz",
         "integrity": "sha512-TYOanM3wGwNGsZN2cVTYPArw454xnXj5qmWF1bEoAc4+cU/ol7GVh7odevjp1FNHduHc3KZMcFduxU5Xc6uJRQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "yocto-queue": "^0.1.0"
         },
         "engines": {
           "node": ">=10"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/p-locate": {
         "version": "5.0.0",
         "resolved": "https://registry.npmjs.org/p-locate/-/p-locate-5.0.0.tgz",
         "integrity": "sha512-LaNjtRWUBY++zB5nE/NwcaoMylSPk+S+ZHNB1TzdbMJMny6dynpAGt7X/tl/QYq3TIeE6nxHppbo2LGymrG5Pw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "p-limit": "^3.0.2"
         },
         "engines": {
           "node": ">=10"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/p-try": {
         "version": "2.2.0",
         "resolved": "https://registry.npmjs.org/p-try/-/p-try-2.2.0.tgz",
         "integrity": "sha512-R4nPAVTAU0B9D35/Gk3uJf/7XYbQcyohSKdvAxIRSNghFl4e71hVoGnBNQz9cWaXxO2I10KTC+3jMdvvoKw6dQ==",
         "license": "MIT",
         "engines": {
           "node": ">=6"
         }
       },
       "node_modules/package-manager-detector": {
         "version": "1.9.0",
         "resolved": "https://registry.npmjs.org/package-manager-detector/-/package-manager-detector-1.9.0.tgz",
         "integrity": "sha512-zAMfbta9nPA8AKkA4WdmNAT8R8s6Dk0/xwPsqNnRidMFcLo1YkLuPDTgs2f64XdzS8vbLNnoJ+uUIkgbz7oRHA==",
         "dev": true,
         "license": "MIT"
       },
   ```

   u) immediately after the lines
   ```text
         "integrity": "sha512-LDJzPVEEEPR+y48z93A0Ed0yXb8pAByGWo/k5YYdYgpY2/2EsOsksJrq7lOHxryrVOn1ejG6oAp8ahvOIQD8sw==",
         "dev": true,
         "license": "MIT"
       },
   ```
   insert
   ```text
       "node_modules/pathe": {
         "version": "2.0.3",
         "resolved": "https://registry.npmjs.org/pathe/-/pathe-2.0.3.tgz",
         "integrity": "sha512-WUjGcAqP1gQacoQe+OBJsFA7Ld4DyXuUIjZ5cc75cLHvJ7dtNsTugphxIADwspS+AraAUePCKrSVtPLFj/F88w==",
         "dev": true,
         "license": "MIT"
       },
   ```

   v) immediately after the lines
   ```text
           "iojs": ">=1.0.0",
           "node": ">=0.10.0"
         }
       },
   ```
   insert
   ```text
       "node_modules/rolldown": {
         "version": "1.3.4",
         "resolved": "https://registry.npmjs.org/rolldown/-/rolldown-1.3.4.tgz",
         "integrity": "sha512-p2rq4bfBmF0M6yaR8+A89fbkBQynZI2fxUW4G07eq9kpctAkpo7q5BZ4X4Mo4XZ7HHROu33cX9PeopUFN6u+2Q==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@oxc-project/types": "=0.160.0",
           "@rolldown/pluginutils": "^1.0.0"
         },
         "bin": {
           "rolldown": "bin/cli.mjs"
         },
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         },
         "optionalDependencies": {
           "@rolldown/binding-android-arm-eabi": "1.3.4",
           "@rolldown/binding-android-arm64": "1.3.4",
           "@rolldown/binding-darwin-arm64": "1.3.4",
           "@rolldown/binding-darwin-x64": "1.3.4",
           "@rolldown/binding-freebsd-x64": "1.3.4",
           "@rolldown/binding-linux-arm-gnueabihf": "1.3.4",
           "@rolldown/binding-linux-arm64-gnu": "1.3.4",
           "@rolldown/binding-linux-arm64-musl": "1.3.4",
           "@rolldown/binding-linux-ppc64-gnu": "1.3.4",
           "@rolldown/binding-linux-s390x-gnu": "1.3.4",
           "@rolldown/binding-linux-x64-gnu": "1.3.4",
           "@rolldown/binding-linux-x64-musl": "1.3.4",
           "@rolldown/binding-openharmony-arm64": "1.3.4",
           "@rolldown/binding-wasm32-wasi": "1.3.4",
           "@rolldown/binding-win32-arm64-msvc": "1.3.4",
           "@rolldown/binding-win32-x64-msvc": "1.3.4"
         }
       },
       "node_modules/rolldown/node_modules/@oxc-project/types": {
         "version": "0.160.0",
         "resolved": "https://registry.npmjs.org/@oxc-project/types/-/types-0.160.0.tgz",
         "integrity": "sha512-gw4k9syEmnckbOgw2A2FU1TBDdX9hfwV9jEn/uio65pguPzwWiXQS3OIJDMEhv9m06tj9XiEe6RoD0YA+LgreA==",
         "dev": true,
         "license": "MIT",
         "funding": {
           "url": "https://github.com/sponsors/oxc-project"
         }
       },
   ```

   w) immediately after the lines
   ```text
           "semver": "bin/semver.js"
         }
       },
   ```
   insert
   ```text
       "node_modules/server-only": {
         "version": "0.0.1",
         "resolved": "https://registry.npmjs.org/server-only/-/server-only-0.0.1.tgz",
         "integrity": "sha512-qepMx2JxAa5jjfzxG79yPPq+8BuFToHd1hm7kI+Z4zAq1ftQiP7HcxMhDDItrbtwVeLg/cY2JnKnrcFkmiswNA==",
         "license": "MIT"
       },
   ```

   x) replace the lines
   ```text
       "node_modules/signal-exit": {
         "version": "4.1.0",
         "resolved": "https://registry.npmjs.org/signal-exit/-/signal-exit-4.1.0.tgz",
         "integrity": "sha512-bzyZ1e88w9O1iNJbKnOlvYTrWPDl46O1bG0D3XInv+9tkPrxrN8jUUTiFlDkkmKWgn1M6CfIA13SuGqOa9Korw==",
         "license": "ISC",
         "engines": {
           "node": ">=14"
         },
         "funding": {
           "url": "https://github.com/sponsors/isaacs"
         }
       },
       "node_modules/sisteransi": {
         "version": "1.0.5",
         "resolved": "https://registry.npmjs.org/sisteransi/-/sisteransi-1.0.5.tgz",
         "integrity": "sha512-bLGGlR1QxBcynn2d5YmDX4MGjlZvy2MRBDRNHLJ8VI6l6+9FUiyTFNJ0IveOSP0bcXgVDPRcfGqA0pjaqUpfVg==",
         "license": "MIT"
       },
       "node_modules/smart-buffer": {
         "version": "4.2.0",
         "resolved": "https://registry.npmjs.org/smart-buffer/-/smart-buffer-4.2.0.tgz",
         "integrity": "sha512-94hK0Hh8rPqQl2xXc3HsaBoOXKV20MToPkcXvwbISWLEs+64sBq5kFgn2kJDHb1Pry9yrP0dxrCI9RRci7RXKg==",
         "license": "MIT",
         "engines": {
           "node": ">= 6.0.0",
           "npm": ">= 3.0.0"
         }
       },
       "node_modules/socks": {
         "version": "2.8.11",
         "resolved": "https://registry.npmjs.org/socks/-/socks-2.8.11.tgz",
         "integrity": "sha512-2H/uQ7+SNP0hK16RorTak0mWrFoqo4AnAVGSUl2dT07obgWdWt9grml+VDl1LklgUOPWM4Abo0u86Cvp8vFjYw==",
         "license": "MIT",
         "dependencies": {
           "ip-address": "^10.1.1",
           "smart-buffer": "^4.2.0"
         },
         "engines": {
           "node": ">= 10.0.0",
           "npm": ">= 3.0.0"
         }
       },
       "node_modules/source-map": {
         "version": "0.6.1",
         "resolved": "https://registry.npmjs.org/source-map/-/source-map-0.6.1.tgz",
         "integrity": "sha512-UjgapumWlbMhkBgzT7Ykc5YXUT46F0iKu8SGXq0bcwP5dz/h0Plj6enJqjz1Zbq2l5WaqYnrVbwWOWMyF3F47g==",
         "license": "BSD-3-Clause",
         "engines": {
           "node": ">=0.10.0"
         }
       },
       "node_modules/source-map-js": {
         "version": "1.2.4",
         "resolved": "https://registry.npmjs.org/source-map-js/-/source-map-js-1.2.4.tgz",
         "integrity": "sha512-J7ZjMvHd9O1fcT/5V09QWaaSl2BbWx3F6O08spde82Namf9UB0GxRVIPiNbVsdKkoizHiSpTodo3vp2bAy91MA==",
         "license": "BSD-3-Clause",
         "engines": {
           "node": ">=6.0.0"
         }
       },
       "node_modules/stable-hash": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/stable-hash/-/stable-hash-0.0.5.tgz",
         "integrity": "sha512-+L3ccpzibovGXFK+Ap/f8LOS0ahMrHTf3xu7mMLSpEGU0EO9ucaysSylKo9eRDFNhWve/y275iPmIZ4z39a9iA==",
         "dev": true,
         "license": "MIT"
       },
   ```
   with
   ```text
       "node_modules/siginfo": {
         "version": "2.0.0",
         "resolved": "https://registry.npmjs.org/siginfo/-/siginfo-2.0.0.tgz",
         "integrity": "sha512-ybx0WO1/8bSBLEWXZvEd7gMW3Sn3JFlW3TvX1nREbDLRNQNaeNN8WK0meBwPdAaOI7TtRRRJn/Es1zhrrCHu7g==",
         "dev": true,
         "license": "ISC"
       },
       "node_modules/signal-exit": {
         "version": "4.1.0",
         "resolved": "https://registry.npmjs.org/signal-exit/-/signal-exit-4.1.0.tgz",
         "integrity": "sha512-bzyZ1e88w9O1iNJbKnOlvYTrWPDl46O1bG0D3XInv+9tkPrxrN8jUUTiFlDkkmKWgn1M6CfIA13SuGqOa9Korw==",
         "license": "ISC",
         "engines": {
           "node": ">=14"
         },
         "funding": {
           "url": "https://github.com/sponsors/isaacs"
         }
       },
       "node_modules/sisteransi": {
         "version": "1.0.5",
         "resolved": "https://registry.npmjs.org/sisteransi/-/sisteransi-1.0.5.tgz",
         "integrity": "sha512-bLGGlR1QxBcynn2d5YmDX4MGjlZvy2MRBDRNHLJ8VI6l6+9FUiyTFNJ0IveOSP0bcXgVDPRcfGqA0pjaqUpfVg==",
         "license": "MIT"
       },
       "node_modules/smart-buffer": {
         "version": "4.2.0",
         "resolved": "https://registry.npmjs.org/smart-buffer/-/smart-buffer-4.2.0.tgz",
         "integrity": "sha512-94hK0Hh8rPqQl2xXc3HsaBoOXKV20MToPkcXvwbISWLEs+64sBq5kFgn2kJDHb1Pry9yrP0dxrCI9RRci7RXKg==",
         "license": "MIT",
         "engines": {
           "node": ">= 6.0.0",
           "npm": ">= 3.0.0"
         }
       },
       "node_modules/smol-toml": {
         "version": "1.9.1",
         "resolved": "https://registry.npmjs.org/smol-toml/-/smol-toml-1.9.1.tgz",
         "integrity": "sha512-j7WyPdf0CJoutMzMoPLF/bVXHtKZIT9Rb4eGeEbWw8X2t5oirjPgpL+OpaENZrILYaXqYwnVH+qgUwVbl+pUJQ==",
         "dev": true,
         "license": "BSD-3-Clause",
         "engines": {
           "node": ">= 18"
         },
         "funding": {
           "url": "https://github.com/sponsors/cyyynthia"
         }
       },
       "node_modules/socks": {
         "version": "2.8.11",
         "resolved": "https://registry.npmjs.org/socks/-/socks-2.8.11.tgz",
         "integrity": "sha512-2H/uQ7+SNP0hK16RorTak0mWrFoqo4AnAVGSUl2dT07obgWdWt9grml+VDl1LklgUOPWM4Abo0u86Cvp8vFjYw==",
         "license": "MIT",
         "dependencies": {
           "ip-address": "^10.1.1",
           "smart-buffer": "^4.2.0"
         },
         "engines": {
           "node": ">= 10.0.0",
           "npm": ">= 3.0.0"
         }
       },
       "node_modules/source-map": {
         "version": "0.6.1",
         "resolved": "https://registry.npmjs.org/source-map/-/source-map-0.6.1.tgz",
         "integrity": "sha512-UjgapumWlbMhkBgzT7Ykc5YXUT46F0iKu8SGXq0bcwP5dz/h0Plj6enJqjz1Zbq2l5WaqYnrVbwWOWMyF3F47g==",
         "license": "BSD-3-Clause",
         "engines": {
           "node": ">=0.10.0"
         }
       },
       "node_modules/source-map-js": {
         "version": "1.2.4",
         "resolved": "https://registry.npmjs.org/source-map-js/-/source-map-js-1.2.4.tgz",
         "integrity": "sha512-J7ZjMvHd9O1fcT/5V09QWaaSl2BbWx3F6O08spde82Namf9UB0GxRVIPiNbVsdKkoizHiSpTodo3vp2bAy91MA==",
         "license": "BSD-3-Clause",
         "engines": {
           "node": ">=6.0.0"
         }
       },
       "node_modules/stable-hash": {
         "version": "0.0.5",
         "resolved": "https://registry.npmjs.org/stable-hash/-/stable-hash-0.0.5.tgz",
         "integrity": "sha512-+L3ccpzibovGXFK+Ap/f8LOS0ahMrHTf3xu7mMLSpEGU0EO9ucaysSylKo9eRDFNhWve/y275iPmIZ4z39a9iA==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/stackback": {
         "version": "0.0.2",
         "resolved": "https://registry.npmjs.org/stackback/-/stackback-0.0.2.tgz",
         "integrity": "sha512-1XMJE5fQo1jGH6Y/7ebnwPOBEkIEnT4QF32d5R1+VXdXveM0IBMJt8zfaxX1P3QhVwrYe+576+jkANtSS2mBbw==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/std-env": {
         "version": "4.3.0",
         "resolved": "https://registry.npmjs.org/std-env/-/std-env-4.3.0.tgz",
         "integrity": "sha512-OtU/EgQ1kIm5KwqQpBC6ZEMXrZRui11w8zgfTWp8cdO9B8OaPsbA8bTHO2P+HNo1VlUTGMVBwPhydu6poeXiag==",
         "dev": true,
         "license": "MIT"
       },
   ```

   y) replace the lines
   ```text
       "node_modules/stringify-object/node_modules/is-obj": {
         "version": "3.0.0",
         "resolved": "https://registry.npmjs.org/is-obj/-/is-obj-3.0.0.tgz",
         "integrity": "sha512-IlsXEHOjtKhpN8r/tRFj2nDyTmHvcfNeu/nrRIcXE17ROeatXchkojffa1SpdqW4cr/Fj6QkEf/Gn4zf6KKvEQ==",
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/strip-ansi": {
         "version": "6.0.1",
         "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-6.0.1.tgz",
         "integrity": "sha512-Y38VPSHcqkFrCpFnQ9vuSXmquuv5oXOKpGeT6aGrr3o3Gc9AlVa6JBfUSOCnbxGGZF+/0ooI7KrPuUSztUdU5A==",
         "license": "MIT",
         "dependencies": {
           "ansi-regex": "^5.0.1"
         },
         "engines": {
           "node": ">=8"
         }
       },
       "node_modules/strip-bom": {
         "version": "3.0.0",
         "resolved": "https://registry.npmjs.org/strip-bom/-/strip-bom-3.0.0.tgz",
         "integrity": "sha512-vavAMRXOgBVNF6nyEEmL3DBK19iRpDcoIwW+swQ+CbGiu7lju6t+JklA1MHweoWtadgt4ISVUsXLyDq34ddcwA==",
         "license": "MIT",
         "engines": {
           "node": ">=4"
         }
       },
       "node_modules/strip-final-newline": {
         "version": "4.0.0",
         "resolved": "https://registry.npmjs.org/strip-final-newline/-/strip-final-newline-4.0.0.tgz",
         "integrity": "sha512-aulFJcD6YK8V1G7iRB5tigAP4TsHBZZrOV8pjV++zdUwmeV8uzbY7yn6h9MswN62adStNZFuCIx4haBnRuMDaw==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/strip-json-comments": {
         "version": "3.1.1",
         "resolved": "https://registry.npmjs.org/strip-json-comments/-/strip-json-comments-3.1.1.tgz",
         "integrity": "sha512-6fPc+R4ihwqP6N/aIv2f1gMH8lOVtWQHoqC4yK6oSDVVocumAsfCqjkXnqiYMhmMwS/mEHLp7Vehlt3ql6lEig==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=8"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/styled-jsx": {
         "version": "5.1.6",
         "resolved": "https://registry.npmjs.org/styled-jsx/-/styled-jsx-5.1.6.tgz",
         "integrity": "sha512-qSVyDTeMotdvQYoHWLNGwRFJHC+i+ZvdBRYosOFgC+Wg1vx4frN2/RG/NA7SYqqvKNLf39P2LSRA2pu6n0XYZA==",
         "license": "MIT",
         "dependencies": {
           "client-only": "0.0.1"
         },
         "engines": {
           "node": ">= 12.0.0"
         },
         "peerDependencies": {
           "react": ">= 16.8.0 || 17.x.x || ^18.0.0-0 || ^19.0.0-0"
         },
         "peerDependenciesMeta": {
           "@babel/core": {
             "optional": true
           },
           "babel-plugin-macros": {
             "optional": true
           }
         }
       },
       "node_modules/supports-color": {
         "version": "7.2.0",
         "resolved": "https://registry.npmjs.org/supports-color/-/supports-color-7.2.0.tgz",
         "integrity": "sha512-qpCAvRl9stuOHveKsn7HncJRvv501qIacKzQlO/+Lwxc9+0q2wLyv4Dfvt80/DPn2pqOBsJdDiogXGR9+OvwRw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "has-flag": "^4.0.0"
         },
         "engines": {
           "node": ">=8"
         }
       },
       "node_modules/supports-preserve-symlinks-flag": {
         "version": "1.0.0",
         "resolved": "https://registry.npmjs.org/supports-preserve-symlinks-flag/-/supports-preserve-symlinks-flag-1.0.0.tgz",
         "integrity": "sha512-ot0WnXS9fgdkgIcePe6RHNk1WA8+muPa6cSjeR3V8K27q9BB1rTE3R1p7Hv0z1ZyAc8s6Vvv8DIyWf681MAt0w==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/systeminformation": {
         "version": "5.33.28",
         "resolved": "https://registry.npmjs.org/systeminformation/-/systeminformation-5.33.28.tgz",
         "integrity": "sha512-WTUQXga/NSQvBYOT5DJPOq4O5twFc1ZPlb+PmBWv+tyC9AoUpLghZafnQjywBU2rinf+wWG7MIJ7OBCOayJZOg==",
         "license": "MIT",
         "os": [
           "darwin",
           "linux",
           "win32",
           "freebsd",
           "openbsd",
           "netbsd",
           "sunos",
           "android"
         ],
         "bin": {
           "systeminformation": "lib/cli.js"
         },
         "engines": {
           "node": ">=10.0.0"
         },
         "funding": {
           "type": "Buy me a coffee",
           "url": "https://www.buymeacoffee.com/systeminfo"
         }
       },
       "node_modules/tailwindcss": {
         "version": "4.3.3",
         "resolved": "https://registry.npmjs.org/tailwindcss/-/tailwindcss-4.3.3.tgz",
         "integrity": "sha512-gOhV3P7ufE62QDGg1zVaTgCR+EtPv92k2nIhVcVKcLmxT1sUBsQGhnZj175j+MqRt4zLF7ic+sCYjfhxMxj7YQ==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/tapable": {
         "version": "2.3.4",
         "resolved": "https://registry.npmjs.org/tapable/-/tapable-2.3.4.tgz",
         "integrity": "sha512-NHFiWnAbMJxNNpBwiO7jJVGDuqMxT9/oV8v57RR+fgBQShkJil5inGD8/xWy0hjLyHQyX1tu27QANhlz3KBqCg==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=6"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/webpack"
         }
       },
       "node_modules/tiny-invariant": {
         "version": "1.3.3",
         "resolved": "https://registry.npmjs.org/tiny-invariant/-/tiny-invariant-1.3.3.tgz",
         "integrity": "sha512-+FbBPE1o9QAYvviau/qC5SE3caw21q3xkvWKBtja5vgqOWIHHJ3ioaq1VPfn/Szqctz2bU/oYeKd9/z5BL+PVg==",
         "license": "MIT"
       },
       "node_modules/tinyglobby": {
         "version": "0.2.17",
         "resolved": "https://registry.npmjs.org/tinyglobby/-/tinyglobby-0.2.17.tgz",
         "integrity": "sha512-wXR/dYpcqKmfWpEdZjiKJOwCNFndD0DMnrW/cYjVGttEkBfVgcLFHoNrlj47mjOVic9yyNu65alsgF4NQyTa2g==",
         "license": "MIT",
         "dependencies": {
           "fdir": "^6.5.0",
           "picomatch": "^4.0.4"
         },
         "engines": {
           "node": ">=12.0.0"
         },
         "funding": {
           "url": "https://github.com/sponsors/SuperchupuDev"
         }
       },
       "node_modules/tinyglobby/node_modules/fdir": {
         "version": "6.5.0",
         "resolved": "https://registry.npmjs.org/fdir/-/fdir-6.5.0.tgz",
         "integrity": "sha512-tIbYtZbucOs0BRGqPJkshJUYdL+SDH7dVM8gjy+ERp3WAUjLEFJE+02kanyHtwjWOnwrKYBiwAmM0p4kLJAnXg==",
         "license": "MIT",
         "engines": {
           "node": ">=12.0.0"
         },
         "peerDependencies": {
           "picomatch": "^3 || ^4"
         },
         "peerDependenciesMeta": {
           "picomatch": {
             "optional": true
           }
         }
       },
       "node_modules/tinyglobby/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/jonschlinkert"
         }
       },
       "node_modules/to-regex-range": {
         "version": "5.0.1",
         "resolved": "https://registry.npmjs.org/to-regex-range/-/to-regex-range-5.0.1.tgz",
         "integrity": "sha512-65P7iz6X5yEr1cwcgvQxbbIw7Uk3gOy5dIdtZ4rDveLqhrdJP+Li/Hx6tyK0NEb+2GCyneCMJiGqrADCSNk8sQ==",
         "license": "MIT",
         "dependencies": {
           "is-number": "^7.0.0"
         },
         "engines": {
           "node": ">=8.0"
         }
       },
       "node_modules/ts-api-utils": {
         "version": "2.5.0",
         "resolved": "https://registry.npmjs.org/ts-api-utils/-/ts-api-utils-2.5.0.tgz",
         "integrity": "sha512-OJ/ibxhPlqrMM0UiNHJ/0CKQkoKF243/AEmplt3qpRgkW8VG7IfOS41h7V8TjITqdByHzrjcS/2si+y4lIh8NA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=18.12"
         },
         "peerDependencies": {
           "typescript": ">=4.8.4"
         }
       },
       "node_modules/ts-morph": {
         "version": "28.0.0",
         "resolved": "https://registry.npmjs.org/ts-morph/-/ts-morph-28.0.0.tgz",
         "integrity": "sha512-Wp3tnZ2bzwxyTZMtgWVzXDfm7lB1Drz+y9DmmYH/L702PQhPyVrp3pkou3yIz4qjS14GY9kcpmLiOOMvl8oG1g==",
         "license": "MIT",
         "dependencies": {
           "@ts-morph/common": "~0.29.0",
           "code-block-writer": "^13.0.3"
         }
       },
       "node_modules/tsconfig-paths": {
         "version": "3.15.0",
         "resolved": "https://registry.npmjs.org/tsconfig-paths/-/tsconfig-paths-3.15.0.tgz",
         "integrity": "sha512-2Ac2RgzDe/cn48GvOe3M+o82pEFewD3UPbyoUHHdKasHwJKjds4fLXWf/Ux5kATBKN20oaFGu+jbElp1pos0mg==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@types/json5": "^0.0.29",
           "json5": "^1.0.2",
           "minimist": "^1.2.6",
           "strip-bom": "^3.0.0"
         }
       },
       "node_modules/tsconfig-paths/node_modules/json5": {
         "version": "1.0.2",
         "resolved": "https://registry.npmjs.org/json5/-/json5-1.0.2.tgz",
         "integrity": "sha512-g1MWMLBiz8FKi1e4w0UyVL3w+iJceWAFBAaBnnGKOpNa5f8TLktkbre1+s6oICydWAm+HRUGTmI+//xv2hvXYA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "minimist": "^1.2.0"
         },
         "bin": {
           "json5": "lib/cli.js"
         }
       },
       "node_modules/tslib": {
         "version": "2.9.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.9.1.tgz",
         "integrity": "sha512-a4Ux9VKuIMHsOS7ENbEq6hK2ZGYIT27Rtl0E4eD9KqwxhKiQeMZE/9xb3IdYwWaSOyIBQLExhQgXDTYoiCxnWA==",
         "license": "0BSD"
       },
       "node_modules/tw-animate-css": {
         "version": "1.4.0",
         "resolved": "https://registry.npmjs.org/tw-animate-css/-/tw-animate-css-1.4.0.tgz",
         "integrity": "sha512-7bziOlRqH0hJx80h/3mbicLW7o8qLsH5+RaLR2t+OHM3D0JlWGODQKQ4cxbK7WlvmUxpcj6Kgu6EKqjrGFe3QQ==",
         "license": "MIT",
         "funding": {
           "url": "https://github.com/sponsors/Wombosvideo"
         }
       },
       "node_modules/type-check": {
         "version": "0.4.0",
         "resolved": "https://registry.npmjs.org/type-check/-/type-check-0.4.0.tgz",
         "integrity": "sha512-XleUoc9uwGXqjWwXaUTZAmzMcFZ5858QA2vvx1Ur5xIcixXIP+8LnFDgRplU30us6teqdlskFfu+ae4K79Ooew==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "prelude-ls": "^1.2.1"
         },
         "engines": {
           "node": ">= 0.8.0"
         }
       },
       "node_modules/type-fest": {
         "version": "4.41.0",
         "resolved": "https://registry.npmjs.org/type-fest/-/type-fest-4.41.0.tgz",
         "integrity": "sha512-TeTSQ6H5YHvpqVwBRcnLDCBnDOHWYu7IvGbHT6N8AOymcr9PJGjc1GTtiWZTYg0NCgYwvnYWEkVChQAr9bjfwA==",
         "license": "(MIT OR CC0-1.0)",
         "engines": {
           "node": ">=16"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/typed-array-buffer": {
         "version": "1.0.3",
         "resolved": "https://registry.npmjs.org/typed-array-buffer/-/typed-array-buffer-1.0.3.tgz",
         "integrity": "sha512-nAYYwfY3qnzX30IkA6AQZjVbtK6duGontcQm1WSG1MD94YLqK0515GNApXkoxKOWMusVssAHWLh9SeaoefYFGw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bound": "^1.0.3",
           "es-errors": "^1.3.0",
           "is-typed-array": "^1.1.14"
         },
         "engines": {
           "node": ">= 0.4"
         }
       },
       "node_modules/typed-array-byte-length": {
         "version": "1.0.3",
         "resolved": "https://registry.npmjs.org/typed-array-byte-length/-/typed-array-byte-length-1.0.3.tgz",
         "integrity": "sha512-BaXgOuIxz8n8pIq3e7Atg/7s+DpiYrxn4vdot3w9KbnBhcRQq6o3xemQdIfynqSeXeDrF32x+WvfzmOjPiY9lg==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bind": "^1.0.8",
           "for-each": "^0.3.3",
           "gopd": "^1.2.0",
           "has-proto": "^1.2.0",
           "is-typed-array": "^1.1.14"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/typed-array-byte-offset": {
         "version": "1.0.5",
         "resolved": "https://registry.npmjs.org/typed-array-byte-offset/-/typed-array-byte-offset-1.0.5.tgz",
         "integrity": "sha512-0FHJvLPqZ7KJzp17O13jfsAjsqazgrxBu2zEK95PmUz8lv2+GjRuxUInCr2Rk9Dms3ihN21zJ929ZO43yJ95QQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "available-typed-arrays": "^1.0.7",
           "call-bind": "^1.0.9",
           "for-each": "^0.3.5",
           "gopd": "^1.2.0",
           "is-typed-array": "^1.1.15",
           "reflect.getprototypeof": "^1.0.10"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/typed-array-length": {
         "version": "1.0.8",
         "resolved": "https://registry.npmjs.org/typed-array-length/-/typed-array-length-1.0.8.tgz",
         "integrity": "sha512-phPGCwqr2+Qo0fwniCE8e4pKnGu/yFb5nD5Y8bf0EEeiI5GklnACYA9GFy/DrAeRrKHXvHn+1SUsOWgJp6RO+g==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bind": "^1.0.9",
           "for-each": "^0.3.5",
           "gopd": "^1.2.0",
           "is-typed-array": "^1.1.15",
           "possible-typed-array-names": "^1.1.0",
           "reflect.getprototypeof": "^1.0.10"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/typescript": {
         "version": "5.9.3",
         "resolved": "https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz",
         "integrity": "sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==",
         "dev": true,
         "license": "Apache-2.0",
         "bin": {
           "tsc": "bin/tsc",
           "tsserver": "bin/tsserver"
         },
         "engines": {
           "node": ">=14.17"
         }
       },
       "node_modules/typescript-eslint": {
         "version": "8.74.0",
         "resolved": "https://registry.npmjs.org/typescript-eslint/-/typescript-eslint-8.74.0.tgz",
         "integrity": "sha512-OsWQlsedt1ZpZXfZZMNK3m4SoQONFFcy4h/uRznsCeRfVuEic3gh4KGUs2pJJ5o0Jj0Jr7keUHQGN1Ns9aDw7Q==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@typescript-eslint/eslint-plugin": "8.74.0",
           "@typescript-eslint/parser": "8.74.0",
           "@typescript-eslint/typescript-estree": "8.74.0",
           "@typescript-eslint/utils": "8.74.0"
         },
         "engines": {
           "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/typescript-eslint"
         },
         "peerDependencies": {
           "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
           "typescript": ">=4.8.4 <6.1.0"
         }
       },
       "node_modules/unbox-primitive": {
         "version": "1.1.0",
         "resolved": "https://registry.npmjs.org/unbox-primitive/-/unbox-primitive-1.1.0.tgz",
         "integrity": "sha512-nWJ91DjeOkej/TA8pXQ3myruKpKEYgqvpw9lz4OPHj/NWFNluYrjbz9j01CJ8yKQd2g4jFoOkINCTW2I5LEEyw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bound": "^1.0.3",
           "has-bigints": "^1.0.2",
           "has-symbols": "^1.1.0",
           "which-boxed-primitive": "^1.1.1"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/undici": {
         "version": "7.30.2",
         "resolved": "https://registry.npmjs.org/undici/-/undici-7.30.2.tgz",
         "integrity": "sha512-mLyPQnHwUxaM/rideoK/+KL8DaAJLRl4aBCfmX444aCSLnIaomqPLtNRe2jdCYcsk5wZzXrDIQC8ZeYNRAYyIA==",
         "license": "MIT",
         "engines": {
           "node": ">=20.18.1"
         }
       },
       "node_modules/undici-types": {
         "version": "6.21.0",
         "resolved": "https://registry.npmjs.org/undici-types/-/undici-types-6.21.0.tgz",
         "integrity": "sha512-iwDZqg0QAGrg9Rav5H4n0M64c3mkR59cJ6wQp+7C4nI0gsmExaedaYLNO44eT4AtBBwjbTiGPMlt2Md0T9H9JQ==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/unicorn-magic": {
         "version": "0.3.0",
         "resolved": "https://registry.npmjs.org/unicorn-magic/-/unicorn-magic-0.3.0.tgz",
         "integrity": "sha512-+QBBXBCvifc56fsbuxZQ6Sic3wqqc3WWaqxs58gvJrcOuN83HGTCwz3oS5phzU9LthRNE9VrJCFCLUgHeeFnfA==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/universalify": {
         "version": "2.0.1",
         "resolved": "https://registry.npmjs.org/universalify/-/universalify-2.0.1.tgz",
         "integrity": "sha512-gptHNQghINnc/vTGIk0SOFGFNXw7JVrlRUtConJRlvaw6DuX0wO5Jeko9sWrMBhh+PsYAZ7oXAiOnf/UKogyiw==",
         "license": "MIT",
         "engines": {
           "node": ">= 10.0.0"
         }
       },
       "node_modules/unrs-resolver": {
         "version": "1.13.0",
         "resolved": "https://registry.npmjs.org/unrs-resolver/-/unrs-resolver-1.13.0.tgz",
         "integrity": "sha512-mcPQo9Vm6kXd84d/WqMiYBi2CcA57QHBX/ev5PoUEb8b2oQzUvJ6xYsfseQblnCncgnVmCZGWiFwK7KkS5JZJA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "napi-postinstall": "^0.3.7"
         },
         "funding": {
           "url": "https://opencollective.com/unrs-resolver"
         },
         "optionalDependencies": {
           "@unrs/resolver-binding-android-arm-eabi": "1.13.0",
           "@unrs/resolver-binding-android-arm64": "1.13.0",
           "@unrs/resolver-binding-darwin-arm64": "1.13.0",
           "@unrs/resolver-binding-darwin-x64": "1.13.0",
           "@unrs/resolver-binding-freebsd-x64": "1.13.0",
           "@unrs/resolver-binding-linux-arm-gnueabihf": "1.13.0",
           "@unrs/resolver-binding-linux-arm-musleabihf": "1.13.0",
           "@unrs/resolver-binding-linux-arm64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-arm64-musl": "1.13.0",
           "@unrs/resolver-binding-linux-loong64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-loong64-musl": "1.13.0",
           "@unrs/resolver-binding-linux-ppc64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-riscv64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-riscv64-musl": "1.13.0",
           "@unrs/resolver-binding-linux-s390x-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-x64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-x64-musl": "1.13.0",
           "@unrs/resolver-binding-openharmony-arm64": "1.13.0",
           "@unrs/resolver-binding-win32-arm64-msvc": "1.13.0",
           "@unrs/resolver-binding-win32-ia32-msvc": "1.13.0",
           "@unrs/resolver-binding-win32-x64-msvc": "1.13.0"
         }
       },
       "node_modules/update-browserslist-db": {
         "version": "1.4.0",
         "resolved": "https://registry.npmjs.org/update-browserslist-db/-/update-browserslist-db-1.4.0.tgz",
         "integrity": "sha512-WPJuOnjI9FWDct4fB+ej4Mz8opLaw5CDcZ2t44tFZ0vIQVYWzBhWR3mkixuUj/A7+vY4V9+ApOZ2YYLwdgq46w==",
         "funding": [
           {
             "type": "opencollective",
             "url": "https://opencollective.com/browserslist"
           },
           {
             "type": "tidelift",
             "url": "https://tidelift.com/funding/github/npm/browserslist"
           },
           {
             "type": "github",
             "url": "https://github.com/sponsors/ai"
           }
         ],
         "license": "MIT",
         "dependencies": {
           "escalade": "^3.2.0",
           "picocolors": "^1.1.1"
         },
         "bin": {
           "update-browserslist-db": "cli.js"
         },
         "peerDependencies": {
           "browserslist": ">= 4.21.0"
         }
       },
       "node_modules/uri-js": {
         "version": "4.4.1",
         "resolved": "https://registry.npmjs.org/uri-js/-/uri-js-4.4.1.tgz",
         "integrity": "sha512-7rKUyy33Q1yc98pQ1DAmLtwX109F7TIfWlW1Ydo8Wl1ii1SeHieeh0HHfPeL2fMXK6z0s8ecKs9frCuLJvndBg==",
         "dev": true,
         "license": "BSD-2-Clause",
         "dependencies": {
           "punycode": "^2.1.0"
         }
       },
       "node_modules/use-callback-ref": {
         "version": "1.3.3",
         "resolved": "https://registry.npmjs.org/use-callback-ref/-/use-callback-ref-1.3.3.tgz",
         "integrity": "sha512-jQL3lRnocaFtu3V00JToYz/4QkNWswxijDaCVNZRiRTO3HQDLsdu1ZtmIUvV4yPp+rvWm5j0y0TG/S61cuijTg==",
         "license": "MIT",
         "dependencies": {
           "tslib": "^2.0.0"
         },
         "engines": {
           "node": ">=10"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/use-intl": {
         "version": "4.15.1",
         "resolved": "https://registry.npmjs.org/use-intl/-/use-intl-4.15.1.tgz",
         "integrity": "sha512-WJwcDTRzrg4JaEu3Jl1oEEXu5fLkWh+R8jZAhEYrTWMYqGYExKAi51MwtSBZZpYa7HzqluJPx2jmEap21kQlUQ==",
         "funding": [
           {
             "type": "individual",
             "url": "https://github.com/sponsors/amannn"
           }
         ],
         "license": "MIT",
         "dependencies": {
           "@formatjs/fast-memoize": "^3.1.0",
           "@schummar/icu-type-parser": "1.21.5",
           "icu-minify": "^4.15.1",
           "intl-messageformat": "^11.1.0 || ^12.0.0"
         },
         "peerDependencies": {
           "@types/react": "^17.0.0 || ^18.0.0 || ^19.0.0",
           "react": "^17.0.0 || ^18.0.0 || >=19.0.0-rc <19.0.0 || ^19.0.0"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/use-sidecar": {
         "version": "1.1.3",
         "resolved": "https://registry.npmjs.org/use-sidecar/-/use-sidecar-1.1.3.tgz",
         "integrity": "sha512-Fedw0aZvkhynoPYlA5WXrMCAMm+nSWdZt6lzJQ7Ok8S6Q+VsHmHpRWndVRJ8Be0ZbkfPc5LRYH+5XrzXcEeLRQ==",
         "license": "MIT",
         "dependencies": {
           "detect-node-es": "^1.1.0",
           "tslib": "^2.0.0"
         },
         "engines": {
           "node": ">=10"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/util-deprecate": {
         "version": "1.0.2",
         "resolved": "https://registry.npmjs.org/util-deprecate/-/util-deprecate-1.0.2.tgz",
         "integrity": "sha512-EPD5q1uXyFxJpCrLnCc1nHnq3gOa6DZBocAIiI2TaSCA7VCJ1UJDMagCzIkXNsUYfD1daK//LTEQ8xiIbrHtcw==",
         "license": "MIT"
       },
       "node_modules/validate-npm-package-name": {
         "version": "7.0.2",
         "resolved": "https://registry.npmjs.org/validate-npm-package-name/-/validate-npm-package-name-7.0.2.tgz",
         "integrity": "sha512-hVDIBwsRruT73PbK7uP5ebUt+ezEtCmzZz3F59BSr2F6OVFnJ/6h8liuvdLrQ88Xmnk6/+xGGuq+pG9WwTuy3A==",
         "license": "ISC",
         "engines": {
           "node": "^20.17.0 || >=22.9.0"
   ```
   with
   ```text
       "node_modules/stringify-object/node_modules/is-obj": {
         "version": "3.0.0",
         "resolved": "https://registry.npmjs.org/is-obj/-/is-obj-3.0.0.tgz",
         "integrity": "sha512-IlsXEHOjtKhpN8r/tRFj2nDyTmHvcfNeu/nrRIcXE17ROeatXchkojffa1SpdqW4cr/Fj6QkEf/Gn4zf6KKvEQ==",
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/strip-ansi": {
         "version": "6.0.1",
         "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-6.0.1.tgz",
         "integrity": "sha512-Y38VPSHcqkFrCpFnQ9vuSXmquuv5oXOKpGeT6aGrr3o3Gc9AlVa6JBfUSOCnbxGGZF+/0ooI7KrPuUSztUdU5A==",
         "license": "MIT",
         "dependencies": {
           "ansi-regex": "^5.0.1"
         },
         "engines": {
           "node": ">=8"
         }
       },
       "node_modules/strip-bom": {
         "version": "3.0.0",
         "resolved": "https://registry.npmjs.org/strip-bom/-/strip-bom-3.0.0.tgz",
         "integrity": "sha512-vavAMRXOgBVNF6nyEEmL3DBK19iRpDcoIwW+swQ+CbGiu7lju6t+JklA1MHweoWtadgt4ISVUsXLyDq34ddcwA==",
         "license": "MIT",
         "engines": {
           "node": ">=4"
         }
       },
       "node_modules/strip-final-newline": {
         "version": "4.0.0",
         "resolved": "https://registry.npmjs.org/strip-final-newline/-/strip-final-newline-4.0.0.tgz",
         "integrity": "sha512-aulFJcD6YK8V1G7iRB5tigAP4TsHBZZrOV8pjV++zdUwmeV8uzbY7yn6h9MswN62adStNZFuCIx4haBnRuMDaw==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/strip-json-comments": {
         "version": "3.1.1",
         "resolved": "https://registry.npmjs.org/strip-json-comments/-/strip-json-comments-3.1.1.tgz",
         "integrity": "sha512-6fPc+R4ihwqP6N/aIv2f1gMH8lOVtWQHoqC4yK6oSDVVocumAsfCqjkXnqiYMhmMwS/mEHLp7Vehlt3ql6lEig==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=8"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/styled-jsx": {
         "version": "5.1.6",
         "resolved": "https://registry.npmjs.org/styled-jsx/-/styled-jsx-5.1.6.tgz",
         "integrity": "sha512-qSVyDTeMotdvQYoHWLNGwRFJHC+i+ZvdBRYosOFgC+Wg1vx4frN2/RG/NA7SYqqvKNLf39P2LSRA2pu6n0XYZA==",
         "license": "MIT",
         "dependencies": {
           "client-only": "0.0.1"
         },
         "engines": {
           "node": ">= 12.0.0"
         },
         "peerDependencies": {
           "react": ">= 16.8.0 || 17.x.x || ^18.0.0-0 || ^19.0.0-0"
         },
         "peerDependenciesMeta": {
           "@babel/core": {
             "optional": true
           },
           "babel-plugin-macros": {
             "optional": true
           }
         }
       },
       "node_modules/supports-color": {
         "version": "7.2.0",
         "resolved": "https://registry.npmjs.org/supports-color/-/supports-color-7.2.0.tgz",
         "integrity": "sha512-qpCAvRl9stuOHveKsn7HncJRvv501qIacKzQlO/+Lwxc9+0q2wLyv4Dfvt80/DPn2pqOBsJdDiogXGR9+OvwRw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "has-flag": "^4.0.0"
         },
         "engines": {
           "node": ">=8"
         }
       },
       "node_modules/supports-preserve-symlinks-flag": {
         "version": "1.0.0",
         "resolved": "https://registry.npmjs.org/supports-preserve-symlinks-flag/-/supports-preserve-symlinks-flag-1.0.0.tgz",
         "integrity": "sha512-ot0WnXS9fgdkgIcePe6RHNk1WA8+muPa6cSjeR3V8K27q9BB1rTE3R1p7Hv0z1ZyAc8s6Vvv8DIyWf681MAt0w==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/systeminformation": {
         "version": "5.33.28",
         "resolved": "https://registry.npmjs.org/systeminformation/-/systeminformation-5.33.28.tgz",
         "integrity": "sha512-WTUQXga/NSQvBYOT5DJPOq4O5twFc1ZPlb+PmBWv+tyC9AoUpLghZafnQjywBU2rinf+wWG7MIJ7OBCOayJZOg==",
         "license": "MIT",
         "os": [
           "darwin",
           "linux",
           "win32",
           "freebsd",
           "openbsd",
           "netbsd",
           "sunos",
           "android"
         ],
         "bin": {
           "systeminformation": "lib/cli.js"
         },
         "engines": {
           "node": ">=10.0.0"
         },
         "funding": {
           "type": "Buy me a coffee",
           "url": "https://www.buymeacoffee.com/systeminfo"
         }
       },
       "node_modules/tailwindcss": {
         "version": "4.3.3",
         "resolved": "https://registry.npmjs.org/tailwindcss/-/tailwindcss-4.3.3.tgz",
         "integrity": "sha512-gOhV3P7ufE62QDGg1zVaTgCR+EtPv92k2nIhVcVKcLmxT1sUBsQGhnZj175j+MqRt4zLF7ic+sCYjfhxMxj7YQ==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/tapable": {
         "version": "2.3.4",
         "resolved": "https://registry.npmjs.org/tapable/-/tapable-2.3.4.tgz",
         "integrity": "sha512-NHFiWnAbMJxNNpBwiO7jJVGDuqMxT9/oV8v57RR+fgBQShkJil5inGD8/xWy0hjLyHQyX1tu27QANhlz3KBqCg==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=6"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/webpack"
         }
       },
       "node_modules/tiny-invariant": {
         "version": "1.3.3",
         "resolved": "https://registry.npmjs.org/tiny-invariant/-/tiny-invariant-1.3.3.tgz",
         "integrity": "sha512-+FbBPE1o9QAYvviau/qC5SE3caw21q3xkvWKBtja5vgqOWIHHJ3ioaq1VPfn/Szqctz2bU/oYeKd9/z5BL+PVg==",
         "license": "MIT"
       },
       "node_modules/tinybench": {
         "version": "2.9.0",
         "resolved": "https://registry.npmjs.org/tinybench/-/tinybench-2.9.0.tgz",
         "integrity": "sha512-0+DUvqWMValLmha6lr4kD8iAMK1HzV0/aKnCtWb9v9641TnP/MFb7Pc2bxoxQjTXAErryXVgUOfv2YqNllqGeg==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/tinyexec": {
         "version": "1.4.0",
         "resolved": "https://registry.npmjs.org/tinyexec/-/tinyexec-1.4.0.tgz",
         "integrity": "sha512-PV6lIcJQh57aFeJDwx16JNHmgFRh5xguzallrDW1qe8nAghYgr5MKz2K5k7wEyV/ygZhdnIAP8+HZSarHPBCsg==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=18"
         }
       },
       "node_modules/tinyglobby": {
         "version": "0.2.17",
         "resolved": "https://registry.npmjs.org/tinyglobby/-/tinyglobby-0.2.17.tgz",
         "integrity": "sha512-wXR/dYpcqKmfWpEdZjiKJOwCNFndD0DMnrW/cYjVGttEkBfVgcLFHoNrlj47mjOVic9yyNu65alsgF4NQyTa2g==",
         "license": "MIT",
         "dependencies": {
           "fdir": "^6.5.0",
           "picomatch": "^4.0.4"
         },
         "engines": {
           "node": ">=12.0.0"
         },
         "funding": {
           "url": "https://github.com/sponsors/SuperchupuDev"
         }
       },
       "node_modules/tinyglobby/node_modules/fdir": {
         "version": "6.5.0",
         "resolved": "https://registry.npmjs.org/fdir/-/fdir-6.5.0.tgz",
         "integrity": "sha512-tIbYtZbucOs0BRGqPJkshJUYdL+SDH7dVM8gjy+ERp3WAUjLEFJE+02kanyHtwjWOnwrKYBiwAmM0p4kLJAnXg==",
         "license": "MIT",
         "engines": {
           "node": ">=12.0.0"
         },
         "peerDependencies": {
           "picomatch": "^3 || ^4"
         },
         "peerDependenciesMeta": {
           "picomatch": {
             "optional": true
           }
         }
       },
       "node_modules/tinyglobby/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/jonschlinkert"
         }
       },
       "node_modules/tinyrainbow": {
         "version": "3.2.0",
         "resolved": "https://registry.npmjs.org/tinyrainbow/-/tinyrainbow-3.2.0.tgz",
         "integrity": "sha512-LgO3D9yZJjApUiuUfl9iFAwrtaX4+lok3wJIqttGoKCHlWUqHqbQpnxCf82L8FjgKsh4iGo78hqJwgL8F6To2A==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=14.0.0"
         }
       },
       "node_modules/to-regex-range": {
         "version": "5.0.1",
         "resolved": "https://registry.npmjs.org/to-regex-range/-/to-regex-range-5.0.1.tgz",
         "integrity": "sha512-65P7iz6X5yEr1cwcgvQxbbIw7Uk3gOy5dIdtZ4rDveLqhrdJP+Li/Hx6tyK0NEb+2GCyneCMJiGqrADCSNk8sQ==",
         "license": "MIT",
         "dependencies": {
           "is-number": "^7.0.0"
         },
         "engines": {
           "node": ">=8.0"
         }
       },
       "node_modules/ts-api-utils": {
         "version": "2.5.0",
         "resolved": "https://registry.npmjs.org/ts-api-utils/-/ts-api-utils-2.5.0.tgz",
         "integrity": "sha512-OJ/ibxhPlqrMM0UiNHJ/0CKQkoKF243/AEmplt3qpRgkW8VG7IfOS41h7V8TjITqdByHzrjcS/2si+y4lIh8NA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=18.12"
         },
         "peerDependencies": {
           "typescript": ">=4.8.4"
         }
       },
       "node_modules/ts-morph": {
         "version": "28.0.0",
         "resolved": "https://registry.npmjs.org/ts-morph/-/ts-morph-28.0.0.tgz",
         "integrity": "sha512-Wp3tnZ2bzwxyTZMtgWVzXDfm7lB1Drz+y9DmmYH/L702PQhPyVrp3pkou3yIz4qjS14GY9kcpmLiOOMvl8oG1g==",
         "license": "MIT",
         "dependencies": {
           "@ts-morph/common": "~0.29.0",
           "code-block-writer": "^13.0.3"
         }
       },
       "node_modules/tsconfig-paths": {
         "version": "3.15.0",
         "resolved": "https://registry.npmjs.org/tsconfig-paths/-/tsconfig-paths-3.15.0.tgz",
         "integrity": "sha512-2Ac2RgzDe/cn48GvOe3M+o82pEFewD3UPbyoUHHdKasHwJKjds4fLXWf/Ux5kATBKN20oaFGu+jbElp1pos0mg==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@types/json5": "^0.0.29",
           "json5": "^1.0.2",
           "minimist": "^1.2.6",
           "strip-bom": "^3.0.0"
         }
       },
       "node_modules/tsconfig-paths/node_modules/json5": {
         "version": "1.0.2",
         "resolved": "https://registry.npmjs.org/json5/-/json5-1.0.2.tgz",
         "integrity": "sha512-g1MWMLBiz8FKi1e4w0UyVL3w+iJceWAFBAaBnnGKOpNa5f8TLktkbre1+s6oICydWAm+HRUGTmI+//xv2hvXYA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "minimist": "^1.2.0"
         },
         "bin": {
           "json5": "lib/cli.js"
         }
       },
       "node_modules/tslib": {
         "version": "2.9.1",
         "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.9.1.tgz",
         "integrity": "sha512-a4Ux9VKuIMHsOS7ENbEq6hK2ZGYIT27Rtl0E4eD9KqwxhKiQeMZE/9xb3IdYwWaSOyIBQLExhQgXDTYoiCxnWA==",
         "license": "0BSD"
       },
       "node_modules/tw-animate-css": {
         "version": "1.4.0",
         "resolved": "https://registry.npmjs.org/tw-animate-css/-/tw-animate-css-1.4.0.tgz",
         "integrity": "sha512-7bziOlRqH0hJx80h/3mbicLW7o8qLsH5+RaLR2t+OHM3D0JlWGODQKQ4cxbK7WlvmUxpcj6Kgu6EKqjrGFe3QQ==",
         "license": "MIT",
         "funding": {
           "url": "https://github.com/sponsors/Wombosvideo"
         }
       },
       "node_modules/type-check": {
         "version": "0.4.0",
         "resolved": "https://registry.npmjs.org/type-check/-/type-check-0.4.0.tgz",
         "integrity": "sha512-XleUoc9uwGXqjWwXaUTZAmzMcFZ5858QA2vvx1Ur5xIcixXIP+8LnFDgRplU30us6teqdlskFfu+ae4K79Ooew==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "prelude-ls": "^1.2.1"
         },
         "engines": {
           "node": ">= 0.8.0"
         }
       },
       "node_modules/type-fest": {
         "version": "4.41.0",
         "resolved": "https://registry.npmjs.org/type-fest/-/type-fest-4.41.0.tgz",
         "integrity": "sha512-TeTSQ6H5YHvpqVwBRcnLDCBnDOHWYu7IvGbHT6N8AOymcr9PJGjc1GTtiWZTYg0NCgYwvnYWEkVChQAr9bjfwA==",
         "license": "(MIT OR CC0-1.0)",
         "engines": {
           "node": ">=16"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/typed-array-buffer": {
         "version": "1.0.3",
         "resolved": "https://registry.npmjs.org/typed-array-buffer/-/typed-array-buffer-1.0.3.tgz",
         "integrity": "sha512-nAYYwfY3qnzX30IkA6AQZjVbtK6duGontcQm1WSG1MD94YLqK0515GNApXkoxKOWMusVssAHWLh9SeaoefYFGw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bound": "^1.0.3",
           "es-errors": "^1.3.0",
           "is-typed-array": "^1.1.14"
         },
         "engines": {
           "node": ">= 0.4"
         }
       },
       "node_modules/typed-array-byte-length": {
         "version": "1.0.3",
         "resolved": "https://registry.npmjs.org/typed-array-byte-length/-/typed-array-byte-length-1.0.3.tgz",
         "integrity": "sha512-BaXgOuIxz8n8pIq3e7Atg/7s+DpiYrxn4vdot3w9KbnBhcRQq6o3xemQdIfynqSeXeDrF32x+WvfzmOjPiY9lg==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bind": "^1.0.8",
           "for-each": "^0.3.3",
           "gopd": "^1.2.0",
           "has-proto": "^1.2.0",
           "is-typed-array": "^1.1.14"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/typed-array-byte-offset": {
         "version": "1.0.5",
         "resolved": "https://registry.npmjs.org/typed-array-byte-offset/-/typed-array-byte-offset-1.0.5.tgz",
         "integrity": "sha512-0FHJvLPqZ7KJzp17O13jfsAjsqazgrxBu2zEK95PmUz8lv2+GjRuxUInCr2Rk9Dms3ihN21zJ929ZO43yJ95QQ==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "available-typed-arrays": "^1.0.7",
           "call-bind": "^1.0.9",
           "for-each": "^0.3.5",
           "gopd": "^1.2.0",
           "is-typed-array": "^1.1.15",
           "reflect.getprototypeof": "^1.0.10"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/typed-array-length": {
         "version": "1.0.8",
         "resolved": "https://registry.npmjs.org/typed-array-length/-/typed-array-length-1.0.8.tgz",
         "integrity": "sha512-phPGCwqr2+Qo0fwniCE8e4pKnGu/yFb5nD5Y8bf0EEeiI5GklnACYA9GFy/DrAeRrKHXvHn+1SUsOWgJp6RO+g==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bind": "^1.0.9",
           "for-each": "^0.3.5",
           "gopd": "^1.2.0",
           "is-typed-array": "^1.1.15",
           "possible-typed-array-names": "^1.1.0",
           "reflect.getprototypeof": "^1.0.10"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/typescript": {
         "version": "5.9.3",
         "resolved": "https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz",
         "integrity": "sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==",
         "dev": true,
         "license": "Apache-2.0",
         "bin": {
           "tsc": "bin/tsc",
           "tsserver": "bin/tsserver"
         },
         "engines": {
           "node": ">=14.17"
         }
       },
       "node_modules/typescript-eslint": {
         "version": "8.74.0",
         "resolved": "https://registry.npmjs.org/typescript-eslint/-/typescript-eslint-8.74.0.tgz",
         "integrity": "sha512-OsWQlsedt1ZpZXfZZMNK3m4SoQONFFcy4h/uRznsCeRfVuEic3gh4KGUs2pJJ5o0Jj0Jr7keUHQGN1Ns9aDw7Q==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@typescript-eslint/eslint-plugin": "8.74.0",
           "@typescript-eslint/parser": "8.74.0",
           "@typescript-eslint/typescript-estree": "8.74.0",
           "@typescript-eslint/utils": "8.74.0"
         },
         "engines": {
           "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/typescript-eslint"
         },
         "peerDependencies": {
           "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
           "typescript": ">=4.8.4 <6.1.0"
         }
       },
       "node_modules/unbash": {
         "version": "6.0.5",
         "resolved": "https://registry.npmjs.org/unbash/-/unbash-6.0.5.tgz",
         "integrity": "sha512-5P8o+nYRueKpHxmemofYqZRZCSWAi+Tqy31MQS8l/sT54Z+Axn55N9CnWPo19BxxJD4wYYf6RqlcURhWkrFXew==",
         "dev": true,
         "license": "ISC",
         "engines": {
           "node": ">=14"
         }
       },
       "node_modules/unbox-primitive": {
         "version": "1.1.0",
         "resolved": "https://registry.npmjs.org/unbox-primitive/-/unbox-primitive-1.1.0.tgz",
         "integrity": "sha512-nWJ91DjeOkej/TA8pXQ3myruKpKEYgqvpw9lz4OPHj/NWFNluYrjbz9j01CJ8yKQd2g4jFoOkINCTW2I5LEEyw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "call-bound": "^1.0.3",
           "has-bigints": "^1.0.2",
           "has-symbols": "^1.1.0",
           "which-boxed-primitive": "^1.1.1"
         },
         "engines": {
           "node": ">= 0.4"
         },
         "funding": {
           "url": "https://github.com/sponsors/ljharb"
         }
       },
       "node_modules/undici": {
         "version": "7.30.2",
         "resolved": "https://registry.npmjs.org/undici/-/undici-7.30.2.tgz",
         "integrity": "sha512-mLyPQnHwUxaM/rideoK/+KL8DaAJLRl4aBCfmX444aCSLnIaomqPLtNRe2jdCYcsk5wZzXrDIQC8ZeYNRAYyIA==",
         "license": "MIT",
         "engines": {
           "node": ">=20.18.1"
         }
       },
       "node_modules/undici-types": {
         "version": "6.21.0",
         "resolved": "https://registry.npmjs.org/undici-types/-/undici-types-6.21.0.tgz",
         "integrity": "sha512-iwDZqg0QAGrg9Rav5H4n0M64c3mkR59cJ6wQp+7C4nI0gsmExaedaYLNO44eT4AtBBwjbTiGPMlt2Md0T9H9JQ==",
         "dev": true,
         "license": "MIT"
       },
       "node_modules/unicorn-magic": {
         "version": "0.3.0",
         "resolved": "https://registry.npmjs.org/unicorn-magic/-/unicorn-magic-0.3.0.tgz",
         "integrity": "sha512-+QBBXBCvifc56fsbuxZQ6Sic3wqqc3WWaqxs58gvJrcOuN83HGTCwz3oS5phzU9LthRNE9VrJCFCLUgHeeFnfA==",
         "license": "MIT",
         "engines": {
           "node": ">=18"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/universalify": {
         "version": "2.0.1",
         "resolved": "https://registry.npmjs.org/universalify/-/universalify-2.0.1.tgz",
         "integrity": "sha512-gptHNQghINnc/vTGIk0SOFGFNXw7JVrlRUtConJRlvaw6DuX0wO5Jeko9sWrMBhh+PsYAZ7oXAiOnf/UKogyiw==",
         "license": "MIT",
         "engines": {
           "node": ">= 10.0.0"
         }
       },
       "node_modules/unrs-resolver": {
         "version": "1.13.0",
         "resolved": "https://registry.npmjs.org/unrs-resolver/-/unrs-resolver-1.13.0.tgz",
         "integrity": "sha512-mcPQo9Vm6kXd84d/WqMiYBi2CcA57QHBX/ev5PoUEb8b2oQzUvJ6xYsfseQblnCncgnVmCZGWiFwK7KkS5JZJA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "napi-postinstall": "^0.3.7"
         },
         "funding": {
           "url": "https://opencollective.com/unrs-resolver"
         },
         "optionalDependencies": {
           "@unrs/resolver-binding-android-arm-eabi": "1.13.0",
           "@unrs/resolver-binding-android-arm64": "1.13.0",
           "@unrs/resolver-binding-darwin-arm64": "1.13.0",
           "@unrs/resolver-binding-darwin-x64": "1.13.0",
           "@unrs/resolver-binding-freebsd-x64": "1.13.0",
           "@unrs/resolver-binding-linux-arm-gnueabihf": "1.13.0",
           "@unrs/resolver-binding-linux-arm-musleabihf": "1.13.0",
           "@unrs/resolver-binding-linux-arm64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-arm64-musl": "1.13.0",
           "@unrs/resolver-binding-linux-loong64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-loong64-musl": "1.13.0",
           "@unrs/resolver-binding-linux-ppc64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-riscv64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-riscv64-musl": "1.13.0",
           "@unrs/resolver-binding-linux-s390x-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-x64-gnu": "1.13.0",
           "@unrs/resolver-binding-linux-x64-musl": "1.13.0",
           "@unrs/resolver-binding-openharmony-arm64": "1.13.0",
           "@unrs/resolver-binding-win32-arm64-msvc": "1.13.0",
           "@unrs/resolver-binding-win32-ia32-msvc": "1.13.0",
           "@unrs/resolver-binding-win32-x64-msvc": "1.13.0"
         }
       },
       "node_modules/update-browserslist-db": {
         "version": "1.4.0",
         "resolved": "https://registry.npmjs.org/update-browserslist-db/-/update-browserslist-db-1.4.0.tgz",
         "integrity": "sha512-WPJuOnjI9FWDct4fB+ej4Mz8opLaw5CDcZ2t44tFZ0vIQVYWzBhWR3mkixuUj/A7+vY4V9+ApOZ2YYLwdgq46w==",
         "funding": [
           {
             "type": "opencollective",
             "url": "https://opencollective.com/browserslist"
           },
           {
             "type": "tidelift",
             "url": "https://tidelift.com/funding/github/npm/browserslist"
           },
           {
             "type": "github",
             "url": "https://github.com/sponsors/ai"
           }
         ],
         "license": "MIT",
         "dependencies": {
           "escalade": "^3.2.0",
           "picocolors": "^1.1.1"
         },
         "bin": {
           "update-browserslist-db": "cli.js"
         },
         "peerDependencies": {
           "browserslist": ">= 4.21.0"
         }
       },
       "node_modules/uri-js": {
         "version": "4.4.1",
         "resolved": "https://registry.npmjs.org/uri-js/-/uri-js-4.4.1.tgz",
         "integrity": "sha512-7rKUyy33Q1yc98pQ1DAmLtwX109F7TIfWlW1Ydo8Wl1ii1SeHieeh0HHfPeL2fMXK6z0s8ecKs9frCuLJvndBg==",
         "dev": true,
         "license": "BSD-2-Clause",
         "dependencies": {
           "punycode": "^2.1.0"
         }
       },
       "node_modules/use-callback-ref": {
         "version": "1.3.3",
         "resolved": "https://registry.npmjs.org/use-callback-ref/-/use-callback-ref-1.3.3.tgz",
         "integrity": "sha512-jQL3lRnocaFtu3V00JToYz/4QkNWswxijDaCVNZRiRTO3HQDLsdu1ZtmIUvV4yPp+rvWm5j0y0TG/S61cuijTg==",
         "license": "MIT",
         "dependencies": {
           "tslib": "^2.0.0"
         },
         "engines": {
           "node": ">=10"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/use-intl": {
         "version": "4.15.1",
         "resolved": "https://registry.npmjs.org/use-intl/-/use-intl-4.15.1.tgz",
         "integrity": "sha512-WJwcDTRzrg4JaEu3Jl1oEEXu5fLkWh+R8jZAhEYrTWMYqGYExKAi51MwtSBZZpYa7HzqluJPx2jmEap21kQlUQ==",
         "funding": [
           {
             "type": "individual",
             "url": "https://github.com/sponsors/amannn"
           }
         ],
         "license": "MIT",
         "dependencies": {
           "@formatjs/fast-memoize": "^3.1.0",
           "@schummar/icu-type-parser": "1.21.5",
           "icu-minify": "^4.15.1",
           "intl-messageformat": "^11.1.0 || ^12.0.0"
         },
         "peerDependencies": {
           "@types/react": "^17.0.0 || ^18.0.0 || ^19.0.0",
           "react": "^17.0.0 || ^18.0.0 || >=19.0.0-rc <19.0.0 || ^19.0.0"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/use-sidecar": {
         "version": "1.1.3",
         "resolved": "https://registry.npmjs.org/use-sidecar/-/use-sidecar-1.1.3.tgz",
         "integrity": "sha512-Fedw0aZvkhynoPYlA5WXrMCAMm+nSWdZt6lzJQ7Ok8S6Q+VsHmHpRWndVRJ8Be0ZbkfPc5LRYH+5XrzXcEeLRQ==",
         "license": "MIT",
         "dependencies": {
           "detect-node-es": "^1.1.0",
           "tslib": "^2.0.0"
         },
         "engines": {
           "node": ">=10"
         },
         "peerDependencies": {
           "@types/react": "*",
           "react": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0 || ^19.0.0-rc"
         },
         "peerDependenciesMeta": {
           "@types/react": {
             "optional": true
           }
         }
       },
       "node_modules/util-deprecate": {
         "version": "1.0.2",
         "resolved": "https://registry.npmjs.org/util-deprecate/-/util-deprecate-1.0.2.tgz",
         "integrity": "sha512-EPD5q1uXyFxJpCrLnCc1nHnq3gOa6DZBocAIiI2TaSCA7VCJ1UJDMagCzIkXNsUYfD1daK//LTEQ8xiIbrHtcw==",
         "license": "MIT"
       },
       "node_modules/validate-npm-package-name": {
         "version": "7.0.2",
         "resolved": "https://registry.npmjs.org/validate-npm-package-name/-/validate-npm-package-name-7.0.2.tgz",
         "integrity": "sha512-hVDIBwsRruT73PbK7uP5ebUt+ezEtCmzZz3F59BSr2F6OVFnJ/6h8liuvdLrQ88Xmnk6/+xGGuq+pG9WwTuy3A==",
         "license": "ISC",
         "engines": {
           "node": "^20.17.0 || >=22.9.0"
         }
       },
       "node_modules/vite": {
         "version": "8.4.0",
         "resolved": "https://registry.npmjs.org/vite/-/vite-8.4.0.tgz",
         "integrity": "sha512-X2nUJg+9cutlz3hzqyO6p+WTwk9H257DjwAEf9EQYUFrQbDItmetadi9gYmb+l7VDy4r3VXLUnmLTwuPmzejDw==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "lightningcss": "^1.33.0",
           "picomatch": "^4.0.7",
           "postcss": "^8.5.33",
           "rolldown": "~1.3.2",
           "tinyglobby": "^0.2.17"
         },
         "bin": {
           "vite": "bin/vite.js"
         },
         "engines": {
           "node": "^20.19.0 || >=22.12.0"
         },
         "funding": {
           "url": "https://github.com/vitejs/vite?sponsor=1"
         },
         "optionalDependencies": {
           "fsevents": "~2.3.3",
           "napi-windows-process-start-time": "^0.1.0"
         },
         "peerDependencies": {
           "@types/node": "^20.19.0 || >=22.12.0",
           "@vitejs/devtools": "^0.7.1 || ^0.8.0",
           "esbuild": "^0.27.0 || ^0.28.0",
           "jiti": ">=1.21.0",
           "less": "^4.0.0",
           "sass": "^1.70.0",
           "sass-embedded": "^1.70.0",
           "stylus": ">=0.54.8",
           "sugarss": "^5.0.0",
           "terser": "^5.16.0",
           "tsx": "^4.8.1",
           "yaml": "^2.4.2"
         },
         "peerDependenciesMeta": {
           "@types/node": {
             "optional": true
           },
           "@vitejs/devtools": {
             "optional": true
           },
           "esbuild": {
             "optional": true
           },
           "jiti": {
             "optional": true
           },
           "less": {
             "optional": true
           },
           "sass": {
             "optional": true
           },
           "sass-embedded": {
             "optional": true
           },
           "stylus": {
             "optional": true
           },
           "sugarss": {
             "optional": true
           },
           "terser": {
             "optional": true
           },
           "tsx": {
             "optional": true
           },
           "yaml": {
             "optional": true
           }
         }
       },
       "node_modules/vite/node_modules/lightningcss": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss/-/lightningcss-1.33.0.tgz",
         "integrity": "sha512-WkUDrojuJs0xkgGf2udWxa3yGBRxPtxUkB79i6aCZLRgc7PM8fZe9TosfPDcvEpQZbuFASnHYmRLBLUbmLOIIA==",
         "dev": true,
         "license": "MPL-2.0",
         "dependencies": {
           "detect-libc": "^2.0.3"
         },
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         },
         "optionalDependencies": {
           "lightningcss-android-arm64": "1.33.0",
           "lightningcss-darwin-arm64": "1.33.0",
           "lightningcss-darwin-x64": "1.33.0",
           "lightningcss-freebsd-x64": "1.33.0",
           "lightningcss-linux-arm-gnueabihf": "1.33.0",
           "lightningcss-linux-arm64-gnu": "1.33.0",
           "lightningcss-linux-arm64-musl": "1.33.0",
           "lightningcss-linux-x64-gnu": "1.33.0",
           "lightningcss-linux-x64-musl": "1.33.0",
           "lightningcss-win32-arm64-msvc": "1.33.0",
           "lightningcss-win32-x64-msvc": "1.33.0"
         }
       },
       "node_modules/vite/node_modules/lightningcss-android-arm64": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-android-arm64/-/lightningcss-android-arm64-1.33.0.tgz",
         "integrity": "sha512-gEpRTalKdosp4Bb8qWtc2iOgE5SeIHlpS1up9bFq2wAyYhl1UdTObYiHe98zEM9SQvSoqQZ1IQD0JNpg3Ml5pg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "android"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-darwin-arm64": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-darwin-arm64/-/lightningcss-darwin-arm64-1.33.0.tgz",
         "integrity": "sha512-Sciaz8eenNTKn9b3t7+xr0ipTp9YxKQY4npwQ3mrRuL0BAVHBLyZxofhaKBAVtzmtRZ/zTyo0/to4B1uWG/Djg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-darwin-x64": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-darwin-x64/-/lightningcss-darwin-x64-1.33.0.tgz",
         "integrity": "sha512-Z5UPAxzrjlWNNyGy6i65cJzzvgJ5D3T6wMvs+gWpY9d7qRhANrxqAp6LhxIgZhWEw18RfJTGcRxjuLIBr+m8XQ==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "darwin"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-freebsd-x64": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-freebsd-x64/-/lightningcss-freebsd-x64-1.33.0.tgz",
         "integrity": "sha512-QQM/Ti/hQajJwCY+RiWuCZ9sdtI/XQk7nDK5vC8kkdwixezOlDgvDx7+RT+QjK6FcFT4MpsuoBnHIo/O3StRRg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "freebsd"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-linux-arm-gnueabihf": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-linux-arm-gnueabihf/-/lightningcss-linux-arm-gnueabihf-1.33.0.tgz",
         "integrity": "sha512-N7FVBe6iS24MlM6R/4RBTxGhQheZGs7tiQ9U32UtF75NzP5Q7xWPRqLBCKxlRQRk3rY1jCIPLzx7WzOhuUIRLQ==",
         "cpu": [
           "arm"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-linux-arm64-gnu": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-linux-arm64-gnu/-/lightningcss-linux-arm64-gnu-1.33.0.tgz",
         "integrity": "sha512-j2v/itmy4HlNxlc6voKXYgBqNi0Ng2LShg4z7GufpEgs05P+2suBVyi9I6YHq5uoVFx9ETin3eCEhLVyXGQnKg==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-linux-arm64-musl": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-linux-arm64-musl/-/lightningcss-linux-arm64-musl-1.33.0.tgz",
         "integrity": "sha512-yiO5ROMuYQgXbC60yjZU5CYSFZGKXL0HFATXt9mHJn1+zW55oCtMI9NfcVhYLMFDL7gV7oBPon/EmMMGg2OvtQ==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-linux-x64-gnu": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-linux-x64-gnu/-/lightningcss-linux-x64-gnu-1.33.0.tgz",
         "integrity": "sha512-ar+Ju7LmcN0Jo4FpL4hpFybwNG9/3A/Br5KW2n2jyODg3MEZXaDYADdemoNS+BDNfMgKvylJLj4S5tyRActuAg==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "glibc"
         ],
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-linux-x64-musl": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-linux-x64-musl/-/lightningcss-linux-x64-musl-1.33.0.tgz",
         "integrity": "sha512-RYiYbkokw0trfKqqzfF55lginwEPrD3OJDfTuJzFs1MK6iFnDenaz1fqLLtX4ITG3OktJQXOeTaw1awrBAlZPw==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "libc": [
           "musl"
         ],
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "linux"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-win32-arm64-msvc": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-win32-arm64-msvc/-/lightningcss-win32-arm64-msvc-1.33.0.tgz",
         "integrity": "sha512-1K+MPfLSFVpphzpdbfkhlWk6wBrTObBzS2T6db10PNOZgR9GoVsAWzwNyuhUYYbTp23j+4RrncfujZ4uAzXvwA==",
         "cpu": [
           "arm64"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/lightningcss-win32-x64-msvc": {
         "version": "1.33.0",
         "resolved": "https://registry.npmjs.org/lightningcss-win32-x64-msvc/-/lightningcss-win32-x64-msvc-1.33.0.tgz",
         "integrity": "sha512-OlEICDx/Xl0FqSp4bry8zFnCvGpig3Gl4gCquvYwHuqJKEC1+n9NgDniFvqHGmMv1ZkqDJrDqKKSykTDX+ehuA==",
         "cpu": [
           "x64"
         ],
         "dev": true,
         "license": "MPL-2.0",
         "optional": true,
         "os": [
           "win32"
         ],
         "engines": {
           "node": ">= 12.0.0"
         },
         "funding": {
           "type": "opencollective",
           "url": "https://opencollective.com/parcel"
         }
       },
       "node_modules/vite/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/jonschlinkert"
         }
       },
       "node_modules/vite/node_modules/postcss": {
         "version": "8.5.34",
         "resolved": "https://registry.npmjs.org/postcss/-/postcss-8.5.34.tgz",
         "integrity": "sha512-P1Qzj0XXZjMda74C7qiVnBG90UKNbyNUAOeQRBW8X63RsIMV57gevRqjnkELdwtZ/S2/uQFksJhmwuN8xShLPw==",
         "dev": true,
         "funding": [
           {
             "type": "opencollective",
             "url": "https://opencollective.com/postcss/"
           },
           {
             "type": "tidelift",
             "url": "https://tidelift.com/funding/github/npm/postcss"
           },
           {
             "type": "github",
             "url": "https://github.com/sponsors/ai"
           }
         ],
         "license": "MIT",
         "dependencies": {
           "nanoid": "^3.3.20",
           "picocolors": "^1.1.1",
           "source-map-js": "^1.2.4"
         },
         "engines": {
           "node": "^10 || ^12 || >=14"
         }
       },
       "node_modules/vitest": {
         "version": "4.1.12",
         "resolved": "https://registry.npmjs.org/vitest/-/vitest-4.1.12.tgz",
         "integrity": "sha512-5eWdz2yb3ajxWF3C8C4TjkXl7FGm3n2E/VlazALrQHzK7nYMSGFnCZto0bbPNl77AwkOZVLk0YnBAejUu0NiWA==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "@vitest/expect": "4.1.12",
           "@vitest/mocker": "4.1.12",
           "@vitest/pretty-format": "4.1.12",
           "@vitest/runner": "4.1.12",
           "@vitest/snapshot": "4.1.12",
           "@vitest/spy": "4.1.12",
           "@vitest/utils": "4.1.12",
           "es-module-lexer": "^2.0.0",
           "expect-type": "^1.3.0",
           "magic-string": "^0.30.21",
           "obug": "^2.1.1",
           "pathe": "^2.0.3",
           "picomatch": "^4.0.3",
           "std-env": "^4.0.0-rc.1",
           "tinybench": "^2.9.0",
           "tinyexec": "^1.0.2",
           "tinyglobby": "^0.2.15",
           "tinyrainbow": "^3.1.0",
           "vite": "^6.0.0 || ^7.0.0 || ^8.0.0",
           "why-is-node-running": "^2.3.0"
         },
         "bin": {
           "vitest": "vitest.mjs"
         },
         "engines": {
           "node": "^20.0.0 || ^22.0.0 || >=24.0.0"
         },
         "funding": {
           "url": "https://opencollective.com/vitest"
         },
         "peerDependencies": {
           "@edge-runtime/vm": "*",
           "@opentelemetry/api": "^1.9.0",
           "@types/node": "^20.0.0 || ^22.0.0 || >=24.0.0",
           "@vitest/browser-playwright": "4.1.12",
           "@vitest/browser-preview": "4.1.12",
           "@vitest/browser-webdriverio": "^4.1.11",
           "@vitest/coverage-istanbul": "4.1.12",
           "@vitest/coverage-v8": "4.1.12",
           "@vitest/ui": "4.1.12",
           "happy-dom": "*",
           "jsdom": "*",
           "vite": "^6.0.0 || ^7.0.0 || ^8.0.0"
         },
         "peerDependenciesMeta": {
           "@edge-runtime/vm": {
             "optional": true
           },
           "@opentelemetry/api": {
             "optional": true
           },
           "@types/node": {
             "optional": true
           },
           "@vitest/browser-playwright": {
             "optional": true
           },
           "@vitest/browser-preview": {
             "optional": true
           },
           "@vitest/browser-webdriverio": {
             "optional": true
           },
           "@vitest/coverage-istanbul": {
             "optional": true
           },
           "@vitest/coverage-v8": {
             "optional": true
           },
           "@vitest/ui": {
             "optional": true
           },
           "happy-dom": {
             "optional": true
           },
           "jsdom": {
             "optional": true
           },
           "vite": {
             "optional": false
           }
         }
       },
       "node_modules/vitest/node_modules/picomatch": {
         "version": "4.0.7",
         "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
         "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=12"
         },
         "funding": {
           "url": "https://github.com/sponsors/jonschlinkert"
         }
       },
       "node_modules/walk-up-path": {
         "version": "4.0.0",
         "resolved": "https://registry.npmjs.org/walk-up-path/-/walk-up-path-4.0.0.tgz",
         "integrity": "sha512-3hu+tD8YzSLGuFYtPRb48vdhKMi0KQV5sn+uWr8+7dMEq/2G/dtLrdDinkLjqq5TIbIBjYJ4Ax/n3YiaW7QM8A==",
         "dev": true,
         "license": "ISC",
         "engines": {
           "node": "20 || >=22"
   ```

   z) replace the lines
   ```text
       "node_modules/word-wrap": {
         "version": "1.2.5",
         "resolved": "https://registry.npmjs.org/word-wrap/-/word-wrap-1.2.5.tgz",
         "integrity": "sha512-BN22B5eaMMI9UMtjrGd5g5eCYPpCPDUy0FJXbYsaT5zYxjFOckS53SQDE3pWkVoWpHXVb3BrYcEN4Twa55B5cA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=0.10.0"
         }
       },
       "node_modules/wsl-utils": {
         "version": "1.0.1",
         "resolved": "https://registry.npmjs.org/wsl-utils/-/wsl-utils-1.0.1.tgz",
         "integrity": "sha512-c16PKLIRxBYpR3jSWsdS7SFp0COm5SOQdiFjY818dYFHJbMGuLBszpF07LBWmOS1uzrHa9VGdynsEgoeKy0oOQ==",
         "license": "MIT",
         "dependencies": {
           "is-wsl": "^3.1.0",
           "powershell-utils": "^0.2.0"
         },
         "engines": {
           "node": ">=20"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/yallist": {
         "version": "3.1.1",
         "resolved": "https://registry.npmjs.org/yallist/-/yallist-3.1.1.tgz",
         "integrity": "sha512-a4UGQaWPH59mOXUYnAG2ewncQS4i4F43Tv3JoAM+s2VDAmS9NsK8GpDMLrCHPksFT7h3K6TOoUNn2pb7RoXx4g==",
         "license": "ISC"
       },
   ```
   with
   ```text
       "node_modules/why-is-node-running": {
         "version": "2.3.0",
         "resolved": "https://registry.npmjs.org/why-is-node-running/-/why-is-node-running-2.3.0.tgz",
         "integrity": "sha512-hUrmaWBdVDcxvYqnyh09zunKzROWjbZTiNy8dBEjkS7ehEDQibXJ7XvlmtbwuTclUiIyN+CyXQD4Vmko8fNm8w==",
         "dev": true,
         "license": "MIT",
         "dependencies": {
           "siginfo": "^2.0.0",
           "stackback": "0.0.2"
         },
         "bin": {
           "why-is-node-running": "cli.js"
         },
         "engines": {
           "node": ">=8"
         }
       },
       "node_modules/word-wrap": {
         "version": "1.2.5",
         "resolved": "https://registry.npmjs.org/word-wrap/-/word-wrap-1.2.5.tgz",
         "integrity": "sha512-BN22B5eaMMI9UMtjrGd5g5eCYPpCPDUy0FJXbYsaT5zYxjFOckS53SQDE3pWkVoWpHXVb3BrYcEN4Twa55B5cA==",
         "dev": true,
         "license": "MIT",
         "engines": {
           "node": ">=0.10.0"
         }
       },
       "node_modules/wsl-utils": {
         "version": "1.0.1",
         "resolved": "https://registry.npmjs.org/wsl-utils/-/wsl-utils-1.0.1.tgz",
         "integrity": "sha512-c16PKLIRxBYpR3jSWsdS7SFp0COm5SOQdiFjY818dYFHJbMGuLBszpF07LBWmOS1uzrHa9VGdynsEgoeKy0oOQ==",
         "license": "MIT",
         "dependencies": {
           "is-wsl": "^3.1.0",
           "powershell-utils": "^0.2.0"
         },
         "engines": {
           "node": ">=20"
         },
         "funding": {
           "url": "https://github.com/sponsors/sindresorhus"
         }
       },
       "node_modules/yallist": {
         "version": "3.1.1",
         "resolved": "https://registry.npmjs.org/yallist/-/yallist-3.1.1.tgz",
         "integrity": "sha512-a4UGQaWPH59mOXUYnAG2ewncQS4i4F43Tv3JoAM+s2VDAmS9NsK8GpDMLrCHPksFT7h3K6TOoUNn2pb7RoXx4g==",
         "license": "ISC"
       },
       "node_modules/yaml": {
         "version": "2.9.1",
         "resolved": "https://registry.npmjs.org/yaml/-/yaml-2.9.1.tgz",
         "integrity": "sha512-3NxN8+78OdzbT7C/WjGsyfPAtJaN3FNDsWxv7Y7mcDsT/oOmgW8BpyQQFFBnvZE3j9Y2Sdz1ULFLezL7Eb2yFw==",
         "dev": true,
         "license": "ISC",
         "bin": {
           "yaml": "bin.mjs"
         },
         "engines": {
           "node": ">= 14.6"
         },
         "funding": {
           "url": "https://github.com/sponsors/eemeli"
         }
       },
   ```

   The resulting file's Git blob is e28ce53003b4a7743b4968789b3c5fe87b962c50.

10. Check whether `apps/web/package.json` contains `"test:e2e": "playwright test",`; if so record Already Applied when its Git blob is 6c6b224a88bb0330992aca26ad82e9d2c76f41b1, and otherwise stop and report. Otherwise make exactly these 5 edits (the web manifest with the Supabase clients, Vitest and Knip pinned exactly and their scripts), each matched once, and change nothing else:

   a) replace the line
   ```text
       "test:e2e": "playwright test"
   ```
   with
   ```text
       "test:e2e": "playwright test",
       "test": "vitest run",
       "knip": "knip",
       "env:local": "node scripts/local-env.mjs",
       "seed:local": "node scripts/seed-local.mjs",
       "types:db": "supabase gen types typescript --local --schema public > src/lib/database.types.ts"
   ```

   b) immediately after the line
   ```text
     "dependencies": {
   ```
   insert
   ```text
       "@supabase/ssr": "0.12.7",
       "@supabase/supabase-js": "2.119.0",
   ```

   c) immediately after the line
   ```text
       "react-dom": "19.3.0",
   ```
   insert
   ```text
       "server-only": "0.0.1",
   ```

   d) immediately after the line
   ```text
       "eslint-config-next": "16.4.6",
   ```
   insert
   ```text
       "knip": "6.45.1",
   ```

   e) replace the line
   ```text
       "typescript": "5.9.3"
   ```
   with
   ```text
       "typescript": "5.9.3",
       "vitest": "4.1.12"
   ```

   The resulting file's Git blob is 6c6b224a88bb0330992aca26ad82e9d2c76f41b1.

11. Check whether `apps/web/playwright.config.ts` contains `// Seeds the local stack (supabase start, then npm run env:local before the build).`; if so record Already Applied when its Git blob is 57ba02bde7a7e737c8676538dcc5b183f5833cef, and otherwise stop and report. Otherwise make exactly this one edit (the FE-1 file apps/web/playwright.config.ts), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     testDir: "./e2e",
   ```
   insert
   ```text
     // Seeds the local stack (supabase start, then npm run env:local before the build).
     globalSetup: "./e2e/global-setup.ts",
   ```

   The resulting file's Git blob is 57ba02bde7a7e737c8676538dcc5b183f5833cef.

12. Check whether `apps/web/README.md` contains `# ORVION web app (FE-1: sign-in, TOTP and data reads)`; if so record Already Applied when its Git blob is 2029746de3233bc84db6c83aadcff329dc0324cf, and otherwise stop and report. Otherwise make exactly these 4 edits (the FE-1 file apps/web/README.md), each matched once, and change nothing else:

   a) replace the line
   ```text
   # ORVION web app (FE-0 shell)
   ```
   with
   ```text
   # ORVION web app (FE-1: sign-in, TOTP and data reads)
   ```

   b) replace the line
   ```text
   Run from this folder, with Node 20.9 or newer:
   ```
   with
   ```text
   Everything here runs against the **local Supabase stack only**. No hosted project, key or deployment is wired.
   ```

   c) replace the lines
   ```text
   - `npm ci` installs the exact versions in `package-lock.json`.
   - `npm run lint`, `npm run typecheck` and `npm run build` check the code.
   - `npx playwright install chromium`, then `npm run test:e2e`, runs both locales at 390 px and desktop with axe WCAG A/AA.
   ```
   with
   ```text
   ## Run it locally
   ```

   d) replace the line
   ```text
   No Supabase key, login or hosting is wired in this shell; those arrive through their own Change Requests.
   ```
   with
   ```text
   Use Node 20.9 or newer and Docker. Start in the repository root:

   1. `npm ci`, then `node_modules/.bin/supabase start`. This starts the local stack with the lockfile's CLI.
   2. In this folder, run `npm ci`.
   3. `npm run env:local` writes `.env.local`. It holds only the local API URL and the publishable key, read from
      `supabase status`. The file is gitignored.
   4. `npm run seed:local` creates the demo world: two companies, "Nile Travel" and "Delta Tours". It prints a
      password once; set `FE1_DEMO_PASSWORD` to choose your own.
   5. `npm run dev`, then open http://localhost:3000.

   ### Demo accounts

   | Account | Company | Role | What it shows |
   | --- | --- | --- | --- |
   | `owner@fe1.test` | Nile Travel | owner | Must enrol TOTP on first sign-in; then sees CRM, Booking, Documents, Finance and Organization |
   | `employee@fe1.test` | Nile Travel | employee | CRM, Booking and Documents, with no TOTP step |
   | `other@fe1.test` | Delta Tours | employee | Only its own company; tenancy comes from row-level security |

   A rerun of `seed:local` resets each password and removes every TOTP factor. Every account then starts again from
   "not enrolled".

   ## Checks

   - `npm run lint`, `npm run typecheck`, `npm test` (Vitest) and `npm run knip` check the code.
   - `npm run build` builds it.
   - `npx playwright install chromium`, then `npm run test:e2e`, runs the end-to-end tests. They need the local stack
     running. They cover sign-in, the TOTP enrol and challenge flow, roles and tenancy, in both locales, at 390 px and on
     desktop, with axe WCAG 2.2 A/AA.
     - Playwright's global setup seeds its own accounts with a fresh random password on every run.
     - Each Playwright project gets its own accounts, so the projects never share an MFA state.

   ## Where the rules live

   - **Authorization** lives in the database: row-level security and the role tables. The UI only reflects it.
   - **Server data access** is in `src/lib/dal.ts`. It uses only server-verified data:
     - the JWT claims from `getClaims()`;
     - the TOTP factors from `mfa.listFactors()`, which asks the Auth server.

     It never reads the user object stored in the session cookie.
   - **Which roles must use TOTP** is defined in `src/lib/mfa.ts`, and its unit tests are in `src/lib/mfa.test.ts`.
   ```

   The resulting file's Git blob is 2029746de3233bc84db6c83aadcff329dc0324cf.

13. Check whether `apps/web/scripts/local-env.mjs` contains `// Writes apps/web/.env.local (gitignored) for the running local stack: the API URL and the publisha`; if so record Already Applied when its Git blob is b0976d38367706be6a5f5912d6f61d9cfde1ed62, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/scripts/local-env.mjs), and change nothing else:

   ```text
   // Writes apps/web/.env.local (gitignored) for the running local stack: the API URL and the publishable key only.
   // The secret key never leaves the stack; the app has no use for it.
   import { writeFileSync } from "node:fs";
   import { dirname, join } from "node:path";
   import { fileURLToPath } from "node:url";
   import { stackStatus } from "./local-stack.mjs";

   const { apiUrl, publishableKey } = stackStatus();
   const file = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
   writeFileSync(file, `SUPABASE_URL=${apiUrl}\nSUPABASE_PUBLISHABLE_KEY=${publishableKey}\n`);
   console.log(`Wrote .env.local for ${apiUrl}`);
   ```

   The resulting file's Git blob is b0976d38367706be6a5f5912d6f61d9cfde1ed62.

14. Check whether `apps/web/scripts/local-fixture.mjs` contains `// The FE-1 local world: two companies and their staff, on the local stack only. Idempotent: a rerun`; if so record Already Applied when its Git blob is a75ff94efbeaaeea70898860621a9e6b90d996eb, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/scripts/local-fixture.mjs), and change nothing else:

   ```text
   // The FE-1 local world: two companies and their staff, on the local stack only. Idempotent: a rerun resets each
   // account's password and removes its TOTP factors, so every run starts from "not enrolled".
   //
   //   scripts/seed-local.mjs (npm run seed:local)   demo accounts for trying the app by hand
   //   e2e/global-setup.ts                           one set of accounts per Playwright project, so projects never share an MFA state
   import { createClient } from "@supabase/supabase-js";
   import { psql, stackStatus } from "./local-stack.mjs";

   export const TENANTS = {
     a: { id: "fe1a0000-0000-0000-0000-000000000000", name: "Nile Travel", slug: "fe1-nile-travel" },
     b: { id: "fe1b0000-0000-0000-0000-000000000000", name: "Delta Tours", slug: "fe1-delta-tours" },
   };

   /** owner: high risk, must enrol TOTP. employee: CRM, Booking and Documents only. other: an employee of the other company. */
   export const ROLES = {
     owner: { tenant: "a", role: "owner", name: "Amira Hassan" },
     employee: { tenant: "a", role: "employee", name: "Omar Said" },
     other: { tenant: "b", role: "employee", name: "Laila Fathy" },
   };

   const SLOTS = ["demo", "mobile-390", "desktop"];

   /** @param {string} slot @param {keyof typeof ROLES} who */
   export function accountEmail(slot, who) {
     return slot === "demo" ? `${who}@fe1.test` : `${who}.${slot}@fe1.test`;
   }

   function ids(slot, who) {
     const n = (SLOTS.indexOf(slot) * 3 + Object.keys(ROLES).indexOf(who) + 1).toString(16).padStart(2, "0");
     return { auth: `fe1e0000-0000-0000-0000-0000000000${n}`, staff: `fe150000-0000-0000-0000-0000000000${n}` };
   }

   function worldSql(accounts) {
     const t = Object.values(TENANTS);
     const branch = (k) => `fe1${k}0000-0000-0000-0000-0000000000b1`;
     const dept = (k) => `fe1${k}0000-0000-0000-0000-0000000000d1`;
     const staff = accounts.map(({ slot, who }) => ({ ...ROLES[who], ...ids(slot, who), email: accountEmail(slot, who) }));
     return `
   insert into public.tenants (id, name, slug, status) values
     ${t.map((x) => `('${x.id}', '${x.name}', '${x.slug}', 'active')`).join(",\n  ")}
   on conflict do nothing;
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from (values ${t.map((x) => `('${x.id}'::uuid)`).join(", ")}) t(id)
   cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
   insert into public.branches (id, tenant_id, name, slug) values
     ${Object.entries(TENANTS).map(([k, x]) => `('${branch(k)}', '${x.id}', 'Cairo', '${x.slug}-cairo')`).join(",\n  ")}
   on conflict do nothing;
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ${Object.entries(TENANTS).map(([k, x]) => `('${dept(k)}', '${x.id}', '${branch(k)}', 'sales', 'Sales')`).join(",\n  ")}
   on conflict do nothing;
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, '${s.auth}')`).join(",\n  ")}
   on conflict do nothing;
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select v.t, v.u, v.b, v.d, true from (values
     ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${branch(s.tenant)}'::uuid, '${dept(s.tenant)}'::uuid)`).join(",\n  ")}
   ) v(t, u, b, d)
   where not exists (select 1 from public.user_branch_assignments a where a.user_id = v.u);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.t, v.u, r.id, 'tenant' from (values
     ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${s.role}')`).join(",\n  ")}
   ) v(t, u, rc)
   join public.roles r on r.code = v.rc
   where not exists (select 1 from public.user_role_assignments a where a.user_id = v.u and a.role_id = r.id);
   `;
   }

   /**
    * Seeds the world and its accounts on the local stack.
    * @param {{ slots: string[], password: string }} options
    */
   export async function seed({ slots, password }) {
     const { apiUrl, secretKey } = stackStatus();
     const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
     const accounts = slots.flatMap((slot) => Object.keys(ROLES).map((who) => ({ slot, who })));
     for (const { slot, who } of accounts) {
       const { auth: id } = ids(slot, who);
       const email = accountEmail(slot, who);
       const existing = await admin.getUserById(id);
       const { error } = existing.data?.user
         ? await admin.updateUserById(id, { password, email_confirm: true })
         : await admin.createUser({ id, email, password, email_confirm: true });
       if (error) throw new Error(`Could not prepare ${email}: ${error.message}`);
       const { data: factors, error: listError } = await admin.mfa.listFactors({ userId: id });
       if (listError) throw new Error(`Could not list factors of ${email}: ${listError.message}`);
       for (const f of factors.factors) {
         const { error: deleteError } = await admin.mfa.deleteFactor({ id: f.id, userId: id });
         if (deleteError) throw new Error(`Could not reset factors of ${email}: ${deleteError.message}`);
       }
     }
     psql(worldSql(accounts));
   }

   ```

   The resulting file's Git blob is a75ff94efbeaaeea70898860621a9e6b90d996eb.

15. Check whether `apps/web/scripts/local-stack.mjs` contains `// The local Supabase stack, read through its own CLI. Keys stay in this process; nothing here print`; if so record Already Applied when its Git blob is 8f64e8646305c280b454f5e634658949214a7e52, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/scripts/local-stack.mjs), and change nothing else:

   ```text
   // The local Supabase stack, read through its own CLI. Keys stay in this process; nothing here prints or stores them.
   import { execFileSync } from "node:child_process";
   import { existsSync } from "node:fs";
   import { dirname, join } from "node:path";

   /**
    * The repository root, where supabase/config.toml lives, found upward from the working directory. No import.meta:
    * Playwright loads this file through its CommonJS transform.
    */
   function findRoot(dir = process.cwd()) {
     if (existsSync(join(dir, "supabase", "config.toml"))) return dir;
     const parent = dirname(dir);
     if (parent === dir) throw new Error("Run this inside the repository: no supabase/config.toml above the working directory");
     return findRoot(parent);
   }

   const repoRoot = findRoot();

   /** The pinned CLI from the root devDependency when installed, else the one on PATH; SUPABASE_CLI overrides both. */
   function cli() {
     if (process.env.SUPABASE_CLI) return process.env.SUPABASE_CLI;
     const bin = join(repoRoot, "node_modules", "supabase", "bin", process.platform === "win32" ? "supabase.exe" : "supabase");
     return existsSync(bin) ? bin : "supabase";
   }

   /** @returns {{ apiUrl: string, publishableKey: string, secretKey: string }} */
   export function stackStatus() {
     let out;
     try {
       out = execFileSync(cli(), ["status", "-o", "json"], { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
     } catch {
       throw new Error("The local Supabase stack is not running. Start it from the repository root: supabase start");
     }
     const s = JSON.parse(out.slice(out.indexOf("{")));
     if (!s.API_URL || !s.PUBLISHABLE_KEY || !s.SECRET_KEY) throw new Error("supabase status did not report the API URL and keys");
     return { apiUrl: s.API_URL, publishableKey: s.PUBLISHABLE_KEY, secretKey: s.SECRET_KEY };
   }

   /** Runs SQL as postgres inside the stack's own database container. */
   export function psql(sql) {
     execFileSync("docker", ["exec", "-i", "supabase_db_ORVION", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q"], {
       input: sql,
       stdio: ["pipe", "ignore", "pipe"],
     });
   }
   ```

   The resulting file's Git blob is 8f64e8646305c280b454f5e634658949214a7e52.

16. Check whether `apps/web/scripts/seed-local.mjs` contains `// npm run seed:local: the demo world for trying the app by hand on the local stack.`; if so record Already Applied when its Git blob is a3ffb5511b46c079edbe7612425cad3990a154e4, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/scripts/seed-local.mjs), and change nothing else:

   ```text
   // npm run seed:local: the demo world for trying the app by hand on the local stack.
   // Uses FE1_DEMO_PASSWORD when set; otherwise generates one password for the three accounts and prints it once.
   import { randomBytes } from "node:crypto";
   import { accountEmail, ROLES, seed, TENANTS } from "./local-fixture.mjs";

   const given = process.env.FE1_DEMO_PASSWORD;
   const password = given ?? randomBytes(12).toString("base64url");
   await seed({ slots: ["demo"], password });
   console.log("Seeded the local demo world:");
   for (const [who, r] of Object.entries(ROLES)) console.log(`  ${accountEmail("demo", who)}  (${r.role}, ${TENANTS[r.tenant].name})`);
   console.log(given ? "Password: the FE1_DEMO_PASSWORD you set." : `Password for all three: ${password}`);
   ```

   The resulting file's Git blob is a3ffb5511b46c079edbe7612425cad3990a154e4.

17. Check whether `apps/web/src/app/[locale]/app/page.tsx` contains `import { Building, CalendarCheck, CreditCard, FileText, LogOut, Megaphone, Users, Wallet, type Lucid`; if so record Already Applied when its Git blob is 8539d0f2196cd48e6af5c201ea88662e8e553252, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/app/[locale]/app/page.tsx), and change nothing else:

   ```text
   import { Building, CalendarCheck, CreditCard, FileText, LogOut, Megaphone, Users, Wallet, type LucideIcon } from "lucide-react";
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { signOut } from "@/app/actions/auth";
   import { Button } from "@/components/ui/button";
   import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
   import { getMemberships, getModules, getStaff, type Module, requireStaff } from "@/lib/dal";

   const ICONS: Record<Module, LucideIcon> = {
     CRM: Users,
     Booking: CalendarCheck,
     Documents: FileText,
     Finance: Wallet,
     Marketing: Megaphone,
     Organization: Building,
     Subscription: CreditCard,
   };

   export default function AppPage({ params }: PageProps<"/[locale]/app">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Suspense fallback={<AppSkeleton />}>
         <Workspace locale={locale} />
       </Suspense>
     );
   }

   function AppSkeleton() {
     return <main className="min-h-dvh bg-muted/40" aria-busy="true" />;
   }

   async function Workspace({ locale }: { locale: string }) {
     await requireStaff(locale);
     const [staff, modules, memberships, t, tm] = await Promise.all([
       getStaff(),
       getModules(),
       getMemberships(),
       getTranslations({ locale, namespace: "App" }),
       getTranslations({ locale, namespace: "Modules" }),
     ]);
     const current = memberships.find((m) => m.tenant_id === staff?.tenant_id);
     return (
       <div className="min-h-dvh bg-muted/40">
         <header className="border-b bg-background">
           <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
             <div className="min-w-0">
               <p className="truncate text-sm font-semibold" data-testid="tenant-name">
                 {current?.tenant_name ?? "ORVION"}
               </p>
               {staff ? <p className="truncate text-xs text-muted-foreground">{staff.full_name}</p> : null}
             </div>
             <form action={signOut}>
               <input type="hidden" name="locale" value={locale} />
               <Button type="submit" variant="outline" size="sm">
                 <LogOut aria-hidden className="rtl:-scale-x-100" />
                 {t("signOut")}
               </Button>
             </form>
           </div>
         </header>
         <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
           <h1 className="text-xl font-semibold">{staff ? t("greeting", { name: staff.full_name }) : t("title")}</h1>
           {!staff ? (
             <p role="status">{t("noMembership")}</p>
           ) : (
             <section aria-labelledby="modules-heading" className="flex flex-col gap-3">
               <h2 id="modules-heading" className="text-base font-medium">
                 {t("modules")}
               </h2>
               {modules.length === 0 ? (
                 <p role="status">{t("modulesEmpty")}</p>
               ) : (
                 <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="modules">
                   {modules.map(({ module, count }) => {
                     const Icon = ICONS[module];
                     return (
                       <li key={module} data-module={module}>
                         <Card className="h-full">
                           <CardHeader>
                             <CardTitle className="flex items-center gap-2">
                               <Icon aria-hidden className="size-4 text-muted-foreground" />
                               <h3>{tm(module)}</h3>
                             </CardTitle>
                             <CardDescription>{t("permissions", { count })}</CardDescription>
                           </CardHeader>
                         </Card>
                       </li>
                     );
                   })}
                 </ul>
               )}
             </section>
           )}
           {memberships.length > 1 ? (
             <section aria-labelledby="memberships-heading" className="flex flex-col gap-3">
               <h2 id="memberships-heading" className="text-base font-medium">
                 {t("memberships")}
               </h2>
               <ul className="flex flex-col gap-2">
                 {memberships.map((m) => (
                   <li key={m.membership_id} className="flex justify-between rounded-md border bg-background px-3 py-2 text-sm">
                     <span>{m.tenant_name}</span>
                     <span className="text-muted-foreground">{m.is_active ? t("active") : t("inactive")}</span>
                   </li>
                 ))}
               </ul>
             </section>
           ) : null}
         </main>
       </div>
     );
   }
   ```

   The resulting file's Git blob is 8539d0f2196cd48e6af5c201ea88662e8e553252.

18. Check whether `apps/web/src/app/[locale]/mfa/page.tsx` contains `import { getTranslations, setRequestLocale } from "next-intl/server";`; if so record Already Applied when its Git blob is 5a5ef2a86ac5143898a55654325074ec65d85a80, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/app/[locale]/mfa/page.tsx), and change nothing else:

   ```text
   import { getTranslations, setRequestLocale } from "next-intl/server";
   import { Suspense, use } from "react";
   import { AuthShell } from "@/components/auth/auth-shell";
   import { ChallengeForm, EnrollForm } from "@/components/auth/totp-forms";
   import { redirect } from "@/i18n/navigation";
   import { getMfaState, requireUser } from "@/lib/dal";

   export default function MfaPage({ params }: PageProps<"/[locale]/mfa">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     return (
       <Suspense fallback={<main className="min-h-dvh bg-muted/40" aria-busy="true" />}>
         <MfaStep locale={locale} />
       </Suspense>
     );
   }

   async function MfaStep({ locale }: { locale: string }) {
     await requireUser(locale);
     const { step } = await getMfaState();
     if (step === "ok") redirect({ href: "/app", locale });
     const t = await getTranslations({ locale, namespace: "Mfa" });
     return step === "enroll" ? (
       <AuthShell title={t("enrollTitle")} description={t("enrollDescription")}>
         <EnrollForm />
       </AuthShell>
     ) : (
       <AuthShell title={t("challengeTitle")} description={t("challengeDescription")}>
         <ChallengeForm />
       </AuthShell>
     );
   }
   ```

   The resulting file's Git blob is 5a5ef2a86ac5143898a55654325074ec65d85a80.

19. Check whether `apps/web/src/app/[locale]/page.tsx` contains `<Link href="/sign-in" className={buttonVariants({ variant: "outline" })}>`; if so record Already Applied when its Git blob is ace5eb3b71d6432bc32d7c26d9b0c40a1710cd77, and otherwise stop and report. Otherwise make exactly this one edit (the FE-1 file apps/web/src/app/[locale]/page.tsx), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         </Link>
   ```
   insert
   ```text
         <Link href="/sign-in" className={buttonVariants({ variant: "outline" })}>
           {t("signIn")}
         </Link>
   ```

   The resulting file's Git blob is ace5eb3b71d6432bc32d7c26d9b0c40a1710cd77.

20. Check whether `apps/web/src/app/[locale]/sign-in/page.tsx` contains `import { useTranslations } from "next-intl";`; if so record Already Applied when its Git blob is 6c789d43ecec0cd7f1ba7e3549ae3f43df0115e1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/app/[locale]/sign-in/page.tsx), and change nothing else:

   ```text
   import { useTranslations } from "next-intl";
   import { setRequestLocale } from "next-intl/server";
   import { use } from "react";
   import { AuthShell } from "@/components/auth/auth-shell";
   import { SignInForm } from "@/components/auth/sign-in-form";

   export default function SignInPage({ params }: PageProps<"/[locale]/sign-in">) {
     const { locale } = use(params);
     setRequestLocale(locale);
     const t = useTranslations("SignIn");
     return (
       <AuthShell title={t("title")} description={t("description")}>
         <SignInForm />
       </AuthShell>
     );
   }
   ```

   The resulting file's Git blob is 6c789d43ecec0cd7f1ba7e3549ae3f43df0115e1.

21. Check whether `apps/web/src/app/actions/auth.ts` contains `"use server";`; if so record Already Applied when its Git blob is c76c4ec976b80fcb237504e20ff0e1ba7ebe03a2, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/app/actions/auth.ts), and change nothing else:

   ```text
   "use server";

   import { redirect } from "@/i18n/navigation";
   import { routing } from "@/i18n/routing";
   import { getMfaState, getSession } from "@/lib/dal";
   import { createClient } from "@/lib/supabase/server";

   export type FormState = { error?: "invalid" | "code" | "failed" } | undefined;
   export type EnrollState = { factorId: string; qrCode: string; secret: string } | { error: "failed" } | undefined;

   function localeOf(formData: FormData) {
     const value = String(formData.get("locale") ?? "");
     return (routing.locales as readonly string[]).includes(value) ? value : routing.defaultLocale;
   }

   const TOTP_CODE = /^\d{6}$/;

   export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
     const email = String(formData.get("email") ?? "").trim();
     const password = String(formData.get("password") ?? "");
     if (!email || !password) return { error: "invalid" };
     const supabase = await createClient();
     const { error } = await supabase.auth.signInWithPassword({ email, password });
     // One generic answer for every failure, so the form never reveals which part was wrong.
     if (error) return { error: "invalid" };
     return redirect({ href: "/app", locale: localeOf(formData) });
   }

   export async function signOut(formData: FormData) {
     const supabase = await createClient();
     await supabase.auth.signOut();
     redirect({ href: "/sign-in", locale: localeOf(formData) });
   }

   /** Starts TOTP enrolment, first removing any unverified factor left by an abandoned attempt. */
   export async function beginEnrollment(): Promise<EnrollState> {
     const session = await getSession();
     if (!session) return { error: "failed" };
     const { step } = await getMfaState();
     if (step !== "enroll") return { error: "failed" };
     const { supabase } = session;
     const { data: factors } = await supabase.auth.mfa.listFactors();
     for (const f of factors?.all ?? []) {
       if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
     }
     const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "ORVION" });
     if (error || !data) return { error: "failed" };
     return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
   }

   async function verify(factorId: string, code: string): Promise<FormState> {
     if (!factorId || !TOTP_CODE.test(code)) return { error: "code" };
     const supabase = await createClient();
     const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
     return error ? { error: "code" } : undefined;
   }

   export async function confirmEnrollment(_prev: FormState, formData: FormData): Promise<FormState> {
     const result = await verify(String(formData.get("factorId") ?? ""), String(formData.get("code") ?? "").trim());
     if (result) return result;
     return redirect({ href: "/app", locale: localeOf(formData) });
   }

   export async function verifyChallenge(_prev: FormState, formData: FormData): Promise<FormState> {
     const session = await getSession();
     if (!session) return { error: "failed" };
     const { data } = await session.supabase.auth.mfa.listFactors();
     const factor = data?.totp[0];
     if (!factor) return { error: "failed" };
     const result = await verify(factor.id, String(formData.get("code") ?? "").trim());
     if (result) return result;
     return redirect({ href: "/app", locale: localeOf(formData) });
   }
   ```

   The resulting file's Git blob is c76c4ec976b80fcb237504e20ff0e1ba7ebe03a2.

22. Check whether `apps/web/src/components/auth/auth-shell.tsx` contains `import type { ReactNode } from "react";`; if so record Already Applied when its Git blob is a70d93dce950f4868798afdb95687cdf75796c15, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/auth/auth-shell.tsx), and change nothing else:

   ```text
   import type { ReactNode } from "react";
   import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

   /** The centred card every authentication step uses. */
   export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
     return (
       <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
         <Card className="w-full max-w-sm">
           <CardHeader>
             <CardTitle>
               <h1 className="text-lg font-semibold">{title}</h1>
             </CardTitle>
             <CardDescription>{description}</CardDescription>
           </CardHeader>
           <CardContent>{children}</CardContent>
         </Card>
       </main>
     );
   }
   ```

   The resulting file's Git blob is a70d93dce950f4868798afdb95687cdf75796c15.

23. Check whether `apps/web/src/components/auth/sign-in-form.tsx` contains `"use client";`; if so record Already Applied when its Git blob is 45c575cbc4f994634fafb0253d8a48bcd1fd863c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/auth/sign-in-form.tsx), and change nothing else:

   ```text
   "use client";

   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { signIn } from "@/app/actions/auth";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Button } from "@/components/ui/button";
   import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";

   export function SignInForm() {
     const t = useTranslations("SignIn");
     const locale = useLocale();
     const [state, action, pending] = useActionState(signIn, undefined);
     return (
       <form action={action}>
         <input type="hidden" name="locale" value={locale} />
         <FieldGroup>
           {state?.error ? (
             <Alert variant="destructive">
               <AlertDescription>{t("error")}</AlertDescription>
             </Alert>
           ) : null}
           <Field>
             <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
             <Input id="email" name="email" type="email" autoComplete="username" dir="ltr" required />
           </Field>
           <Field>
             <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
             <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required />
           </Field>
           <Button type="submit" disabled={pending}>
             {pending ? t("pending") : t("submit")}
           </Button>
         </FieldGroup>
       </form>
     );
   }
   ```

   The resulting file's Git blob is 45c575cbc4f994634fafb0253d8a48bcd1fd863c.

24. Check whether `apps/web/src/components/auth/totp-forms.tsx` contains `"use client";`; if so record Already Applied when its Git blob is bffe740599334f55d82fc354ef905827359094cb, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/auth/totp-forms.tsx), and change nothing else:

   ```text
   "use client";

   import { useLocale, useTranslations } from "next-intl";
   import { useActionState } from "react";
   import { beginEnrollment, confirmEnrollment, type FormState, verifyChallenge } from "@/app/actions/auth";
   import { Alert, AlertDescription } from "@/components/ui/alert";
   import { Button } from "@/components/ui/button";
   import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
   import { Input } from "@/components/ui/input";

   function CodeForm({ action, submit, factorId }: { action: (p: FormState, f: FormData) => Promise<FormState>; submit: string; factorId?: string }) {
     const t = useTranslations("Mfa");
     const locale = useLocale();
     const [state, formAction, pending] = useActionState(action, undefined);
     return (
       <form action={formAction}>
         <input type="hidden" name="locale" value={locale} />
         {factorId ? <input type="hidden" name="factorId" value={factorId} /> : null}
         <FieldGroup>
           {state?.error ? (
             <Alert variant="destructive">
               <AlertDescription>{state.error === "code" ? t("errorCode") : t("errorFailed")}</AlertDescription>
             </Alert>
           ) : null}
           <Field>
             <FieldLabel htmlFor="code">{t("code")}</FieldLabel>
             <Input
               id="code"
               name="code"
               inputMode="numeric"
               autoComplete="one-time-code"
               pattern="[0-9]{6}"
               maxLength={6}
               dir="ltr"
               className="font-mono tracking-[0.4em]"
               required
               autoFocus
             />
           </Field>
           <Button type="submit" disabled={pending}>
             {pending ? t("pending") : submit}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ChallengeForm() {
     const t = useTranslations("Mfa");
     return <CodeForm action={verifyChallenge} submit={t("verify")} />;
   }

   export function EnrollForm() {
     const t = useTranslations("Mfa");
     const [enrollment, start, starting] = useActionState(beginEnrollment, undefined);
     if (!enrollment || "error" in enrollment) {
       return (
         <form action={start}>
           <FieldGroup>
             {enrollment?.error ? (
               <Alert variant="destructive">
                 <AlertDescription>{t("errorFailed")}</AlertDescription>
               </Alert>
             ) : null}
             <Button type="submit" disabled={starting}>
               {starting ? t("starting") : t("start")}
             </Button>
           </FieldGroup>
         </form>
       );
     }
     return (
       <FieldGroup>
         {/* GoTrue returns the QR code as an SVG data URI; next/image adds nothing for an inline SVG. */}
         {/* eslint-disable-next-line @next/next/no-img-element */}
         <img src={enrollment.qrCode} alt={t("qrAlt")} width={180} height={180} className="mx-auto rounded-md bg-white p-2" />
         <Field>
           <FieldLabel htmlFor="secret">{t("secret")}</FieldLabel>
           <Input id="secret" readOnly value={enrollment.secret} dir="ltr" className="font-mono text-xs" data-testid="totp-secret" />
           <FieldDescription>{t("enrollDescription")}</FieldDescription>
         </Field>
         <CodeForm action={confirmEnrollment} submit={t("confirm")} factorId={enrollment.factorId} />
       </FieldGroup>
     );
   }
   ```

   The resulting file's Git blob is bffe740599334f55d82fc354ef905827359094cb.

25. Check whether `apps/web/src/components/ui/alert.tsx` contains `import * as React from "react"`; if so record Already Applied when its Git blob is babd45484aa891c006567085aa24636b62c454b4, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/ui/alert.tsx), and change nothing else:

   ```text
   import * as React from "react"
   import { cva, type VariantProps } from "class-variance-authority"
   import { cn } from "cn"

   const alertVariants = cva(
     "group/alert relative grid w-full gap-0.5 rounded-lg border px-2.5 py-2 text-start text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pe-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
     {
       variants: {
         variant: {
           default: "bg-card text-card-foreground",
           destructive:
             "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
         },
       },
       defaultVariants: {
         variant: "default",
       },
     }
   )

   function Alert({
     className,
     variant,
     ...props
   }: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
     return (
       <div
         data-slot="alert"
         role="alert"
         className={cn(alertVariants({ variant }), className)}
         {...props}
       />
     )
   }

   function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="alert-title"
         className={cn(
           "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
           className
         )}
         {...props}
       />
     )
   }

   function AlertDescription({
     className,
     ...props
   }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="alert-description"
         className={cn(
           "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
           className
         )}
         {...props}
       />
     )
   }

   function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="alert-action"
         className={cn("absolute top-2 end-2", className)}
         {...props}
       />
     )
   }

   export { Alert, AlertTitle, AlertDescription, AlertAction }
   ```

   The resulting file's Git blob is babd45484aa891c006567085aa24636b62c454b4.

26. Check whether `apps/web/src/components/ui/card.tsx` contains `import * as React from "react"`; if so record Already Applied when its Git blob is cf02f4845b73e9895881a1a2e1b00a52bc576cd4, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/ui/card.tsx), and change nothing else:

   ```text
   import * as React from "react"
   import { cn } from "cn"

   function Card({
     className,
     size = "default",
     ...props
   }: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
     return (
       <div
         data-slot="card"
         data-size={size}
         className={cn(
           "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
           className
         )}
         {...props}
       />
     )
   }

   function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-header"
         className={cn(
           "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
           className
         )}
         {...props}
       />
     )
   }

   function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-title"
         className={cn(
           "font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
           className
         )}
         {...props}
       />
     )
   }

   function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-description"
         className={cn("text-sm text-muted-foreground", className)}
         {...props}
       />
     )
   }

   function CardAction({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-action"
         className={cn(
           "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
           className
         )}
         {...props}
       />
     )
   }

   function CardContent({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-content"
         className={cn("px-(--card-spacing)", className)}
         {...props}
       />
     )
   }

   function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="card-footer"
         className={cn(
           "flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)",
           className
         )}
         {...props}
       />
     )
   }

   export {
     Card,
     CardHeader,
     CardFooter,
     CardTitle,
     CardAction,
     CardDescription,
     CardContent,
   }
   ```

   The resulting file's Git blob is cf02f4845b73e9895881a1a2e1b00a52bc576cd4.

27. Check whether `apps/web/src/components/ui/field.tsx` contains `"use client"`; if so record Already Applied when its Git blob is 8bb6199c06ac1e4ceee95b371a71215a3540da0b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/ui/field.tsx), and change nothing else:

   ```text
   "use client"

   import { useMemo } from "react"
   import { cva, type VariantProps } from "class-variance-authority"
   import { cn } from "cn"

   import { Label } from "@/components/ui/label"
   import { Separator } from "@/components/ui/separator"

   function FieldSet({ className, ...props }: React.ComponentProps<"fieldset">) {
     return (
       <fieldset
         data-slot="field-set"
         className={cn(
           "flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
           className
         )}
         {...props}
       />
     )
   }

   function FieldLegend({
     className,
     variant = "legend",
     ...props
   }: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
     return (
       <legend
         data-slot="field-legend"
         data-variant={variant}
         className={cn(
           "mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
           className
         )}
         {...props}
       />
     )
   }

   function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="field-group"
         className={cn(
           "group/field-group @container/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4",
           className
         )}
         {...props}
       />
     )
   }

   const fieldVariants = cva(
     "group/field flex w-full gap-2 data-[invalid=true]:text-destructive",
     {
       variants: {
         orientation: {
           vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
           horizontal:
             "flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
           responsive:
             "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
         },
       },
       defaultVariants: {
         orientation: "vertical",
       },
     }
   )

   function Field({
     className,
     orientation = "vertical",
     ...props
   }: React.ComponentProps<"div"> & VariantProps<typeof fieldVariants>) {
     return (
       <div
         role="group"
         data-slot="field"
         data-orientation={orientation}
         className={cn(fieldVariants({ orientation }), className)}
         {...props}
       />
     )
   }

   function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="field-content"
         className={cn(
           "group/field-content flex flex-1 flex-col gap-0.5 leading-snug",
           className
         )}
         {...props}
       />
     )
   }

   function FieldLabel({
     className,
     ...props
   }: React.ComponentProps<typeof Label>) {
     return (
       <Label
         data-slot="field-label"
         className={cn(
           "group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-muted/50 has-[>[data-slot=field]]:has-[:focus-visible]:border-ring has-[>[data-slot=field]]:has-[:focus-visible]:ring-3 has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50 *:data-[slot=field]:p-2.5 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10",
           "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
           className
         )}
         {...props}
       />
     )
   }

   function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
     return (
       <div
         data-slot="field-label"
         className={cn(
           "flex w-fit items-center gap-2 text-sm font-medium group-data-[disabled=true]/field:opacity-50",
           className
         )}
         {...props}
       />
     )
   }

   function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
     return (
       <p
         data-slot="field-description"
         className={cn(
           "text-start text-sm leading-normal font-normal text-muted-foreground group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
           "last:mt-0 nth-last-2:-mt-1",
           "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
           className
         )}
         {...props}
       />
     )
   }

   function FieldSeparator({
     children,
     className,
     ...props
   }: React.ComponentProps<"div"> & {
     children?: React.ReactNode
   }) {
     return (
       <div
         data-slot="field-separator"
         data-content={!!children}
         className={cn(
           "relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2",
           className
         )}
         {...props}
       >
         <Separator className="absolute inset-0 top-1/2" />
         {children && (
           <span
             className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
             data-slot="field-separator-content"
           >
             {children}
           </span>
         )}
       </div>
     )
   }

   function FieldError({
     className,
     children,
     errors,
     ...props
   }: React.ComponentProps<"div"> & {
     errors?: Array<{ message?: string } | undefined>
   }) {
     const content = useMemo(() => {
       if (children) {
         return children
       }

       if (!errors?.length) {
         return null
       }

       const uniqueErrors = [
         ...new Map(errors.map((error) => [error?.message, error])).values(),
       ]

       if (uniqueErrors?.length == 1) {
         return uniqueErrors[0]?.message
       }

       return (
         <ul className="ms-4 flex list-disc flex-col gap-1">
           {uniqueErrors.map(
             (error, index) =>
               error?.message && <li key={index}>{error.message}</li>
           )}
         </ul>
       )
     }, [children, errors])

     if (!content) {
       return null
     }

     return (
       <div
         role="alert"
         data-slot="field-error"
         className={cn("text-sm font-normal text-destructive", className)}
         {...props}
       >
         {content}
       </div>
     )
   }

   export {
     Field,
     FieldLabel,
     FieldDescription,
     FieldError,
     FieldGroup,
     FieldLegend,
     FieldSeparator,
     FieldSet,
     FieldContent,
     FieldTitle,
   }
   ```

   The resulting file's Git blob is 8bb6199c06ac1e4ceee95b371a71215a3540da0b.

28. Check whether `apps/web/src/components/ui/input.tsx` contains `import * as React from "react"`; if so record Already Applied when its Git blob is 7aa671b8616521b253353547db474097e502fdf0, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/ui/input.tsx), and change nothing else:

   ```text
   import * as React from "react"
   import { cn } from "cn"

   function Input({ className, type, ...props }: React.ComponentProps<"input">) {
     return (
       <input
         type={type}
         data-slot="input"
         className={cn(
           "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
           className
         )}
         {...props}
       />
     )
   }

   export { Input }
   ```

   The resulting file's Git blob is 7aa671b8616521b253353547db474097e502fdf0.

29. Check whether `apps/web/src/components/ui/label.tsx` contains `"use client"`; if so record Already Applied when its Git blob is 5aff7469c384001a3f1b49cc5cf8871b10f10386, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/ui/label.tsx), and change nothing else:

   ```text
   "use client"

   import * as React from "react"
   import { cn } from "cn"
   import { Label as LabelPrimitive } from "radix-ui"

   function Label({
     className,
     ...props
   }: React.ComponentProps<typeof LabelPrimitive.Root>) {
     return (
       <LabelPrimitive.Root
         data-slot="label"
         className={cn(
           "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
           className
         )}
         {...props}
       />
     )
   }

   export { Label }
   ```

   The resulting file's Git blob is 5aff7469c384001a3f1b49cc5cf8871b10f10386.

30. Check whether `apps/web/src/components/ui/separator.tsx` contains `"use client"`; if so record Already Applied when its Git blob is c340a95405a9bfe6eb34c29c7018583db1b29d25, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/components/ui/separator.tsx), and change nothing else:

   ```text
   "use client"

   import * as React from "react"
   import { cn } from "cn"
   import { Separator as SeparatorPrimitive } from "radix-ui"

   function Separator({
     className,
     orientation = "horizontal",
     decorative = true,
     ...props
   }: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
     return (
       <SeparatorPrimitive.Root
         data-slot="separator"
         decorative={decorative}
         orientation={orientation}
         className={cn(
           "shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
           className
         )}
         {...props}
       />
     )
   }

   export { Separator }
   ```

   The resulting file's Git blob is c340a95405a9bfe6eb34c29c7018583db1b29d25.

31. Check whether `apps/web/src/lib/dal.ts` contains `import "server-only";`; if so record Already Applied when its Git blob is dae24b40c5d4670573c68d8949c90498e5d3788f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/dal.ts), and change nothing else:

   ```text
   import "server-only";
   import { cache } from "react";
   import { redirect } from "@/i18n/navigation";
   import { type AssuranceLevel, isHighRisk, type MfaStep, mfaStep } from "@/lib/mfa";
   import { createClient } from "@/lib/supabase/server";

   /**
    * The data access layer: the only place pages read the session or the database. Every read runs as the signed-in
    * user, so RLS and the SECURITY DEFINER read functions decide what comes back; the interface only reflects it.
    */

   /** Verifies the session JWT (getClaims checks the signature), once per request. */
   export const getSession = cache(async () => {
     const supabase = await createClient();
     const { data, error } = await supabase.auth.getClaims();
     if (error || !data?.claims) return null;
     return { supabase, authUserId: data.claims.sub, claims: data.claims };
   });

   type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

   export async function requireUser(locale: string): Promise<Session> {
     const session = await getSession();
     if (!session) return redirect({ href: "/sign-in", locale });
     return session;
   }

   /** The staff record in the current tenant, or null when the account has no membership there. */
   export const getStaff = cache(async () => {
     const session = await getSession();
     if (!session) return null;
     const { data, error } = await session.supabase
       .from("users")
       .select("id, full_name, tenant_id, is_active, user_role_assignments!user_role_assignments_user_id_fkey(is_active, starts_at, ends_at, roles(code, is_active))")
       .eq("auth_user_id", session.authUserId)
       .maybeSingle();
     if (error) throw new Error("Could not read the staff record");
     return data;
   });

   type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>;

   /** Active role codes, filtered exactly as app.requires_mfa() filters them. */
   function activeRoleCodes(staff: Staff, now = Date.now()) {
     return staff.user_role_assignments
       .filter((a) => a.is_active && Date.parse(a.starts_at) <= now && (!a.ends_at || Date.parse(a.ends_at) > now))
       .flatMap((a) => (a.roles?.is_active ? [a.roles.code] : []));
   }

   export const getMfaState = cache(async (): Promise<{ step: MfaStep; highRisk: boolean }> => {
     const session = await getSession();
     if (!session) return { step: "ok", highRisk: false };
     const staff = await getStaff();
     const highRisk = staff ? isHighRisk(activeRoleCodes(staff)) : false;
     // The current level is the verified JWT's aal claim. Whether a verified factor exists comes from the Auth server
     // (listFactors calls getUser), never from the user object stored in the cookie.
     const currentLevel = (session.claims.aal ?? null) as AssuranceLevel;
     const { data, error } = await session.supabase.auth.mfa.listFactors();
     // Fail closed: when the factors cannot be read, assume none is verified.
     const nextLevel: AssuranceLevel = !error && data.totp.length > 0 ? "aal2" : currentLevel;
     return { step: mfaStep({ highRisk, currentLevel, nextLevel }), highRisk };
   });

   /** A signed-in user who has passed the TOTP step their role requires. */
   export async function requireStaff(locale: string) {
     const session = await requireUser(locale);
     const { step } = await getMfaState();
     if (step !== "ok") redirect({ href: "/mfa", locale });
     return session;
   }

   /** Modules are capability groups; a module shows when the user holds at least one effective permission in it. */
   const MODULES = ["CRM", "Booking", "Documents", "Finance", "Marketing", "Organization", "Subscription"] as const;
   export type Module = (typeof MODULES)[number];

   export const getModules = cache(async (): Promise<{ module: Module; count: number }[]> => {
     const session = await getSession();
     if (!session) return [];
     const { data, error } = await session.supabase.rpc("effective_permissions");
     if (error) throw new Error("Could not read permissions");
     const counts = new Map<string, number>();
     for (const p of data) {
       if (p.effective && p.capability_group) counts.set(p.capability_group, (counts.get(p.capability_group) ?? 0) + 1);
     }
     return MODULES.flatMap((module) => {
       const count = counts.get(module);
       return count ? [{ module, count }] : [];
     });
   });

   export const getMemberships = cache(async () => {
     const session = await getSession();
     if (!session) return [];
     const { data, error } = await session.supabase.rpc("my_memberships");
     if (error) throw new Error("Could not read memberships");
     return data;
   });
   ```

   The resulting file's Git blob is dae24b40c5d4670573c68d8949c90498e5d3788f.

32. Check whether `apps/web/src/lib/database.types.ts` contains `export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]`; if so record Already Applied when its Git blob is 4765d79f0496047555b0f164d8420e40944a8744, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/database.types.ts), and change nothing else:

   ```text

   export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

   export type Database = {
     
     "public": {
             Tables: {
               "approval_requests": {
                     Row: {
                       "approval_status_code": string,"approval_type_code": string,"booking_item_id": string | null,"document_id": string | null,"id": string,"payload": Json | null,"reason": string | null,"rejection_reason": string | null,"related_entity_id": string,"related_entity_type": string,"requested_at": string,"requested_by": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "approval_status_code": string,"approval_type_code": string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id": string,"related_entity_type": string,"requested_at"?: string,"requested_by"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "approval_status_code"?: string,"approval_type_code"?: string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id"?: string,"related_entity_type"?: string,"requested_at"?: string,"requested_by"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "approval_requests_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "approval_requests_document_id_fkey"
         columns: ["tenant_id","document_id"]
   isOneToOne: false
         referencedRelation: "documents"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "approval_requests_requested_by_fkey"
         columns: ["tenant_id","requested_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "approval_requests_reviewed_by_fkey"
         columns: ["tenant_id","reviewed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "approval_requests_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"attribution_clicks": {
                     Row: {
                       "attribution_source_code": string,"click_id": string | null,"clicked_at": string,"consent_ad_personalization": string | null,"consent_ad_user_data": string | null,"created_at": string,"gbraid": string | null,"gclid": string | null,"id": string,"landing_page_url": string | null,"lead_id": string | null,"marketing_campaign_id": string | null,"session_id": string | null,"tenant_id": string,"utm_campaign": string | null,"utm_content": string | null,"utm_medium": string | null,"utm_source": string | null,"utm_term": string | null,"wbraid": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "attribution_source_code": string,"click_id"?: string | null,"clicked_at"?: string,"consent_ad_personalization"?: string | null,"consent_ad_user_data"?: string | null,"created_at"?: string,"gbraid"?: string | null,"gclid"?: string | null,"id"?: string,"landing_page_url"?: string | null,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"session_id"?: string | null,"tenant_id": string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null
                     }
                     Update: {
                       "attribution_source_code"?: string,"click_id"?: string | null,"clicked_at"?: string,"consent_ad_personalization"?: string | null,"consent_ad_user_data"?: string | null,"created_at"?: string,"gbraid"?: string | null,"gclid"?: string | null,"id"?: string,"landing_page_url"?: string | null,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"session_id"?: string | null,"tenant_id"?: string,"utm_campaign"?: string | null,"utm_content"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"utm_term"?: string | null,"wbraid"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "attribution_clicks_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "attribution_clicks_marketing_campaign_id_fkey"
         columns: ["tenant_id","marketing_campaign_id"]
   isOneToOne: false
         referencedRelation: "marketing_campaigns"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "attribution_clicks_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"booking_item_passengers": {
                     Row: {
                       "booking_item_id": string,"cost_amount_override": number | null,"created_at": string,"id": string,"manifest_date_of_birth": string | null,"manifest_family_name": string | null,"manifest_first_name": string | null,"manifest_full_name": string | null,"manifest_passport_issuing_country_code": string | null,"manifest_passport_number": string | null,"passenger_corrected_at": string | null,"passenger_corrected_by": string | null,"passenger_correction_reason": string | null,"passenger_id": string,"selling_amount_override": number | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_item_id": string,"cost_amount_override"?: number | null,"created_at"?: string,"id"?: string,"manifest_date_of_birth"?: string | null,"manifest_family_name"?: string | null,"manifest_first_name"?: string | null,"manifest_full_name"?: string | null,"manifest_passport_issuing_country_code"?: string | null,"manifest_passport_number"?: string | null,"passenger_corrected_at"?: string | null,"passenger_corrected_by"?: string | null,"passenger_correction_reason"?: string | null,"passenger_id": string,"selling_amount_override"?: number | null,"tenant_id": string
                     }
                     Update: {
                       "booking_item_id"?: string,"cost_amount_override"?: number | null,"created_at"?: string,"id"?: string,"manifest_date_of_birth"?: string | null,"manifest_family_name"?: string | null,"manifest_first_name"?: string | null,"manifest_full_name"?: string | null,"manifest_passport_issuing_country_code"?: string | null,"manifest_passport_number"?: string | null,"passenger_corrected_at"?: string | null,"passenger_corrected_by"?: string | null,"passenger_correction_reason"?: string | null,"passenger_id"?: string,"selling_amount_override"?: number | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_passengers_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_passengers_corrected_by_fkey"
         columns: ["tenant_id","passenger_corrected_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_passengers_passenger_id_fkey"
         columns: ["tenant_id","passenger_id"]
   isOneToOne: false
         referencedRelation: "passengers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_passengers_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"booking_items": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_rate": number | null,"completed_at": string | null,"cost_amount": number,"cost_locked_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"finance_approval_required": boolean,"finance_approval_status_code": string | null,"finance_approval_withdrawal_reason": string | null,"finance_approval_withdrawn_at": string | null,"finance_approval_withdrawn_by": string | null,"id": string,"is_archived": boolean,"issued_at": string | null,"no_show_at": string | null,"no_show_recorded_by": string | null,"operational_owner_user_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"reassigned_at": string | null,"reassigned_by": string | null,"reassignment_reason": string | null,"sales_owner_branch_id": string | null,"sales_owner_department_id": string | null,"sales_owner_user_id": string | null,"selling_amount": number,"service_type_code": string,"sub_status_code": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code": string,"booking_id": string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code": string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"base_status_code"?: string,"booking_id"?: string,"cancellation_reason_code"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_rate"?: number | null,"completed_at"?: string | null,"cost_amount"?: number,"cost_locked_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"finance_approval_required"?: boolean,"finance_approval_status_code"?: string | null,"finance_approval_withdrawal_reason"?: string | null,"finance_approval_withdrawn_at"?: string | null,"finance_approval_withdrawn_by"?: string | null,"id"?: string,"is_archived"?: boolean,"issued_at"?: string | null,"no_show_at"?: string | null,"no_show_recorded_by"?: string | null,"operational_owner_user_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"reassigned_at"?: string | null,"reassigned_by"?: string | null,"reassignment_reason"?: string | null,"sales_owner_branch_id"?: string | null,"sales_owner_department_id"?: string | null,"sales_owner_user_id"?: string | null,"selling_amount"?: number,"service_type_code"?: string,"sub_status_code"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_items_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_cancelled_by_fkey"
         columns: ["tenant_id","cancelled_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "booking_items_exchange_rate_id_fkey"
         columns: ["tenant_id","exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_finance_withdrawn_by_fkey"
         columns: ["tenant_id","finance_approval_withdrawn_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_no_show_recorded_by_fkey"
         columns: ["tenant_id","no_show_recorded_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_operational_owner_user_id_fkey"
         columns: ["tenant_id","operational_owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_reassigned_by_fkey"
         columns: ["tenant_id","reassigned_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_sales_owner_branch_id_fkey"
         columns: ["tenant_id","sales_owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_sales_owner_department_id_fkey"
         columns: ["tenant_id","sales_owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_sales_owner_user_id_fkey"
         columns: ["tenant_id","sales_owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_supplier_id_fkey"
         columns: ["tenant_id","supplier_id"]
   isOneToOne: false
         referencedRelation: "suppliers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_items_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"bookings": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_reference": string,"booking_status_code": string,"branch_id": string,"cancelled_at": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"department_id": string,"destination_city": string | null,"destination_country_code": string | null,"id": string,"is_archived": boolean,"lead_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"quotation_id": string | null,"tenant_id": string,"title": string,"travel_end_date": string | null,"travel_start_date": string | null,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_reference": string,"booking_status_code": string,"branch_id": string,"cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"department_id": string,"destination_city"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_id"?: string | null,"tenant_id": string,"title": string,"travel_end_date"?: string | null,"travel_start_date"?: string | null,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_reference"?: string,"booking_status_code"?: string,"branch_id"?: string,"cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"department_id"?: string,"destination_city"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_id"?: string | null,"tenant_id"?: string,"title"?: string,"travel_end_date"?: string | null,"travel_start_date"?: string | null,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "bookings_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_department_id_fkey"
         columns: ["tenant_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_destination_country_code_fkey"
         columns: ["destination_country_code"]
   isOneToOne: false
         referencedRelation: "countries"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "bookings_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_quotation_id_fkey"
         columns: ["tenant_id","quotation_id"]
   isOneToOne: false
         referencedRelation: "quotations"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "bookings_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"branch_business_hours": {
                     Row: {
                       "branch_id": string,"closes_at": string | null,"created_at": string,"day_of_week": number,"id": string,"is_closed": boolean,"notes": string | null,"opens_at": string | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "branch_id": string,"closes_at"?: string | null,"created_at"?: string,"day_of_week": number,"id"?: string,"is_closed"?: boolean,"notes"?: string | null,"opens_at"?: string | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "branch_id"?: string,"closes_at"?: string | null,"created_at"?: string,"day_of_week"?: number,"id"?: string,"is_closed"?: boolean,"notes"?: string | null,"opens_at"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "branch_business_hours_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "branch_business_hours_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"branches": {
                     Row: {
                       "address": string | null,"branch_type": string | null,"created_at": string,"id": string,"is_active": boolean,"name": string,"primary_phone": string | null,"slug": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "address"?: string | null,"branch_type"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"primary_phone"?: string | null,"slug": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "address"?: string | null,"branch_type"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"primary_phone"?: string | null,"slug"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "branches_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"campaign_daily_metrics": {
                     Row: {
                       "bookings_count": number | null,"clicks": number | null,"created_at": string,"currency_code": string | null,"id": string,"impressions": number | null,"leads_count": number | null,"marketing_campaign_id": string,"metric_date": string,"revenue_amount": number | null,"spend_amount": number | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "bookings_count"?: number | null,"clicks"?: number | null,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"impressions"?: number | null,"leads_count"?: number | null,"marketing_campaign_id": string,"metric_date": string,"revenue_amount"?: number | null,"spend_amount"?: number | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "bookings_count"?: number | null,"clicks"?: number | null,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"impressions"?: number | null,"leads_count"?: number | null,"marketing_campaign_id"?: string,"metric_date"?: string,"revenue_amount"?: number | null,"spend_amount"?: number | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "campaign_daily_metrics_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "campaign_daily_metrics_marketing_campaign_id_fkey"
         columns: ["tenant_id","marketing_campaign_id"]
   isOneToOne: false
         referencedRelation: "marketing_campaigns"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "campaign_daily_metrics_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"catalog_types": {
                     Row: {
                       "code": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"ownership_type": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"ownership_type"?: string | null
                     }
                     Update: {
                       "code"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"ownership_type"?: string | null
                     }
                     Relationships: [
                       
                     ]
                   },"catalog_values": {
                     Row: {
                       "catalog_type_code": string,"code": string,"created_at": string,"created_by": string | null,"description": string | null,"id": string,"is_active": boolean,"is_system": boolean,"label": string,"sort_order": number,"tenant_id": string | null,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "catalog_type_code": string,"code": string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"label": string,"sort_order"?: number,"tenant_id"?: string | null,"updated_at"?: string
                     }
                     Update: {
                       "catalog_type_code"?: string,"code"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"label"?: string,"sort_order"?: number,"tenant_id"?: string | null,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "catalog_values_catalog_type_code_fkey"
         columns: ["catalog_type_code"]
   isOneToOne: false
         referencedRelation: "catalog_types"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "catalog_values_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "catalog_values_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"chart_of_accounts": {
                     Row: {
                       "account_type": string,"code": string,"created_at": string,"id": string,"is_active": boolean,"is_system_default": boolean,"name": string,"parent_account_id": string | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "account_type": string,"code": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_system_default"?: boolean,"name": string,"parent_account_id"?: string | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "account_type"?: string,"code"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_system_default"?: boolean,"name"?: string,"parent_account_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "chart_of_accounts_parent_account_id_fkey"
         columns: ["tenant_id","parent_account_id"]
   isOneToOne: false
         referencedRelation: "chart_of_accounts"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "chart_of_accounts_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"company_assets": {
                     Row: {
                       "asset_type": string,"created_at": string,"currency_code": string | null,"id": string,"name": string,"purchase_amount": number | null,"purchase_date": string | null,"status": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "asset_type": string,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"name": string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"status": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "asset_type"?: string,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"name"?: string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"status"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "company_assets_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "company_assets_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"complaints": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_id": string | null,"booking_item_id": string | null,"closed_at": string | null,"complaint_category_code": string,"complaint_severity_code": string,"complaint_status_code": string,"created_at": string,"created_by": string | null,"customer_id": string,"description": string | null,"id": string,"is_archived": boolean,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"resolution_notes": string | null,"resolved_at": string | null,"tenant_id": string,"title": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"closed_at"?: string | null,"complaint_category_code": string,"complaint_severity_code": string,"complaint_status_code": string,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"resolution_notes"?: string | null,"resolved_at"?: string | null,"tenant_id": string,"title": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"closed_at"?: string | null,"complaint_category_code"?: string,"complaint_severity_code"?: string,"complaint_status_code"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"resolution_notes"?: string | null,"resolved_at"?: string | null,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "complaints_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "complaints_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"conversation_messages": {
                     Row: {
                       "conversation_id": string,"created_at": string,"external_message_id": string | null,"id": string,"message_direction_code": string,"message_text": string | null,"metadata": Json | null,"received_at": string | null,"sender_type_code": string,"sender_user_id": string | null,"sent_at": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "conversation_id": string,"created_at"?: string,"external_message_id"?: string | null,"id"?: string,"message_direction_code": string,"message_text"?: string | null,"metadata"?: Json | null,"received_at"?: string | null,"sender_type_code": string,"sender_user_id"?: string | null,"sent_at"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "conversation_id"?: string,"created_at"?: string,"external_message_id"?: string | null,"id"?: string,"message_direction_code"?: string,"message_text"?: string | null,"metadata"?: Json | null,"received_at"?: string | null,"sender_type_code"?: string,"sender_user_id"?: string | null,"sent_at"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "conversation_messages_conversation_id_fkey"
         columns: ["tenant_id","conversation_id"]
   isOneToOne: false
         referencedRelation: "conversations"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversation_messages_sender_user_id_fkey"
         columns: ["tenant_id","sender_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversation_messages_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"conversations": {
                     Row: {
                       "booking_id": string | null,"booking_item_id": string | null,"channel_code": string,"closed_at": string | null,"conversation_status_code": string,"created_at": string,"current_branch_id": string | null,"current_department_id": string | null,"customer_id": string | null,"external_conversation_id": string | null,"id": string,"lead_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"started_at": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_id"?: string | null,"booking_item_id"?: string | null,"channel_code": string,"closed_at"?: string | null,"conversation_status_code": string,"created_at"?: string,"current_branch_id"?: string | null,"current_department_id"?: string | null,"customer_id"?: string | null,"external_conversation_id"?: string | null,"id"?: string,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"started_at"?: string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "booking_id"?: string | null,"booking_item_id"?: string | null,"channel_code"?: string,"closed_at"?: string | null,"conversation_status_code"?: string,"created_at"?: string,"current_branch_id"?: string | null,"current_department_id"?: string | null,"customer_id"?: string | null,"external_conversation_id"?: string | null,"id"?: string,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"started_at"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "conversations_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_current_branch_id_fkey"
         columns: ["tenant_id","current_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_current_department_id_fkey"
         columns: ["tenant_id","current_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "conversations_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"countries": {
                     Row: {
                       "code": string,"created_at": string,"is_active": boolean,"name": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"created_at"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                     }
                     Update: {
                       "code"?: string,"created_at"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"currencies": {
                     Row: {
                       "code": string,"created_at": string,"decimal_places": number,"is_active": boolean,"name": string,"symbol": string | null,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"created_at"?: string,"decimal_places"?: number,"is_active"?: boolean,"name": string,"symbol"?: string | null,"updated_at"?: string
                     }
                     Update: {
                       "code"?: string,"created_at"?: string,"decimal_places"?: number,"is_active"?: boolean,"name"?: string,"symbol"?: string | null,"updated_at"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"customer_consents": {
                     Row: {
                       "channel_code": string,"consent_status_code": string,"created_at": string,"created_by": string | null,"customer_id": string,"evidence": string | null,"id": string,"purpose_code": string,"seq": number,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "channel_code": string,"consent_status_code": string,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"evidence"?: string | null,"id"?: string,"purpose_code": string,"seq"?: never,"tenant_id": string
                     }
                     Update: {
                       "channel_code"?: string,"consent_status_code"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"evidence"?: string | null,"id"?: string,"purpose_code"?: string,"seq"?: never,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_consents_tenant_id_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_consents_tenant_id_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_consents_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"customer_contact_methods": {
                     Row: {
                       "contact_method_type_code": string,"created_at": string,"customer_id": string,"id": string,"is_primary": boolean,"is_verified": boolean,"tenant_id": string,"updated_at": string,"value": string
                     }
                     ComputedFields: never
                     Insert: {
                       "contact_method_type_code": string,"created_at"?: string,"customer_id": string,"id"?: string,"is_primary"?: boolean,"is_verified"?: boolean,"tenant_id": string,"updated_at"?: string,"value": string
                     }
                     Update: {
                       "contact_method_type_code"?: string,"created_at"?: string,"customer_id"?: string,"id"?: string,"is_primary"?: boolean,"is_verified"?: boolean,"tenant_id"?: string,"updated_at"?: string,"value"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_contact_methods_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_contact_methods_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"customer_identity_merges": {
                     Row: {
                       "created_at": string,"id": string,"merged_by": string | null,"reason": string | null,"source_customer_id": string,"target_customer_id": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"id"?: string,"merged_by"?: string | null,"reason"?: string | null,"source_customer_id": string,"target_customer_id": string,"tenant_id": string
                     }
                     Update: {
                       "created_at"?: string,"id"?: string,"merged_by"?: string | null,"reason"?: string | null,"source_customer_id"?: string,"target_customer_id"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_identity_merges_merged_by_fkey"
         columns: ["tenant_id","merged_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_identity_merges_source_customer_id_fkey"
         columns: ["tenant_id","source_customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_identity_merges_target_customer_id_fkey"
         columns: ["tenant_id","target_customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_identity_merges_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"customer_identity_signals": {
                     Row: {
                       "created_at": string,"customer_id": string,"id": string,"signal_type_code": string,"signal_value": string,"source_entity_id": string | null,"source_entity_type": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"customer_id": string,"id"?: string,"signal_type_code": string,"signal_value": string,"source_entity_id"?: string | null,"source_entity_type"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "created_at"?: string,"customer_id"?: string,"id"?: string,"signal_type_code"?: string,"signal_value"?: string,"source_entity_id"?: string | null,"source_entity_type"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_identity_signals_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_identity_signals_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"customer_notes": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"id": string,"is_archived": boolean,"is_confidential": boolean,"is_pinned": boolean,"note_text": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"is_pinned"?: boolean,"note_text": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"is_pinned"?: boolean,"note_text"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_notes_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_notes_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_notes_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_notes_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"customers": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"company_name": string | null,"created_at": string,"created_by": string | null,"credit_limit_amount": number | null,"credit_limit_currency_code": string | null,"customer_type_code": string,"duplicate_phone_approved": boolean,"family_name": string | null,"first_name": string | null,"first_registered_branch_id": string | null,"first_registered_user_id": string | null,"full_name": string,"id": string,"is_archived": boolean,"last_interaction_at": string | null,"last_interaction_branch_id": string | null,"last_interaction_user_id": string | null,"marketing_opt_in": boolean,"preferred_contact_method_code": string | null,"preferred_language_code": string | null,"primary_email": string | null,"primary_phone": string | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code": string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name": string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code"?: string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customers_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customers_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customers_credit_limit_currency_code_fkey"
         columns: ["credit_limit_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "customers_first_registered_branch_id_fkey"
         columns: ["tenant_id","first_registered_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customers_first_registered_user_id_fkey"
         columns: ["tenant_id","first_registered_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customers_last_interaction_branch_id_fkey"
         columns: ["tenant_id","last_interaction_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customers_last_interaction_user_id_fkey"
         columns: ["tenant_id","last_interaction_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customers_preferred_language_code_fkey"
         columns: ["preferred_language_code"]
   isOneToOne: false
         referencedRelation: "languages"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "customers_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"departments": {
                     Row: {
                       "branch_id": string,"created_at": string,"department_type_code": string,"id": string,"is_active": boolean,"name": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "branch_id": string,"created_at"?: string,"department_type_code": string,"id"?: string,"is_active"?: boolean,"name": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "branch_id"?: string,"created_at"?: string,"department_type_code"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "departments_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "departments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"document_links": {
                     Row: {
                       "booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"document_id": string,"id": string,"invoice_id": string | null,"passenger_id": string | null,"quotation_id": string | null,"receipt_id": string | null,"subscription_payment_proof_id": string | null,"supplier_id": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"document_id": string,"id"?: string,"invoice_id"?: string | null,"passenger_id"?: string | null,"quotation_id"?: string | null,"receipt_id"?: string | null,"subscription_payment_proof_id"?: string | null,"supplier_id"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"document_id"?: string,"id"?: string,"invoice_id"?: string | null,"passenger_id"?: string | null,"quotation_id"?: string | null,"receipt_id"?: string | null,"subscription_payment_proof_id"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "document_links_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_document_id_fkey"
         columns: ["tenant_id","document_id"]
   isOneToOne: false
         referencedRelation: "documents"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_invoice_id_fkey"
         columns: ["tenant_id","invoice_id"]
   isOneToOne: false
         referencedRelation: "invoices"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_passenger_id_fkey"
         columns: ["tenant_id","passenger_id"]
   isOneToOne: false
         referencedRelation: "passengers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_quotation_id_fkey"
         columns: ["tenant_id","quotation_id"]
   isOneToOne: false
         referencedRelation: "quotations"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_receipt_id_fkey"
         columns: ["tenant_id","receipt_id"]
   isOneToOne: false
         referencedRelation: "receipts"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_subscription_payment_proof_id_fkey"
         columns: ["tenant_id","subscription_payment_proof_id"]
   isOneToOne: false
         referencedRelation: "subscription_payment_proofs"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_supplier_id_fkey"
         columns: ["tenant_id","supplier_id"]
   isOneToOne: false
         referencedRelation: "suppliers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_links_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"document_retention_policies": {
                     Row: {
                       "created_at": string,"created_by": string | null,"document_type_code": string,"id": string,"is_active": boolean,"reason": string | null,"retention_days": number,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"document_type_code": string,"id"?: string,"is_active"?: boolean,"reason"?: string | null,"retention_days": number,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"document_type_code"?: string,"id"?: string,"is_active"?: boolean,"reason"?: string | null,"retention_days"?: number,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "document_retention_policies_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_retention_policies_tenant_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"document_storage_findings": {
                     Row: {
                       "attempt_count": number,"details": Json | null,"document_version_id": string | null,"finding_type_code": string,"first_seen_at": string,"id": string,"last_attempt_at": string | null,"last_error": string | null,"last_seen_at": string,"resolution_code": string | null,"resolution_note": string | null,"resolved_at": string | null,"storage_path": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "attempt_count"?: number,"details"?: Json | null,"document_version_id"?: string | null,"finding_type_code": string,"first_seen_at"?: string,"id"?: string,"last_attempt_at"?: string | null,"last_error"?: string | null,"last_seen_at"?: string,"resolution_code"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"storage_path"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "attempt_count"?: number,"details"?: Json | null,"document_version_id"?: string | null,"finding_type_code"?: string,"first_seen_at"?: string,"id"?: string,"last_attempt_at"?: string | null,"last_error"?: string | null,"last_seen_at"?: string,"resolution_code"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"storage_path"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "document_storage_findings_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "document_storage_findings_version_fkey"
         columns: ["tenant_id","document_version_id"]
   isOneToOne: false
         referencedRelation: "document_versions"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"document_versions": {
                     Row: {
                       "document_id": string,"file_name": string,"file_size": number | null,"file_type_code": string,"id": string,"is_current": boolean,"storage_path": string,"tenant_id": string,"uploaded_at": string,"uploaded_by": string | null,"version_number": number
                     }
                     ComputedFields: never
                     Insert: {
                       "document_id": string,"file_name": string,"file_size"?: number | null,"file_type_code": string,"id"?: string,"is_current"?: boolean,"storage_path": string,"tenant_id": string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number": number
                     }
                     Update: {
                       "document_id"?: string,"file_name"?: string,"file_size"?: number | null,"file_type_code"?: string,"id"?: string,"is_current"?: boolean,"storage_path"?: string,"tenant_id"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null,"version_number"?: number
                     }
                     Relationships: [
                       {
         foreignKeyName: "document_versions_document_id_fkey"
         columns: ["tenant_id","document_id"]
   isOneToOne: false
         referencedRelation: "documents"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "document_versions_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "document_versions_uploaded_by_fkey"
         columns: ["tenant_id","uploaded_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"documents": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"created_by": string | null,"current_version_id": string | null,"document_type_code": string,"expires_at": string | null,"id": string,"is_archived": boolean,"is_confidential": boolean,"legal_hold_active": boolean,"legal_hold_changed_at": string | null,"legal_hold_changed_by": string | null,"legal_hold_reason": string | null,"lifecycle_status_code": string,"tenant_id": string,"title": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_version_id"?: string | null,"document_type_code": string,"expires_at"?: string | null,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"legal_hold_active"?: boolean,"legal_hold_changed_at"?: string | null,"legal_hold_changed_by"?: string | null,"legal_hold_reason"?: string | null,"lifecycle_status_code": string,"tenant_id": string,"title": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_version_id"?: string | null,"document_type_code"?: string,"expires_at"?: string | null,"id"?: string,"is_archived"?: boolean,"is_confidential"?: boolean,"legal_hold_active"?: boolean,"legal_hold_changed_at"?: string | null,"legal_hold_changed_by"?: string | null,"legal_hold_reason"?: string | null,"lifecycle_status_code"?: string,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "documents_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "documents_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "documents_current_version_id_fkey"
         columns: ["tenant_id","current_version_id"]
   isOneToOne: false
         referencedRelation: "document_versions"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "documents_legal_hold_changed_by_fkey"
         columns: ["tenant_id","legal_hold_changed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "documents_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"events": {
                     Row: {
                       "actor_user_id": string | null,"created_at": string,"entity_id": string,"entity_type": string,"event_type_code": string,"id": string,"new_state": string | null,"payload": Json | null,"previous_state": string | null,"reason": string | null,"seq": number,"severity_code": string,"tenant_id": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "actor_user_id"?: string | null,"created_at"?: string,"entity_id": string,"entity_type": string,"event_type_code": string,"id"?: string,"new_state"?: string | null,"payload"?: Json | null,"previous_state"?: string | null,"reason"?: string | null,"seq"?: never,"severity_code": string,"tenant_id"?: string | null
                     }
                     Update: {
                       "actor_user_id"?: string | null,"created_at"?: string,"entity_id"?: string,"entity_type"?: string,"event_type_code"?: string,"id"?: string,"new_state"?: string | null,"payload"?: Json | null,"previous_state"?: string | null,"reason"?: string | null,"seq"?: never,"severity_code"?: string,"tenant_id"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "events_actor_user_id_fkey"
         columns: ["tenant_id","actor_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "events_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"exchange_rate_adjustments": {
                     Row: {
                       "booking_item_id": string,"created_at": string,"created_by": string | null,"id": string,"new_exchange_rate_id": string,"original_exchange_rate_id": string,"reason_code": string | null,"reason_text": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"new_exchange_rate_id": string,"original_exchange_rate_id": string,"reason_code"?: string | null,"reason_text"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"new_exchange_rate_id"?: string,"original_exchange_rate_id"?: string,"reason_code"?: string | null,"reason_text"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "exchange_rate_adjustments_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "exchange_rate_adjustments_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "exchange_rate_adjustments_new_exchange_rate_id_fkey"
         columns: ["tenant_id","new_exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "exchange_rate_adjustments_original_exchange_rate_id_fkey"
         columns: ["tenant_id","original_exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "exchange_rate_adjustments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"exchange_rates": {
                     Row: {
                       "created_at": string,"effective_at": string,"from_currency_code": string,"id": string,"rate": number,"set_by": string | null,"tenant_id": string,"to_currency_code": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"effective_at": string,"from_currency_code": string,"id"?: string,"rate": number,"set_by"?: string | null,"tenant_id": string,"to_currency_code": string
                     }
                     Update: {
                       "created_at"?: string,"effective_at"?: string,"from_currency_code"?: string,"id"?: string,"rate"?: number,"set_by"?: string | null,"tenant_id"?: string,"to_currency_code"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "exchange_rates_from_currency_code_fkey"
         columns: ["from_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "exchange_rates_set_by_fkey"
         columns: ["tenant_id","set_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "exchange_rates_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "exchange_rates_to_currency_code_fkey"
         columns: ["to_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       }
                     ]
                   },"feature_entitlements": {
                     Row: {
                       "created_at": string,"feature_code": string,"id": string,"is_enabled": boolean,"limit_value": number | null,"subscription_plan_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"feature_code": string,"id"?: string,"is_enabled"?: boolean,"limit_value"?: number | null,"subscription_plan_id": string
                     }
                     Update: {
                       "created_at"?: string,"feature_code"?: string,"id"?: string,"is_enabled"?: boolean,"limit_value"?: number | null,"subscription_plan_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "feature_entitlements_subscription_plan_id_fkey"
         columns: ["subscription_plan_id"]
   isOneToOne: false
         referencedRelation: "subscription_plans"
         referencedColumns: ["id"]
       }
                     ]
                   },"financial_accounts": {
                     Row: {
                       "created_at": string,"currency_code": string,"financial_account_type_code": string,"id": string,"is_active": boolean,"name": string,"opening_balance": number,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"currency_code": string,"financial_account_type_code": string,"id"?: string,"is_active"?: boolean,"name": string,"opening_balance"?: number,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "created_at"?: string,"currency_code"?: string,"financial_account_type_code"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"opening_balance"?: number,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "financial_accounts_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "financial_accounts_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"holidays": {
                     Row: {
                       "branch_id": string | null,"created_at": string,"description": string | null,"holiday_date": string,"id": string,"is_recurring": boolean,"name": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "branch_id"?: string | null,"created_at"?: string,"description"?: string | null,"holiday_date": string,"id"?: string,"is_recurring"?: boolean,"name": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "branch_id"?: string | null,"created_at"?: string,"description"?: string | null,"holiday_date"?: string,"id"?: string,"is_recurring"?: boolean,"name"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "holidays_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "holidays_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"integration_cursors": {
                     Row: {
                       "last_seq": number,"name": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "last_seq"?: number,"name": string,"updated_at"?: string
                     }
                     Update: {
                       "last_seq"?: number,"name"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"internal_supplier_links": {
                     Row: {
                       "booking_item_id": string,"created_at": string,"id": string,"provider_branch_id": string,"provider_department_id": string,"requester_branch_id": string,"requester_department_id": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_item_id": string,"created_at"?: string,"id"?: string,"provider_branch_id": string,"provider_department_id": string,"requester_branch_id": string,"requester_department_id": string,"tenant_id": string
                     }
                     Update: {
                       "booking_item_id"?: string,"created_at"?: string,"id"?: string,"provider_branch_id"?: string,"provider_department_id"?: string,"requester_branch_id"?: string,"requester_department_id"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "internal_supplier_links_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "internal_supplier_links_provider_branch_id_fkey"
         columns: ["tenant_id","provider_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "internal_supplier_links_provider_department_id_fkey"
         columns: ["tenant_id","provider_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "internal_supplier_links_requester_branch_id_fkey"
         columns: ["tenant_id","requester_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "internal_supplier_links_requester_department_id_fkey"
         columns: ["tenant_id","requester_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "internal_supplier_links_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"invoices": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_id": string | null,"booking_item_id": string | null,"corrects_invoice_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string,"due_date": string | null,"external_response_at": string | null,"external_submission_id": string | null,"external_submission_status_code": string | null,"external_submitted_at": string | null,"id": string,"invoice_date": string,"invoice_number": string,"is_archived": boolean,"status_code": string,"tenant_id": string,"total_amount": number,"updated_at": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"corrects_invoice_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id": string,"due_date"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"invoice_date": string,"invoice_number": string,"is_archived"?: boolean,"status_code": string,"tenant_id": string,"total_amount"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"corrects_invoice_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string,"due_date"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"invoice_date"?: string,"invoice_number"?: string,"is_archived"?: boolean,"status_code"?: string,"tenant_id"?: string,"total_amount"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "invoices_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "invoices_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "invoices_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "invoices_corrects_invoice_fkey"
         columns: ["tenant_id","corrects_invoice_id"]
   isOneToOne: false
         referencedRelation: "invoices"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "invoices_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "invoices_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "invoices_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "invoices_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "invoices_voided_by_fkey"
         columns: ["tenant_id","voided_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"journal_entries": {
                     Row: {
                       "created_at": string,"created_by": string | null,"description": string | null,"entry_date": string,"id": string,"is_voided": boolean,"source_entity_id": string | null,"source_type_code": string,"tenant_id": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"entry_date": string,"id"?: string,"is_voided"?: boolean,"source_entity_id"?: string | null,"source_type_code": string,"tenant_id": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"entry_date"?: string,"id"?: string,"is_voided"?: boolean,"source_entity_id"?: string | null,"source_type_code"?: string,"tenant_id"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "journal_entries_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "journal_entries_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "journal_entries_voided_by_fkey"
         columns: ["tenant_id","voided_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"journal_entry_lines": {
                     Row: {
                       "chart_account_id": string,"created_at": string,"credit_amount": number,"currency_code": string,"debit_amount": number,"description": string | null,"id": string,"journal_entry_id": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "chart_account_id": string,"created_at"?: string,"credit_amount"?: number,"currency_code": string,"debit_amount"?: number,"description"?: string | null,"id"?: string,"journal_entry_id": string,"tenant_id": string
                     }
                     Update: {
                       "chart_account_id"?: string,"created_at"?: string,"credit_amount"?: number,"currency_code"?: string,"debit_amount"?: number,"description"?: string | null,"id"?: string,"journal_entry_id"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "journal_entry_lines_chart_account_id_fkey"
         columns: ["tenant_id","chart_account_id"]
   isOneToOne: false
         referencedRelation: "chart_of_accounts"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "journal_entry_lines_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "journal_entry_lines_journal_entry_id_fkey"
         columns: ["tenant_id","journal_entry_id"]
   isOneToOne: false
         referencedRelation: "journal_entries"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "journal_entry_lines_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"languages": {
                     Row: {
                       "code": string,"created_at": string,"is_active": boolean,"name": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"created_at"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                     }
                     Update: {
                       "code"?: string,"created_at"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"lead_assignments": {
                     Row: {
                       "assigned_at": string,"assigned_by": string | null,"assigned_user_id": string,"assignment_reason": string | null,"id": string,"is_current": boolean,"lead_id": string,"tenant_id": string,"unassigned_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "assigned_at"?: string,"assigned_by"?: string | null,"assigned_user_id": string,"assignment_reason"?: string | null,"id"?: string,"is_current"?: boolean,"lead_id": string,"tenant_id": string,"unassigned_at"?: string | null
                     }
                     Update: {
                       "assigned_at"?: string,"assigned_by"?: string | null,"assigned_user_id"?: string,"assignment_reason"?: string | null,"id"?: string,"is_current"?: boolean,"lead_id"?: string,"tenant_id"?: string,"unassigned_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "lead_assignments_assigned_by_fkey"
         columns: ["tenant_id","assigned_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_assignments_assigned_user_id_fkey"
         columns: ["tenant_id","assigned_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_assignments_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_assignments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"lead_interactions": {
                     Row: {
                       "created_at": string,"id": string,"interaction_at": string,"interaction_type_code": string,"lead_id": string,"metadata": Json | null,"summary": string | null,"tenant_id": string,"user_id": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"id"?: string,"interaction_at"?: string,"interaction_type_code": string,"lead_id": string,"metadata"?: Json | null,"summary"?: string | null,"tenant_id": string,"user_id"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"id"?: string,"interaction_at"?: string,"interaction_type_code"?: string,"lead_id"?: string,"metadata"?: Json | null,"summary"?: string | null,"tenant_id"?: string,"user_id"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "lead_interactions_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_interactions_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "lead_interactions_user_id_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"leads": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"assigned_user_id": string | null,"attribution_click_id": string | null,"branch_id": string,"closed_at": string | null,"closure_reason_code": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"customer_name_snapshot": string | null,"customer_phone_snapshot": string | null,"department_id": string,"expected_value": number | null,"id": string,"is_archived": boolean,"last_contact_at": string | null,"lead_source_code": string,"lead_status_code": string,"next_follow_up_at": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"priority_code": string | null,"requested_service_type_code": string | null,"source_payload": Json | null,"tenant_id": string,"title": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"assigned_user_id"?: string | null,"attribution_click_id"?: string | null,"branch_id": string,"closed_at"?: string | null,"closure_reason_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name_snapshot"?: string | null,"customer_phone_snapshot"?: string | null,"department_id": string,"expected_value"?: number | null,"id"?: string,"is_archived"?: boolean,"last_contact_at"?: string | null,"lead_source_code": string,"lead_status_code": string,"next_follow_up_at"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"priority_code"?: string | null,"requested_service_type_code"?: string | null,"source_payload"?: Json | null,"tenant_id": string,"title": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"assigned_user_id"?: string | null,"attribution_click_id"?: string | null,"branch_id"?: string,"closed_at"?: string | null,"closure_reason_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name_snapshot"?: string | null,"customer_phone_snapshot"?: string | null,"department_id"?: string,"expected_value"?: number | null,"id"?: string,"is_archived"?: boolean,"last_contact_at"?: string | null,"lead_source_code"?: string,"lead_status_code"?: string,"next_follow_up_at"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"priority_code"?: string | null,"requested_service_type_code"?: string | null,"source_payload"?: Json | null,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "leads_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_assigned_user_id_fkey"
         columns: ["tenant_id","assigned_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_attribution_click_id_fkey"
         columns: ["tenant_id","attribution_click_id"]
   isOneToOne: false
         referencedRelation: "attribution_clicks"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_department_id_fkey"
         columns: ["tenant_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "leads_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"marketing_campaigns": {
                     Row: {
                       "campaign_name": string,"created_at": string,"ended_at": string | null,"external_campaign_id": string | null,"id": string,"platform_code": string,"started_at": string | null,"status_code": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "campaign_name": string,"created_at"?: string,"ended_at"?: string | null,"external_campaign_id"?: string | null,"id"?: string,"platform_code": string,"started_at"?: string | null,"status_code": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "campaign_name"?: string,"created_at"?: string,"ended_at"?: string | null,"external_campaign_id"?: string | null,"id"?: string,"platform_code"?: string,"started_at"?: string | null,"status_code"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "marketing_campaigns_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"nationalities": {
                     Row: {
                       "code": string,"created_at": string,"is_active": boolean,"name": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"created_at"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                     }
                     Update: {
                       "code"?: string,"created_at"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"notification_deliveries": {
                     Row: {
                       "attempt_number": number,"channel_code": string,"claimed_at": string | null,"created_at": string,"delivery_status_code": string,"error_message": string | null,"failed_at": string | null,"id": string,"notification_id": string,"response_payload": Json | null,"sent_at": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "attempt_number"?: number,"channel_code": string,"claimed_at"?: string | null,"created_at"?: string,"delivery_status_code": string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"notification_id": string,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "attempt_number"?: number,"channel_code"?: string,"claimed_at"?: string | null,"created_at"?: string,"delivery_status_code"?: string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"notification_id"?: string,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "notification_deliveries_notification_id_fkey"
         columns: ["tenant_id","notification_id"]
   isOneToOne: false
         referencedRelation: "notifications"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "notification_deliveries_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"notifications": {
                     Row: {
                       "body": string,"created_at": string,"id": string,"is_read": boolean,"notification_type_code": string,"read_at": string | null,"related_entity_id": string | null,"related_entity_type": string | null,"target_user_id": string,"tenant_id": string,"title": string
                     }
                     ComputedFields: never
                     Insert: {
                       "body": string,"created_at"?: string,"id"?: string,"is_read"?: boolean,"notification_type_code": string,"read_at"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"target_user_id": string,"tenant_id": string,"title": string
                     }
                     Update: {
                       "body"?: string,"created_at"?: string,"id"?: string,"is_read"?: boolean,"notification_type_code"?: string,"read_at"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"target_user_id"?: string,"tenant_id"?: string,"title"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "notifications_target_user_id_fkey"
         columns: ["tenant_id","target_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "notifications_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"offline_conversion_deliveries": {
                     Row: {
                       "attempt_number": number,"created_at": string,"delivery_status_code": string,"error_message": string | null,"failed_at": string | null,"id": string,"ingested_at": string | null,"offline_conversion_id": string,"platform_code": string,"provider_checked_at": string | null,"provider_request_id": string | null,"provider_status_code": string | null,"provider_status_payload": Json | null,"response_payload": Json | null,"sent_at": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "attempt_number"?: number,"created_at"?: string,"delivery_status_code": string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"ingested_at"?: string | null,"offline_conversion_id": string,"platform_code": string,"provider_checked_at"?: string | null,"provider_request_id"?: string | null,"provider_status_code"?: string | null,"provider_status_payload"?: Json | null,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id": string
                     }
                     Update: {
                       "attempt_number"?: number,"created_at"?: string,"delivery_status_code"?: string,"error_message"?: string | null,"failed_at"?: string | null,"id"?: string,"ingested_at"?: string | null,"offline_conversion_id"?: string,"platform_code"?: string,"provider_checked_at"?: string | null,"provider_request_id"?: string | null,"provider_status_code"?: string | null,"provider_status_payload"?: Json | null,"response_payload"?: Json | null,"sent_at"?: string | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "offline_conversion_deliveries_offline_conversion_id_fkey"
         columns: ["tenant_id","offline_conversion_id"]
   isOneToOne: false
         referencedRelation: "offline_conversions"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversion_deliveries_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"offline_conversions": {
                     Row: {
                       "attribution_click_id": string | null,"booking_id": string | null,"booking_item_id": string | null,"conversion_at": string,"conversion_event_type_code": string,"conversion_value": number | null,"created_at": string,"currency_code": string | null,"customer_email": string | null,"customer_id": string | null,"customer_phone": string | null,"id": string,"lead_id": string | null,"marketing_campaign_id": string | null,"payment_id": string | null,"source_event_seq": number | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "attribution_click_id"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"conversion_at"?: string,"conversion_event_type_code": string,"conversion_value"?: number | null,"created_at"?: string,"currency_code"?: string | null,"customer_email"?: string | null,"customer_id"?: string | null,"customer_phone"?: string | null,"id"?: string,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"payment_id"?: string | null,"source_event_seq"?: number | null,"tenant_id": string
                     }
                     Update: {
                       "attribution_click_id"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"conversion_at"?: string,"conversion_event_type_code"?: string,"conversion_value"?: number | null,"created_at"?: string,"currency_code"?: string | null,"customer_email"?: string | null,"customer_id"?: string | null,"customer_phone"?: string | null,"id"?: string,"lead_id"?: string | null,"marketing_campaign_id"?: string | null,"payment_id"?: string | null,"source_event_seq"?: number | null,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "offline_conversions_attribution_click_id_fkey"
         columns: ["tenant_id","attribution_click_id"]
   isOneToOne: false
         referencedRelation: "attribution_clicks"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "offline_conversions_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_marketing_campaign_id_fkey"
         columns: ["tenant_id","marketing_campaign_id"]
   isOneToOne: false
         referencedRelation: "marketing_campaigns"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_payment_id_fkey"
         columns: ["tenant_id","payment_id"]
   isOneToOne: false
         referencedRelation: "payments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "offline_conversions_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"otp_challenges": {
                     Row: {
                       "auth_user_id": string,"created_at": string,"expires_at": string,"failed_attempts": number,"id": string,"sent_to_email": string,"status_code": string,"verified_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "auth_user_id": string,"created_at"?: string,"expires_at": string,"failed_attempts"?: number,"id"?: string,"sent_to_email": string,"status_code": string,"verified_at"?: string | null
                     }
                     Update: {
                       "auth_user_id"?: string,"created_at"?: string,"expires_at"?: string,"failed_attempts"?: number,"id"?: string,"sent_to_email"?: string,"status_code"?: string,"verified_at"?: string | null
                     }
                     Relationships: [
                       
                     ]
                   },"passengers": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"customer_id": string | null,"date_of_birth": string | null,"family_name": string,"first_name": string,"full_name": string,"id": string,"is_archived": boolean,"nationality_code": string | null,"passenger_type_code": string,"passport_expiry_date": string | null,"passport_issue_date": string | null,"passport_issuing_country_code": string | null,"passport_number": string | null,"relationship_to_customer_code": string | null,"tenant_id": string,"updated_at": string,"visa_expiry_date": string | null,"visa_issue_date": string | null,"visa_number": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name": string,"first_name": string,"full_name": string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code": string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id": string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name"?: string,"first_name"?: string,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code"?: string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id"?: string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "passengers_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "passengers_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "passengers_nationality_code_fkey"
         columns: ["nationality_code"]
   isOneToOne: false
         referencedRelation: "nationalities"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "passengers_passport_issuing_country_code_fkey"
         columns: ["passport_issuing_country_code"]
   isOneToOne: false
         referencedRelation: "countries"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "passengers_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"payment_allocations": {
                     Row: {
                       "allocated_amount": number,"allocated_amount_invoice_currency": number | null,"created_at": string,"created_by": string | null,"currency_code": string,"exchange_rate_id": string | null,"id": string,"invoice_id": string,"payment_id": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "allocated_amount"?: number,"allocated_amount_invoice_currency"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"exchange_rate_id"?: string | null,"id"?: string,"invoice_id": string,"payment_id": string,"tenant_id": string
                     }
                     Update: {
                       "allocated_amount"?: number,"allocated_amount_invoice_currency"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"exchange_rate_id"?: string | null,"id"?: string,"invoice_id"?: string,"payment_id"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "payment_allocations_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payment_allocations_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "payment_allocations_exchange_rate_id_fkey"
         columns: ["tenant_id","exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payment_allocations_invoice_id_fkey"
         columns: ["tenant_id","invoice_id"]
   isOneToOne: false
         referencedRelation: "invoices"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payment_allocations_payment_id_fkey"
         columns: ["tenant_id","payment_id"]
   isOneToOne: false
         referencedRelation: "payments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payment_allocations_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"payments": {
                     Row: {
                       "account_amount": number | null,"account_currency_code": string | null,"amount": number,"booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"exchange_rate_id": string | null,"financial_account_id": string | null,"id": string,"paid_at": string,"payment_direction_code": string,"payment_method_code": string,"received_by": string | null,"reference_number": string | null,"supplier_id": string | null,"tenant_id": string,"updated_at": string,"verified_at": string | null,"verified_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code": string,"payment_method_code": string,"received_by"?: string | null,"reference_number"?: string | null,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                     }
                     Update: {
                       "account_amount"?: number | null,"account_currency_code"?: string | null,"amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"exchange_rate_id"?: string | null,"financial_account_id"?: string | null,"id"?: string,"paid_at"?: string,"payment_direction_code"?: string,"payment_method_code"?: string,"received_by"?: string | null,"reference_number"?: string | null,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "payments_account_currency_code_fkey"
         columns: ["account_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "payments_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "payments_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_exchange_rate_id_fkey"
         columns: ["tenant_id","exchange_rate_id"]
   isOneToOne: false
         referencedRelation: "exchange_rates"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_financial_account_id_fkey"
         columns: ["tenant_id","financial_account_id"]
   isOneToOne: false
         referencedRelation: "financial_accounts"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_received_by_fkey"
         columns: ["tenant_id","received_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_supplier_id_fkey"
         columns: ["tenant_id","supplier_id"]
   isOneToOne: false
         referencedRelation: "suppliers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "payments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "payments_verified_by_fkey"
         columns: ["tenant_id","verified_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"permissions": {
                     Row: {
                       "action_kind": string,"capability_group": string | null,"description": string | null,"id": string,"is_active": boolean,"is_system": boolean,"key": string,"name": string,"required_feature_code": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "action_kind"?: string,"capability_group"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"key": string,"name": string,"required_feature_code"?: string | null
                     }
                     Update: {
                       "action_kind"?: string,"capability_group"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"key"?: string,"name"?: string,"required_feature_code"?: string | null
                     }
                     Relationships: [
                       
                     ]
                   },"quotation_items": {
                     Row: {
                       "created_at": string,"currency_code": string,"description": string | null,"id": string,"quantity": number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount": number,"unit_price": number
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"currency_code": string,"description"?: string | null,"id"?: string,"quantity"?: number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount"?: number,"unit_price"?: number
                     }
                     Update: {
                       "created_at"?: string,"currency_code"?: string,"description"?: string | null,"id"?: string,"quantity"?: number,"quotation_id"?: string,"service_type_code"?: string,"tenant_id"?: string,"total_amount"?: number,"unit_price"?: number
                     }
                     Relationships: [
                       {
         foreignKeyName: "quotation_items_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "quotation_items_quotation_id_fkey"
         columns: ["tenant_id","quotation_id"]
   isOneToOne: false
         referencedRelation: "quotations"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotation_items_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"quotations": {
                     Row: {
                       "accepted_at": string | null,"archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string,"id": string,"is_archived": boolean,"lead_id": string | null,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"quotation_number": string,"quotation_status_code": string,"rejected_at": string | null,"sent_at": string | null,"tenant_id": string,"total_amount": number,"updated_at": string,"valid_until": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "accepted_at"?: string | null,"archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id": string,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_number": string,"quotation_status_code": string,"rejected_at"?: string | null,"sent_at"?: string | null,"tenant_id": string,"total_amount"?: number,"updated_at"?: string,"valid_until"?: string | null
                     }
                     Update: {
                       "accepted_at"?: string | null,"archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string,"id"?: string,"is_archived"?: boolean,"lead_id"?: string | null,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"quotation_number"?: string,"quotation_status_code"?: string,"rejected_at"?: string | null,"sent_at"?: string | null,"tenant_id"?: string,"total_amount"?: number,"updated_at"?: string,"valid_until"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "quotations_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "quotations_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_lead_id_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "quotations_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"receipts": {
                     Row: {
                       "created_at": string,"created_by": string | null,"external_response_at": string | null,"external_submission_id": string | null,"external_submission_status_code": string | null,"external_submitted_at": string | null,"id": string,"issued_at": string,"payment_id": string,"receipt_number": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"issued_at"?: string,"payment_id": string,"receipt_number": string,"tenant_id": string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"external_response_at"?: string | null,"external_submission_id"?: string | null,"external_submission_status_code"?: string | null,"external_submitted_at"?: string | null,"id"?: string,"issued_at"?: string,"payment_id"?: string,"receipt_number"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "receipts_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "receipts_payment_id_fkey"
         columns: ["tenant_id","payment_id"]
   isOneToOne: false
         referencedRelation: "payments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "receipts_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"refunds": {
                     Row: {
                       "amount": number,"booking_id": string | null,"booking_item_id": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"currency_code": string,"customer_id": string | null,"id": string,"original_payment_id": string | null,"payment_direction_code": string,"refund_reason_code": string | null,"refund_status_code": string,"requested_at": string,"supplier_id": string | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"customer_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code": string,"refund_reason_code"?: string | null,"refund_status_code": string,"requested_at"?: string,"supplier_id"?: string | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "amount"?: number,"booking_id"?: string | null,"booking_item_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"customer_id"?: string | null,"id"?: string,"original_payment_id"?: string | null,"payment_direction_code"?: string,"refund_reason_code"?: string | null,"refund_status_code"?: string,"requested_at"?: string,"supplier_id"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "refunds_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "refunds_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_original_payment_id_fkey"
         columns: ["tenant_id","original_payment_id"]
   isOneToOne: false
         referencedRelation: "payments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_supplier_id_fkey"
         columns: ["tenant_id","supplier_id"]
   isOneToOne: false
         referencedRelation: "suppliers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "refunds_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"role_permissions": {
                     Row: {
                       "created_at": string,"id": string,"permission_id": string,"role_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"id"?: string,"permission_id": string,"role_id": string
                     }
                     Update: {
                       "created_at"?: string,"id"?: string,"permission_id"?: string,"role_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "role_permissions_permission_id_fkey"
         columns: ["permission_id"]
   isOneToOne: false
         referencedRelation: "permissions"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "role_permissions_role_id_fkey"
         columns: ["role_id"]
   isOneToOne: false
         referencedRelation: "roles"
         referencedColumns: ["id"]
       }
                     ]
                   },"roles": {
                     Row: {
                       "code": string,"description": string | null,"id": string,"is_active": boolean,"is_system": boolean,"name": string
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"name": string
                     }
                     Update: {
                       "code"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"name"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"scheduled_job_findings": {
                     Row: {
                       "attempt_count": number,"entity_id": string | null,"entity_type": string | null,"finding_type_code": string,"first_seen_at": string,"id": string,"job_name": string,"last_seen_at": string,"message": string | null,"resolution_note": string | null,"resolved_at": string | null,"source_seq": number | null,"sqlstate": string | null,"tenant_id": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "attempt_count"?: number,"entity_id"?: string | null,"entity_type"?: string | null,"finding_type_code": string,"first_seen_at"?: string,"id"?: string,"job_name": string,"last_seen_at"?: string,"message"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"source_seq"?: number | null,"sqlstate"?: string | null,"tenant_id"?: string | null
                     }
                     Update: {
                       "attempt_count"?: number,"entity_id"?: string | null,"entity_type"?: string | null,"finding_type_code"?: string,"first_seen_at"?: string,"id"?: string,"job_name"?: string,"last_seen_at"?: string,"message"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"source_seq"?: number | null,"sqlstate"?: string | null,"tenant_id"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "scheduled_job_findings_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"security_events": {
                     Row: {
                       "created_at": string,"id": string,"ip_address": unknown,"payload": Json | null,"security_event_type_code": string,"seq": number,"tenant_id": string | null,"user_agent": string | null,"user_id": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"id"?: string,"ip_address"?: unknown,"payload"?: Json | null,"security_event_type_code": string,"seq"?: never,"tenant_id"?: string | null,"user_agent"?: string | null,"user_id"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"id"?: string,"ip_address"?: unknown,"payload"?: Json | null,"security_event_type_code"?: string,"seq"?: never,"tenant_id"?: string | null,"user_agent"?: string | null,"user_id"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "security_events_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "security_events_user_id_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"service_requests": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"booking_id": string | null,"booking_item_id": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"description": string | null,"id": string,"is_archived": boolean,"owner_branch_id": string | null,"owner_department_id": string | null,"owner_user_id": string | null,"requested_at": string,"resolved_at": string | null,"service_request_severity_code": string | null,"service_request_status_code": string,"service_request_type_code": string,"tenant_id": string,"title": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"requested_at"?: string,"resolved_at"?: string | null,"service_request_severity_code"?: string | null,"service_request_status_code": string,"service_request_type_code": string,"tenant_id": string,"title": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"booking_id"?: string | null,"booking_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"description"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string | null,"owner_department_id"?: string | null,"owner_user_id"?: string | null,"requested_at"?: string,"resolved_at"?: string | null,"service_request_severity_code"?: string | null,"service_request_status_code"?: string,"service_request_type_code"?: string,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "service_requests_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_booking_id_fkey"
         columns: ["tenant_id","booking_id"]
   isOneToOne: false
         referencedRelation: "bookings"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_booking_item_id_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_customer_id_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "service_requests_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"subscription_payment_proofs": {
                     Row: {
                       "document_id": string,"id": string,"review_notes": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status_code": string,"subscription_id": string,"tenant_id": string,"uploaded_at": string,"uploaded_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "document_id": string,"id"?: string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status_code": string,"subscription_id": string,"tenant_id": string,"uploaded_at"?: string,"uploaded_by"?: string | null
                     }
                     Update: {
                       "document_id"?: string,"id"?: string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status_code"?: string,"subscription_id"?: string,"tenant_id"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "subscription_payment_proofs_document_id_fkey"
         columns: ["tenant_id","document_id"]
   isOneToOne: false
         referencedRelation: "documents"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "subscription_payment_proofs_reviewed_by_fkey"
         columns: ["tenant_id","reviewed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "subscription_payment_proofs_subscription_id_fkey"
         columns: ["tenant_id","subscription_id"]
   isOneToOne: false
         referencedRelation: "subscriptions"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "subscription_payment_proofs_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "subscription_payment_proofs_uploaded_by_fkey"
         columns: ["tenant_id","uploaded_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"subscription_plans": {
                     Row: {
                       "created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"plan_code": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"plan_code": string
                     }
                     Update: {
                       "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"plan_code"?: string
                     }
                     Relationships: [
                       
                     ]
                   },"subscriptions": {
                     Row: {
                       "auto_renew": boolean,"billing_period_code": string | null,"created_at": string,"ends_at": string | null,"grace_ends_at": string | null,"id": string,"read_only_started_at": string | null,"starts_at": string,"subscription_plan_id": string,"subscription_status_code": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "auto_renew"?: boolean,"billing_period_code"?: string | null,"created_at"?: string,"ends_at"?: string | null,"grace_ends_at"?: string | null,"id"?: string,"read_only_started_at"?: string | null,"starts_at"?: string,"subscription_plan_id": string,"subscription_status_code": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "auto_renew"?: boolean,"billing_period_code"?: string | null,"created_at"?: string,"ends_at"?: string | null,"grace_ends_at"?: string | null,"id"?: string,"read_only_started_at"?: string | null,"starts_at"?: string,"subscription_plan_id"?: string,"subscription_status_code"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "subscriptions_subscription_plan_id_fkey"
         columns: ["subscription_plan_id"]
   isOneToOne: false
         referencedRelation: "subscription_plans"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "subscriptions_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"suppliers": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"credit_limit_amount": number | null,"credit_limit_currency_code": string | null,"email": string | null,"id": string,"internal_branch_id": string | null,"internal_department_id": string | null,"is_archived": boolean,"is_internal": boolean,"name": string,"payment_term_code": string | null,"phone": string | null,"supplier_type_code": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"email"?: string | null,"id"?: string,"internal_branch_id"?: string | null,"internal_department_id"?: string | null,"is_archived"?: boolean,"is_internal"?: boolean,"name": string,"payment_term_code"?: string | null,"phone"?: string | null,"supplier_type_code": string,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"email"?: string | null,"id"?: string,"internal_branch_id"?: string | null,"internal_department_id"?: string | null,"is_archived"?: boolean,"is_internal"?: boolean,"name"?: string,"payment_term_code"?: string | null,"phone"?: string | null,"supplier_type_code"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "suppliers_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "suppliers_credit_limit_currency_code_fkey"
         columns: ["credit_limit_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "suppliers_internal_branch_id_fkey"
         columns: ["tenant_id","internal_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "suppliers_internal_department_id_fkey"
         columns: ["tenant_id","internal_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "suppliers_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"tasks": {
                     Row: {
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"description": string | null,"due_at": string | null,"id": string,"is_archived": boolean,"owner_branch_id": string,"owner_department_id": string,"owner_user_id": string,"priority_code": string | null,"related_entity_id": string | null,"related_entity_type": string | null,"task_status_code": string,"task_type_code": string,"tenant_id": string,"title": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_at"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id": string,"owner_department_id": string,"owner_user_id": string,"priority_code"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"task_status_code": string,"task_type_code": string,"tenant_id": string,"title": string,"updated_at"?: string
                     }
                     Update: {
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_at"?: string | null,"id"?: string,"is_archived"?: boolean,"owner_branch_id"?: string,"owner_department_id"?: string,"owner_user_id"?: string,"priority_code"?: string | null,"related_entity_id"?: string | null,"related_entity_type"?: string | null,"task_status_code"?: string,"task_type_code"?: string,"tenant_id"?: string,"title"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "tasks_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tasks_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tasks_owner_branch_id_fkey"
         columns: ["tenant_id","owner_branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tasks_owner_department_id_fkey"
         columns: ["tenant_id","owner_department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tasks_owner_user_id_fkey"
         columns: ["tenant_id","owner_user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tasks_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"tenant_license_activations": {
                     Row: {
                       "auto_renew": boolean,"billing_period_code": string,"consumed_at": string | null,"consumed_by": string | null,"expires_at": string,"id": string,"issued_at": string,"issued_note": string | null,"plan_code": string,"revoked_at": string | null,"revoked_reason": string | null,"tenant_id": string,"token_hash": string
                     }
                     ComputedFields: never
                     Insert: {
                       "auto_renew"?: boolean,"billing_period_code": string,"consumed_at"?: string | null,"consumed_by"?: string | null,"expires_at": string,"id"?: string,"issued_at"?: string,"issued_note"?: string | null,"plan_code": string,"revoked_at"?: string | null,"revoked_reason"?: string | null,"tenant_id": string,"token_hash": string
                     }
                     Update: {
                       "auto_renew"?: boolean,"billing_period_code"?: string,"consumed_at"?: string | null,"consumed_by"?: string | null,"expires_at"?: string,"id"?: string,"issued_at"?: string,"issued_note"?: string | null,"plan_code"?: string,"revoked_at"?: string | null,"revoked_reason"?: string | null,"tenant_id"?: string,"token_hash"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "tenant_license_activations_consumed_by_fkey"
         columns: ["tenant_id","consumed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tenant_license_activations_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"tenants": {
                     Row: {
                       "created_at": string,"default_currency_code": string | null,"id": string,"legal_name": string | null,"name": string,"primary_email": string | null,"primary_phone": string | null,"slug": string,"status": string,"trial_ends_at": string | null,"trial_started_at": string | null,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"default_currency_code"?: string | null,"id"?: string,"legal_name"?: string | null,"name": string,"primary_email"?: string | null,"primary_phone"?: string | null,"slug": string,"status": string,"trial_ends_at"?: string | null,"trial_started_at"?: string | null,"updated_at"?: string
                     }
                     Update: {
                       "created_at"?: string,"default_currency_code"?: string | null,"id"?: string,"legal_name"?: string | null,"name"?: string,"primary_email"?: string | null,"primary_phone"?: string | null,"slug"?: string,"status"?: string,"trial_ends_at"?: string | null,"trial_started_at"?: string | null,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "tenants_default_currency_code_fkey"
         columns: ["default_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       }
                     ]
                   },"totp_enrollments": {
                     Row: {
                       "auth_user_id": string,"created_at": string,"enrolled_at": string,"id": string,"is_active": boolean,"revoked_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "auth_user_id": string,"created_at"?: string,"enrolled_at"?: string,"id"?: string,"is_active"?: boolean,"revoked_at"?: string | null
                     }
                     Update: {
                       "auth_user_id"?: string,"created_at"?: string,"enrolled_at"?: string,"id"?: string,"is_active"?: boolean,"revoked_at"?: string | null
                     }
                     Relationships: [
                       
                     ]
                   },"trusted_devices": {
                     Row: {
                       "auth_user_id": string,"created_at": string,"device_identifier": string,"first_seen_at": string,"id": string,"last_seen_at": string,"revoked_at": string | null,"status_code": string,"verified_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "auth_user_id": string,"created_at"?: string,"device_identifier": string,"first_seen_at"?: string,"id"?: string,"last_seen_at"?: string,"revoked_at"?: string | null,"status_code": string,"verified_at"?: string | null
                     }
                     Update: {
                       "auth_user_id"?: string,"created_at"?: string,"device_identifier"?: string,"first_seen_at"?: string,"id"?: string,"last_seen_at"?: string,"revoked_at"?: string | null,"status_code"?: string,"verified_at"?: string | null
                     }
                     Relationships: [
                       
                     ]
                   },"usage_counters": {
                     Row: {
                       "id": string,"limit_value": number | null,"period_end": string,"period_start": string,"tenant_id": string,"updated_at": string,"usage_metric_code": string,"used_value": number
                     }
                     ComputedFields: never
                     Insert: {
                       "id"?: string,"limit_value"?: number | null,"period_end": string,"period_start": string,"tenant_id": string,"updated_at"?: string,"usage_metric_code": string,"used_value"?: number
                     }
                     Update: {
                       "id"?: string,"limit_value"?: number | null,"period_end"?: string,"period_start"?: string,"tenant_id"?: string,"updated_at"?: string,"usage_metric_code"?: string,"used_value"?: number
                     }
                     Relationships: [
                       {
         foreignKeyName: "usage_counters_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"user_branch_assignments": {
                     Row: {
                       "branch_id": string,"created_at": string,"created_by": string | null,"department_id": string | null,"ends_at": string | null,"id": string,"is_primary": boolean,"reason": string | null,"starts_at": string,"tenant_id": string,"transfer_type_code": string | null,"user_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "branch_id": string,"created_at"?: string,"created_by"?: string | null,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_primary"?: boolean,"reason"?: string | null,"starts_at"?: string,"tenant_id": string,"transfer_type_code"?: string | null,"user_id": string
                     }
                     Update: {
                       "branch_id"?: string,"created_at"?: string,"created_by"?: string | null,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_primary"?: boolean,"reason"?: string | null,"starts_at"?: string,"tenant_id"?: string,"transfer_type_code"?: string | null,"user_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "user_branch_assignments_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_branch_assignments_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_branch_assignments_department_id_fkey"
         columns: ["tenant_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_branch_assignments_department_in_branch_fkey"
         columns: ["tenant_id","branch_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","branch_id","id"]
       },{
         foreignKeyName: "user_branch_assignments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "user_branch_assignments_user_id_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"user_permission_grants": {
                     Row: {
                       "created_at": string,"created_by": string | null,"effect": string,"ends_at": string | null,"id": string,"is_active": boolean,"permission_id": string,"reason": string | null,"starts_at": string,"tenant_id": string,"updated_at": string,"user_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"effect": string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"permission_id": string,"reason"?: string | null,"starts_at"?: string,"tenant_id": string,"updated_at"?: string,"user_id": string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"effect"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"permission_id"?: string,"reason"?: string | null,"starts_at"?: string,"tenant_id"?: string,"updated_at"?: string,"user_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "user_permission_grants_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_permission_grants_permission_id_fkey"
         columns: ["permission_id"]
   isOneToOne: false
         referencedRelation: "permissions"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "user_permission_grants_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "user_permission_grants_user_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"user_role_assignments": {
                     Row: {
                       "assigned_by": string | null,"branch_id": string | null,"created_at": string,"department_id": string | null,"ends_at": string | null,"id": string,"is_active": boolean,"role_id": string,"scope_type": string,"starts_at": string,"tenant_id": string,"user_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "assigned_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"role_id": string,"scope_type": string,"starts_at"?: string,"tenant_id": string,"user_id": string
                     }
                     Update: {
                       "assigned_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"department_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"role_id"?: string,"scope_type"?: string,"starts_at"?: string,"tenant_id"?: string,"user_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "user_role_assignments_assigned_by_fkey"
         columns: ["tenant_id","assigned_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_role_assignments_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_role_assignments_department_id_fkey"
         columns: ["tenant_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "user_role_assignments_role_id_fkey"
         columns: ["role_id"]
   isOneToOne: false
         referencedRelation: "roles"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "user_role_assignments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "user_role_assignments_user_id_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"users": {
                     Row: {
                       "auth_user_id": string | null,"created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"is_platform_user": boolean,"phone": string | null,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Insert: {
                       "auth_user_id"?: string | null,"created_at"?: string,"email": string,"full_name": string,"id"?: string,"is_active"?: boolean,"is_platform_user"?: boolean,"phone"?: string | null,"tenant_id": string,"updated_at"?: string
                     }
                     Update: {
                       "auth_user_id"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"is_platform_user"?: boolean,"phone"?: string | null,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "users_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   }
             }
             Views: {
               "booking_item_profit": {
                     Row: {
                       "booking_id": string | null,"booking_item_id": string | null,"cost_amount": number | null,"cost_locked": boolean | null,"currency_code": string | null,"profit": number | null,"selling_amount": number | null
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"booking_pipeline": {
                     Row: {
                       "booking_count": number | null,"booking_status_code": string,"branch_id": string,"owner_user_id": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"customer_outstanding": {
                     Row: {
                       "currency_code": string | null,"customer_id": string,"full_name": string,"invoiced_amount": number | null,"outstanding_balance": number | null,"paid_amount": number | null,"refunded_amount": number | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"lead_performance": {
                     Row: {
                       "expected_value_total": number | null,"lead_count": number | null,"lead_source_code": string,"lead_status_code": string,"owner_user_id": string | null,"requested_service_type_code": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"my_sales_performance": {
                     Row: {
                       "base_status_code": string,"booking_id": string,"booking_item_id": string,"booking_reference": string | null,"booking_title": string | null,"company_profit": number | null,"cost_amount": number | null,"currency_code": string,"customer_id": string | null,"customer_name": string | null,"employee_commission": number | null,"gross_profit": number | null,"sales_owner_user_id": string | null,"selling_amount": number | null,"service_type_code": string,"sold_at": string,"supplier_id": string | null,"supplier_name": string | null,"supplier_type_code": string | null,"tenant_id": string,"travel_end_date": string | null,"travel_start_date": string | null
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"sales_activity": {
                     Row: {
                       "activity_date": string | null,"bookings_created": number | null,"branch_id": string,"owner_user_id": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"subscription_state": {
                     Row: {
                       "ends_at": string | null,"grace_ends_at": string | null,"plan_code": string,"plan_name": string,"read_only_started_at": string | null,"starts_at": string,"subscription_id": string,"subscription_plan_id": string,"subscription_status_code": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   },"supplier_outstanding": {
                     Row: {
                       "cost_amount": number | null,"currency_code": string | null,"outstanding_payable": number | null,"paid_amount": number | null,"supplier_id": string,"supplier_name": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
                     ]
                   }
             }
             Functions: {
               "activate_membership":
   { Args: Record<PropertyKey, never>; Returns: {
                 "is_active": boolean,"membership_id": string,"tenant_id": string,"tenant_name": string
               }[]
                              },
   "add_customer_contact_method":
   { Args: { "p_contact_method_type_code": string,"p_customer_id": string,"p_is_primary"?: boolean,"p_value": string }; Returns: string
                              },
   "add_customer_note":
   { Args: { "p_customer_id": string,"p_is_confidential"?: boolean,"p_is_pinned"?: boolean,"p_note_text": string }; Returns: string
                              },
   "add_document_version":
   { Args: { "p_document_id": string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string }; Returns: string
                              },
   "add_quotation_item":
   { Args: { "p_description"?: string,"p_quantity"?: number,"p_quotation_id": string,"p_service_type_code": string,"p_unit_price": number }; Returns: string
                              },
   "advance_booking":
   { Args: { "p_booking_id": string,"p_reason"?: string,"p_to_status": string }; Returns: string
                              },
   "advance_booking_item":
   { Args: { "p_booking_item_id": string,"p_cancellation_reason_code"?: string,"p_reason"?: string,"p_sub_status_code"?: string,"p_to_status": string }; Returns: string
                              },
   "advance_complaint":
   { Args: { "p_complaint_id": string,"p_reason"?: string,"p_to_status": string }; Returns: undefined
                              },
   "advance_conversation":
   { Args: { "p_conversation_id": string,"p_reason"?: string,"p_to_status": string }; Returns: undefined
                              },
   "advance_lead":
   { Args: { "p_closure_reason_code"?: string,"p_lead_id": string,"p_reason"?: string,"p_to_status": string }; Returns: string
                              },
   "advance_marketing_campaign":
   { Args: { "p_campaign_id": string,"p_reason"?: string,"p_to_status": string }; Returns: undefined
                              },
   "advance_quotation":
   { Args: { "p_quotation_id": string,"p_reason"?: string,"p_to_status": string }; Returns: string
                              },
   "advance_refund":
   { Args: { "p_reason"?: string,"p_refund_id": string,"p_to_status": string }; Returns: string
                              },
   "advance_service_request":
   { Args: { "p_reason"?: string,"p_service_request_id": string,"p_to_status": string }; Returns: undefined
                              },
   "advance_task":
   { Args: { "p_reason"?: string,"p_task_id": string,"p_to_status": string }; Returns: undefined
                              },
   "archive_document":
   { Args: { "p_document_id": string,"p_reason": string }; Returns: string
                              },
   "assign_lead":
   { Args: { "p_assignee_user_id": string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                              },
   "assign_lead_round_robin":
   { Args: { "p_lead_id": string,"p_reason"?: string }; Returns: string
                              },
   "assign_task":
   { Args: { "p_owner_branch_id"?: string,"p_owner_department_id"?: string,"p_owner_user_id": string,"p_reason"?: string,"p_task_id": string }; Returns: undefined
                              },
   "assign_user_branch":
   { Args: { "p_branch_id": string,"p_department_id"?: string,"p_is_primary"?: boolean,"p_transfer_type_code"?: string,"p_user_id": string }; Returns: string
                              },
   "assign_user_role":
   { Args: { "p_branch_id"?: string,"p_department_id"?: string,"p_role_code": string,"p_scope_type"?: string,"p_user_id": string }; Returns: string
                              },
   "claim_storage_actions":
   { Args: { "p_limit"?: number }; Returns: {
                 "action_code": string,"attempt_count": number,"finding_id": string,"storage_path": string,"tenant_id": string
               }[]
                              },
   "convert_lead":
   { Args: { "p_customer_id"?: string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                              },
   "correct_passenger_manifest":
   { Args: { "p_booking_item_passenger_id": string,"p_new_passenger_id": string,"p_reason": string }; Returns: undefined
                              },
   "create_booking":
   { Args: { "p_booking_reference"?: string,"p_branch_id"?: string,"p_customer_id"?: string,"p_department_id"?: string,"p_destination_city"?: string,"p_destination_country_code"?: string,"p_lead_id"?: string,"p_quotation_id"?: string,"p_title"?: string,"p_travel_end_date"?: string,"p_travel_start_date"?: string }; Returns: string
                              },
   "create_booking_item":
   { Args: { "p_booking_id": string,"p_cost_amount"?: number,"p_currency_code": string,"p_finance_approval_required"?: boolean,"p_selling_amount"?: number,"p_service_type_code": string,"p_sub_status_code"?: string,"p_supplier_id"?: string }; Returns: string
                              },
   "create_branch":
   { Args: { "p_address"?: string,"p_branch_type"?: string,"p_name": string,"p_primary_phone"?: string,"p_slug": string }; Returns: string
                              },
   "create_complaint":
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_complaint_category_code": string,"p_complaint_severity_code"?: string,"p_customer_id": string,"p_description"?: string,"p_title": string }; Returns: string
                              },
   "create_customer":
   { Args: { "p_allow_duplicate"?: boolean,"p_branch_id"?: string,"p_company_name"?: string,"p_customer_type_code": string,"p_family_name"?: string,"p_first_name"?: string,"p_full_name": string,"p_marketing_opt_in"?: boolean,"p_preferred_contact_method_code"?: string,"p_preferred_language_code"?: string,"p_primary_email"?: string,"p_primary_phone"?: string,"p_whatsapp"?: string }; Returns: string
                              },
   "create_department":
   { Args: { "p_branch_id": string,"p_department_type_code": string,"p_name": string }; Returns: string
                              },
   "create_invoice":
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_due_date"?: string,"p_invoice_date"?: string,"p_total_amount": number }; Returns: string
                              },
   "create_journal_entry":
   { Args: { "p_description": string,"p_entry_date": string,"p_lines": Json,"p_source_entity_id"?: string,"p_source_type_code": string }; Returns: string
                              },
   "create_lead":
   { Args: { "p_branch_id": string,"p_customer_id"?: string,"p_customer_name"?: string,"p_customer_phone"?: string,"p_department_id": string,"p_expected_value"?: number,"p_lead_source_code": string,"p_priority_code"?: string,"p_requested_service_type_code"?: string,"p_source_payload"?: Json,"p_title": string }; Returns: string
                              },
   "create_marketing_campaign":
   { Args: { "p_campaign_name": string,"p_external_campaign_id"?: string,"p_platform_code": string,"p_started_at"?: string }; Returns: string
                              },
   "create_passenger":
   { Args: { "p_customer_id"?: string,"p_date_of_birth"?: string,"p_family_name": string,"p_first_name": string,"p_full_name"?: string,"p_nationality_code"?: string,"p_passenger_type_code"?: string,"p_passport_expiry_date"?: string,"p_passport_issue_date"?: string,"p_passport_issuing_country_code"?: string,"p_passport_number"?: string,"p_relationship_to_customer_code"?: string }; Returns: string
                              },
   "create_quotation":
   { Args: { "p_currency_code": string,"p_customer_id": string,"p_lead_id"?: string,"p_quotation_number"?: string,"p_valid_until"?: string }; Returns: string
                              },
   "create_service_request":
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_customer_id": string,"p_description"?: string,"p_service_request_severity_code"?: string,"p_service_request_type_code": string,"p_title": string }; Returns: string
                              },
   "create_supplier":
   { Args: { "p_credit_limit_amount"?: number,"p_credit_limit_currency_code"?: string,"p_email"?: string,"p_name": string,"p_payment_term_code"?: string,"p_phone"?: string,"p_supplier_type_code": string }; Returns: string
                              },
   "create_task":
   { Args: { "p_description"?: string,"p_due_at"?: string,"p_owner_branch_id"?: string,"p_owner_department_id"?: string,"p_owner_user_id"?: string,"p_priority_code"?: string,"p_related_entity_id"?: string,"p_related_entity_type"?: string,"p_task_type_code": string,"p_title": string }; Returns: string
                              },
   "create_tenant_user":
   { Args: { "p_auth_user_id"?: string,"p_email": string,"p_full_name": string,"p_phone"?: string }; Returns: string
                              },
   "current_placement":
   { Args: Record<PropertyKey, never>; Returns: {
                 "branch_id": string,"department_id": string
               }[]
                              },
   "customer_credit":
   { Args: { "p_customer_id": string }; Returns: {
                 "credit_limit_amount": number,"credit_limit_currency_code": string,"exposure": number,"may_view": boolean,"over_limit": boolean,"unconvertible_currencies": (string)[]
               }[]
                              },
   "customer_timeline":
   { Args: { "p_customer_id": string }; Returns: {
                 "actor_user_id": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"occurred_at": string,"payload": Json,"previous_state": string,"reason": string,"seq": number
               }[]
                              },
   "effective_permissions":
   { Args: { "p_user_id"?: string }; Returns: {
                 "action_kind": string,"capability_group": string,"effective": boolean,"from_role": boolean,"permission_key": string,"plan_allows": boolean,"user_deny": boolean,"user_grant": boolean
               }[]
                              },
   "expiring_documents":
   { Args: { "p_within_days"?: number }; Returns: {
                 "days_until_expiry": number,"document_id": string,"document_type_code": string,"expires_at": string,"is_confidential": boolean,"title": string
               }[]
                              },
   "financial_documents":
   { Args: Record<PropertyKey, never>; Returns: {
                 "document_id": string,"document_type_code": string,"invoice_id": string,"is_confidential": boolean,"lifecycle_status_code": string,"receipt_id": string,"title": string
               }[]
                              },
   "find_customer_duplicates":
   { Args: { "p_document_number"?: string,"p_email"?: string,"p_passport_number"?: string,"p_phone"?: string,"p_whatsapp"?: string }; Returns: {
                 "customer_id": string,"full_name": string,"matched_signal_type": string,"matched_value": string
               }[]
                              },
   "issue_invoice":
   { Args: { "p_invoice_id": string,"p_reason"?: string }; Returns: string
                              },
   "issue_receipt":
   { Args: { "p_payment_id": string }; Returns: string
                              },
   "lead_booking_readiness":
   { Args: { "p_lead_id": string }; Returns: {
                 "assigned_user_id": string,"branch_id": string,"customer_id": string,"department_id": string,"expected_value": number,"is_ready": boolean,"lead_id": string,"lead_status_code": string,"reason": string,"reason_code": string,"requested_service_type_code": string,"title": string
               }[]
                              },
   "lead_origin":
   { Args: { "p_lead_id": string }; Returns: {
                 "assignment_count": number,"current_user_id": string,"first_assigned_at": string,"first_user_id": string
               }[]
                              },
   "lead_timeline":
   { Args: { "p_lead_id": string }; Returns: {
                 "actor_user_id": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"occurred_at": string,"payload": Json,"previous_state": string,"reason": string,"seq": number
               }[]
                              },
   "link_internal_supplier":
   { Args: { "p_booking_item_id": string,"p_provider_branch_id": string,"p_provider_department_id": string,"p_reason"?: string }; Returns: string
                              },
   "link_passenger_to_booking_item":
   { Args: { "p_booking_item_id": string,"p_cost_amount_override"?: number,"p_passenger_id": string,"p_selling_amount_override"?: number }; Returns: string
                              },
   "merge_customer_identity":
   { Args: { "p_reason"?: string,"p_source_customer_id": string,"p_target_customer_id": string }; Returns: string
                              },
   "my_memberships":
   { Args: Record<PropertyKey, never>; Returns: {
                 "is_active": boolean,"membership_id": string,"tenant_id": string,"tenant_name": string
               }[]
                              },
   "my_trusted_devices":
   { Args: Record<PropertyKey, never>; Returns: {
                 "device_identifier": string,"first_seen_at": string,"id": string,"last_seen_at": string,"revoked_at": string,"status_code": string,"verified_at": string
               }[]
                              },
   "reassign_booking_item":
   { Args: { "p_booking_item_id": string,"p_operational_owner_user_id"?: string,"p_owner_user_id"?: string,"p_reason": string,"p_sales_owner_user_id"?: string }; Returns: undefined
                              },
   "reassign_lead":
   { Args: { "p_assignee_user_id": string,"p_lead_id": string,"p_reason"?: string }; Returns: string
                              },
   "record_customer_consent":
   { Args: { "p_channel_code": string,"p_consent_status_code": string,"p_customer_id": string,"p_evidence"?: string,"p_purpose_code": string }; Returns: string
                              },
   "record_lead_interaction":
   { Args: { "p_interaction_type_code": string,"p_lead_id": string,"p_metadata"?: Json,"p_summary"?: string }; Returns: string
                              },
   "record_offline_conversion":
   { Args: { "p_attribution_click_id"?: string,"p_booking_id"?: string,"p_booking_item_id"?: string,"p_conversion_at"?: string,"p_conversion_event_type_code": string,"p_conversion_value"?: number,"p_currency_code"?: string,"p_lead_id"?: string,"p_marketing_campaign_id"?: string,"p_payment_id"?: string }; Returns: string
                              },
   "record_payment":
   { Args: { "p_amount": number,"p_invoice_id": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string }; Returns: string
                              },
   "record_refund":
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_customer_id": string,"p_original_payment_id"?: string,"p_refund_reason_code": string }; Returns: string
                              },
   "record_supplier_payment":
   { Args: { "p_amount": number,"p_booking_id"?: string,"p_currency_code": string,"p_paid_at"?: string,"p_payment_method_code": string,"p_reference_number"?: string,"p_supplier_id": string }; Returns: string
                              },
   "record_trusted_device":
   { Args: { "p_device_identifier": string }; Returns: string
                              },
   "redeem_license_token":
   { Args: { "p_token": string }; Returns: undefined
                              },
   "request_finance_approval":
   { Args: { "p_booking_item_id": string,"p_reason"?: string }; Returns: string
                              },
   "resolve_storage_finding":
   { Args: { "p_finding_id": string,"p_note"?: string,"p_resolution_code": string }; Returns: string
                              },
   "review_finance_approval":
   { Args: { "p_approval_request_id": string,"p_decision": string,"p_reason"?: string }; Returns: string
                              },
   "revoke_trusted_device":
   { Args: { "p_device_id": string }; Returns: undefined
                              },
   "revoke_user_role":
   { Args: { "p_assignment_id": string }; Returns: undefined
                              },
   "scheduled_job_health":
   { Args: Record<PropertyKey, never>; Returns: {
                 "finding_type_code": string,"job_name": string,"last_seen_at": string,"max_attempts": number,"oldest_open_age": string,"open_items": number,"tenants_affected": number
               }[]
                              },
   "seed_default_chart_of_accounts":
   { Args: Record<PropertyKey, never>; Returns: number
                              },
   "send_conversation_message":
   { Args: { "p_body"?: string,"p_conversation_id": string,"p_message_direction_code": string,"p_sender_type_code": string }; Returns: string
                              },
   "set_document_legal_hold":
   { Args: { "p_active": boolean,"p_document_id": string,"p_reason": string }; Returns: undefined
                              },
   "start_conversation":
   { Args: { "p_booking_id"?: string,"p_booking_item_id"?: string,"p_channel_code": string,"p_customer_id"?: string,"p_lead_id"?: string }; Returns: string
                              },
   "storage_action_backlog":
   { Args: Record<PropertyKey, never>; Returns: {
                 "attempted_and_failed": number,"last_attempt_at": string,"oldest_pending_age": string,"pending_actions": number,"unresolved_findings": number
               }[]
                              },
   "supplier_credit":
   { Args: { "p_supplier_id": string }; Returns: {
                 "credit_limit_amount": number,"credit_limit_currency_code": string,"exposure_amount": number,"permitted": boolean,"threshold_exceeded": boolean,"unconvertible_currencies": (string)[]
               }[]
                              },
   "tenant_capabilities":
   { Args: Record<PropertyKey, never>; Returns: {
                 "feature_code": string,"is_enabled": boolean,"limit_value": number
               }[]
                              },
   "upload_document":
   { Args: { "p_document_type_code": string,"p_expires_at"?: string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_is_confidential"?: boolean,"p_link_target_id": string,"p_link_target_type": string,"p_title": string }; Returns: string
                              },
   "upload_subscription_payment_proof":
   { Args: { "p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_note"?: string }; Returns: string
                              },
   "void_invoice":
   { Args: { "p_invoice_id": string,"p_reason": string }; Returns: string
                              },
   "withdraw_finance_approval":
   { Args: { "p_booking_item_id": string,"p_reason": string }; Returns: undefined
                              }
             }
             Enums: {
               [_ in never]: never
             }
             CompositeTypes: {
               [_ in never]: never
             }
           }
   }

   type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

   type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

   export type Tables<
     DefaultSchemaTableNameOrOptions extends
       | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
       | { schema: keyof DatabaseWithoutInternals },
     TableName extends DefaultSchemaTableNameOrOptions extends {
       schema: keyof DatabaseWithoutInternals
     }
       ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
           DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
       : never = never
   > = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
     ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
         DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
         Row: infer R
       }
       ? R
       : never
     : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
     ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
         Row: infer R
       }
       ? R
       : never
     : never

   export type TablesInsert<
     DefaultSchemaTableNameOrOptions extends
       | keyof DefaultSchema["Tables"]
       | { schema: keyof DatabaseWithoutInternals },
     TableName extends DefaultSchemaTableNameOrOptions extends {
       schema: keyof DatabaseWithoutInternals
     }
       ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
       : never = never
   > = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
     ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
         Insert: infer I
       }
       ? I
       : never
     : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
     ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
         Insert: infer I
       }
       ? I
       : never
     : never

   export type TablesUpdate<
     DefaultSchemaTableNameOrOptions extends
       | keyof DefaultSchema["Tables"]
       | { schema: keyof DatabaseWithoutInternals },
     TableName extends DefaultSchemaTableNameOrOptions extends {
       schema: keyof DatabaseWithoutInternals
     }
       ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
       : never = never
   > = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
     ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
         Update: infer U
       }
       ? U
       : never
     : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
     ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
         Update: infer U
       }
       ? U
       : never
     : never

   export type Enums<
     DefaultSchemaEnumNameOrOptions extends
       | keyof DefaultSchema["Enums"]
       | { schema: keyof DatabaseWithoutInternals },
     EnumName extends DefaultSchemaEnumNameOrOptions extends {
       schema: keyof DatabaseWithoutInternals
     }
       ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
       : never = never
   > = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
     ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
     : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
     ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
     : never

   export type CompositeTypes<
     PublicCompositeTypeNameOrOptions extends
       | keyof DefaultSchema["CompositeTypes"]
       | { schema: keyof DatabaseWithoutInternals },
     CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
       schema: keyof DatabaseWithoutInternals
     }
       ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
       : never = never
   > = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
     ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
     : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
     ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
     : never

   export const Constants = {
     "public": {
             Enums: {
               
             }
           }
   } as const
   ```

   The resulting file's Git blob is 4765d79f0496047555b0f164d8420e40944a8744.

33. Check whether `apps/web/src/lib/env.ts` contains `import "server-only";`; if so record Already Applied when its Git blob is fd768a68cf9608fe808ad0c09a96fa049dd32daa, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/env.ts), and change nothing else:

   ```text
   import "server-only";

   /**
    * Server-only Supabase settings. The browser never receives a Supabase client or key: every auth call runs in a
    * Server Component, a Server Action or the proxy. Locally, `npm run env:local` writes these from `supabase status`.
    */
   export function supabaseEnv() {
     const url = process.env.SUPABASE_URL;
     const key = process.env.SUPABASE_PUBLISHABLE_KEY;
     if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set (npm run env:local)");
     return { url, key };
   }
   ```

   The resulting file's Git blob is fd768a68cf9608fe808ad0c09a96fa049dd32daa.

34. Check whether `apps/web/src/lib/mfa.test.ts` contains `import { describe, expect, it } from "vitest";`; if so record Already Applied when its Git blob is e9034b77451f1e734308ada45f190411173a7e44, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/mfa.test.ts), and change nothing else:

   ```text
   import { describe, expect, it } from "vitest";
   import { isHighRisk, mfaStep } from "./mfa";

   describe("isHighRisk", () => {
     it("is true for each canon 20 role", () => {
       for (const code of ["owner", "ceo", "finance_manager", "system_administrator"]) expect(isHighRisk([code])).toBe(true);
     });
     it("is false for other roles and for no role", () => {
       expect(isHighRisk(["employee", "branch_manager", "senior_employee", "trainee", "department_manager"])).toBe(false);
       expect(isHighRisk([])).toBe(false);
     });
   });

   describe("mfaStep", () => {
     it("lets an aal2 session through", () => {
       expect(mfaStep({ highRisk: true, currentLevel: "aal2", nextLevel: "aal2" })).toBe("ok");
     });
     it("challenges any user with a verified factor at aal1", () => {
       expect(mfaStep({ highRisk: false, currentLevel: "aal1", nextLevel: "aal2" })).toBe("challenge");
       expect(mfaStep({ highRisk: true, currentLevel: "aal1", nextLevel: "aal2" })).toBe("challenge");
     });
     it("sends a high-risk role without a factor to enrolment", () => {
       expect(mfaStep({ highRisk: true, currentLevel: "aal1", nextLevel: "aal1" })).toBe("enroll");
     });
     it("lets a low-risk role without a factor through", () => {
       expect(mfaStep({ highRisk: false, currentLevel: "aal1", nextLevel: "aal1" })).toBe("ok");
     });
     it("fails closed for a high-risk role with an unknown level", () => {
       expect(mfaStep({ highRisk: true, currentLevel: null, nextLevel: null })).toBe("enroll");
     });
   });
   ```

   The resulting file's Git blob is e9034b77451f1e734308ada45f190411173a7e44.

35. Check whether `apps/web/src/lib/mfa.ts` contains `* Roles that must sign in at aal2 with TOTP: canon 20 (Owner, CEO, Finance Manager, System Administr`; if so record Already Applied when its Git blob is ecbd5527d5e79132e3e6ceee8d65056c14d5e596, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/mfa.ts), and change nothing else:

   ```text
   /**
    * Roles that must sign in at aal2 with TOTP: canon 20 (Owner, CEO, Finance Manager, System Administrator), enforced
    * by `app.requires_mfa()` and `app.authorize()` (migration 202607044100). The database stays the enforcer; this list
    * only lets the interface send those users to TOTP before it shows them anything. The predicate itself is not exposed
    * as an RPC (API-1, migration 202607055500: it would be a permission-probing oracle).
    */
   const HIGH_RISK_ROLES = ["owner", "ceo", "finance_manager", "system_administrator"] as const;

   export type AssuranceLevel = "aal1" | "aal2" | null;
   export type MfaStep = "ok" | "enroll" | "challenge";

   export function isHighRisk(roleCodes: readonly string[]) {
     return roleCodes.some((code) => (HIGH_RISK_ROLES as readonly string[]).includes(code));
   }

   /**
    * What the user must do before the app renders. A verified factor always steps the session up (Supabase's own
    * pattern); a high-risk role without one must enrol first.
    */
   export function mfaStep(input: { highRisk: boolean; currentLevel: AssuranceLevel; nextLevel: AssuranceLevel }): MfaStep {
     if (input.currentLevel === "aal2") return "ok";
     if (input.nextLevel === "aal2") return "challenge";
     return input.highRisk ? "enroll" : "ok";
   }
   ```

   The resulting file's Git blob is ecbd5527d5e79132e3e6ceee8d65056c14d5e596.

36. Check whether `apps/web/src/lib/supabase/proxy.ts` contains `import { createServerClient } from "@supabase/ssr";`; if so record Already Applied when its Git blob is bd7ea2a7dc19bda8eb6498954ab986d1ded8f67b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/supabase/proxy.ts), and change nothing else:

   ```text
   import { createServerClient } from "@supabase/ssr";
   import type { NextRequest, NextResponse } from "next/server";

   /**
    * Refreshes the Supabase session for this request and writes any new auth cookies onto `response` (the next-intl
    * response). Only an optimistic refresh: authorization lives in the database (RLS, app.authorize) and in the DAL.
    */
   export async function updateSession(request: NextRequest, response: NextResponse) {
     const url = process.env.SUPABASE_URL;
     const key = process.env.SUPABASE_PUBLISHABLE_KEY;
     if (!url || !key) return response;
     const supabase = createServerClient(url, key, {
       cookies: {
         getAll: () => request.cookies.getAll(),
         setAll(cookiesToSet, headers) {
           for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
           for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
         },
       },
     });
     // Do not run code between createServerClient and getClaims: it can make sessions end at random.
     await supabase.auth.getClaims();
     return response;
   }
   ```

   The resulting file's Git blob is bd7ea2a7dc19bda8eb6498954ab986d1ded8f67b.

37. Check whether `apps/web/src/lib/supabase/server.ts` contains `import "server-only";`; if so record Already Applied when its Git blob is 29abfc080b9bae3f34140bdf7ec218c57e8e1a2e, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/src/lib/supabase/server.ts), and change nothing else:

   ```text
   import "server-only";
   import { createServerClient } from "@supabase/ssr";
   import { cookies } from "next/headers";
   import { connection } from "next/server";
   import type { Database } from "@/lib/database.types";
   import { supabaseEnv } from "@/lib/env";

   /** A per-request Supabase client acting as the signed-in user; RLS decides every row it sees. */
   export async function createClient() {
     const cookieStore = await cookies();
     // The auth client reads the clock as it starts; mark the render as request-time before that happens.
     await connection();
     const { url, key } = supabaseEnv();
     return createServerClient<Database>(url, key, {
       cookies: {
         getAll: () => cookieStore.getAll(),
         setAll(cookiesToSet) {
           try {
             for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
           } catch {
             // A Server Component cannot set cookies; the proxy refreshes the session on every request instead.
           }
         },
       },
     });
   }
   ```

   The resulting file's Git blob is 29abfc080b9bae3f34140bdf7ec218c57e8e1a2e.

38. Check whether `apps/web/src/proxy.ts` contains `import type { NextRequest } from "next/server";`; if so record Already Applied when its Git blob is 9cf39bad71e3cb88389a15126c5e18fe23e1daae, and otherwise stop and report. Otherwise make exactly this one edit (the FE-1 file apps/web/src/proxy.ts), each matched once, and change nothing else:

   a) replace the lines
   ```text
   import createMiddleware from "next-intl/middleware";
   import { routing } from "./i18n/routing";

   export default createMiddleware(routing);
   ```
   with
   ```text
   import type { NextRequest } from "next/server";
   import createMiddleware from "next-intl/middleware";
   import { routing } from "./i18n/routing";
   import { updateSession } from "./lib/supabase/proxy";

   const handleI18nRouting = createMiddleware(routing);

   export default async function proxy(request: NextRequest) {
     return updateSession(request, handleI18nRouting(request));
   }
   ```

   The resulting file's Git blob is 9cf39bad71e3cb88389a15126c5e18fe23e1daae.

39. Check whether `apps/web/vitest.config.ts` contains `import { defineConfig } from "vitest/config";`; if so record Already Applied when its Git blob is 89edcdada2c2b8b941f5664f40e0d3c24a826644, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the FE-1 file apps/web/vitest.config.ts), and change nothing else:

   ```text
   import { defineConfig } from "vitest/config";

   // Unit tests sit next to the code; Playwright owns e2e/.
   export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
   ```

   The resulting file's Git blob is 89edcdada2c2b8b941f5664f40e0d3c24a826644.

40. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-11-29 (CRM SPEC-343`; if so record Already Applied when its Git blob is 87e424fc83fc0faf932d12a9b796b14c63a9e4fd, and otherwise stop and report. Otherwise make exactly these 2 edits (the dated SPEC-343 header with the older one kept as Previously, and the FE-1 recorded exception), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-11-28 (CRM SPEC-342, the FE-0 web shell: `apps/web` adds the Next.js App Router shell with shadcn/ui on Radix, Arabic first and right to left, under ADR-0032, which records the owner's approved FE-0 choices 1–6 of 2026-11-28, and `.github/workflows/web-ci.yml` runs its lint, type, build, end-to-end and accessibility checks. The shell holds no authority, signs no one in and writes nothing; no migration, database object, hosting or key changes, and APP-1 stays open until a staff user can use the application.)
   ```
   with
   ```text
   Last updated: 2026-11-29 (CRM SPEC-343, the FE-1 authenticated read-only foundation: `apps/web` adds `@supabase/ssr` email and password sign-in, an aal2 TOTP enrol and challenge step for the canon 20 high-risk roles, and read-only navigation from the staff record, `my_memberships` and `effective_permissions` through types generated by `supabase gen types`; `supabase/config.toml` enables TOTP enrol and verify for the local stack, and `.github/workflows/web-ci.yml` starts the local stack for Vitest, Knip and the real-stack Playwright and axe tests. Everything runs on the local stack only: no client write, no migration, no hosting, no hosted login and no key. `ENABLE-CLIENT-WRITES` stays NOT REACHED, OD-5 stays the owner's, and APP-1 stays open.)

   Previously: 2026-11-28 (CRM SPEC-342, the FE-0 web shell: `apps/web` adds the Next.js App Router shell with shadcn/ui on Radix, Arabic first and right to left, under ADR-0032, which records the owner's approved FE-0 choices 1–6 of 2026-11-28, and `.github/workflows/web-ci.yml` runs its lint, type, build, end-to-end and accessibility checks. The shell holds no authority, signs no one in and writes nothing; no migration, database object, hosting or key changes, and APP-1 stays open until a staff user can use the application.)
   ```

   b) immediately after the lines
   ```text
   **Recorded exception, 2026-11-28, CRM FE-0 shell.** After CRM SPEC-341 at `3bd6594`, the Batch 6 delegation starts FE-0 in the owner's AFK mode, as its own contract: `B6-EXIT` is REACHED and the owner approved the FE-0 choices 1–6 on 2026-11-28, recorded as ADR-0032. SPEC-342 adds only the web shell and its check workflow: no login, no client write, no hosting, no spend and no key. `ENABLE-CLIENT-WRITES` stays NOT REACHED, APP-1 stays open, hosting waits for the owner's cost approval, and Phase 8 transport keeps its own gates. The Original and release gates remain enforced.

   ```
   insert
   ```text
   **Recorded exception, 2026-11-29, CRM FE-1 foundation.** After CRM SPEC-342 at `4dbb9ba`, the Batch 6 delegation builds FE-1 in the owner's AFK mode, as its own contract: the owner approved FE-1 on 2026-11-29, including sign-in, TOTP and data reads on the local stack only. SPEC-343 adds sign-in, the aal2 TOTP step for the canon 20 high-risk roles and read-only navigation; authorization stays in row-level security and the role tables, and the interface only reflects it. Its tests run against the real local stack: a role without a module's permissions sees no entry for it, a tenant-B user sees nothing of tenant A, a high-risk role without aal2 is refused, and axe finds no WCAG A/AA violation in Arabic and English at 390 px and on desktop. It adds no client write, migration, hosting, spend or key. `ENABLE-CLIENT-WRITES` stays NOT REACHED with DC-2 idempotency first, OD-5 and hosting stay the owner's, APP-1 stays open, and Phase 8 transport keeps its own gates. The Original and release gates remain enforced.

   ```

   The resulting file's Git blob is 87e424fc83fc0faf932d12a9b796b14c63a9e4fd.

41. Check whether `supabase/config.toml` contains `# FE-1 (SPEC-343): TOTP enrol and verify are on for the local stack only.`; if so record Already Applied when its Git blob is d94ae27763ac175bea9aa56b87d6ca8b36809881, and otherwise stop and report. Otherwise make exactly these 2 edits (TOTP enrolment and verification enabled for the local stack), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   # Control MFA via App Authenticator (TOTP)
   ```
   insert
   ```text
   # FE-1 (SPEC-343): TOTP enrol and verify are on for the local stack only.
   ```

   b) replace the lines
   ```text
   [auth.mfa.totp]
   enroll_enabled = false
   verify_enabled = false
   ```
   with
   ```text
   [auth.mfa.totp]
   enroll_enabled = true
   verify_enabled = true
   ```

   The resulting file's Git blob is d94ae27763ac175bea9aa56b87d6ca8b36809881.

42. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that the migrations, the root `package.json` and its lockfile equal the baseline's, and that `supabase/config.toml` differs only in `[auth.mfa.totp]`. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-343: The FE-1 sign-in and reads are built.**` via the normal lifecycle.

## Acceptance Criteria

- [x] The web check workflow exists exactly. `check: blob .github/workflows/web-ci.yml f9c2c5d83278db2c6157fe55c98cade0877a3791`
- [x] The end-to-end auth suite exists exactly. `check: blob apps/web/e2e/auth.spec.ts 824c6129f5618a32ee1bea1ca3de7e2f20299d86`
- [x] The end-to-end global setup exists exactly. `check: blob apps/web/e2e/global-setup.ts 0f54a6955b1521f71f5b2f97cad8ad672c16555b`
- [x] The end-to-end support file exists exactly. `check: blob apps/web/e2e/support.ts 8663fcbceeb95f5ccbff83304cfff4b3670ef8b5`
- [x] `apps/web/eslint.config.mjs` exists exactly. `check: blob apps/web/eslint.config.mjs 6b16748b8ad7d83e9c72db71f8cc9675a07c06e2`
- [x] `apps/web/knip.json` exists exactly. `check: blob apps/web/knip.json 95cdb49bf72ccd7d9b005072566dc22e7acf5a94`
- [x] The Arabic messages exist exactly. `check: blob apps/web/messages/ar.json 28205210e3c8398c6f40f6f1921d7933e8f59e6c`
- [x] The English messages exist exactly. `check: blob apps/web/messages/en.json 7735af3633998ed9e078e80d53ab1a0a29a33343`
- [x] The lockfile exists exactly. `check: blob apps/web/package-lock.json e28ce53003b4a7743b4968789b3c5fe87b962c50`
- [x] `apps/web/package.json` exists exactly. `check: blob apps/web/package.json 6c6b224a88bb0330992aca26ad82e9d2c76f41b1`
- [x] `apps/web/playwright.config.ts` exists exactly. `check: blob apps/web/playwright.config.ts 57ba02bde7a7e737c8676538dcc5b183f5833cef`
- [x] `apps/web/README.md` exists exactly. `check: blob apps/web/README.md 2029746de3233bc84db6c83aadcff329dc0324cf`
- [x] The local environment script exists exactly. `check: blob apps/web/scripts/local-env.mjs b0976d38367706be6a5f5912d6f61d9cfde1ed62`
- [x] The local fixture script exists exactly. `check: blob apps/web/scripts/local-fixture.mjs a75ff94efbeaaeea70898860621a9e6b90d996eb`
- [x] The local stack script exists exactly. `check: blob apps/web/scripts/local-stack.mjs 8f64e8646305c280b454f5e634658949214a7e52`
- [x] The local seed script exists exactly. `check: blob apps/web/scripts/seed-local.mjs a3ffb5511b46c079edbe7612425cad3990a154e4`
- [x] The workspace page exists exactly. `check: blob apps/web/src/app/[locale]/app/page.tsx 8539d0f2196cd48e6af5c201ea88662e8e553252`
- [x] The TOTP page exists exactly. `check: blob apps/web/src/app/[locale]/mfa/page.tsx 5a5ef2a86ac5143898a55654325074ec65d85a80`
- [x] The locale page exists exactly. `check: blob apps/web/src/app/[locale]/page.tsx ace5eb3b71d6432bc32d7c26d9b0c40a1710cd77`
- [x] The sign-in page exists exactly. `check: blob apps/web/src/app/[locale]/sign-in/page.tsx 6c789d43ecec0cd7f1ba7e3549ae3f43df0115e1`
- [x] The auth server actions exist exactly. `check: blob apps/web/src/app/actions/auth.ts c76c4ec976b80fcb237504e20ff0e1ba7ebe03a2`
- [x] The auth shell exists exactly. `check: blob apps/web/src/components/auth/auth-shell.tsx a70d93dce950f4868798afdb95687cdf75796c15`
- [x] The sign-in form exists exactly. `check: blob apps/web/src/components/auth/sign-in-form.tsx 45c575cbc4f994634fafb0253d8a48bcd1fd863c`
- [x] The TOTP forms exist exactly. `check: blob apps/web/src/components/auth/totp-forms.tsx bffe740599334f55d82fc354ef905827359094cb`
- [x] The alert component exists exactly. `check: blob apps/web/src/components/ui/alert.tsx babd45484aa891c006567085aa24636b62c454b4`
- [x] The card component exists exactly. `check: blob apps/web/src/components/ui/card.tsx cf02f4845b73e9895881a1a2e1b00a52bc576cd4`
- [x] The field component exists exactly. `check: blob apps/web/src/components/ui/field.tsx 8bb6199c06ac1e4ceee95b371a71215a3540da0b`
- [x] The input component exists exactly. `check: blob apps/web/src/components/ui/input.tsx 7aa671b8616521b253353547db474097e502fdf0`
- [x] The label component exists exactly. `check: blob apps/web/src/components/ui/label.tsx 5aff7469c384001a3f1b49cc5cf8871b10f10386`
- [x] The separator component exists exactly. `check: blob apps/web/src/components/ui/separator.tsx c340a95405a9bfe6eb34c29c7018583db1b29d25`
- [x] The data-access layer exists exactly. `check: blob apps/web/src/lib/dal.ts dae24b40c5d4670573c68d8949c90498e5d3788f`
- [x] The generated database types exist exactly. `check: blob apps/web/src/lib/database.types.ts 4765d79f0496047555b0f164d8420e40944a8744`
- [x] `apps/web/src/lib/env.ts` exists exactly. `check: blob apps/web/src/lib/env.ts fd768a68cf9608fe808ad0c09a96fa049dd32daa`
- [x] The TOTP rule tests exist exactly. `check: blob apps/web/src/lib/mfa.test.ts e9034b77451f1e734308ada45f190411173a7e44`
- [x] The TOTP rule exists exactly. `check: blob apps/web/src/lib/mfa.ts ecbd5527d5e79132e3e6ceee8d65056c14d5e596`
- [x] The Supabase proxy client exists exactly. `check: blob apps/web/src/lib/supabase/proxy.ts bd7ea2a7dc19bda8eb6498954ab986d1ded8f67b`
- [x] The Supabase server client exists exactly. `check: blob apps/web/src/lib/supabase/server.ts 29abfc080b9bae3f34140bdf7ec218c57e8e1a2e`
- [x] `apps/web/src/proxy.ts` exists exactly. `check: blob apps/web/src/proxy.ts 9cf39bad71e3cb88389a15126c5e18fe23e1daae`
- [x] `apps/web/vitest.config.ts` exists exactly. `check: blob apps/web/vitest.config.ts 89edcdada2c2b8b941f5664f40e0d3c24a826644`
- [x] The plan records the dated header and the recorded exception. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 87e424fc83fc0faf932d12a9b796b14c63a9e4fd`
- [x] The local stack enables TOTP enrol and verify. `check: blob supabase/config.toml d94ae27763ac175bea9aa56b87d6ca8b36809881`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] The root package manifest is unchanged. `check: same package.json @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] The root lockfile is unchanged. `check: same package-lock.json @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @4dbb9bafcc479894033bda6b39ca1994c583a525`
- [x] Repository consistency is CLEAN, the database suites and the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 34 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-11-29 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 4dbb9bafcc479894033bda6b39ca1994c583a525 and every source anchor matched there; Draft allocated as 8dac3c1 and approved as 080ae40 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `.github/workflows/web-ci.yml` edited exactly as the step states; blob f9c2c5d83278db2c6157fe55c98cade0877a3791 (21 insertions, 1 deletions).
- Step 3 Applied: `apps/web/e2e/auth.spec.ts` edited exactly as the step states; blob 824c6129f5618a32ee1bea1ca3de7e2f20299d86 (88 insertions, 0 deletions (created)).
- Step 4 Applied: `apps/web/e2e/global-setup.ts` edited exactly as the step states; blob 0f54a6955b1521f71f5b2f97cad8ad672c16555b (12 insertions, 0 deletions (created)).
- Step 5 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob 8663fcbceeb95f5ccbff83304cfff4b3670ef8b5 (65 insertions, 0 deletions (created)).
- Step 6 Applied: `apps/web/eslint.config.mjs` edited exactly as the step states; blob 6b16748b8ad7d83e9c72db71f8cc9675a07c06e2 (2 insertions, 0 deletions).
- Step 7 Applied: `apps/web/knip.json` edited exactly as the step states; blob 95cdb49bf72ccd7d9b005072566dc22e7acf5a94 (11 insertions, 0 deletions (created)).
- Step 8 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 28205210e3c8398c6f40f6f1921d7933e8f59e6c (55 insertions, 1 deletions).
- Step 9 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 7735af3633998ed9e078e80d53ab1a0a29a33343 (55 insertions, 1 deletions).
- Step 10 Applied: `apps/web/package-lock.json` edited exactly as the step states; blob e28ce53003b4a7743b4968789b3c5fe87b962c50 (3020 insertions, 766 deletions).
- Step 11 Applied: `apps/web/package.json` edited exactly as the step states; blob 6c6b224a88bb0330992aca26ad82e9d2c76f41b1 (12 insertions, 2 deletions).
- Step 12 Applied: `apps/web/playwright.config.ts` edited exactly as the step states; blob 57ba02bde7a7e737c8676538dcc5b183f5833cef (2 insertions, 0 deletions).
- Step 13 Applied: `apps/web/README.md` edited exactly as the step states; blob 2029746de3233bc84db6c83aadcff329dc0324cf (43 insertions, 6 deletions).
- Step 14 Applied: `apps/web/scripts/local-env.mjs` edited exactly as the step states; blob b0976d38367706be6a5f5912d6f61d9cfde1ed62 (11 insertions, 0 deletions (created)).
- Step 15 Applied: `apps/web/scripts/local-fixture.mjs` edited exactly as the step states; blob a75ff94efbeaaeea70898860621a9e6b90d996eb (94 insertions, 0 deletions (created)).
- Step 16 Applied: `apps/web/scripts/local-stack.mjs` edited exactly as the step states; blob 8f64e8646305c280b454f5e634658949214a7e52 (45 insertions, 0 deletions (created)).
- Step 17 Applied: `apps/web/scripts/seed-local.mjs` edited exactly as the step states; blob a3ffb5511b46c079edbe7612425cad3990a154e4 (11 insertions, 0 deletions (created)).
- Step 18 Applied: `apps/web/src/app/[locale]/app/page.tsx` edited exactly as the step states; blob 8539d0f2196cd48e6af5c201ea88662e8e553252 (113 insertions, 0 deletions (created)).
- Step 19 Applied: `apps/web/src/app/[locale]/mfa/page.tsx` edited exactly as the step states; blob 5a5ef2a86ac5143898a55654325074ec65d85a80 (32 insertions, 0 deletions (created)).
- Step 20 Applied: `apps/web/src/app/[locale]/page.tsx` edited exactly as the step states; blob ace5eb3b71d6432bc32d7c26d9b0c40a1710cd77 (3 insertions, 0 deletions).
- Step 21 Applied: `apps/web/src/app/[locale]/sign-in/page.tsx` edited exactly as the step states; blob 6c789d43ecec0cd7f1ba7e3549ae3f43df0115e1 (16 insertions, 0 deletions (created)).
- Step 22 Applied: `apps/web/src/app/actions/auth.ts` edited exactly as the step states; blob c76c4ec976b80fcb237504e20ff0e1ba7ebe03a2 (73 insertions, 0 deletions (created)).
- Step 23 Applied: `apps/web/src/components/auth/auth-shell.tsx` edited exactly as the step states; blob a70d93dce950f4868798afdb95687cdf75796c15 (19 insertions, 0 deletions (created)).
- Step 24 Applied: `apps/web/src/components/auth/sign-in-form.tsx` edited exactly as the step states; blob 45c575cbc4f994634fafb0253d8a48bcd1fd863c (38 insertions, 0 deletions (created)).
- Step 25 Applied: `apps/web/src/components/auth/totp-forms.tsx` edited exactly as the step states; blob bffe740599334f55d82fc354ef905827359094cb (85 insertions, 0 deletions (created)).
- Step 26 Applied: `apps/web/src/components/ui/alert.tsx` edited exactly as the step states; blob babd45484aa891c006567085aa24636b62c454b4 (75 insertions, 0 deletions (created)).
- Step 27 Applied: `apps/web/src/components/ui/card.tsx` edited exactly as the step states; blob cf02f4845b73e9895881a1a2e1b00a52bc576cd4 (102 insertions, 0 deletions (created)).
- Step 28 Applied: `apps/web/src/components/ui/field.tsx` edited exactly as the step states; blob 8bb6199c06ac1e4ceee95b371a71215a3540da0b (238 insertions, 0 deletions (created)).
- Step 29 Applied: `apps/web/src/components/ui/input.tsx` edited exactly as the step states; blob 7aa671b8616521b253353547db474097e502fdf0 (18 insertions, 0 deletions (created)).
- Step 30 Applied: `apps/web/src/components/ui/label.tsx` edited exactly as the step states; blob 5aff7469c384001a3f1b49cc5cf8871b10f10386 (23 insertions, 0 deletions (created)).
- Step 31 Applied: `apps/web/src/components/ui/separator.tsx` edited exactly as the step states; blob c340a95405a9bfe6eb34c29c7018583db1b29d25 (27 insertions, 0 deletions (created)).
- Step 32 Applied: `apps/web/src/lib/dal.ts` edited exactly as the step states; blob dae24b40c5d4670573c68d8949c90498e5d3788f (97 insertions, 0 deletions (created)).
- Step 33 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 4765d79f0496047555b0f164d8420e40944a8744 (3361 insertions, 0 deletions (created)).
- Step 34 Applied: `apps/web/src/lib/env.ts` edited exactly as the step states; blob fd768a68cf9608fe808ad0c09a96fa049dd32daa (12 insertions, 0 deletions (created)).
- Step 35 Applied: `apps/web/src/lib/mfa.test.ts` edited exactly as the step states; blob e9034b77451f1e734308ada45f190411173a7e44 (31 insertions, 0 deletions (created)).
- Step 36 Applied: `apps/web/src/lib/mfa.ts` edited exactly as the step states; blob ecbd5527d5e79132e3e6ceee8d65056c14d5e596 (24 insertions, 0 deletions (created)).
- Step 37 Applied: `apps/web/src/lib/supabase/proxy.ts` edited exactly as the step states; blob bd7ea2a7dc19bda8eb6498954ab986d1ded8f67b (24 insertions, 0 deletions (created)).
- Step 38 Applied: `apps/web/src/lib/supabase/server.ts` edited exactly as the step states; blob 29abfc080b9bae3f34140bdf7ec218c57e8e1a2e (26 insertions, 0 deletions (created)).
- Step 39 Applied: `apps/web/src/proxy.ts` edited exactly as the step states; blob 9cf39bad71e3cb88389a15126c5e18fe23e1daae (7 insertions, 1 deletions).
- Step 40 Applied: `apps/web/vitest.config.ts` edited exactly as the step states; blob 89edcdada2c2b8b941f5664f40e0d3c24a826644 (4 insertions, 0 deletions (created)).
- Step 41 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 87e424fc83fc0faf932d12a9b796b14c63a9e4fd (5 insertions, 1 deletions).
- Step 42 Applied: `supabase/config.toml` edited exactly as the step states; blob d94ae27763ac175bea9aa56b87d6ca8b36809881 (3 insertions, 2 deletions).
- Step 43 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-11-29 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-343 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner words of 2026-11-29 approving FE-1 including sign-in, TOTP and data reads on the local stack only (owner-2026-11-29-fe1-approved-frontend-ownership.txt, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 4015A1E049CB9A29EF0EF03728C89CED7F1873577D1C6D2E16915DD70BF7487C, Git blob fb1c21579b0b8109fec69b71129534b77adce5e9, CRM baseline 4dbb9ba (SPEC-342 Complete, released). Adds FE-1 password sign-in, TOTP for high-risk roles and RLS data reads on the local stack, Vitest and Knip, and the web check workflow on the local stack; no client write, no migration, no hosting, no production key, no Primary write; OD-5 stays the owner's. Native isolated Approve 100bfd3 and implement b28e7d5 passed (41 committed blobs verified), the product criterion checks on the sandbox tree passed 48 of 48, every non-HTTP Additional Verification line passed on that tree, the HTTP suite passed 35 of 35 in the native order on the proto tree, and the native repository consistency on the sandbox final tree is CLEAN (sandbox-final-consistency.log SHA-256 bb67644d17e5a5577f70e6155350114c77b947d65b925aa976eeee3649906194). Gate 1 only. Immediately before allocation the hash, the Draft blob fb1c21579b0b8109fec69b71129534b77adce5e9, all 12 source anchors, the baseline HEAD 4dbb9bafcc479894033bda6b39ca1994c583a525 against refreshed origin/main 4dbb9bafcc479894033bda6b39ca1994c583a525 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 8dac3c1. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (Claude main claude-opus-5-5, AFK Mode, DELEGATED Gate 1); not an independent review (Codex skipped, D120). Current Git evidence: selected Draft 4015A1E049CB9A29EF0EF03728C89CED7F1873577D1C6D2E16915DD70BF7487C, allocated blob fb1c21579b0b8109fec69b71129534b77adce5e9, baseline 4dbb9ba, implementation b4b2127 with the 41 Write Scope blobs equal to payload.json, unchanged native evaluator scripts/check_agent_continuity.ps1 and Migration CI, and declared scope verified by the closure before this stage. The original root owns fresh receipt c367d549ef24085e008c46dab95430cfbc5b474c63b9da8f7b6aea8338c269e7, finishHead b4b2127c40485ec80963a9a6a72ef4e8f9774282, profiles CI,DATABASE,REPOSITORY, from a native timed and watched Finish (npm offline, attempt 2 under FINISH-ATTEMPT-2-DELEGATED.md) observed LOCAL_CERTIFY: READY and END exit=0 in 18.5 min, runner, watcher and host exits 0. It ran the DATABASE order (db reset, test db, the HTTP suite in its slot, test db, verify_database.sql, parity) and every Additional Verification line (the guard suites, npm ci, lint, type check, unit, Knip, build, and the Chromium end-to-end tests of sign-in, TOTP and data reads against the local stack). Attempt 1 failed on a stale local auth container, cause proven outside the candidate (runtime/attempt1/). The checks its author did not write are the product's native Finish evaluator and its criterion checker (48 of 48 on the rehearsal tree). No client write, migration, database object, hosting, production key or Primary write is added. Native Complete, range and binder still own full receipt and criterion validation. No publication or hosted result asserted; Web CI on GitHub is proven only after the DELEGATED release.


Local original native verification and truthful Review complete. Preserve this root's receipt c367d549ef24085e008c46dab95430cfbc5b474c63b9da8f7b6aea8338c269e7 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and independent Review are present.

## Notes

Baseline: 4dbb9bafcc479894033bda6b39ca1994c583a525 (SPEC-342 Complete and released; origin/main and the product root both at it).

Authority: DELEGATED under the owner's FE-1 approval and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: FE-1 is approved, including sign-in, TOTP and data reads on the local stack only, and the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Production, hosting spend, paid services, client writes, OD-5 and any choice beyond the FE-1 approval stay the owner's. The evidence is Workbench `data/records/batch6/fe1/`: `PROTOTYPE.md` and the sandbox logs it names.

| Path | Baseline Git blob |
| --- | --- |
| `.github/workflows/web-ci.yml` | `83fbb6a203cf1233b9cfdfa45d24ed56ac562956` |
| `apps/web/eslint.config.mjs` | `05e726d1b4201bc8c7716d2b058279676582e8c0` |
| `apps/web/messages/ar.json` | `cc70a4f6fc3fce69ede4c24805d8432a8c096863` |
| `apps/web/messages/en.json` | `918e5120f9309e3ec5980d04bf2fc796ae96bab3` |
| `apps/web/package-lock.json` | `465224a37d0323ccb47c9e2c9fce40e10e413605` |
| `apps/web/package.json` | `7dfa50c2eb88f4254ea4c3695f5e1e664afe3e5d` |
| `apps/web/playwright.config.ts` | `76aa5bab5069165974c230a955f12d7c1f8b98fb` |
| `apps/web/README.md` | `fb930e5709a1ba64ff4fd05dda2e2989cf9d8059` |
| `apps/web/src/app/[locale]/page.tsx` | `e40ff7a7f69a919b527542dacf4a3a3c004b1220` |
| `apps/web/src/proxy.ts` | `277b3370e87a977e4b9ad644a7079a824d30d349` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `109343e8775d3e4458c845f42759dfa2d2b8f5bb` |
| `supabase/config.toml` | `407043518661d6f3a7c5e2f5d80d803537f3e269` |
