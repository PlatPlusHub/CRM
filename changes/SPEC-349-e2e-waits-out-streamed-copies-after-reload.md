# Change Request — SPEC-349

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Make the end-to-end suite act only on the page a user sees after a reload, so SPEC-347 can be released. SPEC-347 is Complete and bound at 66a9ce818476eb10ac56d338cbb6b9182727cef1 but not released: its hosted preflight Web CI run 46621652187 failed `[mobile-390] e2e/marketing.spec.ts:28:1` with a Playwright strict-mode violation (the locator resolved to 2 elements; 1 failed, 119 passed), while the same suite passed 120 of 120 locally. `apps/web/e2e/fixtures.ts` already waits out hidden streamed segments after every `goto`; it now does the same after every `reload`. The two `details` helpers that are read for their `open` attribute, marketing's `openCampaignForm` and routing's `openDistribute`, now match the visible element only, as the other suites already do. Test files only: no product code, database object, workflow or dependency changes, and nothing is hosted, deployed or keyed. Releasing this contract carries SPEC-347 to main.

## Business Reason

The owner asked to test the CRM as soon as possible, and SPEC-347 cannot reach main while its hosted preflight fails. An unchanged CI rerun is barred and a test is never bent (DEC-25; DEC-33 rules 8 and 9), so the failure is fixed at its source (rule 12) by the smallest change: two test files and the shared fixture, reusing the repository's own `streamed()` wait and its visible-element precedent in `customers.spec.ts`, `leads.spec.ts`, `routing.spec.ts` and `settings.spec.ts` (DEC-33 rules 2 and 3).

## Risks

The hosted cause is a HYPOTHESIS: the hosted job log returned HTTP 403, so the exact failing locator is not proven. The mechanism is proven locally: a page with a hidden streamed copy makes the old locator match 2 elements and fail strict mode, the visible filter matches 1, and the patched reload leaves no hidden segment. If the hosted preflight fails again, the release stops again under DEC-25. The three database defects found in the FE-4 sandbox stay open until the database contract that carries SPEC-347's three database obligations, contained meanwhile by the local stack and fixture accounts. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-347 (Complete and bound at 66a9ce818476eb10ac56d338cbb6b9182727cef1, not yet released), SPEC-343 and `.github/workflows/web-ci.yml`. Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-349-e2e-waits-out-streamed-copies-after-reload.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/fixtures.ts`
- `apps/web/e2e/marketing.spec.ts`
- `apps/web/e2e/routing.spec.ts`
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
- `.github/workflows/web-ci.yml`
- `.github/workflows/migration-ci.yml`
- `supabase/config.toml`
- `package.json`
- `package-lock.json`

