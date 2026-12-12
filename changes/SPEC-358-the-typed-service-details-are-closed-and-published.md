# Change Request — SPEC-358

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Close and publish the typed service details (SVC-1) that the Cancelled SPEC-357 implemented, deployed to Primary and certified, carrying every delivered file forward unchanged, delegated under the owner's order of 2026-12-08 (G7).

## Business Reason

- **What is done.** SPEC-357 added the six typed service detail tables (migration `20261210100000`), their tests, the generated types and contract, the registers and the Primary ledger evidence; the migration is applied on Primary and the evidence records 286 migrations, latest `20261210100000`.
- **Why SPEC-357 could not complete.** Its criterion 16 pinned the Git blob of `_ORVION_CANONICAL/manifest.md`, which the native Complete must rewrite, so Complete refused; the contract was Cancelled at `376b24a` under the owner's live answer of 2026-12-12.
- **What this does.** It carries the unpublished SPEC-357 commits forward under `CR_LIFECYCLE.md` section 8 by naming SPEC-357 in Supersedes, verifies every delivered file by its exact blob, records SPEC-358 in the execution plan and closes through the native Complete, bind and release.
- **What this does not do.** No migration, no Primary write, no test, script, workflow or delivered file change, and no criterion pins a manifest, discovery or contract blob.

## Risks

- A carried file could differ from its delivered blob; Step 1 checks each one and stops on any difference, and the criteria pin them again.
- The release carries six commits to `main` at once; the native exact-candidate publish, preflight, Promote and Remote Certify check that exact candidate.
- No other material risk: this contract adds no migration and writes nothing on Primary.
- Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

## Supersedes / Depends On

- `changes/SPEC-357-a-booking-item-carries-its-service-details.md` (Cancelled; this contract is its successor and carries its delivered, deployed and certified work forward unchanged)

## Write Scope

- `changes/SPEC-358-the-typed-service-details-are-closed-and-published.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `_ORVION_CANONICAL/manifest.md`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `changes/SPEC-357-a-booking-item-carries-its-service-details.md`
- `supabase/migrations/20261210100000_typed_service_details.sql`
- `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql`
- `supabase/tests/10_grant_model_test.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `scripts/verify_database.sql`
- `scripts/verify_api_end_to_end.ps1`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `reports/master/MASTER_DOMAIN_CATALOG.md`
- `_ORVION_CANONICAL/25_catalog_registry.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `reports/evidence/primary-ledger-evidence.json`
- `GOVERNANCE.md`
- `package.json`
- `package-lock.json`
- `apps/web/package.json`
- `apps/web/package-lock.json`
- `.github/workflows/web-ci.yml`
- `.github/workflows/migration-ci.yml`
- `scripts/check_repository_consistency.ps1`
- `scripts/check_agent_continuity.ps1`
- `.github/workflows/repository-consistency.yml`
- `scripts/readiness_population.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `ENGINEERING_METHOD.md`
- `CR_LIFECYCLE.md`
- `changes/TEMPLATE.md`
- `scripts/generate-ai-map.ps1`

Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any Primary write, any production integration and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 5, 8, 9 and 11; `ENGINEERING_METHOD.md` section 3.
- `changes/SPEC-357-a-booking-item-carries-its-service-details.md`: the delivered work this contract carries.
- `reports/master/MASTER_GAP_REGISTER.md`: SVC-1.
- `_ORVION_CANONICAL/manifest.md`: the live state and the `Last Completed` line.

## Runtime Checkpoint

Resume Step: DONE
Blocker: None
Recovery Attempt: 0

## Required Capabilities

- github

## Additional Verification

None

## Pre-Approval Evidence

Change Class: Significant

