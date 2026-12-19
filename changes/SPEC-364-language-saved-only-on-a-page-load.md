# Change Request — SPEC-364
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Release, together with SPEC-363, one application-only correction of 8 paths under `apps/web/` (8 changed, 0 new, none deleted). It makes:

- the request proxy save the chosen language in its cookie only when the browser loads a page, never on a background prefetch or data request, so a hidden link to the other language can no longer change a person's saved language;
- the language switch, the language command of the command menu and the language links of account settings full page loads, so the one request that saves the language is the one the person asked for;
- three end-to-end tests independent of order and timing: the branch view test's seller creates its own Sinai customer, the menu link helper waits for an open sheet to close, and the dashboard chart test opens each figure until it shows;
- one new end-to-end test that only a page load sets the language cookie.

No `supabase/` file, migration, grant, policy, package or workflow changes, and nothing is hosted, deployed or keyed.

## Business Reason

The owner's order of 2026-12-19 is the hosted run of SPEC-363 and then pressing every control in all roles. The hosted Web CI of the SPEC-363 release candidate (run 50497146995) passed 265 of 268 end-to-end tests and failed three, so nothing was promoted and main did not move (DEC-25). Two failures were order and timing faults of the tests: a branch test read a shared customer that another test had moved, and a menu helper read a link of a sheet still closing. Reproducing the third locally found a real product fault: after a switch to Arabic, a background prefetch of a hidden English page reached the proxy, which saved English again. The fix is in the product, not in the tests (DEC-33 rules 9 and 12), and it was proven locally by 448 repeated language tests and the full suite (Workbench `data/records/batch6/fe4/spec364/runtime/repro2.log`).

## Risks

- Size: 8 paths. Each changed file is bound by its exact Git blob, and the applied steps must reproduce the tree that was tested (a587985e9c8bb3e0447d6ae4fc81f197270049d6).
- Security boundary: the language cookie selects only the display language; it carries no identity or permission. The proxy's sign-in and session handling are unchanged, and the account-security rigs were run again on this exact tree.
- Behaviour change: a language change is now a full page load instead of a client navigation. Unsaved form input on the page is lost on a language change, as on any page load; the switch is a deliberate act.
- Hypothesis, disclosed: the dashboard chart failure never reproduced locally (60 of 60 repeated runs before and after). Its test now opens each figure until it shows, without weakening an assertion; it stays HYPOTHESIS until the hosted Web CI passes. Owner: the Workbench agent. Trigger: the hosted preflight of the release. Containment: DEC-25, main moves only after hosted success.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do were run again on this exact tree, its production build and the full local stack: 26 of 26 checks of the `user-security` function and 30 of 30 browser checks (Workbench `data/records/batch6/fe4/spec364/runtime/proto364-account-security.log`).

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-363 (Complete at 0f4115c601a7282de521899462057eed045d17d4, released together with this change), SPEC-356 (account control) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-364-language-saved-only-on-a-page-load.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/branches.spec.ts`
- `apps/web/e2e/dashboard-charts.spec.ts`
- `apps/web/e2e/shell.spec.ts`
- `apps/web/e2e/support.ts`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/components/app/command-menu.tsx`
- `apps/web/src/components/app/locale-switch.tsx`
- `apps/web/src/proxy.ts`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `.github/workflows/migration-ci.yml`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `GOVERNANCE.md`
- `package-lock.json`
- `package.json`
- `reports/master/MASTER_API_CONTRACT.md`
- `scripts/check_agent_continuity.ps1`
- `scripts/check_repository_consistency.ps1`
- `scripts/readiness_population.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `supabase/config.toml`

Every `supabase/` file, migrations, grants and policies, any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, real customer data, Phase 8 conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-363-themes-help-and-actions-that-match-the-permissions.md` and `changes/SPEC-356-account-control-follows-the-org-chart.md`.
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