All product code under `apps/web/src`, the web manifest and lockfile, every `supabase/` file, migrations, grants and policies (the three database obligations are the database contract's), any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, real customer data, Phase 8 conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-347-the-fe4-workspace-is-built.md`.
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

Pass 1 Design: Three literal steps, each file bound by its exact Git blob: the shared fixture patches `reload` once on the Page prototype as it already patches `goto`, so every reload waits through `streamed()` until no hidden segment `body > div[hidden][id^="S:"]` is left, including pages a test opens in another user's context; marketing's `openCampaignForm` and routing's `openDistribute` filter their `details` locator to visible elements before reading its `open` attribute. The reloads covered are `leads.spec.ts:54`, `marketing.spec.ts:58` and `:111` and `settings.spec.ts:92`. The design was built and proven in an isolated sandbox clone at 66a9ce818476eb10ac56d338cbb6b9182727cef1 before this Draft.

Pass 2 Adversarial Review: An unchanged rerun of the hosted job was rejected (DEC-33 rule 8: a timing flake is not a named transient refusal that wrote nothing). A Playwright `retries` setting, a skip, a longer timeout or a weaker assertion were rejected as bending the test (rule 9). Patching each reload call site was rejected for the one fixture patch, which also covers any later reload. The visible filter alone was not taken as the fix, since every other locator could still meet a hidden copy after a reload; the two helpers also take the visible filter, as the suites already do after a goto, because the hosted locator is not proven and both layers are cheap. The product's streaming is unchanged: users see only the shown copy, and the hidden segment is React's own transient markup. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-01. In the isolated clone `proto348` at 66a9ce818476eb10ac56d338cbb6b9182727cef1 carrying the three-file payload, on the local stack without a reset: lint, typecheck, Vitest (77 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 120 of 120 (Workbench `data/records/batch6/fe4/spec349/runtime/proto348-checks.log`). A causal proof on a page holding a hidden `S:0` copy shows the old locator resolving to 2 elements and failing strict mode, the visible filter resolving to 1, and the patched reload leaving 0 hidden segments (3 passed, `runtime/causal-proof/proof-run.log`). The hosted workflow has not run this tree.

Selected Version: SPEC-349; selected: make the end-to-end fixture wait out hidden streamed segments after every reload as it already does after every goto, and narrow the two details helpers read for their open attribute (marketing openCampaignForm, routing openDistribute) to the visible element, test files only, with no product code, database object, workflow or dependency change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The end-to-end fixture's `reload` wait | Every Playwright suite and `.github/workflows/web-ci.yml` | WRITE | Every reload now waits as every goto already did; 120 of 120 pass locally; the workflow keeps its baseline blob. |
| The marketing and routing `details` helpers | Their own suites | WRITE | Visible element only, the existing precedent; same assertions. |
| Product code under `apps/web/src`, the web manifest and lockfile | Users, the build and Web CI | UNAFFECTED | Not in Write Scope; the build exits 0. |
| RLS, grants, views and functions | The database | UNAFFECTED | No `supabase/` file changes; the API contract keeps its baseline blob. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, tests | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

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

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `.github/workflows/web-ci.yml` (SPEC-342, SPEC-343), which runs the real-stack Playwright and axe suites, and the end-to-end fixture's `streamed()` wait (SPEC-347).

Added Property: The wait now holds after every reload as after every goto, and the two `details` helpers act on the shown copy only, so a hidden streamed copy can no longer make a locator match twice right after a reload.

Causal Negative: On a page holding a hidden streamed copy, an unpatched reload with the old locator resolves to 2 elements and fails strict mode, as the hosted preflight did.

Positive Test Design: On the new tree, the Playwright suite passes 120 of 120; in the causal proof, the visible filter resolves to 1 element and the patched reload leaves 0 hidden segments.

Negative Test Design: The causal proof's negative case runs the old locator after an unpatched reload and fails with the strict-mode violation (Workbench `data/records/batch6/fe4/spec349/runtime/causal-proof/`).

Non-Empty Population Obligation: The suite runs both Playwright projects and both locales across the reloads in `leads.spec.ts`, `marketing.spec.ts` and `settings.spec.ts` (120 tests).

Mutation Obligation: The negative case must fail as stated, and the positive cases must pass.

Post-Implementation Proof Obligation: The native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures, and the hosted Web CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `apps/web/e2e/fixtures.ts` contains `* reload waits until no hidden segment is left (a reload streams the page again: SPEC-347's hosted`; if so record Already Applied when its Git blob is 34b9482d59b59bf980aec3c6149c04c018555726, and otherwise stop and report. Otherwise make exactly these 4 edits (the end-to-end fixture that waits out hidden streamed segments after every goto and reload), each matched once, and change nothing else:

   a) replace the lines
   ```text
    * (seen on /leads/new: #placement resolved to 2 elements). A test acts on the page a user sees, so every goto waits until
    * no hidden segment is left. Client navigations stream through React itself and never leave one.
   ```
   with
   ```text
    * (seen on /leads/new: #placement resolved to 2 elements). A test acts on the page a user sees, so every goto and every
    * reload waits until no hidden segment is left (a reload streams the page again: SPEC-347's hosted preflight saw
    * marketing's campaign form match twice right after one). Client navigations stream through React itself and never
    * leave one.
   ```

   b) replace the lines
   ```text
   /** Patches goto once on the Page class, so pages a test opens itself (another user's context) wait as well. */
   function settleAfterGoto(page: Page) {
     const proto = Object.getPrototypeOf(page) as { goto: Page["goto"] };
   ```
   with
   ```text
   /** Patches goto and reload once on the Page class, so pages a test opens itself (another user's context) wait as well. */
   function settleAfterLoad(page: Page) {
     const proto = Object.getPrototypeOf(page) as { goto: Page["goto"]; reload: Page["reload"] };
   ```

   c) immediately after the line
   ```text
     };
   ```
   insert
   ```text
     const reload = proto.reload;
     proto.reload = async function (this: Page, ...args: Parameters<Page["reload"]>) {
       const response = await reload.apply(this, args);
       await streamed(this);
       return response;
     };
   ```

   d) replace the line
   ```text
       settleAfterGoto(page);
   ```
   with
   ```text
       settleAfterLoad(page);
   ```

   The resulting file's Git blob is 34b9482d59b59bf980aec3c6149c04c018555726.