### Draft Assurance
Pass 1 Design: One literal file step bound by its exact Git blob, between a verification step and two closing steps:
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-358 and keeps the SPEC-357 line as Previously (`3356e9d800ac750a39fa397209d2b0c20898ffeb`).
- Step 1 verifies that SPEC-357 reads Cancelled and that its fifteen delivered files keep their delivered blobs; Step 3 regenerates discovery and runs the native Finish; Step 4 releases through the native lifecycle.
Pass 2 Adversarial Review: Rejected alternatives, each with its reason:
- Editing the Cancelled SPEC-357 contract to drop criterion 16: a Cancelled contract is history and its file is outside this Write Scope.
- Re-approving SPEC-357: the lifecycle has no path from Cancelled back to Approved.
- A Primary step: the migration is already applied and recorded; a second apply is forbidden.
- Pinning the manifest, discovery or index blob: the native Complete rewrites them, which is exactly the failure this contract corrects.
Pass 3 Evidence Refresh: 2026-12-12.
- CRM `376b24a` is clean; SPEC-357 reads `[x] Cancelled`; the fifteen blobs above match `git rev-parse 376b24a:<path>`.
- Workbench `data/records/batch6/fe4/spec358/primary-read.log`: a read-only Primary readback, 286 migrations, latest `20261210100000`.
- Workbench `data/records/batch6/fe4/spec358/runtime/consistency-proto358.log`: repository consistency in a prototype with this contract and the plan edit.
Selected Version: SPEC-358; selected: the next free number after SPEC-357, Cancelled.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The publication range from `83464d9` to the candidate | Promote and Remote Certify | VERIFY | The native exact-candidate records cover every carried commit. |
| Manifest `Last Completed` line | Agent cold start and the native lifecycle | WRITE | Written only by the native Complete. |
| Manifest `Active Change Request` line | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| Execution plan header | Agent cold start | WRITE | SPEC-358 recorded; the SPEC-357 line kept as Previously. |
| Delivered SPEC-357 files | Tests, the web app and the registers | UNAFFECTED | Each keeps its delivered blob; Step 1 and the criteria check them. |
| Primary and its ledger evidence | The Primary ledger check | UNAFFECTED | 286 migrations, latest `20261210100000`; no Primary write. |
| `GOVERNANCE.md` section 6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: NONE

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| SPEC-357 is Cancelled and its delivered files have their delivered blobs | BEFORE_IMPLEMENTATION | NONE | NONE | 1 |
| The manifest's derived files reproduce it and only Write Scope paths changed | BEFORE_COMPLETION | 2 | 3 | 4 |

## Implementation Steps

