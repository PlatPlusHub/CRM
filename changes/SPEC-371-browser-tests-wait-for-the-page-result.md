# Change Request — SPEC-371
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Release, together with SPEC-369, one tests-only correction of 3 paths under `apps/web/e2e/` (3 changed, 0 new, none deleted). It makes:

- the notifications test wait until nothing is left to mark as read, which is the page's own result, before the accessibility scan;
- the new-customer test wait for the form it opened before the accessibility scan;
- the foreign-origin test wait until the page has reported the stopped request before it leaves that page.

No `supabase/` file, migration, grant, policy, package or workflow changes, and nothing is hosted, deployed or keyed.

## Business Reason

Hosted Web CI run 51015143520 of the SPEC-369 candidate passed 289 of 290 end-to-end tests. The one failure was the accessibility rule `document-title` in `e2e/notifications.spec.ts`, so nothing was promoted. The cause is proven locally: the test polled only the database and then scanned, while the page's own result was still arriving, and Next.js leaves the document without a title until that result's metadata row arrives (vercel/next.js#103000). With that row held back, the old test fails 5 of 5 and the corrected test passes 5 of 5 on one build.

The full local check of that correction then failed once, also 289 of 290, in `e2e/adversarial.spec.ts`: the test left the page before the page had reported the stopped request that the test declares. At normal speed the old test fails 4 of 6 and the corrected test passes 6 of 6; on a processor slowed six times the old test fails 10 of 10 and the corrected test passes 10 of 10. The evidence is Workbench `data/records/batch6/fe4/spec369/release/webci-attempt1-failed.log`, `data/records/batch6/fe4/spec371/repro/` (runs 14 and 15) and `data/records/batch6/fe4/spec371/runtime/checks-1-failed/`.

## Risks

- Size: 3 paths. Each changed file is bound by its exact Git blob, and the applied steps must reproduce the tree that was tested (2397a7435d8eee507ec6ab216b5696e1bc7f64e9).
- No check is weakened: the title check in `apps/web/e2e/support.ts` and the page-error check in `apps/web/e2e/fixtures.ts` keep their baseline text, and no time limit, retry or accessibility rule changes.
- Inferred, disclosed: the hosted run kept no trace, so that it met this exact timing is inferred from the local reproduction. Owner: the Workbench agent. Trigger: the hosted preflight of this release. Containment: main moves only after hosted success on the exact head.
- Upstream defect, disclosed: on a slow connection the browser tab title can be blank for a moment after an action. Owner: the Workbench agent. Trigger: the framework update that must come before the hosted launch. Containment: nothing is hosted.

Recovery is a separately authorized revert of the release; no data or schema needs to move back. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-369 (Complete at 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340, released together with this change), SPEC-355 and SPEC-343 (Web CI). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-371-browser-tests-wait-for-the-page-result.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/adversarial.spec.ts`
- `apps/web/e2e/customers.spec.ts`
- `apps/web/e2e/notifications.spec.ts`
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
- `changes/SPEC-369-feature-switches-company-lists-activity-log-and-low-price-approval.md` and `changes/SPEC-355-axe-scans-the-settled-page.md`.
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

Pass 1 Design: 3 literal file steps, each bound by its exact Git blob, then one verification step. The payload was built in an isolated clone at 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340. Each test now waits for the fact it already depends on: the page's own result, the form it opened, or the page error it declares.

Pass 2 Adversarial Review: Retrying the failed hosted run was rejected: the evidence had not changed, and a failed release stops with no automatic retry. Weakening, delaying or switching off the title rule and the page-error rule was rejected, because both rules are right. A fixed pause was rejected, because it hides the cause. A product workaround for the framework's defect was rejected here, because no released fix exists and the product text is not at fault. Every other accessibility scan and every other click followed by a page change was searched for the same pattern; only these three tests have it. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-22. In the isolated clone at 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340 carrying this exact payload (tree 2397a7435d8eee507ec6ab216b5696e1bc7f64e9), on the local stack in the Web CI form: lint, type check, Vitest (320 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 290 of 290 with zero axe violations (Workbench `data/records/batch6/fe4/spec371/runtime/proto370-checks.log`). The hosted workflow has not run this tree.

Selected Version: SPEC-371; selected: three browser tests wait for the page's own result, as one tests-only change of 3 paths, with no application, database, grant, policy, key, package, workflow, hosting or deployment change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The three browser tests | Web CI and the native Finish | WRITE | Every assertion is kept; each test waits for the page's own result, and 290 tests pass on this tree. |
| Product pages | CRM users | UNAFFECTED | No file under `apps/web/src/` changes. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 4 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: NOT APPLICABLE

No trigger, policy, function, grant, workflow or guard is added, altered or removed, and no path of this change is a permanent-control path.

## Implementation Steps

1. Check whether `apps/web/e2e/adversarial.spec.ts` contains `const reported = page.waitForEvent("pageerror");`; if so record Already Applied when its Git blob is 048a15026190a1f3287266ac95733b2540f4437c, and otherwise stop and report. Otherwise make exactly these 2 edits (the adversarial tests, which wait until the page reports the stopped request before leaving it), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       return route.abort();
     });
   ```
   insert
   ```text
     const reported = page.waitForEvent("pageerror");
   ```

   b) immediately after the line
   ```text
     expect(replay.status()).toBeGreaterThanOrEqual(400);
   ```
   insert
   ```text
     // The page reports the stopped request in its own time; leaving first would lose the error this test declares.
     await reported;
   ```

   The resulting file's Git blob is 048a15026190a1f3287266ac95733b2540f4437c.

