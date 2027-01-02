# Change Request — SPEC-380
## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Make database test 110 (`supabase/tests/110_invoice_document_integrity_test.sql`) take the year of an invoice number from the current date, as the application does, instead of the fixed year 2026. Four lines of this one test change; it keeps its 25 checks. No migration, function, grant, policy, application file, script, package or workflow changes, and nothing is written to a hosted database.

## Business Reason

Since 1 January 2027 two checks of this test are red on every version of the repository, also on the released one. `app.create_invoice` numbers an invoice by its date and is right; the test expects `INV-2026-…`. The required hosted check of every release (ORVION Acceptance) runs all database tests, so nothing can be released until the test is right. SPEC-379 was stopped there: its run 53231048235 failed on these two checks only, with 232 test files and 5,494 checks run. The test had also lost its purpose: in 2027 it gives the same two red checks with and without the old INVOICE-7 defect.

## Risks

- A correction of a test can hide a real failure. Containment: with the INVOICE-7 defect put back into the database, the corrected test fails at checks 19 and 20; without it all 25 pass.
- `current_date` is read by the test and by the function in the same transaction, so a run over midnight of New Year gives both the same year.
- Correction to the record: SPEC-379 says under Risks that its hosted runs execute no database tests. That is wrong; ORVION Acceptance runs them on every push to `orvion-preflight`. SPEC-379 is Complete and immutable, so the correction stands here. Its application files are not affected.
- Not proven: a hosted run. Containment: main moves only after hosted success on the exact head, which carries SPEC-379 and this change together.

Recovery is a separately authorized revert of this test; no data or schema needs to move back.

## Supersedes / Depends On

Supersedes nothing. Depends on SPEC-379 (Complete at c78a35c11e780822dd32d1b99435cf4cd8a36822, not yet released) and SPEC-378 (Complete and released at 270d98fdc584614692dc62bb6fe6c71ec9e8fab6). Those terminal contracts are immutable.

## Write Scope

- `changes/SPEC-380-invoice-number-test-for-every-year.md`
- `_ORVION_CANONICAL/manifest.md`
- `supabase/tests/110_invoice_document_integrity_test.sql`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `.github/workflows/migration-ci.yml`
- `.github/workflows/orvion-acceptance.yml`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/web-ci.yml`
- `GOVERNANCE.md`
- `apps/web/package-lock.json`
- `apps/web/package.json`
- `package-lock.json`
- `package.json`
- `reports/master/MASTER_API_CONTRACT.md`
- `scripts/check_agent_continuity.ps1`
- `scripts/check_repository_consistency.ps1`
- `scripts/readiness_population.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `scripts/verify_database.sql`
- `supabase/config.toml`

Every migration, every other database test, every `apps/web/` file, any Primary write, Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, real customer data and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `supabase/migrations/202607062000_an_invoice_that_could_be_rewritten_after_it_was_issued.sql`: the numbering and the INVOICE-7 defect.
- `supabase/migrations/20261220120000_booking_instalment_plans.sql`: the released `app.create_invoice`.

## Runtime Checkpoint

Resume Step: DONE
Blocker: None
Recovery Attempt: 0

## Required Capabilities

- docker
- supabase-local
- github

## Additional Verification

- `pwsh -NoProfile -File scripts/verify_api_end_to_end.ps1`
- `pwsh -NoProfile -File scripts/test_future_date_guard.ps1`
- `pwsh -NoProfile -File scripts/test_status_contradiction_guard.ps1`
- `pwsh -NoProfile -File scripts/test_primary_ledger_guard.ps1`
- `pwsh -NoProfile -File scripts/test_cold_start_state_guard.ps1`
- `pwsh -NoProfile -File scripts/readiness_selftest.ps1`

## Pre-Approval Evidence

Change Class: Significant

### Draft Assurance

Pass 1 Design: one literal file step bound by its exact Git blob, then one verification step. Three expected values take `to_char(current_date, 'YYYY')`; the fourth line is the description of the same check.

Pass 2 Adversarial Review: Pinning the date of the test to 2026 was rejected, because `app.create_invoice` takes today's date by default and the default is what this test exercises. Accepting any year by a pattern was rejected, because a wrong year would then pass. Adding the correction to the next database step was rejected, because the release of SPEC-379 would then wait for that step. Releasing past the red check was rejected.

Pass 3 Evidence Refresh: 2027-01-02. On a clean local database at the 309 released migrations: the old test passes 23 of 25 and fails checks 10 and 20; the corrected test passes 25 of 25; with the INVOICE-7 defect put back the corrected test fails checks 19 and 20, and the old test gives the same two failures as without the defect (Workbench `data/records/batch6/fe4/spec380/runtime/test110-proof.log`). On commit da587b57da75ba165134f0e06998ed3ee3c2ef24, whose `supabase`, `scripts` and `apps/web` trees equal those of this change: a real reset, all database tests twice (232 files, 5,494 checks), the API script, the smoke test, the generated types, the API contract and the five guard suites pass (Workbench `data/records/batch6/fe4/words-first/checks/words4`). No hosted workflow has run this tree.