1. **Check** that `changes/SPEC-357-a-booking-item-carries-its-service-details.md` reads `[x] Cancelled`, and that each file below has exactly this blob (`git hash-object --path=<path> <path>`). If all hold, record Verified and change nothing. If any differs, stop and report it; do not repair it here.
   - `supabase/migrations/20261210100000_typed_service_details.sql`: `9c913f77845da132b6bbd2be4a0a635b73330a80`
   - `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql`: `f14266b5485f045724e0e553cfb0d8ea1e97d579`
   - `supabase/tests/10_grant_model_test.sql`: `bb53228b33282c019860d7488a2c322a95058e14`
   - `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: `6467541b893cec9d874261ba2096a4e6a3b1423e`
   - `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`: `ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf`
   - `scripts/verify_database.sql`: `c485ef5da8026d92a67fc377e82651590ff6be20`
   - `scripts/verify_api_end_to_end.ps1`: `faa8444a995a20baefd268fbee4186b48fc84e26`
   - `apps/web/src/lib/database.types.ts`: `71f77c2e6832debeb1035495c5636bde83a65830`
   - `reports/master/MASTER_API_CONTRACT.md`: `e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d`
   - `reports/master/MASTER_GAP_REGISTER.md`: `22a1856c72bd77029bbdee592c60c67db3a5e418`
   - `reports/master/MASTER_SURFACE_DISPOSITION.md`: `a3b41198578d966b93ca387d220c812ecbf9711e`
   - `reports/master/MASTER_DOMAIN_CATALOG.md`: `439490869b0ada7895e5a61e286ece5ce2b496dd`
   - `_ORVION_CANONICAL/25_catalog_registry.md`: `8de65a0c1908b2d2169bcb94fc31e61aa69650e4`
   - `_ORVION_CANONICAL/28_permissions_matrix.md`: `9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da`
   - `reports/evidence/primary-ledger-evidence.json`: `f2540ed656ec8c259dcf6639611f08cd86286941`

2. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-12 (CRM SPEC-358`; if so record Already Applied when its Git blob is 3356e9d800ac750a39fa397209d2b0c20898ffeb, and otherwise stop and report. Otherwise make exactly this one edit (the plan records SPEC-358), matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-357, under the owner's order of 2026-12-08 (G7) and the standing Gate 2 of 2026-11-30: a booking item carries its service details in six typed tables (SVC-1). Migration `20261210100000`, test 211, and the HTTP section 19d.)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-358, under the owner's order of 2026-12-08 (G7), the owner's live answer of 2026-12-12 and the standing Gate 2 of 2026-11-30: closes and publishes the typed service details (SVC-1) that the Cancelled SPEC-357 implemented, deployed and certified, carrying every delivered file forward unchanged; no migration is added.)

   Previously: 2026-12-12 (CRM SPEC-357, under the owner's order of 2026-12-08 (G7) and the standing Gate 2 of 2026-11-30: a booking item carries its service details in six typed tables (SVC-1). Migration `20261210100000`, test 211, and the HTTP section 19d.)
   ```

   The resulting file's Git blob is 3356e9d800ac750a39fa397209d2b0c20898ffeb.

3. **Check** whether the Runtime Checkpoint reads `Resume Step: DONE`. If so, record Already Applied. Otherwise:
   - confirm that `git diff --name-only` against the Approve commit lists only `reports/master/MASTER_EXECUTION_PLAN.md`, `_ORVION_CANONICAL/manifest.md`, `ai-map.json`, `repository-index.md` and this contract, and stop and report any other path;
   - synchronize the Execution Log and set the Runtime Checkpoint to `DONE`, and commit;
   - then run `pwsh -NoProfile -File scripts/check_agent_continuity.ps1 -Finish` normally.

4. **Verify and release through the native lifecycle.** Run the native repository guard in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no Primary write, no `supabase config push`, no secret or key, and no deployment. Set `Last Completed: **SPEC-358: The typed service details are closed and published.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] `supabase/migrations/20261210100000_typed_service_details.sql` keeps its delivered blob. `check: blob supabase/migrations/20261210100000_typed_service_details.sql 9c913f77845da132b6bbd2be4a0a635b73330a80`
- [x] `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql` keeps its delivered blob. `check: blob supabase/tests/211_typed_service_details_hold_at_the_door_test.sql f14266b5485f045724e0e553cfb0d8ea1e97d579`
- [x] `supabase/tests/10_grant_model_test.sql` keeps its delivered blob. `check: blob supabase/tests/10_grant_model_test.sql bb53228b33282c019860d7488a2c322a95058e14`
- [x] `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` keeps its delivered blob. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 6467541b893cec9d874261ba2096a4e6a3b1423e`
- [x] `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` keeps its delivered blob. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf`
- [x] `scripts/verify_database.sql` keeps its delivered blob. `check: blob scripts/verify_database.sql c485ef5da8026d92a67fc377e82651590ff6be20`
- [x] `scripts/verify_api_end_to_end.ps1` keeps its delivered blob. `check: blob scripts/verify_api_end_to_end.ps1 faa8444a995a20baefd268fbee4186b48fc84e26`
- [x] `apps/web/src/lib/database.types.ts` keeps its delivered blob. `check: blob apps/web/src/lib/database.types.ts 71f77c2e6832debeb1035495c5636bde83a65830`
- [x] `reports/master/MASTER_API_CONTRACT.md` keeps its delivered blob. `check: blob reports/master/MASTER_API_CONTRACT.md e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d`
- [x] `reports/master/MASTER_GAP_REGISTER.md` keeps its delivered blob. `check: blob reports/master/MASTER_GAP_REGISTER.md 22a1856c72bd77029bbdee592c60c67db3a5e418`
- [x] `reports/master/MASTER_SURFACE_DISPOSITION.md` keeps its delivered blob. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md a3b41198578d966b93ca387d220c812ecbf9711e`
- [x] `reports/master/MASTER_DOMAIN_CATALOG.md` keeps its delivered blob. `check: blob reports/master/MASTER_DOMAIN_CATALOG.md 439490869b0ada7895e5a61e286ece5ce2b496dd`
- [x] `_ORVION_CANONICAL/25_catalog_registry.md` keeps its delivered blob. `check: blob _ORVION_CANONICAL/25_catalog_registry.md 8de65a0c1908b2d2169bcb94fc31e61aa69650e4`
- [x] `_ORVION_CANONICAL/28_permissions_matrix.md` keeps its delivered blob. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da`
- [x] `reports/evidence/primary-ledger-evidence.json` keeps its delivered blob. `check: blob reports/evidence/primary-ledger-evidence.json f2540ed656ec8c259dcf6639611f08cd86286941`
- [x] The execution plan records SPEC-358. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 3356e9d800ac750a39fa397209d2b0c20898ffeb`
- [x] SPEC-357 stays Cancelled. `check: has changes/SPEC-357-a-booking-item-carries-its-service-details.md "[x] Cancelled"`
- [x] `GOVERNANCE.md` is unchanged from the baseline. `check: same GOVERNANCE.md @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `package.json` is unchanged from the baseline. `check: same package.json @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `package-lock.json` is unchanged from the baseline. `check: same package-lock.json @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `apps/web/package.json` is unchanged from the baseline. `check: same apps/web/package.json @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `apps/web/package-lock.json` is unchanged from the baseline. `check: same apps/web/package-lock.json @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `.github/workflows/web-ci.yml` is unchanged from the baseline. `check: same .github/workflows/web-ci.yml @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `.github/workflows/migration-ci.yml` is unchanged from the baseline. `check: same .github/workflows/migration-ci.yml @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `scripts/check_repository_consistency.ps1` is unchanged from the baseline. `check: same scripts/check_repository_consistency.ps1 @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `scripts/check_agent_continuity.ps1` is unchanged from the baseline. `check: same scripts/check_agent_continuity.ps1 @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `.github/workflows/repository-consistency.yml` is unchanged from the baseline. `check: same .github/workflows/repository-consistency.yml @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `scripts/readiness_population.ps1` is unchanged from the baseline. `check: same scripts/readiness_population.ps1 @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] `scripts/test_cold_start_state_guard.ps1` is unchanged from the baseline. `check: same scripts/test_cold_start_state_guard.ps1 @376b24ae81cb1c7084ce6c2c00b054595e5f06e5`
- [x] Only Write Scope paths changed; repository consistency is CLEAN and the native Finish passes; the manifest names SPEC-358 as Last Completed with no active change request.