2. Check whether `apps/web/e2e/customers.spec.ts` contains `await expect(page.locator("#fullName")).toBeVisible();`; if so record Already Applied when its Git blob is 3a20453b4f9bd6e84cf2bd36698fffcbfbde7f04, and otherwise stop and report. Otherwise make exactly this one edit (the customer tests, which wait for the new customer form before the scan), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     await expect(page).toHaveURL(/\/en\/app\/customers\/new$/);
   ```
   insert
   ```text
     await expect(page.locator("#fullName")).toBeVisible();
   ```

   The resulting file's Git blob is 3a20453b4f9bd6e84cf2bd36698fffcbfbde7f04.

3. Check whether `apps/web/e2e/notifications.spec.ts` contains `// The database answers before the page does. Next 16 drops the title when the action's result commits and puts it back`; if so record Already Applied when its Git blob is 6e9e443d67bbb4138aba84b16b78094ec1671011, and otherwise stop and report. Otherwise make exactly this one edit (the notifications tests, which wait for the page's own result before the accessibility scan), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
     await expect.poll(() => isRead(older)).toBe("t");
     await expect(page).toHaveURL(/\/en\/app\/notifications$/);
   ```
   insert
   ```text
     // The database answers before the page does. Next 16 drops the title when the action's result commits and puts it back
     // when its metadata row arrives (vercel/next.js#103000), so the scan waits for the result itself: nothing left to mark.
     await expect(page.getByRole("button", { name: N.markAllRead })).toHaveCount(0);
   ```

   The resulting file's Git blob is 6e9e443d67bbb4138aba84b16b78094ec1671011.

4. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that every `supabase/` file, every package manifest and lockfile, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-371: Browser tests wait for the page result.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the adversarial tests, which wait until the page reports the stopped request before leaving it. `check: blob apps/web/e2e/adversarial.spec.ts 048a15026190a1f3287266ac95733b2540f4437c`
- [x] Accepted content: the customer tests, which wait for the new customer form before the scan. `check: blob apps/web/e2e/customers.spec.ts 3a20453b4f9bd6e84cf2bd36698fffcbfbde7f04`
- [x] Accepted content: the notifications tests, which wait for the page's own result before the accessibility scan. `check: blob apps/web/e2e/notifications.spec.ts 6e9e443d67bbb4138aba84b16b78094ec1671011`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The root package manifest is unchanged. `check: same package.json @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The root lockfile is unchanged. `check: same package-lock.json @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 290 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-22 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340 and every source anchor matched there; Draft allocated as 11297a5 and approved as 4460f94 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/adversarial.spec.ts` edited exactly as the step states; blob 048a15026190a1f3287266ac95733b2540f4437c (3 insertions, 0 deletions).
- Step 3 Applied: `apps/web/e2e/customers.spec.ts` edited exactly as the step states; blob 3a20453b4f9bd6e84cf2bd36698fffcbfbde7f04 (1 insertions, 0 deletions).
- Step 4 Applied: `apps/web/e2e/notifications.spec.ts` edited exactly as the step states; blob 6e9e443d67bbb4138aba84b16b78094ec1671011 (3 insertions, 0 deletions).
- Step 5 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-22 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-371 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), carrying out the owner words ok-continue of 2026-12-22 (SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377) after hosted Web CI run 51015143520 stopped the SPEC-369 release at 289 of 290 with nothing promoted; the simplicity rule (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932), do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Record GATE1-SPEC-371-DELEGATED.md SHA-256 014C49DBEDE9802D8A9D959FB98D8C4133A48ACF736B077092058325DEF1F7F5; design decisions DECISION-SPEC-371.md SHA-256 0253D873FFA97BB473040845BFBCC0CCC466A6A6950D9BB7E1CD567E644F3F1B. Exact Draft SHA-256 B2E25D279BD0379BA80FB5524DC30702C1F95E4B7779DE74C3F113E2E9ACBC77, Git blob d2a434de2c2197d7b92f2235c0ea3c985726f0ec, CRM baseline 6b6f761 (SPEC-369 Complete, pending candidate with its bound record; origin main 3243c05). Three browser tests wait for the page's own result: 3 modified files under apps/web/e2e, no product file, package, migration, grant, policy, key, hosting or deployment change. On target tree 2397a743, all local: 320 unit and 290 end-to-end tests (proto370-checks.log SHA-256 296625CDAF2D0AA4EEB966DAD2A2BE9165B04B7AD203B1C7D761C605ADE76FAB), consistency CLEAN (SHA-256 585E9CD7AB95457CE2FEC9BB51822D8F5F846449814C257FED38F75C3986101E); native isolated Approve 3c0ca1f, implement ebb9e2d, criterion checks 17 with 0 failed (sandbox-criteria.log SHA-256 2B4F498BA0177399970A3A1ED980DDFA0E6FDBE06F0A60B323F35CCC517E26A4), range gate exit 0 (range-gate.log SHA-256 AC439F88C2A37D571612FA6454C678DD3F53CD013C87DD980508BB9B66C8DEAF). Recorded as DELEGATED, never as typed by the owner. Gate 1 only; no Gate 2 in this contract. Immediately before allocation the hash, the Draft blob d2a434de2c2197d7b92f2235c0ea3c985726f0ec, all 3 source anchors, the baseline HEAD 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340 against refreshed origin/main 3243c054aed9081a4a52bab147999e0944e9cd66 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 11297a5. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft B2E25D279BD0379BA80FB5524DC30702C1F95E4B7779DE74C3F113E2E9ACBC77, allocated blob d2a434de2c2197d7b92f2235c0ea3c985726f0ec, the 3 literal outputs (each Git blob equal to the Draft's), the 14 unchanged files and the declared scope verified; the five guards and the apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 6 containers (web-ci.yml exclusions), ports 553xx). This original root owns fresh receipt 8e71213c61814929b91f7ffaed5cd9de5281a7c0c15af21fd07f50c53c456032, finishHead f4c3bc0cb2d96a7bc08ae35b28f2dd0fbb14e123, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 8e71213c61814929b91f7ffaed5cd9de5281a7c0c15af21fd07f50c53c456032 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340 (SPEC-369 Complete, not yet released; CRM main locally).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-12-22 about 01:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ok-continue.txt`, SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377: continue.
- 2026-12-19 about 11:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-set-aside-heavy-keep-simple.txt`, SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932: set aside what is resource-intensive; keep everything simple, time-efficient and free of anything that complicates the user experience.
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: SPEC-370 is named in SPEC-369's tracked contract and so is reserved; no tracked text at 6b6f7613fa2ecfdc2fe0d4e0983c58f25a5a0340 and no history names SPEC-371 (`git grep`, `git log -S`), so it is the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec371/runtime/` and `data/records/batch6/fe4/spec371/DECISION-SPEC-371.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/adversarial.spec.ts` | `fcfe06606fdadfd669f8d003364bee779067dfcd` |
| `apps/web/e2e/customers.spec.ts` | `eed9481092c902a947bfcc60cca00c84aa4e4327` |
| `apps/web/e2e/notifications.spec.ts` | `f679675254ac6f9cfe39b99bbdb4a6e2e4d8bb31` |