Selected Version: SPEC-380; selected: four lines of one database test that take the year from the current date, the smallest change that makes the required hosted check true in every year, with no product, migration, grant, key, workflow or hosting change

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The expected invoice numbers of test 110 | ORVION Acceptance, Migration CI and the native DATABASE readiness | WRITE | The same 25 checks; the totals stay 232 files and 5,494 checks. |
| `app.create_invoice` and its numbers | Every invoice | UNAFFECTED | No migration; the function already numbers by the invoice date. |
| Schema, grants, policies, types and API | Every product consumer | UNAFFECTED | No migration; the API contract keeps its baseline blob. |
| Web application | Staff | UNAFFECTED | `apps/web` keeps the tree of SPEC-379. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Frozen source anchors and exact payloads | BEFORE_IMPLEMENTATION | NONE | NONE | NONE |
| Repository consistency and the five guard suites pass | BEFORE_COMPLETION | NONE | NONE | 2 |
| Full DATABASE readiness with test 110 | BEFORE_COMPLETION | NONE | NONE | 2 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: the pgTAP suite and its test 110 (`supabase/tests/110_invoice_document_integrity_test.sql`), which SPEC-378's readiness and both hosted workflows already run.

Added Property: the numbering checks of test 110 hold in every calendar year, and they tell the INVOICE-7 defect from a correct database in every year.

Causal Negative: at c78a35c11e780822dd32d1b99435cf4cd8a36822, on a database with server date 2027-01-02, test 110 fails checks 10 and 20 although the function is right, and it gives the same result with the INVOICE-7 defect put back.

Positive Test Design: on the released migrations the corrected test passes 25 of 25.

Negative Test Design: with `like` put back for `~` in `app.create_invoice`, the corrected test fails checks 19 and 20.

Non-Empty Population Obligation: the test creates its own company, customer and invoices and compares one named row at check 10 and one named number at check 20, so an empty result fails.

Mutation Obligation: the INVOICE-7 defect above must fail as stated.

Post-Implementation Proof Obligation: the native Finish runs the full DATABASE protocol with test 110 and the five guard suites with zero failures. Hosted preflight succeeds on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/tests/110_invoice_document_integrity_test.sql` contains `'INV-' || to_char(current_date, 'YYYY') || '-0002',`; if so record Already Applied when its Git blob is 547620e825bfc7fa8f6173d6524cebcbeeabdd58, and otherwise stop and report. Otherwise make exactly these 4 edits (the year of the expected invoice numbers), each matched once, and change nothing else:

   a) replace the line

   ```text
     $$values ('EGP', 50000.0000::numeric, 'INV-2026-0001', 'a1000000-0000-0000-0000-0000000000d1'::uuid)$$,
   ```

   with

   ```text
     $$values ('EGP', 50000.0000::numeric, 'INV-' || to_char(current_date, 'YYYY') || '-0001', 'a1000000-0000-0000-0000-0000000000d1'::uuid)$$,
   ```

   b) replace the line

   ```text
                 'INV-2026-abcd', current_date, 'EGP', 5, 'draft');
   ```

   with

   ```text
                 'INV-' || to_char(current_date, 'YYYY') || '-abcd', current_date, 'EGP', 5, 'draft');
   ```

   c) replace the line

   ```text
     'INVOICE-7: a malformed number sitting in the table no longer stops the tenant raising invoices -- `like` admitted `INV-2026-abcd` into a `::integer` cast and every subsequent app.create_invoice raised 22P02 for that tenant and year');
   ```

   with

   ```text
     'INVOICE-7: a malformed number sitting in the table no longer stops the tenant raising invoices -- `like` admitted `INV-<year>-abcd` into a `::integer` cast and every subsequent app.create_invoice raised 22P02 for that tenant and year');
   ```

   d) replace the line

   ```text
     'INV-2026-0002',
   ```

   with

   ```text
     'INV-' || to_char(current_date, 'YYYY') || '-0002',
   ```

   The resulting file's Git blob is 547620e825bfc7fa8f6173d6524cebcbeeabdd58.

2. **Verify and synchronize.** Run the native DATABASE readiness, the repository guard and every command in Additional Verification. Confirm that every migration, every other database test, every `apps/web/` file, the API contract and the workflows equal the baseline's. Confirm the exact scope and `git diff --check`. Make no Primary write, `supabase config push`, deployment or key change. Synchronize the contract and native discovery artifacts, set Runtime Checkpoint DONE and commit the implementation. Native timed Finish, Review, Complete and release follow under their own authority. At native completion set `Last Completed: **SPEC-380: Invoice number test for every year.**` via the normal lifecycle.

## Acceptance Criteria

- [x] Accepted content: the year of the expected invoice numbers. `check: blob supabase/tests/110_invoice_document_integrity_test.sql 547620e825bfc7fa8f6173d6524cebcbeeabdd58`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The hosted acceptance workflow is unchanged. `check: same .github/workflows/orvion-acceptance.yml @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The repository consistency workflow is unchanged. `check: same .github/workflows/repository-consistency.yml @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The governance pins file is unchanged. `check: same GOVERNANCE.md @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The root lockfile is unchanged. `check: same package-lock.json @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The root package manifest is unchanged. `check: same package.json @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The native evaluator is unchanged. `check: same scripts/check_agent_continuity.ps1 @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The repository guard is unchanged. `check: same scripts/check_repository_consistency.ps1 @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The readiness population is unchanged. `check: same scripts/readiness_population.ps1 @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The cold-start guard test is unchanged. `check: same scripts/test_cold_start_state_guard.ps1 @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The smoke test of the database is unchanged. `check: same scripts/verify_database.sql @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @c78a35c11e780822dd32d1b99435cf4cd8a36822`
- [x] Full DATABASE readiness (all pgTAP files, test 110 among them, after a real reset), repository consistency and the five guard suites pass in the native Finish; nothing is deployed and no hosted project changes.