## Execution Log

None.


### 2026-12-12 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 376b24ae81cb1c7084ce6c2c00b054595e5f06e5 and every source anchor matched there; Draft allocated as 6b9fcde and approved as 07c3356 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 3356e9d800ac750a39fa397209d2b0c20898ffeb (3 insertions, 1 deletions).
- Step 3 Applied: generator rerun, `generate-ai-map.ps1 -Check` exit 0, the staged change names only Write Scope paths. Every edit was applied literally from this contract's steps and its Git blob checked before commit. Fresh timed and watched Finish, independent Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-12 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-358 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73): the SPEC-356 order naming G7 (owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22), the owner words 'you can fix it & continue' recorded with the delegated SPEC-357 Cancel (spec357/DELEGATED-CANCEL.md, SHA-256 E41137A6A72705F588CED439F8BFF6CE60A70F5B34A93D5889543CE61C6EF6F2) and the owner approval of the recommended successor (spec357/DECISION-SPEC-357.md item 10, SHA-256 B55A695E6D20AE838C271468C79D9203CFE8CF3718FCA35263D1839E2584A3ED), decided by the constitution in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); successor decisions spec358/DECISION-SPEC-358.md (SHA-256 06C71CC55589F9A6BD6D2AD422F3611976629C1FACE6AC5482821B2338FA639D). Exact Draft SHA-256 B4D0BE9951EF7D337610241F0EF4DD900DC877E91ED57DC5B1625FBF4DB72722, Git blob 923c7a9f1eae26701e22b328e32e9af0504ed575, CRM baseline 376b24a (SPEC-357 Cancelled; its delivered work carried unchanged under CR_LIFECYCLE section 8, SPEC-279 precedent). One literal file step (reports/master/MASTER_EXECUTION_PLAN.md line 5, blob 3356e9d800ac750a39fa397209d2b0c20898ffeb); no migration, no Primary step, no manifest, discovery, index or contract blob pin. Isolated rehearsal PASSED (rehearsal.log SHA-256 EEC52987E4040A30BBFED49A3A9DCD35FEDA30B3D0F0B8ADEB112F5BD2400DC1): Approve, implement files 1 mismatches 0, Finish entry, Review, Complete, RANGE and TRUSTED evaluators exit 0; prototype consistency CLEAN (SHA-256 8CD97D6E7045CEDB44EB76BF593592EF79522DAB16A59AD9E0DBAFBABEE24DF2). Gate 1 only; no Gate 2 is needed (no Primary change). Immediately before allocation the hash, the Draft blob 923c7a9f1eae26701e22b328e32e9af0504ed575, all 0 source anchors, the baseline HEAD 376b24ae81cb1c7084ce6c2c00b054595e5f06e5 against refreshed origin/main 83464d96b142abe97e6096de7484cc43f563b92d and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 6b9fcde. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft B4D0BE9951EF7D337610241F0EF4DD900DC877E91ED57DC5B1625FBF4DB72722, allocated blob 923c7a9f1eae26701e22b328e32e9af0504ed575, the one literal output (reports/master/MASTER_EXECUTION_PLAN.md, its Git blob equal to the Draft's), regenerated discovery (ai-map.json, repository-index.md) and the manifest naming SPEC-358 as Last Completed, SPEC-357 read Cancelled, its fifteen delivered files at their delivered blobs, the 12 unchanged files and the declared scope verified; no migration and no Primary change; the native repository guard ran inside the timed, watched Finish. Before -Finish the stack was recreated by the project-local CLI (). This original root owns fresh receipt a8bf3abde9b11eceaefad9b2d1522b068432d57a2b682e90fae241f19c04b9b7, finishHead c2de673961a1a324d7d61b6f6dbb4aaab6f322b0, profiles REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt a8bf3abde9b11eceaefad9b2d1522b068432d57a2b682e90fae241f19c04b9b7 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Every change matches the Implementation Steps exactly, or was correctly recorded as
      Already Applied per its verification check.