- `pwsh -NoProfile -File scripts/test_future_date_guard.ps1`
- `pwsh -NoProfile -File scripts/test_status_contradiction_guard.ps1`
- `pwsh -NoProfile -File scripts/test_primary_ledger_guard.ps1`
- `pwsh -NoProfile -File scripts/test_cold_start_state_guard.ps1`
- `pwsh -NoProfile -File scripts/readiness_selftest.ps1`
- `npm --prefix apps/web ci --no-audit --no-fund`
- `npm --prefix apps/web run lint`
- `npm --prefix apps/web run typecheck`
- `npm --prefix apps/web test`
- `npm --prefix apps/web run knip`
- `npm --prefix apps/web run env:local`
- `npm --prefix apps/web run build`
- `npm --prefix apps/web exec -- playwright install chromium`
- `npm --prefix apps/web run test:e2e`

## Pre-Approval Evidence

Change Class: Significant

### Draft Assurance

Pass 1 Design: 8 literal file steps, each bound by its exact Git blob, then one verification step. The payload was built in the Workbench sandbox and consolidated in an isolated clone at 0f4115c601a7282de521899462057eed045d17d4. The proxy reads the browser's `Sec-Fetch-Mode` request header, which a page cannot set; a request without it counts as a page load, so an older browser keeps the released behaviour. The language controls become plain links or a page assignment, so the saving request is always a page load.

Pass 2 Adversarial Review: Retrying the failed hosted run was rejected: the evidence had not changed and DEC-25 forbids it. Waiting longer in the language test was rejected: the cookie was really overwritten, so the test was right and the product was wrong. Turning off prefetch for the hidden language routes was rejected: it would hide one cause and leave the proxy saving on any background request. Reading the framework's internal prefetch headers was rejected: Next.js removes them before the proxy runs. Weakening a branch or chart assertion was rejected: each test now builds or waits for its own state and asserts the same facts. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-19. In the isolated clone at 0f4115c601a7282de521899462057eed045d17d4 carrying this exact payload (tree a587985e9c8bb3e0447d6ae4fc81f197270049d6), on the local stack in the Web CI form: lint, type check, Vitest (218 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 270 of 270 with zero axe violations (Workbench `data/records/batch6/fe4/spec364/runtime/proto364-checks.log`). The hosted workflow has not run this tree.

Selected Version: SPEC-364; selected: the proxy saves the language only on a page load, the language controls load the page, and three tests stop depending on order and timing, as one application-only change of 8 paths, with no database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The proxy's language cookie rule | Every page request in English and Arabic | WRITE | A page load still saves a changed language; a background request no longer does. The new end-to-end test checks both. |
| Language switch, command menu and account settings language links | CRM users on phone and desktop | WRITE | Each loads the page in the chosen language; 270 end-to-end tests pass on this tree. |
| Sign-in, session and account-security flows behind the proxy | Every user; the company admin's account controls | UNAFFECTED | The session code is unchanged; 26 of 26 and 30 of 30 rig checks pass on this tree. |
| Branch, dashboard chart and menu helper tests | Web CI and the native Finish | WRITE | The assertions are unchanged; each test builds or waits for its own state. |
| RLS, grants, views and functions | The database | UNAFFECTED | No `supabase/` file changes; the API contract keeps its baseline blob. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, root scripts, workflows and database tests | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Frozen source anchors and exact payloads | BEFORE_IMPLEMENTATION | NONE | NONE | NONE |
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 9 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The new end-to-end test is one more case in the existing suite, which Web CI and the native Finish already run; the page-error control of SPEC-363 is neither re-admitted nor re-argued.

## Implementation Steps

