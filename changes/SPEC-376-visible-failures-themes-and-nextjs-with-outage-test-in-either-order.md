# Change Request — SPEC-376
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Carry the 36 outputs of SPEC-375 (implementation cb81d2c901718a7d448beee6e14203ef6f2cf43b: visible failures, the four distinct theme layouts, the forms and texts beside them, and Next.js 16.5.3) to completion, 35 of them unchanged, and correct the one end-to-end test that stopped the SPEC-375 Finish. In `apps/web/e2e/safety-net.spec.ts` the last test opens pages of a second server whose database cannot be reached. That server sends each failed part of a page twice: a mark that the part failed, then the error page. When the answer pauses between the two, React retries the marked parts in the browser and reports each one to the window as error 419 with the reference of its server error. The test accepted only the order without a pause. It now accepts both, and requires that every such reference is in that server's log.

No application code, `supabase/` file, migration, grant, policy, package or workflow changes beyond the carried outputs, and nothing is hosted, deployed or keyed.

## Business Reason

The owner asked for themes that are clearly different from each other and for a release that is reliable enough to launch, and approved Next.js 16.5.3. The outputs passed every check of the SPEC-375 Finish except this one test, and a contract whose Finish failed cannot be rerun unchanged, so one successor carries them.

## Risks

- Size: one changed path, `apps/web/e2e/safety-net.spec.ts`, on top of the 35 carried outputs. All 36 are bound by their exact Git blobs in the acceptance criteria, and the applied step must reproduce the `apps/web` tree that was tested (411a5f4f0e127d74876db3fbca21096ef523e56e, inside the sandbox repository tree 7a75abdedfdbe33a8eab14a0c5f01e720844ab68). The Write Scope names all 36 because the release range starts at SPEC-374 and is judged against this one contract (SPEC-273); the 35 carried files are listed for that range and are not edited here: the implementation commit may change only the one test besides this contract and the native lifecycle files.
- A test changed after a failure can hide a defect. The cause was reproduced first: with a forced pause of 300 or 1500 ms, 24 of 24 loads of the outage server report error 419, and without a pause none of 12; the working server reports none on 36 loads. The corrected test accepts only error 419, only from the outage server's own address, only with a reference, and fails unless that reference is in the server's log. It was shown to fail for a reference missing from the log, an error without a reference, any other error, and error 419 on the working server (Workbench `data/records/batch6/fe4/spec375/red-419/fix/proof.txt`, SHA-256 AE4120CA74F301663C7824973A431DC304345FCF7F7338DB43C8B815951D0723). The shared console check that every test uses is unchanged.
- Not proven: that the pause in the failed Finish came from load on the computer. Only the order of the answer and its effect are proven.
- The content policy keeps inline scripts allowed, because a per-request nonce would switch partial prerendering off. It refuses foreign origins; it does not stop a script injected into the page itself. React's escaping stays the control for that.
- The policy names the logo storage origin from `SUPABASE_URL` at build time. A hosted build without that value refuses the logo.
- A change of cost only is private to finance, so the page cannot say it; the database refuses the approval, as before.
- The log line carries the route pattern, type, method and reference, never the address, headers or message.
- The four layouts are CSS on named parts. Not looked at by eye: drop-down fields, the folded menu, and menus and dialogs in each theme.
- Framework step: Next.js 16.5.3 generates a stand-in Arial face for each font unless `adjustFontFallback` is off, and Arial then drew the Arabic letters. The setting is now off for all five interface fonts, and the browser test that found it is unchanged.
- Coverage gap, disclosed: the repository end-to-end suite does not press the company admin's account-security buttons or complete the emailed recovery link. The two rigs that do ran on the SPEC-375 web tree, its production build and a separate local stack: 26 of 26 and 30 of 30 checks pass. They were not run again, because no application file differs between that tree and this one.