## Execution Log

None.


### 2027-01-02 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was c78a35c11e780822dd32d1b99435cf4cd8a36822 and every source anchor matched there; Draft allocated as b27d24d and approved as 3e1d496 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/tests/110_invoice_document_integrity_test.sql` edited exactly as the step states; blob 547620e825bfc7fa8f6173d6524cebcbeeabdd58 (4 insertions, 4 deletions).
- Step 3 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2027-01-02 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-380 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), with the owner words of 2027-01-02 (staged release, SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5). Exact Draft SHA-256 EC22698D927736E0BA327760D6E830E407B5E8693C9E43760F7C25DFFDCDB474, Git blob f6980eee93c7ee961d0fba51c0ab48d105480e1e, baseline c78a35c11e780822dd32d1b99435cf4cd8a36822. No migration, no Primary write, no Gate 2; the release has its own record. Decided 2027-01-02 04:16 Cairo by Claude main claude-opus-5-6; never typed by the owner. Workbench record GATE1-SPEC-380-DELEGATED.md, SHA-256 71B824F91E7F48CF4B60A54D977429D8DB384536EC5E32D35C275D33F96D4D72. Immediately before allocation the hash, the Draft blob f6980eee93c7ee961d0fba51c0ab48d105480e1e, all 1 source anchors, the baseline HEAD c78a35c11e780822dd32d1b99435cf4cd8a36822 against refreshed origin/main 270d98fdc584614692dc62bb6fe6c71ec9e8fab6 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as b27d24d. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft EC22698D927736E0BA327760D6E830E407B5E8693C9E43760F7C25DFFDCDB474, allocated blob f6980eee93c7ee961d0fba51c0ab48d105480e1e, the one changed database test (its Git blob equal to the Draft's), the 16 unchanged files and the declared scope verified; the full DATABASE readiness, the API script and the five guard suites ran inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: new separate project orvion_clean_db207 (database id 7726029574038761504) from a clean clone at f111c9f9bdef1fc795e5061769c16c86f7ea1e2f, CLI 3.0.0, 8 containers plus the supabase_db_ORVION pass-through, ports 553xx, 309 migrations, 0 companies, 0 files, 0 logins; the kept project ORVION is not started). This original root owns fresh receipt e630e3d47cf24812f9dd4043fd4e76fbbf6194e8b9d6e7175b5587f009bda11f, finishHead f111c9f9bdef1fc795e5061769c16c86f7ea1e2f, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt e630e3d47cf24812f9dd4043fd4e76fbbf6194e8b9d6e7175b5587f009bda11f and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the accepted implementation steps.
- [x] All changed paths are within Write Scope.
- [x] Every acceptance criterion is confirmed by local evidence.
- [x] Native Finish evidence and Review are present; the Review is a self-review, never independent.

## Notes

Baseline: c78a35c11e780822dd32d1b99435cf4cd8a36822 (SPEC-379 Complete, published to `orvion-preflight`, not on main).

Authority: DELEGATED under the owner's delegation and AFK Mode, answered by the constitution; never typed by the owner. No Gate 2 is needed: nothing is written to Primary. This contract grants nothing beyond the following owner's words:

- 2027-01-02 (Cairo), Workbench `data/records/batch6/owner-words/owner-2027-01-02-staged-release.md`, SHA-256 3A74C006E4D989EA06C6F3DAAE0FA80173BFF64ABEFAA54F791FFC1456FC7BE5: the staged release, starting with the names of SPEC-379, only when its exact version, native release gate, integrity check, recovery and post-release verification are satisfied
- 2026-12-31 (Cairo), Workbench `data/records/batch6/owner-words/owner-2026-12-31-continuity.md`, SHA-256 580AD3D0CDDEA8E70AD603378E7FA28423D4E11B4C42A6B7C18FB17AF721CBAB: continue already authorized work without routine approvals; actual release stays apart from preparation
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

Numbering: no tracked text at c78a35c11e780822dd32d1b99435cf4cd8a36822 names SPEC-380 (`git grep`), so this change takes it, the first unreserved number (`CR_LIFECYCLE.md` Reservation).

Production, hosting spend, paid services, production integrations and any choice beyond the delegation stay the owner's.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/110_invoice_document_integrity_test.sql` | `02da861be84588fb7aefb5e9d9688bf48e0a8d3c` |