1. Check whether `apps/web/e2e/branches.spec.ts` contains `const seller = api(request, await tokenOf(page.context()));`; if so record Already Applied when its Git blob is 188a7c8e92b572f699cbf6ad3c3fef19358be10b, and otherwise stop and report. Otherwise make exactly these 2 edits (the branch view tests, whose seller now creates its own Sinai customer), each matched once, and change nothing else:

   a) replace the line
   ```text
     const refused = await api(request, await tokenOf(page.context())).rpc("team_sales_performance", { p_from: `${month}-01`, p_to: `${month}-02` });
   ```
   with
   ```text
     const seller = api(request, await tokenOf(page.context()));
     const refused = await seller.rpc("team_sales_performance", { p_from: `${month}-01`, p_to: `${month}-02` });
   ```

   b) replace the lines
   ```text
     const own = sql(`select id from public.customers where branch_id = '${SINAI.branch}' and primary_email is not null limit 1`);
     const ownEmail = sql(`select primary_email from public.customers where id = '${own}'`);
   ```
   with
   ```text
     // The test makes its own Sinai customer: a shared one may have been moved by another test in the same run.
     const ownEmail = `own-${randomUUID().slice(0, 8)}@example.test`;
     const made = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: unique("Salma Fathy"), p_primary_email: ownEmail, p_branch_id: SINAI.branch });
     expect(made.status()).toBe(200);
     const own: string = await made.json();
   ```

   The resulting file's Git blob is 188a7c8e92b572f699cbf6ad3c3fef19358be10b.

2. Check whether `apps/web/e2e/dashboard-charts.spec.ts` contains `const details = chart.locator("details");`; if so record Already Applied when its Git blob is f44014d4b38e929830f8b31b6c29c57a833e1e30, and otherwise stop and report. Otherwise make exactly these 2 edits (the dashboard chart tests, which open each figure until it shows), each matched once, and change nothing else:

   a) replace the line
   ```text
     await chart.locator("summary").click();
   ```
   with
   ```text
     const details = chart.locator("details");
   ```

   b) immediately after the line
   ```text
     const rows = chart.getByTestId(`chart-${id}-table`).locator("tbody tr");
   ```
   insert
   ```text
     // Opened once and read only when open: in CI a closed table read as no rows at all (SPEC-364). The click is made
     // only while it is closed, since a second click would close it, and is retried if the chart renders anew.
     await expect(async () => {
       if ((await details.getAttribute("open")) === null) await chart.locator("summary").click();
       await expect(details).toHaveAttribute("open", "", { timeout: 2_000 });
       await expect(rows.first()).toBeVisible({ timeout: 2_000 });
     }).toPass();
   ```

   The resulting file's Git blob is f44014d4b38e929830f8b31b6c29c57a833e1e30.

3. Check whether `apps/web/e2e/shell.spec.ts` contains `test("only a page the browser opens changes the remembered language, never a router fetch", async ({ request }) => {`; if so record Already Applied when its Git blob is bbdcc8a82ae1ac9055f9dd434e69e8e31bea2eae, and otherwise stop and report. Otherwise make exactly these 2 edits (the shell and language tests, with the proof that only a page load saves the language), each matched once, and change nothing else:

   a) replace the lines
   ```text
     // The page links to the other language. Next strips the router's prefetch headers before the proxy runs, so a
     // prefetch of that link would be remembered as an opening; the switch is never prefetched, and the cookie stays.
   ```
   with
   ```text
     // The pages left behind still prefetch their English links; only a page the browser opens is remembered.
   ```

   b) immediately after the lines
   ```text
     expect((await page.context().cookies()).find((c) => c.name === "orvion-locale")?.value).toBe("ar");
     await page.goto("/sign-in");
     await expect(page).toHaveURL(/\/ar\/sign-in$/);
   });

   ```
   insert
   ```text
   test("only a page the browser opens changes the remembered language, never a router fetch", async ({ request }) => {
     const remembered = async (mode: string) => {
       const response = await request.get("/en/sign-in", { headers: { cookie: "orvion-locale=ar", "sec-fetch-mode": mode }, maxRedirects: 0 });
       expect(response.status()).toBe(200);
       return response.headersArray().filter((h) => h.name.toLowerCase() === "set-cookie" && h.value.startsWith("orvion-locale="));
     };
     // A prefetch or a client navigation: Next has already stripped its own headers, the browser's mode remains.
     expect(await remembered("cors")).toHaveLength(0);
     expect(await remembered("same-origin")).toHaveLength(0);
     const opened = await remembered("navigate");
     expect(opened).toHaveLength(1);
     expect(opened[0].value).toMatch(/^orvion-locale=en;/);
   });

   ```

   The resulting file's Git blob is bbdcc8a82ae1ac9055f9dd434e69e8e31bea2eae.