Recovery is a separately authorized revert of the application release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes `changes/SPEC-375-visible-failures-distinct-themes-and-nextjs-16-5-3.md` (Cancelled at 98e55d4d4daf29786d4e8ec34828038b7eb7438b) and carries its committed implementation cb81d2c901718a7d448beee6e14203ef6f2cf43b unchanged except the one test. Depends on SPEC-374 (the released functions `set_my_phone` and `update_company_details` and the price bound to each request, carried from SPEC-373), SPEC-372, SPEC-363 (themes and Help) and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-376-visible-failures-themes-and-nextjs-with-outage-test-in-either-order.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/adversarial.spec.ts`
- `apps/web/e2e/bookings.spec.ts`
- `apps/web/e2e/company.spec.ts`
- `apps/web/e2e/settings.spec.ts`
- `apps/web/e2e/stewards.spec.ts`
- `apps/web/e2e/themes.spec.ts`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/next.config.ts`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `apps/web/src/app/[locale]/app/admin/activity/page.tsx`
- `apps/web/src/app/[locale]/app/bookings/[id]/page.tsx`
- `apps/web/src/app/[locale]/app/error.tsx`
- `apps/web/src/app/[locale]/app/export/[list]/route.ts`
- `apps/web/src/app/[locale]/app/import/page.tsx`
- `apps/web/src/app/[locale]/app/settings/page.tsx`
- `apps/web/src/app/[locale]/app/tasks/page.tsx`
- `apps/web/src/app/[locale]/layout.tsx`
- `apps/web/src/app/actions/crm.ts`
- `apps/web/src/app/actions/settings.ts`
- `apps/web/src/app/globals.css`
- `apps/web/src/components/app/nav-links.tsx`
- `apps/web/src/components/app/page.tsx`
- `apps/web/src/components/crm/filter-links.tsx`
- `apps/web/src/components/crm/settings-forms.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/src/lib/activity.test.ts`
- `apps/web/src/lib/activity.ts`
- `apps/web/src/lib/crm-forms.test.ts`
- `apps/web/src/lib/crm-forms.ts`
- `apps/web/src/lib/crm.ts`
- `apps/web/src/lib/dal.ts`
- `apps/web/e2e/safety-net.spec.ts`
- `apps/web/src/app/[locale]/error.tsx`
- `apps/web/src/instrumentation.ts`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `.github/workflows/migration-ci.yml`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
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
- `changes/SPEC-374-price-approval-refusal-and-github-reader-reconnect.md`.
- `changes/SPEC-375-visible-failures-distinct-themes-and-nextjs-16-5-3.md`: its steps, and why it was Cancelled.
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

Pass 1 Design: One file with three literal edits bound by its exact Git blob, then one verification step. The other 35 outputs are already in the baseline 98e55d4d4daf29786d4e8ec34828038b7eb7438b through cb81d2c901718a7d448beee6e14203ef6f2cf43b; the acceptance criteria bind each of them by its exact blob, so any drift fails Complete. The test keeps its path: the outage server, the pages, the error page, the reference in the log, no sign-out.