- [x] No file outside Write Scope was modified, created, or deleted.
- [x] No section was added, removed, or restructured outside the approved steps.
- [x] Every Acceptance Criteria item is confirmed true.
- [x] Any step that could not be resolved deterministically was reported, not guessed.
- [x] If this Change Request's Supersedes / Depends On section names another file, that file's
      Status has been updated accordingly.
- [x] The repository is in a clean, releasable state.

## Notes

Baseline: 376b24ae81cb1c7084ce6c2c00b054595e5f06e5 (SPEC-357 Cancelled; CRM main at 83464d9 with the SPEC-357 commits unpublished).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. This contract writes nothing on Primary. This contract grants nothing beyond the following owner's words:

- 2026-12-08 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt`, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22: the order SPEC-356, S9, G7, G23, G24, the UI release to CRM main, the owner's review.
- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-gate2-standing-when-agent-and-constitution-yes.txt`, SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE: every Gate 2 is approved once the agent's and the constitution's recommendations both say yes and pass.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define every frontend step, learn first and reuse free open source for a world-class CRM interface that integrates with the existing tables and back end without data loss, conflicts, redundancy or inconsistency.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.
- 2026-12-12 Cairo, the owner's live answer "you can fix it & continue", recorded in Workbench `data/records/batch6/fe4/spec357/DELEGATED-CANCEL.md`, SHA-256 E41137A6A72705F588CED439F8BFF6CE60A70F5B34A93D5889543CE61C6EF6F2.
- 2026-12-12 Cairo, the owner's approval of the recommendation, recorded in Workbench `data/records/batch6/fe4/spec357/DECISION-SPEC-357.md` item 10, SHA-256 B55A695E6D20AE838C271468C79D9203CFE8CF3718FCA35263D1839E2584A3ED.

The decisions are Workbench `data/records/batch6/fe4/spec358/DECISION-SPEC-358.md`. Founder Secondary, production, hosting spend, paid services, production integrations and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec358/` and its `runtime/`.