4. Check whether `apps/web/e2e/support.ts` contains `// A sheet still closing from the last click is not a menu to read.`; if so record Already Applied when its Git blob is 7e67eaf378c38688c821b54d168b1a37dcdb3d57, and otherwise stop and report. Otherwise make exactly this one edit (the end-to-end helpers, whose menu link waits for any open dialog to close), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   export async function navLink(page: Page, name: string) {
   ```
   insert
   ```text
     // A sheet still closing from the last click is not a menu to read.
     await expect(page.getByRole("dialog")).toHaveCount(0);
   ```

   The resulting file's Git blob is 7e67eaf378c38688c821b54d168b1a37dcdb3d57.

5. Check whether `apps/web/src/app/[locale]/app/settings/page.tsx` contains `import { getPathname } from "@/i18n/navigation";`; if so record Already Applied when its Git blob is 2ca671dbec5cb34862733cd2dc5a59bc9a16ae34, and otherwise stop and report. Otherwise make exactly these 3 edits (the account settings screen), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Link } from "@/i18n/navigation";
   ```
   with
   ```text
   import { getPathname } from "@/i18n/navigation";
   ```

   b) replace the lines
   ```text
       <Link
         href="/app/settings"
         locale={code}
   ```
   with
   ```text
       // A plain anchor: a language change is a page the browser opens, the only request the proxy remembers (proxy.ts).
       <a
         href={getPathname({ href: "/app/settings", locale: code })}
   ```

   c) replace the line
   ```text
       </Link>
   ```
   with
   ```text
       </a>
   ```

   The resulting file's Git blob is 2ca671dbec5cb34862733cd2dc5a59bc9a16ae34.