Pass 2 Adversarial Review: Running the SPEC-375 Finish again was rejected: its cause lies in an approved output, so an unchanged rerun is not lawful and would pass only by luck. Allowing error 419 in the shared console check was rejected: it would hide a real failure on every page of the working server. Dropping the console check for this test was rejected: another fault on the outage server would go unseen. Accepting error 419 without its reference was rejected: a part that failed without a log line is what this contract exists to prevent. Slowing or retrying the test was rejected: it does not decide the order. Changing the application so that the marks are never sent was rejected: the framework writes them, and the user sees the designed error page in both orders. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-24. In the isolated clone carrying these exact 36 outputs (repository tree 7a75abdedfdbe33a8eab14a0c5f01e720844ab68), in the Web CI form: lint, type check, Vitest (410 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 332 of 332 with zero axe violations on a separate clean local stack (Workbench `data/records/batch6/fe4/spec375/corrected-tree/`). The SPEC-375 Finish at cb81d2c passed every check before the end-to-end suite, where 331 passed and 1 failed (`safety-net.spec.ts:56`, desktop), with no receipt (Workbench `data/records/batch6/fe4/spec375/runtime/finish-1-evidence/FINISH-1-CAUSE.md`, SHA-256 B20D8470032F14EA0EDE183E921D119DBD6380793374C8D6C527C9936A9BCD73). The hosted workflow has not run this tree.

Selected Version: SPEC-376; selected: the SPEC-375 outputs carried unchanged with one end-to-end test corrected to accept the failure marks before or after the error page, as a change of one path, with no application, database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Outage end-to-end test | Web CI and the native Finish | WRITE | Accepts both orders and checks every reference; 332 end-to-end tests pass on this tree. |
| Carried pages, layouts, messages, headers, log line and packages of SPEC-375 | Staff, phone and desktop users | UNAFFECTED | Each blob equals cb81d2c; no application file changes here. |
| Sign-in, session and account-security flows | Every user; the company admin's account controls | UNAFFECTED | No application file changes here. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 2 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path. The corrected end-to-end test is an existing case of a suite that Web CI and the native Finish already run.

## Implementation Steps

1. Check whether `apps/web/e2e/safety-net.spec.ts` contains `const failedParts: string[] = [];`; if so record Already Applied when its Git blob is 523c173a15f2bf0b14c32ceee5db0f305585c185, and otherwise stop and report. Otherwise make exactly these three edits (the outage test accepts the failure marks before or after the error page and checks the reference of each), each matched once, and change nothing else:

   a) immediately after the line

   ```text
     server.stderr.on("data", (part) => (log += part));
   ```

   insert

   ```text
     const logged = () => log.split("\n").filter((line) => line.includes('"event":"request_error"')).join("\n");
     // A slow answer can bring the server's "this part failed" marks before the error page. React then reports each part to the
     // window (error 419) with the reference of its server error. Only those, only from this server, and each must be in its log.
     const failedParts: string[] = [];
     await page.exposeFunction("failedPart", (reference: string) => void failedParts.push(reference));
     await page.addInitScript((outage) => {
       if (location.origin !== outage) return;
       addEventListener("error", (event) => {
         const error = event.error as { message: string; digest?: string } | null;
         if (!error?.digest || !error.message.startsWith("Minified React error #419")) return;
         event.preventDefault();
         (window as unknown as { failedPart: (reference: string) => void }).failedPart(error.digest);
       });
     }, origin);
   ```

   b) replace the lines

   ```text
         await expect
           .poll(() => log.split("\n").filter((line) => line.includes('"event":"request_error"')).join("\n"))
           .toContain(`"reference":"${reference}"`);
   ```

   with

   ```text
         await expect.poll(logged).toContain(`"reference":"${reference}"`);
   ```

   c) immediately after the line

   ```text
     await expect(page.getByRole("heading", { name: en.Error.title })).toHaveCount(0);
   ```

   insert

   ```text
     for (const reference of failedParts) expect(logged()).toContain(`"reference":"${reference}"`);
   ```

   The resulting file's Git blob is 523c173a15f2bf0b14c32ceee5db0f305585c185.

2. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, the ROOT package manifest and lockfile (not those of `apps/web/`), the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-376: Visible failures, distinct themes and Next.js 16.5.3, with an outage test that accepts either order.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the adversarial browser test. `check: blob apps/web/e2e/adversarial.spec.ts 1cd4b87abc47d47197f0ad8e5d8e1496d6c2c2d4`
- [x] Accepted content: the bookings browser test. `check: blob apps/web/e2e/bookings.spec.ts a5b424755cd8aac9474dac18c49f073afc261f31`
- [x] Accepted content: the company browser test. `check: blob apps/web/e2e/company.spec.ts a55ac6be596f18b15c9c194408c4ee711e576c2a`
- [x] Accepted content: the settings browser test. `check: blob apps/web/e2e/settings.spec.ts 06ede90e5a1e9a0efcdbf1ab0bdd3a4f982f701c`
- [x] Accepted content: the finance request browser test. `check: blob apps/web/e2e/stewards.spec.ts f05689c3cc98e89a3afa4d0851bfc6a8bea67b92`
- [x] Accepted content: the themes browser test. `check: blob apps/web/e2e/themes.spec.ts ba90c052b7b059a55e7f8bad0455eb58872757b2`
- [x] Accepted content: the Arabic texts. `check: blob apps/web/messages/ar.json 54b442a5e5bb5429400fb5511dec8e2e482e2f69`
- [x] Accepted content: the English texts. `check: blob apps/web/messages/en.json ecf27418b31514d265c90280cbbea508880a3641`
- [x] Accepted content: the response headers. `check: blob apps/web/next.config.ts f336cf2dcb174db7673db3028698d4904359a0c6`
- [x] Accepted content: the locked package versions. `check: blob apps/web/package-lock.json be06d9b14aa34bc46b4c98455b7cb7665fad63e5`
- [x] Accepted content: the package versions. `check: blob apps/web/package.json 0095ba5378b9b359edf4dc5cbb48da672520d9c7`
- [x] Accepted content: the activity log screen. `check: blob apps/web/src/app/[locale]/app/admin/activity/page.tsx 8e8b2ec689b7a07eaebf59fb54cfb876a4288dcd`
- [x] Accepted content: the booking screen. `check: blob apps/web/src/app/[locale]/app/bookings/[id]/page.tsx 6ca597207df89fcc9282f065f9c3e5e24fc4b9f8`
- [x] Accepted content: the error page inside the application. `check: blob apps/web/src/app/[locale]/app/error.tsx b4f95bfd1c5ad169adce4222fdea47459a0efb4f`
- [x] Accepted content: the list exports. `check: blob apps/web/src/app/[locale]/app/export/[list]/route.ts ee642966e16571171e39d4a34ddfefdda6e9ad3d`
- [x] Accepted content: the import screen. `check: blob apps/web/src/app/[locale]/app/import/page.tsx 14bf2eebecceacdcd1885fcbfb50e1b40f5b312c`
- [x] Accepted content: the settings screen. `check: blob apps/web/src/app/[locale]/app/settings/page.tsx 4626baa9afcf254164cf902d8bd9c7f7a683df4d`
- [x] Accepted content: the tasks screen. `check: blob apps/web/src/app/[locale]/app/tasks/page.tsx cc22c1147120a5985f8208719ea18d94a551e9ea`
- [x] Accepted content: the font setup. `check: blob apps/web/src/app/[locale]/layout.tsx d7a2db23ea641723f1408e2d9c8470f0df60777f`
- [x] Accepted content: the record actions. `check: blob apps/web/src/app/actions/crm.ts 5732d3f0730d0925dcb2cd36f25f5677ae3e7f4c`
- [x] Accepted content: the settings actions. `check: blob apps/web/src/app/actions/settings.ts bba843c7821391367c177a858350853e4da7550f`
- [x] Accepted content: the theme layouts. `check: blob apps/web/src/app/globals.css 39f02c34511112830058ed6f70e56f3502e1d871`
- [x] Accepted content: the menu and phone bar. `check: blob apps/web/src/components/app/nav-links.tsx 1b0db280dea83697f8a0a4055d5635c0c5c7cc58`
- [x] Accepted content: the page frame. `check: blob apps/web/src/components/app/page.tsx 673cd90c894487f91503997bca1a56d913306111`
- [x] Accepted content: the filter links. `check: blob apps/web/src/components/crm/filter-links.tsx af34446c1f1eba62adc8b37a663d4595b0cfe51f`
- [x] Accepted content: the settings forms. `check: blob apps/web/src/components/crm/settings-forms.tsx d8c2cc2df6a6f893e2164ddc7796b00b23d23786`
- [x] Accepted content: the record forms. `check: blob apps/web/src/components/crm/write-forms.tsx 6fee197912fddc17cdba0486cc227c982fc8347b`
- [x] Accepted content: the unit test of the activity details. `check: blob apps/web/src/lib/activity.test.ts 68efd0d4d929c8e25215e0896fc1c1a84fbdbbb8`
- [x] Accepted content: the activity details. `check: blob apps/web/src/lib/activity.ts 6c442453a3ecdf2613b39574926e42359d1a878f`
- [x] Accepted content: the unit test of the form checks. `check: blob apps/web/src/lib/crm-forms.test.ts d481abb4035532d8422b466ce2f3af0555c973db`
- [x] Accepted content: the form checks. `check: blob apps/web/src/lib/crm-forms.ts 86afe6dbe935ce375c282b0a9a2084d3c1899df7`
- [x] Accepted content: the record reads. `check: blob apps/web/src/lib/crm.ts e6b36020b7d14a1216179442408649955bb0a2c1`
- [x] Accepted content: the session check. `check: blob apps/web/src/lib/dal.ts 32bdbcbd2daa1cfab61b6bfc5f227bd1ffc39bb1`
- [x] Accepted content: the headers and outage browser test. `check: blob apps/web/e2e/safety-net.spec.ts 523c173a15f2bf0b14c32ceee5db0f305585c185`
- [x] Accepted content: the error page outside the application. `check: blob apps/web/src/app/[locale]/error.tsx 7f3d0644691e398db13fdda112ce83e63c9228a5`
- [x] Accepted content: the server error log line. `check: blob apps/web/src/instrumentation.ts 58556034b4e829c5f0a0000082c2281f18261d50`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The root package manifest is unchanged. `check: same package.json @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The root lockfile is unchanged. `check: same package-lock.json @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @98e55d4d4daf29786d4e8ec34828038b7eb7438b`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 332 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-25 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 98e55d4d4daf29786d4e8ec34828038b7eb7438b and every source anchor matched there; Draft allocated as b04985d and approved as 608a7b2 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/safety-net.spec.ts` edited exactly as the step states; blob 523c173a15f2bf0b14c32ceee5db0f305585c185 (16 insertions, 3 deletions).
- Step 3 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-25 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-376 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), with the owner words of 2026-12-23 (decision clarification, SHA-256 C40ADA0C32B3948BF713892271E2DD99FAA4CB05F056497933BC502DB07B59CB) and of 2026-12-24 (distinct themes, SHA-256 25269F9A32E523F8F4D0322B83311BD82656E4DFB0DC6D5FF8ECE6933256C7FA; Next.js 16.5.3, SHA-256 D8192A5972931217185E06646C2200ECB59A5ED9ED80AFED425EA80BFDA5C6C6). Exact Draft SHA-256 44BA85A4F3F7AC2CBD0EA55657487C8E582599EB08F866F586B4E6EBBC5019A2, Git blob c19ed4a3e11141fc603eeda76aa79579426e7a4a, baseline 98e55d4d4daf29786d4e8ec34828038b7eb7438b. No migration, no Primary write, no Gate 2; the release has its own record. Decided 2026-12-25 01:52 Cairo by Claude main claude-opus-5-6; never typed by the owner. Workbench record GATE1-SPEC-376-DELEGATED.md, SHA-256 5F5E056054D3B96F9B81A67E3B4D03D6F6D39EA68D6591C26AB867321545E17E. Immediately before allocation the hash, the Draft blob c19ed4a3e11141fc603eeda76aa79579426e7a4a, all 1 source anchors, the baseline HEAD 98e55d4d4daf29786d4e8ec34828038b7eb7438b against refreshed origin/main b42a19148cb62aaa767370199a75e81210307d6b and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as b04985d. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 44BA85A4F3F7AC2CBD0EA55657487C8E582599EB08F866F586B4E6EBBC5019A2, allocated blob c19ed4a3e11141fc603eeda76aa79579426e7a4a, the one changed test and the 35 files carried from SPEC-375 (each of the 36 Git blobs equal to the Draft's), the 12 unchanged files and the declared scope verified; the guards and the apps/web npm commands (clean install, lint, typecheck, unit tests, knip, build and the Playwright e2e suite) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_376f (database id 7723024775680466977) from a clean clone at a1cefe4289388538477535964f4818eacf319c3e, CLI 3.0.0, 6 containers plus the supabase_db_ORVION pass-through, ports 553xx, 304 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt a25b22840051fb9c7ca02bd7f570bdce1e75acf5b6dfe291960343b5bf366747, finishHead a1cefe4289388538477535964f4818eacf319c3e, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt a25b22840051fb9c7ca02bd7f570bdce1e75acf5b6dfe291960343b5bf366747 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 98e55d4d4daf29786d4e8ec34828038b7eb7438b (the SPEC-375 Cancel, which keeps its implementation cb81d2c; origin/main is b42a19148cb62aaa767370199a75e81210307d6b, SPEC-374 Complete and released).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. No Gate 2 is needed: nothing is written to Primary. This contract grants nothing beyond the following owner's words:

- 2026-12-24 about 20:17 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-24-nextjs-v1-scope-and-blockers.txt`, SHA-256 D8192A5972931217185E06646C2200ECB59A5ED9ED80AFED425EA80BFDA5C6C6: download Next.js 16.5.3 and continue
- 2026-12-24 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-24-features-themes-saas-erp.txt`, SHA-256 25269F9A32E523F8F4D0322B83311BD82656E4DFB0DC6D5FF8ECE6933256C7FA: the four themes need the distinct styles of the popular platforms
- 2026-12-23 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-23-account-emails-and-workflow-features.txt`, SHA-256 4B4775E6F0199856E69493224D6CDF689A45FFDE50AEF459153E6DDE905E85AA: features that serve the booking and employee workflow and the customer
- 2026-12-22 about 01:11 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ocr-estimate-and-theme-refinement.txt`, SHA-256 50B46F95B3A286F94A85D4F2E3A51033535DA69FFCA207FF01A110B4E66F256E: the themes and their components may always be refined
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at 98e55d4d4daf29786d4e8ec34828038b7eb7438b and no history names SPEC-376 (`git grep`, `git log -S`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec376/runtime/`, `data/records/batch6/fe4/spec375/DELEGATED-CANCEL.md` and `data/records/batch6/fe4/spec375/red-419/`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/safety-net.spec.ts` | `a583534c1867538e0b0af0a5c80ff1c4d15801b9` |
