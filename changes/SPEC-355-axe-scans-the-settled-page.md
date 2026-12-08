# Change Request — SPEC-355

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Make the end-to-end accessibility check judge the settled page, so SPEC-354 can be released. SPEC-354 is Complete and bound at 4d60b8016ece400353baf1ad185ed2881bfe8fd5 but not released: its hosted preflight Web CI run 47978207525 failed `[mobile-390] e2e/leads.spec.ts:21:1` on one axe `color-contrast` violation, 1.96 (foreground #717886, background #88acf6) on the lead status badge (1 failed, 121 passed), while the desktop project and the local Finish passed. The scan at `leads.spec.ts:63` runs right after the lead moves to Won, when the badge changes from the `secondary` to the `default` variant under the `transition-all` of `apps/web/src/components/ui/badge.tsx`; interpolating the light-theme tokens of `globals.css` gives 1.95 at 46 percent of that transition, the observed colours, while both end states pass (16.28 and 6.83). `expectAccessible` in `apps/web/e2e/support.ts` already waits for the page title before scanning; it now also brings every running finite animation and transition to its end state (`finish()` over `document.getAnimations()`), as Playwright's screenshot option `animations: "disabled"` does, leaving paused and infinite ones such as a spinner as the user sees them. Test file only: no product code, database object, workflow or dependency changes, and nothing is hosted, deployed or keyed. Releasing this contract carries SPEC-354 to main.

## Business Reason

The owner asked to test the CRM as soon as possible, and SPEC-354 cannot reach main while its hosted preflight fails. An unchanged CI rerun is barred and a test is never bent (DEC-25; DEC-33 rules 8 and 9), so the failure is fixed at its source (rule 12) by the smallest change: one shared helper that every axe scan in the suite already calls, reusing its existing wait-before-scan design (DEC-33 rules 2 and 3). The product's colours, contrast and motion are unchanged and correct at rest in both themes.

## Risks

The mechanism is PROVEN: the observed colours match the token interpolation at t = 0.46 (Workbench `data/records/batch6/fe4/spec354/release/badge-transition-contrast.log`), and a causal proof reproduces the violation mid-transition and its absence after the wait. Finishing is synchronous, so a scan adds no wait and nothing can hang it; a paused or infinite animation is left untouched. Awaiting the animations' `finished` promises instead was tried and rejected: it hung `[mobile-390] e2e/tasks.spec.ts:82:1` to its 30 s timeout in the full local suite, since an animation's finished promise need not settle. If the hosted preflight fails again, the release stops again under DEC-25. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-354 (Complete and bound at 4d60b8016ece400353baf1ad185ed2881bfe8fd5, not yet released), SPEC-349, SPEC-343 and `.github/workflows/web-ci.yml`. Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-355-axe-scans-the-settled-page.md`
- `_ORVION_CANONICAL/manifest.md`
- `apps/web/e2e/support.ts`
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
- `apps/web/package.json`
- `apps/web/package-lock.json`

All product code under `apps/web/src` (the badge, its transition and the theme tokens included), every `supabase/` file, migrations, grants and policies, any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, real customer data, Phase 8 conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-354-team-sales-and-dashboard-in-one-call.md`.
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

Pass 1 Design: One literal step, the file bound by its exact Git blob: after the title wait, `expectAccessible` evaluates in the page a loop over `document.getAnimations()` that calls `finish()` on every animation whose play state is `running` and whose computed iterations are finite, and then runs the unchanged axe scan with the unchanged WCAG tags and the unchanged zero-violation assertion. Every axe scan of the suite goes through this helper, so every scan after a state change is covered, not only `leads.spec.ts:63`. The design was built and proven in an isolated sandbox clone at 4d60b8016ece400353baf1ad185ed2881bfe8fd5 before this Draft.

Pass 2 Adversarial Review: An unchanged rerun of the hosted job was rejected (DEC-33 rule 8: a timing race is not a named transient refusal that wrote nothing). A Playwright `retries` setting, a skip, disabling the `color-contrast` rule, excluding the badge, a fixed sleep or a weaker assertion were rejected as bending the test (rule 9). Emulating reduced motion alone was rejected: the badge's `transition-all` has no `motion-reduce` variant, so the transition would still run. Changing the badge or the theme was rejected: the product is correct at rest in both themes and the colour change is intended feedback, so product code stays out of scope. Awaiting infinite animations was rejected since a spinner would hang the scan, and awaiting finite ones was rejected after it hung `tasks.spec.ts:82` on mobile-390; finishing a paused animation was rejected since it would change what the user sees. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-08. In the isolated clone `proto355` at 4d60b8016ece400353baf1ad185ed2881bfe8fd5 carrying the one-file payload, on the local stack without a reset: lint, typecheck, Vitest (76 passed), Knip, the local environment and the production build exit 0, and the end-to-end suite passes 122 of 122 (Workbench `data/records/batch6/fe4/spec355/runtime/proto355-checks.log`). A causal proof on a page holding the badge's two variants under a stretched `transition-all` shows axe reporting `color-contrast` mid-transition, and the patched `expectAccessible` finishing the transition at once, passing, leaving an infinite spinner running and a paused animation at its paused time (3 passed, `runtime/causal-proof/proof-run.log`). The hosted workflow has not run this tree.

Selected Version: SPEC-355; selected: make the shared end-to-end accessibility check bring every running finite animation and transition to its end state before axe scans, after its existing wait for the page title, so a colour transition can no longer be judged mid-blend (the SPEC-354 hosted preflight scanned the won badge at contrast 1.96 between its secondary and default variants), test file only, with no product code, database object, workflow or dependency change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The end-to-end accessibility check finishes running finite animations before scanning | Every Playwright suite that calls `expectAccessible` and `.github/workflows/web-ci.yml` | WRITE | Same tags and zero-violation assertion on the settled page; 122 of 122 pass locally; the workflow keeps its baseline blob. |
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
| Repository consistency, the five guard suites and the web checks pass | BEFORE_COMPLETION | NONE | NONE | 2 |
| Matching native verification evidence | BEFORE_COMPLETION | NONE | NONE | NONE |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `.github/workflows/web-ci.yml` (SPEC-342, SPEC-343), which runs the real-stack Playwright and axe suites, and `expectAccessible`'s wait for the page title before scanning.

Added Property: Every axe scan first brings the page's running finite animations and transitions to their end state, so a colour transition can no longer be judged at an intermediate blend.

Causal Negative: On a page whose badge transitions from the `secondary` to the `default` variant, an axe scan at 46 percent of the transition reports `color-contrast`, as the hosted preflight did.

Positive Test Design: On the new tree, the Playwright suite passes 122 of 122 with zero axe violations; in the causal proof, the patched `expectAccessible` finishes the transition at once, passes, and returns while an infinite spinner keeps running and a paused animation stays paused.

Negative Test Design: The causal proof's negative case scans mid-transition and reports `color-contrast` (Workbench `data/records/batch6/fe4/spec355/runtime/causal-proof/`).

Non-Empty Population Obligation: The suite runs both Playwright projects and both locales across every `expectAccessible` call, the scan after the Won move at `leads.spec.ts:63` among them (122 tests).

Mutation Obligation: The negative case must fail as stated, and the positive case must pass.

Post-Implementation Proof Obligation: The native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures, and the hosted Web CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `apps/web/e2e/support.ts` contains `if (animation.playState === "running" && animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();`; if so record Already Applied when its Git blob is e4ea3a82d4156edc140338bd02ddfc8d7a3e117d, and otherwise stop and report. Otherwise make exactly this one edit (the shared accessibility check that finishes running finite animations before axe scans), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     await expect(page).toHaveTitle(/\S/);
   ```
   insert
   ```text
     // A colour transition (a badge moving from secondary to default under transition-all) passes through blends below the
     // contrast minimum; axe scanning that frame failed the SPEC-354 preflight. Bring every running finite animation to its
     // end state first, as Playwright's screenshot option animations: "disabled" does, so axe judges what the user sees once
     // it settles. Awaiting them instead hung a test: an animation's finished promise need not settle. A paused or infinite
     // animation (a spinner) stays as the user sees it.
     await page.evaluate(() => {
       for (const animation of document.getAnimations())
         if (animation.playState === "running" && animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
     });
   ```

   The resulting file's Git blob is e4ea3a82d4156edc140338bd02ddfc8d7a3e117d.

2. **Verify and synchronize.** Run the native repository guard and every command in Additional Verification. Confirm that product code, every `supabase/` file, the root and web manifests and lockfiles, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-355: Axe scans the settled page.**` via the normal lifecycle.

## Acceptance Criteria

- [x] The end-to-end accessibility check finishes running finite animations before axe scans. `check: blob apps/web/e2e/support.ts e4ea3a82d4156edc140338bd02ddfc8d7a3e117d`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The root package manifest is unchanged. `check: same package.json @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The root lockfile is unchanged. `check: same package-lock.json @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @4d60b8016ece400353baf1ad185ed2881bfe8fd5`
- [x] Repository consistency is CLEAN, the five guard suites pass, and the web checks (install, lint, type check, Vitest, Knip, build, 122 end-to-end tests with zero axe violations against the local stack) pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2026-12-08 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 4d60b8016ece400353baf1ad185ed2881bfe8fd5 and every source anchor matched there; Draft allocated as eeb691a and approved as 1f7ed45 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `apps/web/e2e/support.ts` edited exactly as the step states; blob e4ea3a82d4156edc140338bd02ddfc8d7a3e117d (9 insertions, 0 deletions).
- Step 3 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-08 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-355 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner instruction of 2026-12-03 to fix at its root any error or gap found during the front-end (owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt, SHA-256 425d82f861908bb9c37a89443c5f406e1bf0d4c89342e9b9b12eb220848a37db), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the owner words of 2026-12-07 to continue the current tasks (SHA-256 6832ADFF04EBF6213C10018D7F71F405A36066F7012CF979E995D02DE1D982A3), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 960D6DD8A20BE8906E0844937CBAE8C641D73F7C963C039F54F8FE5F20020E8A, Git blob e93c7c3b227b8836a0091557e1f336ff33536560, CRM baseline 4d60b80 (SPEC-354 Complete and bound). Fixes the SPEC-354 hosted preflight failure (axe scanned the won badge mid colour transition at contrast 1.96) in the shared e2e check only: finish running finite animations before axe scans; no product, database, workflow or dependency change. Causal proof 3 of 3, mobile-390 tasks spec 4 of 4, Playwright 122 of 122 and final-tree consistency CLEAN on the prototype; native isolated Approve 59a36be, implement 26a3815 (files: 1, mismatches: 0), criterion checks 15 of 15 passed on the rehearsal tree. Gate 1 only; no Gate 2 in this contract. Immediately before allocation the hash, the Draft blob e93c7c3b227b8836a0091557e1f336ff33536560, all 1 source anchors, the baseline HEAD 4d60b8016ece400353baf1ad185ed2881bfe8fd5 against refreshed origin/main 779ab5352cc666cfc5d7eda11a3597e7db755eb5 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as eeb691a. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 960D6DD8A20BE8906E0844937CBAE8C641D73F7C963C039F54F8FE5F20020E8A, allocated blob e93c7c3b227b8836a0091557e1f336ff33536560, the 1 literal end-to-end output in apps/web/e2e (its Git blob equal to the Draft's), regenerated discovery (manifest, ai-map.json, repository-index.md), the 14 unchanged files and the declared scope verified; the five guards and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 37c5abf5023b2edb77fdb44333324253c1c7f6b8488b4c8f16d7e593212c44bc, finishHead f626b7cd3d4cfc8834ade9f813bbc4e7fafa2053, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 37c5abf5023b2edb77fdb44333324253c1c7f6b8488b4c8f16d7e593212c44bc and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: 4d60b8016ece400353baf1ad185ed2881bfe8fd5 (SPEC-354 Complete and bound, not yet released; CRM main is 779ab53).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract grants nothing beyond the following owner's words:

- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at 4d60b8016ece400353baf1ad185ed2881bfe8fd5 names SPEC-355 through SPEC-359 (`git grep`), so this repair takes SPEC-355, the first unreserved number (`CR_LIFECYCLE.md` Reservation); the next planned contract, the typed child tables, takes the first unreserved number at its own allocation.

Production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec355/runtime/` and `data/records/batch6/fe4/spec354/release/PREFLIGHT-FAILURE-DECISION.md`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/e2e/support.ts` | `60befcec87551cd42428a4d3e614d92d1a2d2258` |