6. Check whether `apps/web/src/components/app/command-menu.tsx` contains `import { getPathname, usePathname, useRouter } from "@/i18n/navigation";`; if so record Already Applied when its Git blob is 71405e4a4c34dd267b1691d5262776808626542a, and otherwise stop and report. Otherwise make exactly these 2 edits (the command menu, whose language command loads the page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { usePathname, useRouter } from "@/i18n/navigation";
   ```
   with
   ```text
   import { getPathname, usePathname, useRouter } from "@/i18n/navigation";
   ```

   b) replace the line
   ```text
                   onSelect={() => run(() => router.replace(`${pathname}${window.location.search}`, { locale: target }))}
   ```
   with
   ```text
                   // A full page load on purpose: only a page the browser opens is remembered as the choice (proxy.ts).
                   // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                   onSelect={() => run(() => window.location.assign(`${getPathname({ href: pathname, locale: target })}${window.location.search}`))}
   ```

   The resulting file's Git blob is 71405e4a4c34dd267b1691d5262776808626542a.

7. Check whether `apps/web/src/components/app/locale-switch.tsx` contains `import { getPathname, usePathname } from "@/i18n/navigation";`; if so record Already Applied when its Git blob is 0c5c5a2a05b416da3355ed7bd767f780f2496461, and otherwise stop and report. Otherwise make exactly these 5 edits (the language switch, a plain link that loads the page), each matched once, and change nothing else:

   a) replace the line
   ```text
   import { Link, usePathname } from "@/i18n/navigation";
   ```
   with
   ```text
   import { getPathname, usePathname } from "@/i18n/navigation";
   ```

   b) replace the line
   ```text
    * dynamic route, so the link prerenders inert and the live one streams in (Cache Components).
   ```
   with
   ```text
    * dynamic route, so the link prerenders inert and the live one streams in (Cache Components). A plain anchor: the
    * browser opens the page itself, the only request the proxy remembers as a choice (see proxy.ts).
   ```

   c) replace the lines
   ```text
       <Link
         href={query ? `${pathname}?${query}` : pathname}
         locale={target}
   ```
   with
   ```text
       <a
         href={`${getPathname({ href: pathname, locale: target })}${query ? `?${query}` : ""}`}
   ```

   d) replace the lines
   ```text
         hrefLang={target}
         // Not prefetched: the switch is a rare, deliberate act, and its navigation must reach the proxy that remembers it.
         prefetch={false}
   ```
   with
   ```text
         hrefLang={target}
   ```

   e) replace the line
   ```text
       </Link>
   ```
   with
   ```text
       </a>
   ```

   The resulting file's Git blob is 0c5c5a2a05b416da3355ed7bd767f780f2496461.

8. Check whether `apps/web/src/proxy.ts` contains `* language never decides (FE-0 choice, routing.localeDetection false). A language change is therefore a full page load.`; if so record Already Applied when its Git blob is b42eba6af0c98f58a5b3b96792c882482687a70b, and otherwise stop and report. Otherwise make exactly these 2 edits (the request proxy, which saves the language only on a page load), each matched once, and change nothing else:

   a) replace the line
   ```text
    * language never decides (FE-0 choice, routing.localeDetection false).
   ```
   with
   ```text
    * language never decides (FE-0 choice, routing.localeDetection false). A language change is therefore a full page load.
   ```

   b) replace the line
   ```text
     if (current && current !== saved) {
   ```
   with
   ```text
     // Only a page the browser opens is remembered (Fetch Metadata; an old browser without it counts as opening). Next
     // strips its router headers before the proxy runs, so a router fetch, a prefetch from a hidden route copy among them,
     // is known only by its mode: it once turned the user's Arabic back to English (SPEC-364, CI and local repro).
     const opened = (request.headers.get("sec-fetch-mode") ?? "navigate") === "navigate";
     if (current && current !== saved && opened) {
   ```

   The resulting file's Git blob is b42eba6af0c98f58a5b3b96792c882482687a70b.

9. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, every package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-364: Language saved only on a page load.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the branch view tests, whose seller now creates its own Sinai customer. `check: blob apps/web/e2e/branches.spec.ts 188a7c8e92b572f699cbf6ad3c3fef19358be10b`
- [x] Accepted content: the dashboard chart tests, which open each figure until it shows. `check: blob apps/web/e2e/dashboard-charts.spec.ts f44014d4b38e929830f8b31b6c29c57a833e1e30`
- [x] Accepted content: the shell and language tests, with the proof that only a page load saves the language. `check: blob apps/web/e2e/shell.spec.ts bbdcc8a82ae1ac9055f9dd434e69e8e31bea2eae`
- [x] Accepted content: the end-to-end helpers, whose menu link waits for any open dialog to close. `check: blob apps/web/e2e/support.ts 7e67eaf378c38688c821b54d168b1a37dcdb3d57`
- [x] Accepted content: the account settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 2ca671dbec5cb34862733cd2dc5a59bc9a16ae34`
- [x] Accepted content: the command menu, whose language command loads the page. `check: blob apps/web/src/components/app/command-menu.tsx 71405e4a4c34dd267b1691d5262776808626542a`
- [x] Accepted content: the language switch, a plain link that loads the page. `check: blob apps/web/src/components/app/locale-switch.tsx 0c5c5a2a05b416da3355ed7bd767f780f2496461`
- [x] Accepted content: the request proxy, which saves the language only on a page load. `check: blob apps/web/src/proxy.ts b42eba6af0c98f58a5b3b96792c882482687a70b`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @0f4115c601a7282de521899462057eed045d17d4`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @0f4115c601a7282de521899462057eed045d17d4`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @0f4115c601a7282de521899462057eed045d17d4`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @0f4115c601a7282de521899462057eed045d17d4`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @0f4115c601a7282de521899462057eed045d17d4`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @0f4115c601a7282de521899462057eed045d17d4`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @0f4115c601a7282de521899462057eed045d17d4`
- [x] The root package manifest is unchanged. `check: same package.json @0f4115c601a7282de521899462057eed045d17d4`
- [x] The root lockfile is unchanged. `check: same package-lock.json @0f4115c601a7282de521899462057eed045d17d4`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @0f4115c601a7282de521899462057eed045d17d4`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @0f4115c601a7282de521899462057eed045d17d4`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @0f4115c601a7282de521899462057eed045d17d4`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @0f4115c601a7282de521899462057eed045d17d4`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @0f4115c601a7282de521899462057eed045d17d4`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 270 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-19 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 0f4115c601a7282de521899462057eed045d17d4 and every source anchor matched there; Draft allocated as 4f6fced and approved as 84390b2 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/branches.spec.ts` edited exactly as the step states; blob 188a7c8e92b572f699cbf6ad3c3fef19358be10b (7 insertions, 3 deletions).
- Step 3 Applied: `apps/web/e2e/dashboard-charts.spec.ts` edited exactly as the step states; blob f44014d4b38e929830f8b31b6c29c57a833e1e30 (8 insertions, 1 deletions).
- Step 4 Applied: `apps/web/e2e/shell.spec.ts` edited exactly as the step states; blob bbdcc8a82ae1ac9055f9dd434e69e8e31bea2eae (15 insertions, 2 deletions).
- Step 5 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob 7e67eaf378c38688c821b54d168b1a37dcdb3d57 (2 insertions, 0 deletions).
- Step 6 Applied: `apps/web/src/app/[locale]/app/settings/page.tsx` edited exactly as the step states; blob 2ca671dbec5cb34862733cd2dc5a59bc9a16ae34 (5 insertions, 5 deletions).
- Step 7 Applied: `apps/web/src/components/app/command-menu.tsx` edited exactly as the step states; blob 71405e4a4c34dd267b1691d5262776808626542a (4 insertions, 2 deletions).
- Step 8 Applied: `apps/web/src/components/app/locale-switch.tsx` edited exactly as the step states; blob 0c5c5a2a05b416da3355ed7bd767f780f2496461 (6 insertions, 8 deletions).
- Step 9 Applied: `apps/web/src/proxy.ts` edited exactly as the step states; blob b42eba6af0c98f58a5b3b96792c882482687a70b (6 insertions, 2 deletions).
- Step 10 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-19 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-364 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), carrying out the live order "Next: SPEC-363 Draft and Gate 1, then the hosted run, then press every control in all roles." (owner-2026-12-19-spec363-draft-gate1-hosted-press.txt, SHA-256 5976E0C1FB0B38484988015FA27704D34E79A57B8141359006D6F4267A0D265D) after hosted Web CI run 50497146995 stopped at 265 of 268 with nothing promoted; no new security or isolation layer (owner-2026-12-19-set-aside-heavy-keep-simple.txt, SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932). Record GATE1-SPEC-364-DELEGATED.md SHA-256 10BCA1009EB9CE3EDBF04BE215F29E26CFD3D1A1A76936E144AEDBDA8D2C722C; design decisions DECISION-SPEC-364.md SHA-256 1D4107052434720E9992D94D788FE499A1EDA1569B4BE742EA4B1DE842A3A308. Exact Draft SHA-256 44FFD23A8A9236F14E6C5F492322A8D2E9BE3E38D2711F6DBBE29196D09DAAA7, Git blob 122c08a61e9f9f6325c66f4d427208e08e87a0a9, CRM baseline 0f4115c (SPEC-363 Complete, pending candidate with its bound record; origin main 712976d). Language cookie saved only on a page load, plus two test order and timing fixes: 8 modified files under apps/web, no package, migration, grant, policy, key, hosting or deployment change. On target tree a587985e, all local: 218 unit and 270 end-to-end tests (proto364-checks.log SHA-256 FB5F3485F1593A8FFE98B1E449BB6E14A4D1633E4A15CA1466F7A5C95350C506), account security 0 failed (proto364-account-security.log SHA-256 ECE482916D46F1C5776EE8A5E1650EE45708F02B13329330C274C27F3AABE8D6), consistency CLEAN; native isolated Approve b026319, implement a3443d5, criterion checks 22 with 0 failed (sandbox-criteria.log SHA-256 B20D218F5D5EFFF5BF37ED1F587477F9AF3D3F68E4B0DFBE35E56C668E41C4AB), range gate READY on a3443d5 (range-gate.log SHA-256 50E519B3F229F544ACA5CBCC6B4FEEE294ECF1860909223607AD8A6EB55F1A2B). Gate 1 only; no Gate 2 in this contract. Immediately before allocation the hash, the Draft blob 122c08a61e9f9f6325c66f4d427208e08e87a0a9, all 8 source anchors, the baseline HEAD 0f4115c601a7282de521899462057eed045d17d4 against refreshed origin/main 712976d12918719a51ea273a39508256f063dfe3 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 4f6fced. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 44FFD23A8A9236F14E6C5F492322A8D2E9BE3E38D2711F6DBBE29196D09DAAA7, allocated blob 122c08a61e9f9f6325c66f4d427208e08e87a0a9, the 8 literal outputs (each Git blob equal to the Draft's), the 14 unchanged files and the declared scope verified; the five guards and the apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 6 containers (web-ci.yml exclusions), ports 553xx). This original root owns fresh receipt dbdcda097b2727e5208d8b46b0d4af717d8cb2012bac18f441c5df6565101abf, finishHead 477f33de92a81f20da09bfc66a2fd2e47ef2cef6, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt dbdcda097b2727e5208d8b46b0d4af717d8cb2012bac18f441c5df6565101abf and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 0f4115c601a7282de521899462057eed045d17d4 (SPEC-363 Complete, not yet released; CRM main locally).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-12-19 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-spec363-draft-gate1-hosted-press.txt`, SHA-256 5976E0C1FB0B38484988015FA27704D34E79A57B8141359006D6F4267A0D265D: after the themes rework: the SPEC-363 Draft and Gate 1, then the hosted run, then press every control in all roles.
- 2026-12-19 about 11:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-set-aside-heavy-keep-simple.txt`, SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932: set aside what is resource-intensive; keep everything simple, time-efficient and free of anything that complicates the user experience.
- 2026-12-16 morning Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-16-glass-theme-approved-polish-button-test.txt`, SHA-256 C52A3D8A120F6DC672FD72722690DB2A18BE9EEBCEED3E0DD5E223557844E5D2: test every button.
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at 0f4115c601a7282de521899462057eed045d17d4 and no history names SPEC-364 (`git grep`, `git log -S`), so this correction takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec364/runtime/` and `data/records/batch6/fe4/spec364/DECISION-SPEC-364.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/branches.spec.ts` | `b37bc028f2426a52953a3598def108f75a6648dd` |
| `apps/web/e2e/dashboard-charts.spec.ts` | `03877fea3e3b4e684b8b8df7ce9d08656d11e323` |
| `apps/web/e2e/shell.spec.ts` | `984972c7b1dfdfc291fd36cb6a70cbda45851b06` |
| `apps/web/e2e/support.ts` | `6885d7160b05669dd7e83c0079af66bfe537f994` |
| `apps/web/src/app/[locale]/app/settings/page.tsx` | `0ac06d148f5d9a4b8a66270a61122661094f34fd` |
| `apps/web/src/components/app/command-menu.tsx` | `1c1e5d38a68185c7ebec0112892a77cb5e2542b4` |
| `apps/web/src/components/app/locale-switch.tsx` | `8dfc50e6fedcba9299565a1cfd35867c5a0c4996` |
| `apps/web/src/proxy.ts` | `0c8693fce26d4acfbd8003987b5de9ad2e1a4083` |