2. Check whether `apps/web/e2e/marketing.spec.ts` contains `const details = page.locator("details").filter({ visible: true }).filter({ has: page.locator(`; if so record Already Applied when its Git blob is 269b8186bb4faae9c5e6af64f893440f117490c3, and otherwise stop and report. Otherwise make exactly this one edit (the marketing suite whose campaign form helper acts on the shown copy only), each matched once, and change nothing else:

   a) replace the lines
   ```text
     // A closed <details> hides its form from the accessibility tree, so find it by its label attribute.
     const details = page.locator("details").filter({ has: page.locator(`form[aria-label="${M.new}"]`) });
   ```
   with
   ```text
     // A closed <details> hides its form from the accessibility tree, so find it by its label attribute; only the shown
     // copy, never a hidden streamed one.
     const details = page.locator("details").filter({ visible: true }).filter({ has: page.locator(`form[aria-label="${M.new}"]`) });
   ```

   The resulting file's Git blob is 269b8186bb4faae9c5e6af64f893440f117490c3.

3. Check whether `apps/web/e2e/routing.spec.ts` contains `const details = page.locator("details").filter({ visible: true }).filter({ has: page.locator('input[name="leadId"]') });`; if so record Already Applied when its Git blob is a1ee02aaa859a05a7d203aa4e8ec070c0bb6b4f8, and otherwise stop and report. Otherwise make exactly this one edit (the routing suite whose distribution helper acts on the shown copy only), each matched once, and change nothing else:

   a) replace the lines
   ```text
     // A closed <details> hides its form from the accessibility tree, so find it by its checkboxes.
     const details = page.locator("details").filter({ has: page.locator('input[name="leadId"]') });
   ```
   with
   ```text
     // A closed <details> hides its form from the accessibility tree, so find it by its checkboxes; only the shown copy,
     // never a hidden streamed one.
     const details = page.locator("details").filter({ visible: true }).filter({ has: page.locator('input[name="leadId"]') });
   ```

   The resulting file's Git blob is a1ee02aaa859a05a7d203aa4e8ec070c0bb6b4f8.

4. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that product code, every `supabase/` file, the root and web manifests and lockfiles, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-349: End-to-end tests wait out streamed copies after a reload.**` via the normal lifecycle.

## Acceptance Criteria

- [x] The end-to-end fixture waits out streamed copies after every goto and reload. `check: blob apps/web/e2e/fixtures.ts 34b9482d59b59bf980aec3c6149c04c018555726`
- [x] The marketing suite acts on the shown campaign form only. `check: blob apps/web/e2e/marketing.spec.ts 269b8186bb4faae9c5e6af64f893440f117490c3`
- [x] The routing suite acts on the shown distribution form only. `check: blob apps/web/e2e/routing.spec.ts a1ee02aaa859a05a7d203aa4e8ec070c0bb6b4f8`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The root package manifest is unchanged. `check: same package.json @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The root lockfile is unchanged. `check: same package-lock.json @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @66a9ce818476eb10ac56d338cbb6b9182727cef1`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 120 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-01 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 66a9ce818476eb10ac56d338cbb6b9182727cef1 and every source anchor matched there; Draft allocated as 914edc7 and approved as 3ab2b3a with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/fixtures.ts` edited exactly as the step states; blob 34b9482d59b59bf980aec3c6149c04c018555726 (14 insertions, 6 deletions).
- Step 3 Applied: `apps/web/e2e/marketing.spec.ts` edited exactly as the step states; blob 269b8186bb4faae9c5e6af64f893440f117490c3 (3 insertions, 2 deletions).
- Step 4 Applied: `apps/web/e2e/routing.spec.ts` edited exactly as the step states; blob a1ee02aaa859a05a7d203aa4e8ec070c0bb6b4f8 (3 insertions, 2 deletions).
- Step 5 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-01 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-349 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner order of 2026-11-30 to continue the whole frontend roadmap so the owner can test the CRM (owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the frontend delegation to a complete local prototype (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 DCD43E6531F21C4C4281F8CBADA817DD0AFAD3994987C8F74A24ADE944CCB5E4, Git blob 844b43ee7611adaaa34a8ebe477b455b607dce90, CRM baseline 66a9ce8 (SPEC-347 Complete and bound, not released). Repairs the SPEC-347 hosted preflight end-to-end failure with three test files only: the shared fixture waits out hidden streamed segments after every reload as after every goto, and the marketing and routing details helpers match the visible element only; no product code, database object, workflow or dependency, nothing hosted. Native isolated Approve 4a42a2a and implement 80b2cac passed (3 committed blobs verified), the product criterion checks on the sandbox tree passed 15 of 15, every Additional Verification line passed on that tree (unit 77 of 77, e2e 120 of 120, guard suites all 0 failed), and the native repository consistency on the sandbox final tree is CLEAN (sandbox-final-consistency.log SHA-256 ACB60F7E6C72D0769B88D32F4304D005EC031AB86C8437F7A328BEDA4C7234C9). Gate 1 only. Immediately before allocation the hash, the Draft blob 844b43ee7611adaaa34a8ebe477b455b607dce90, all 3 source anchors, the baseline HEAD 66a9ce818476eb10ac56d338cbb6b9182727cef1 against refreshed origin/main cd377bbc4caddd3cd13c76644f164c47359f9d86 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 914edc7. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft DCD43E6531F21C4C4281F8CBADA817DD0AFAD3994987C8F74A24ADE944CCB5E4, allocated blob 844b43ee7611adaaa34a8ebe477b455b607dce90, the 3 literal end-to-end outputs in apps/web/e2e (each Git blob equal to the Draft's), regenerated discovery (manifest, ai-map.json, repository-index.md), the 12 unchanged files and the declared scope verified; the five guards and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:/Users/My Lab/Documents/GitHub/CRM, CLI 3.0.0, 10 containers). This original root owns fresh receipt 2ad8c963f9630c1ff8e05abb7772fcd9f790b104ea79c8060071bcc624435852, finishHead 7deaf58eecb24f401cb0d037c80e249b6b501599, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 2ad8c963f9630c1ff8e05abb7772fcd9f790b104ea79c8060071bcc624435852 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 66a9ce818476eb10ac56d338cbb6b9182727cef1 (SPEC-347 Complete and bound, not yet released; main is cd377bb).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define every frontend step, learn first and reuse free open source for a world-class CRM interface that integrates with the existing tables and back end without data loss, conflicts, redundancy or inconsistency.
- 2026-11-30 ~13:52 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-crm-frameworks-ads-funnels-developer-account.txt`, SHA-256 2D721D85217B5BC255A7AA15B14A4E105840E752C57BCF9DF4460F4E64F3A0FD: established CRM frameworks, a one-click Arabic and English switch at the top, standard settings and the Google Ads call-quality loop.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-writes-approved-adversarial-assessment.txt`, SHA-256 80709C73724555176CF1B819F066897C8CA3D1DE5D25A0D913A47321B3A4F290: writes on the local stack only, with the adversarial assessment confined to local or disposable sandboxes.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: SPEC-347's committed text names SPEC-348 for the database contract. The native Gate reserves every identifier that appears in tracked text (`CR_LIFECYCLE.md` Reservation; the native Approve refused SPEC-348 with `SPEC_ID_ALREADY_USED`), so neither contract can take SPEC-348. This repair takes SPEC-349, the first unreserved number; the database contract takes the first unreserved number at its own allocation and carries the three obligations SPEC-347 named under SPEC-348. That committed text is not edited.

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec349/runtime/` and `data/records/batch6/fe4/spec347/release/PREFLIGHT-FAILURE-DECISION.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/fixtures.ts` | `404f41400d968f618600d6f3db7c7b493b7ecc0a` |
| `apps/web/e2e/marketing.spec.ts` | `6a9b3245949c22372358fc9969b79cc8b80a8e12` |
| `apps/web/e2e/routing.spec.ts` | `1f1fec96b14b9f69841595a59c910f1918ce7b7c` |
