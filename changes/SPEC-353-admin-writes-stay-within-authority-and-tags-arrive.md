# Change Request — SPEC-353

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Fix at their root the administration, tag and catalog gaps the FE-4 admin and record screens found, in one forward migration, delegated under the owner's frontend delegation and the owner's instruction of 2026-12-03 to fix every backend gap found during the front-end, and applied to Platinum Primary only under the recorded Gate 2. ADMIN-4 (High): a holder of `MANAGE_USERS` could assign itself owner and so gain `MANAGE_PERMISSIONS`, assign a role with platform scope, bind a department that is not in the stated branch, insert an owner assignment directly and end the last owner of a tenant. TAG-1 (Medium): customers and leads had no tags. CAT-10 (Low): the department types lacked visa, hotels, tourism, umrah and hajj, human resources and marketing. CAT-11 (Medium): only some services had sub-status families. `20261207100000_admin_authority_tags_catalogs.sql` extends the existing guards in place, with no parallel trigger. `app.guard_role_assignment_change` becomes the one `BEFORE INSERT OR UPDATE` guard on `user_role_assignments`, and `app.guard_permission_grant_authority` and `app.guard_membership_authority` are extended. With a session, a caller assigns or grants only keys it holds (covered keys, with the recorded read-scope dominance), platform scope is refused, only an owner touches an owner or a system administrator, and a tenant keeps at least one active owner (23514, serialised by a per-tenant advisory lock). A composite foreign key keeps a department in its branch. `branch_changed` is recorded. Nine admin RPCs and four tag RPCs are invoker with a public SQL wrapper. `customer_tags` and `lead_tags` carry the new `record_tag` catalog under RLS and the existing triggers. `department_type` gains six values, and five sub-status families gain four values each, resolved by the one `app.sub_status_family`. pgTAP 204, 205 and 206 are the regression tests, and twelve existing tests and checks follow the deliberate contract changes. The generated database types and API contract, the master registers and five canon files are updated. Nothing is hosted, deployed or keyed, and no production integration is activated.

## Business Reason

The FE-4 admin screens cannot be built on a write surface that lets an administrator escalate or lock a tenant out. A probe on the local stack at 282 migrations, run in one rolled-back transaction as a Sinai Trips employee holding a `MANAGE_USERS` override, landed all four attacks (P1–P4, Workbench `data/records/batch6/fe4/g14/g14-probe-before.log`). The record screens need tags, and the booking and department screens need the catalog values the canon names. Leaving the admin pages read-only was rejected, and so was guarding in `apps/web`: a direct REST call would bypass the screen, and the owner's instruction of 2026-12-03 is to fix such gaps at their root and never build on them. pgTAP 204, 205 and 206 were written first and failed at the baseline (17 of 24, and two dying on functions that do not exist yet). The fix reuses the existing guards, triggers, catalogs and RPC pattern, and adds no dependency (DEC-30, DEC-33 rules 3, 6 and 12).

## Risks

The migration takes short locks while it extends three guards and their triggers, adds a validated foreign key to `user_role_assignments`, creates two tables and adds catalog rows. Primary holds zero rows in `user_role_assignments`, `user_permission_grants`, `users`, `branches` and `departments`, and zero department-scope rows that are outside their branch or have no branch, so the constraints validate. No business row is rewritten. Every refusal is deliberate and named. Six contract changes are deliberate and pinned by tests:
- ending the last owner is refused by name (23514), not by the audit trigger's accident;
- the owner cannot grant a deactivated permission;
- the cross-tenant grant is refused first by the guard's tenant door;
- `umrah` now has a sub-status family;
- 81 tables;
- 77 catalog types and 658 values.

`provision_tenant`, the seeds and the tests write without a session and stay exempt. A caller at REPEATABLE READ or SERIALIZABLE could miss a concurrent owner revoke; PostgREST runs READ COMMITTED, so this caveat is recorded rather than guarded.

Deferred, owner Claude: branch-only or department-only administrators (trigger: the first migration that gives `MANAGE_USERS` or `MANAGE_DEPARTMENTS` to a role without `VIEW_ALL_BRANCHES`; containment: today only the tenant-wide owner and ceo hold the admin keys, plus covered keys and owner protection).

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none. Depends on:
- SPEC-352 (Complete and released at 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6);
- SPEC-197 and SPEC-203 (membership authority and audit);
- SPEC-227 (platform authority cannot be granted);
- SPEC-300 (placements);
- SPEC-301 (a department stays in its branch);
- the existing `app.guard_role_assignment_change`, `app.guard_permission_grant_authority`, `app.guard_membership_authority`, `app.sub_status_family`, `app.create_booking_item` and `app.advance_booking_item` definitions.

Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-353-admin-writes-stay-within-authority-and-tags-arrive.md`
- `supabase/migrations/20261207100000_admin_authority_tags_catalogs.sql`
- `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql`
- `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql`
- `supabase/tests/206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql`
- `supabase/tests/10_grant_model_test.sql`
- `supabase/tests/12_catalog_code_enforcement_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/76_tenant_administration_test.sql`
- `supabase/tests/92_capability_grant_model_test.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/118_membership_authority_and_audit_test.sql`
- `supabase/tests/162_a_role_grant_changes_only_by_revoke_and_assign_test.sql`
- `supabase/tests/179_the_role_matrix_is_written_by_no_member_and_an_inactive_role_or_permission_grants_nothing_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql`
- `supabase/tests/198_each_trigger_refusal_is_reached_test.sql`
- `scripts/verify_api_end_to_end.ps1`
- `scripts/verify_database.sql`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `_ORVION_CANONICAL/13_booking_statuses_and_rules.md`
- `_ORVION_CANONICAL/25_catalog_registry.md`
- `_ORVION_CANONICAL/26_state_machines.md`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `_ORVION_CANONICAL/manifest.md`
- `reports/evidence/primary-ledger-evidence.json`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `GOVERNANCE.md`
- `supabase/config.toml`
- `scripts/check_repository_consistency.ps1`
- `scripts/check_agent_continuity.ps1`
- `scripts/test_cold_start_state_guard.ps1`
- `scripts/readiness_population.ps1`
- `.github/workflows/repository-consistency.yml`
- `.github/workflows/migration-ci.yml`
- `.github/workflows/web-ci.yml`
- `package.json`
- `package-lock.json`
- `apps/web/package.json`
- `apps/web/package-lock.json`

Founder Secondary, `supabase config push`, hosting, deployment, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-197-membership-authority-and-audit.md`, `changes/SPEC-227-platform-authority-cannot-be-granted.md`, `changes/SPEC-300-a-placement-changes-only-with-authority-and-a-record.md` and `changes/SPEC-301-a-department-stays-in-its-branch-and-changes-only-with-authority-and-a-record.md`: the guards this change extends.
- `reports/master/MASTER_GAP_REGISTER.md`: ADMIN-1 to ADMIN-3, SUB-3, ADMIN-4, TAG-1, CAT-10 and CAT-11.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `user_role_assignments`, `user_permission_grants`, `users`, `branches` and `catalog_values` rows.
- `_ORVION_CANONICAL/28_permissions_matrix.md` and `_ORVION_CANONICAL/25_catalog_registry.md`.

## Runtime Checkpoint

Resume Step: DONE
Blocker: None
Recovery Attempt: 0

## Required Capabilities

- docker
- supabase-local
- supabase-primary
- github

## Additional Verification

- `pwsh -NoProfile -File scripts/verify_api_end_to_end.ps1`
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

Pass 1 Design: Twenty-nine literal steps, each file bound by its exact Git blob:
- the migration and its pgTAP files 204, 205 and 206;
- the twelve existing tests and checks that follow the deliberate contract changes;
- the regenerated database types and API contract;
- the plan, gap register and disposition records, each with its older header kept and naming SPEC-353;
- the five canon files.

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/g14/DECISION-SPEC-353.md`. The design was built and proven in the isolated sandbox clone `proto353` at 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6.

Pass 2 Adversarial Review: The rejected alternatives:
- Guarding the admin writes only in `apps/web`: a direct REST call bypasses the screen.
- A new parallel trigger beside each guard: two homes for one rule. The three guards are extended in place instead.
- A department-in-branch trigger: a composite foreign key on the existing `departments (tenant_id, branch_id, id)` key is the native control. MATCH SIMPLE leaves a department-scope row without a branch unchecked, so the guard refuses that row (23514).
- The strict covered-keys rule: owner and ceo could no longer assign employees, whose roles hold department read keys. The read-scope dominance of `VIEW_ALL_BRANCHES` over the department and branch read keys keeps the canon's scope model.
- Using the plan ceiling in key coverage: an owner on a smaller plan could no longer assign a standard role. `app.holds_key_by_authority` reads authority without the ceiling, and the plan still gates every use.

Other design choices:
- The last-owner refusal is serialised by a per-tenant advisory lock. Two concurrent sessions proved that the second revoke raises 23514.
- Keys that no active role carries are covered for a `MANAGE_PERMISSIONS` holder only while they are active. A mutant without that clause was killed (pgTAP 204 #32).
- Each changed old test asserts the new named refusal, and no layer was removed.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-07.

At the baseline, on the local stack at 282 migrations (Workbench `data/records/batch6/fe4/g14/`):
- the probe landed P1–P4 (`g14-probe-before.log`);
- pgTAP 204 failed 17 of 24 (`pgtap204-red.log`), and pgTAP 205 and 206 died on 42883 (`pgtap205-red.log`, `pgtap206-red.log`);
- after the migration they passed 32, 33 and 36 (`pgtap204-green.log`, `pgtap205-green.log`, `pgtap206-green.log`);
- the two-session last-owner case ended with exactly one live owner (`last-owner-concurrency.log`).

On a fresh reset of `proto353` at 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6 with the 29-path payload:
- the full pgTAP run passed 206 files and 4191 assertions, and the DATABASE smoke passed at 81 tables with 77 catalog types and 658 values (`suite-fresh-reset.log`);
- the HTTP end-to-end check passed 54 of 54 (`api-e2e.log`), and the HTTP probe of the new doors passed 15 of 15 (`http-probe-353.log`);
- Vitest passed 76 of 76, with typecheck, lint, Knip and the production build exit 0 (`fe-gates.log`);
- the end-to-end suite passed 122 of 122 (`playwright.log`).

Under Workbench `data/records/batch6/fe4/spec353/runtime/`:
- the stack is at 283 migrations, latest `20261207100000`, ledger fingerprint `2b6b7bd7e401efbbb8a63317d393520d` (`proto-ledger.log`);
- the types diff against the database exits 0 (`proto-types-db-diff-final.log`);
- repository consistency reports only RECOVER-1 (`consistency-proto353-final.log`).

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-07 (`primary-preflight-read.log`):
- 282 migrations, latest `20261206100000`, ledger fingerprint `80c242f03128b4fcde8ed54b4180658f`, `20261207100000` absent;
- 79 public tables, no tag tables, 71 catalog types and 626 values, the department-in-branch key absent;
- zero department-scope rows outside their branch or without a branch, zero rows in the five scoped tables, no exclusive locks and no other client sessions;
- of the new function names only `app.sub_status_family` present, which the migration replaces in place.

Recheck live at the deployment boundary.

Selected Version: SPEC-353; selected: fix at their root the admin-authority, tag and catalog gaps the FE-4 admin and record screens found (ADMIN-4: a MANAGE_USERS holder could assign itself owner, assign platform scope, bind a department outside its branch and end the last owner; TAG-1: customers and leads had no tags; CAT-10 and CAT-11: the department types and the per-service sub-status families were missing) by one migration that extends the existing guards in place (covered keys, owner protection, a named last-owner refusal, the department-in-branch foreign key), adds nine admin RPCs, two tag tables with four tag RPCs, six department types and five sub-status families, with its three pgTAP tests, the updated suites, the regenerated types and API contract, the master registers and the canon, proven on the local stack (206 files and 4191 assertions, 54 of 54 HTTP checks, 122 of 122 end-to-end runs) and applied to Platinum Primary only under the recorded Gate 2, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front-end at its root

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The role-assignment guard runs on INSERT and UPDATE with covered keys, owner protection, platform refusal, the tenant door and the last owner | `public.assign_user_role`, `public.revoke_user_role`, direct REST writes, `provision_tenant`, seeds, pgTAP 76, 118, 162 and 204 | WRITE | pgTAP 204 refuses P1–P4 and passes the owner assigning an employee; session-less provisioning stays exempt; ending the last owner raises 23514 by name. |
| The permission-grant guard requires the caller to hold the key | `grant_user_permission`, `revoke_user_permission`, direct REST writes, pgTAP 92, 131, 167, 179 and 204 | WRITE | Allow grants need a held or covered key; no deny on oneself; an owner target needs an owner caller; both the tenant door and the `created_by` key are asserted. |
| The membership guard protects owners and covers every live role on deactivation | `set_user_active`, `update_tenant_user`, pgTAP 118 and 205 | WRITE | The self-binding exemption is kept; an owner's membership changes only by an owner. |
| The department-in-branch composite foreign key | `user_role_assignments` rows and the Primary preflight | WRITE | Zero mismatching rows locally and on Primary; 23503 on a mismatch. |
| `branch_changed` is recorded | `events`, timelines, canon 27 | WRITE | Emitted after update over the named columns; sort 939. |
| Thirteen new public RPCs | PostgREST, `apps/web/src/lib/database.types.ts`, the generated API contract, `scripts/verify_api_end_to_end.ps1` | WRITE | Types regenerated (the diff exits 0), contract regenerated, 54 of 54 HTTP checks and 15 of 15 probe calls. |
| `customer_tags` and `lead_tags` | RLS, grants, catalog code enforcement, the subscription write gate, pgTAP 10, 102, 187 and 206, the disposition | WRITE | Born AUDITED, coverage 81 of 81; no DELETE grant. |
| Six department types and five sub-status families | `catalog_values`, `scripts/verify_database.sql`, pgTAP 12, 196 and 198, canon 13, 25 and 26 | WRITE | 77 types and 658 values; `custom_service` keeps no family; every existing refusal text is kept. |
| `app.create_booking_item` and `app.advance_booking_item` call `app.sub_status_family` | Booking item create and advance | WRITE | Same refusals and texts; the full suite passes. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | ADMIN-4, TAG-1, CAT-10 and CAT-11 registered and fixed, the changed disposition rows updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 31 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 30 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 32 | Step 33 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 30 | Step 31 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 31 | Step 32 | Step 33 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: The database's row-level security, grants, the SECURITY DEFINER guards on `user_role_assignments`, `user_permission_grants` and `users`, `app.authorize` and `app.has_permission`, the catalog code triggers, the subscription write gate, foreign keys, the pgTAP suite, and `.github/workflows/migration-ci.yml` and `.github/workflows/web-ci.yml`.

Added Property: An administrator assigns, grants, deactivates or ends only within the authority it holds. Only an owner touches an owner or a system administrator. No platform scope is assignable by a tenant session. A department stays in its branch, and a tenant keeps at least one active owner. Records carry catalog tags only through the caller's own authority and tenant, and the catalogs carry the department types and sub-status families. The suite fails any change that removes one of these refusals.

Causal Negative: At the baseline the probe landed P1–P4 (Workbench `data/records/batch6/fe4/g14/g14-probe-before.log`). pgTAP 204 fails 17 of 24 (`pgtap204-red.log`), and pgTAP 205 and 206 die on 42883 because the RPCs and tables do not exist (`pgtap205-red.log`, `pgtap206-red.log`). This change refuses P1–P4 and adds the RPCs and tables.

Positive Test Design: pgTAP 204, 205 and 206 pass 32, 33 and 36. The full suite passes 206 files and 4191 assertions. The HTTP check passes 54 of 54 and the probe 15 of 15. Vitest passes 76 of 76, and the Playwright suite passes 122 of 122.

Negative Test Design:
- Cross-tenant writes are refused at the tenant door.
- A seller without the key is refused.
- Self-escalation to owner, platform scope and a department outside its branch are refused.
- A non-owner touching an owner is refused, and so is ending the last owner.
- A grant of an unheld or inactive key is refused.
- A tag write outside authority or tenant is refused.
- Concurrent revokes of the two last owners leave exactly one.

Non-Empty Population Obligation: Before testing the refusals and counts, the tests establish:
- two tenants;
- an owner, a ceo, a co-owner, an employee and a seller;
- branches and departments in each;
- live role assignments and grants;
- customers, leads and booking items.

Mutation Obligation: Restoring the previous guard bodies in a rolled-back transaction must let P1–P4 land and turn pgTAP 204 red. Removing the active-key clause of `app.caller_covers_key` must turn pgTAP 204 #32 red, which was done and killed.

Post-Implementation Proof Obligation: All of the following must hold:
- a fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints;
- the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures;
- the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261207100000_admin_authority_tags_catalogs.sql` contains `-- Administrators act only within their own authority; records carry tags; the catalogs gain the age`; if so record Already Applied when its Git blob is a760dae08c52b684bcf40427467b8945479bbab1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the G14/G15/G8/G9 migration: the admin authority helpers and guards (covered keys, owner protection, last owner), the department-in-branch foreign key, branch_changed, nine admin RPCs, customer_tags and lead_tags with four tag RPCs, the six department types and five sub-status families), and change nothing else:

   ```text
   -- Administrators act only within their own authority; records carry tags; the catalogs gain the agency's
   -- departments and the six service types' sub-status vocabularies.
   --
   -- FOUND / MEASURED (local stack at 528a5b6, SPEC-353 gaps G14, G15, G8 and G9; pgTAP 204, 205 and 206 red
   -- before this migration, logs in the SPEC-353 decision folder):
   --   * G14. `app.assign_user_role` and the `user_role_assignments` insert policy asked only MANAGE_USERS: a
   --     MANAGE_USERS holder could make itself owner, grant a role whose keys it does not hold, give a tenant
   --     grant platform scope, or bind a department from another branch. `user_permission_grants` asked only
   --     MANAGE_PERMISSIONS: a holder could grant any key, deny itself, or override the owner. `users` asked only
   --     MANAGE_USERS: a ceo could edit or deactivate the owner, and the last owner could deactivate itself or
   --     end its own owner grant, leaving a tenant with no owner. No RPC edited a user, a branch, a department,
   --     a placement or an override: the screens had no door.
   --   * G15. No table held a tag on a customer or a lead.
   --   * G8. `department_type` held sales to management (7 values): no visa, hotels, tourism, umrah_hajj,
   --     human_resources or marketing department could be created.
   --   * G9. `app.sub_status_family` mapped flight_ticket, visa and hotel only; umrah, hajj, tour_package,
   --     insurance and transport carried no sub-status.
   --
   -- THE SHAPE.
   --   * Catalogs: six department types, `record_tag` (tenant-extendable, five system tags), five sub-status
   --     types of four values each, and the `branch_changed` event type. catalog_types 71 -> 77, catalog_values
   --     626 -> 658.
   --   * `app.sub_status_family` maps umrah, hajj, tour_package, insurance and transport; custom_service keeps
   --     none. `app.create_booking_item` and `app.advance_booking_item` are re-created with the family's name in
   --     their refusals; `app.enforce_sub_status_code` reads the same function and needs no change.
   --   * Authority. A role or override is granted only by a caller who holds every key it carries
   --     (`app.holds_all_role_keys`, `app.caller_covers_key`; VIEW_ALL_BRANCHES covers the three narrower view
   --     keys). Owner and system_administrator are granted, ended or overridden only by a live owner. A tenant
   --     keeps at least one active owner (`app.assert_owner_remains`, serialized per tenant by an advisory
   --     lock). A department-scoped grant names its branch, and the department must sit in that branch
   --     (composite FK). The checks live in the table triggers, so the RPCs and the table door refuse alike.
   --   * Doors: nine admin RPCs (users, branches, departments, placements, overrides) and four tag RPCs. Every
   --     RPC is SECURITY INVOKER: RLS and the triggers above decide; the RPC adds the tenant and name checks.
   --   * `customer_tags` and `lead_tags`: one active row per tag, soft removal (removed_at, removed_by), no
   --     DELETE privilege, RLS by tenant and visible parent; a customer tag needs CREATE_CUSTOMER, a lead tag the
   --     lead's handler or ASSIGN_LEAD.
   --   * `branch_changed` is recorded on every branch edit, as `department_changed` already is.
   --
   -- DERIVED: pgTAP 204 (32), 205 (33) and 206 (36) green; the whole suite and verify_database pass with the
   -- new counts (public base tables 79 -> 81).
   --
   -- NOT CHANGED: the meaning of `app.has_permission` and `app.authorize`; every existing grant, policy and
   -- refusal; `app.enforce_sub_status_code`; the frozen-tuple and live-end rules of a role grant; the users
   -- self-bind exemption. Deferred, owner Claude: a tenant's own tags are added through the catalog screen
   -- (trigger: the change that gives tenants catalog editing; containment: the five system tags), and the admin
   -- and tag screens (trigger: the front-end slice that builds them; containment: the RPCs refuse what a screen
   -- would).

   -- ---------------------------------------------------------------------------------------------------
   -- B. Catalogs
   -- ---------------------------------------------------------------------------------------------------
   insert into public.catalog_types (code, name, ownership_type, description, is_active)
   select v.code, v.name, v.ownership, v.description, true
   from (values
       ('record_tag', 'Record Tag', 'tenant_extendable_system', 'Tags an agent places on a customer or a lead.'),
       ('umrah_sub_status', 'Umrah Sub-Status', 'system', 'Operational sub-status of an umrah booking item (canon 26).'),
       ('hajj_sub_status', 'Hajj Sub-Status', 'system', 'Operational sub-status of a hajj booking item (canon 26).'),
       ('tour_sub_status', 'Tour Sub-Status', 'system', 'Operational sub-status of a tour package booking item (canon 26).'),
       ('insurance_sub_status', 'Insurance Sub-Status', 'system', 'Operational sub-status of an insurance booking item (canon 26).'),
       ('transport_sub_status', 'Transport Sub-Status', 'system', 'Operational sub-status of a transport booking item (canon 26).')
   ) v(code, name, ownership, description)
   where not exists (select 1 from public.catalog_types ct where ct.code = v.code);

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   select null::uuid, v.t, v.c, v.l, v.s, true, true
   from (values
       ('department_type', 'visa', 'Visa', 8),
       ('department_type', 'hotels', 'Hotels', 9),
       ('department_type', 'tourism', 'Tourism', 10),
       ('department_type', 'umrah_hajj', 'Umrah and Hajj', 11),
       ('department_type', 'human_resources', 'Human Resources', 12),
       ('department_type', 'marketing', 'Marketing', 13),
       ('record_tag', 'vip', 'VIP', 1),
       ('record_tag', 'corporate', 'Corporate', 2),
       ('record_tag', 'repeat', 'Repeat', 3),
       ('record_tag', 'group', 'Group', 4),
       ('record_tag', 'family', 'Family', 5),
       ('umrah_sub_status', 'documents_pending', 'Documents Pending', 1),
       ('umrah_sub_status', 'visa_submitted', 'Visa Submitted', 2),
       ('umrah_sub_status', 'visa_issued', 'Visa Issued', 3),
       ('umrah_sub_status', 'travelled', 'Travelled', 4),
       ('hajj_sub_status', 'registered', 'Registered', 1),
       ('hajj_sub_status', 'permit_issued', 'Permit Issued', 2),
       ('hajj_sub_status', 'visa_issued', 'Visa Issued', 3),
       ('hajj_sub_status', 'travelled', 'Travelled', 4),
       ('tour_sub_status', 'reserved', 'Reserved', 1),
       ('tour_sub_status', 'confirmed', 'Confirmed', 2),
       ('tour_sub_status', 'in_progress', 'In Progress', 3),
       ('tour_sub_status', 'completed', 'Completed', 4),
       ('insurance_sub_status', 'requested', 'Requested', 1),
       ('insurance_sub_status', 'issued', 'Issued', 2),
       ('insurance_sub_status', 'claim_open', 'Claim Open', 3),
       ('insurance_sub_status', 'claim_closed', 'Claim Closed', 4),
       ('transport_sub_status', 'requested', 'Requested', 1),
       ('transport_sub_status', 'confirmed', 'Confirmed', 2),
       ('transport_sub_status', 'dispatched', 'Dispatched', 3),
       ('transport_sub_status', 'completed', 'Completed', 4),
       ('event_type', 'branch_changed', 'Branch Changed', 939)
   ) v(t, c, l, s)
   where not exists (
       select 1 from public.catalog_values cv
       where cv.catalog_type_code = v.t and cv.code = v.c and cv.tenant_id is null
   );

   -- ---------------------------------------------------------------------------------------------------
   -- C. Sub-status families for every service type that has a vocabulary
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.sub_status_family(p_service_type_code text)
   returns text
   language sql
   immutable
   set search_path to ''
   as $function$
       -- Canon 26 §Sub-Status Rule / canon 13. Eight service types define a sub-status vocabulary;
       -- custom_service deliberately has none, and returning null is what makes "this service type does
       -- not support a sub_status" expressible rather than silently permissive.
       select case p_service_type_code
           when 'flight_ticket' then 'ticket_sub_status'
           when 'visa'          then 'visa_sub_status'
           when 'hotel'         then 'hotel_sub_status'
           when 'umrah'         then 'umrah_sub_status'
           when 'hajj'          then 'hajj_sub_status'
           when 'tour_package'  then 'tour_sub_status'
           when 'insurance'     then 'insurance_sub_status'
           when 'transport'     then 'transport_sub_status'
           else null
       end
   $function$;

   CREATE OR REPLACE FUNCTION app.create_booking_item(p_booking_id uuid, p_service_type_code text, p_currency_code text, p_cost_amount numeric DEFAULT 0, p_selling_amount numeric DEFAULT 0, p_supplier_id uuid DEFAULT NULL::uuid, p_sub_status_code text DEFAULT NULL::text, p_finance_approval_required boolean DEFAULT false)
    RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_bk record;
       v_sub_catalog text;
       v_item uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_BOOKING_ITEM');

       select id, branch_id, department_id, booking_status_code, is_archived
         into v_bk
       from public.bookings
       where id = p_booking_id and tenant_id = v_tenant;
       if not found then
           raise exception 'booking is not in your tenant';
       end if;
       if v_bk.is_archived or v_bk.booking_status_code in ('completed', 'cancelled') then
           raise exception 'cannot add items to a % booking',
               case when v_bk.is_archived then 'archived' else v_bk.booking_status_code end;
       end if;

       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'service_type' and code = p_service_type_code
       ) then
           raise exception 'unknown service_type_code: %', p_service_type_code;
       end if;

       if not exists (select 1 from public.currencies where code = p_currency_code) then
           raise exception 'unknown currency_code: %', p_currency_code;
       end if;

       if p_supplier_id is not null and not exists (
           select 1 from public.suppliers where id = p_supplier_id and tenant_id = v_tenant
       ) then
           raise exception 'supplier is not in your tenant';
       end if;

       -- Service-specific sub-status: the families app.sub_status_family names (canon 13/26).
       if p_sub_status_code is not null then
           v_sub_catalog := app.sub_status_family(p_service_type_code);
           if v_sub_catalog is null then
               raise exception 'service_type % does not support a sub_status', p_service_type_code;
           end if;
           if not exists (
               select 1 from public.catalog_values
               where catalog_type_code = v_sub_catalog and code = p_sub_status_code
           ) then
               raise exception 'unknown % value: %', v_sub_catalog, p_sub_status_code;
           end if;
       end if;

       if p_cost_amount < 0 or p_selling_amount < 0 then
           raise exception 'cost and selling amounts must be non-negative';
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       -- `commission_rate` is deliberately absent from this INSERT. It is not omitted as a default --
       -- `app.derive_commission_rate` (SPEC-155) sets it on every INSERT and UPDATE, so naming it here
       -- would only re-create the illusion that this function decides it.
       insert into public.booking_items (
           tenant_id, booking_id, service_type_code, base_status_code, sub_status_code, supplier_id,
           operational_owner_user_id, owner_user_id, owner_department_id, owner_branch_id,
           sales_owner_user_id, sales_owner_department_id, sales_owner_branch_id,
           currency_code, cost_amount, selling_amount,
           finance_approval_required, created_by
       )
       values (
           v_tenant, p_booking_id, p_service_type_code, 'draft', p_sub_status_code, p_supplier_id,
           v_actor, v_actor, v_bk.department_id, v_bk.branch_id,
           v_actor, v_bk.department_id, v_bk.branch_id,
           p_currency_code, p_cost_amount, p_selling_amount,
           p_finance_approval_required, v_actor
       )
       returning id into v_item;

       perform app.record_event(
           v_tenant, 'booking_item_created', 'booking_item', v_item, v_actor, null, 'draft', null,
           jsonb_build_object('booking_id', p_booking_id, 'service_type_code', p_service_type_code,
                              'currency_code', p_currency_code)
       );

       return v_item;
   end;
   $function$

   ;

   CREATE OR REPLACE FUNCTION app.advance_booking_item(p_booking_item_id uuid, p_to_status text, p_reason text DEFAULT NULL::text, p_sub_status_code text DEFAULT NULL::text, p_cancellation_reason_code text DEFAULT NULL::text)
    RETURNS text
    LANGUAGE plpgsql
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_item record;
       v_event text;
       v_is_cancel boolean;
       v_is_no_show boolean;
       v_sub_catalog text;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       select bi.id, bi.service_type_code, bi.base_status_code, bi.is_archived,
              bi.finance_approval_required, bi.finance_approval_status_code
         into v_item
       from public.booking_items bi
       where bi.id = p_booking_item_id and bi.tenant_id = v_tenant;
       if not found then
           raise exception 'booking item is not in your tenant';
       end if;
       if v_item.is_archived then
           raise exception 'booking item is archived';
       end if;

       -- Canonical allowed transitions (26 Booking Item Base State Machine) + mandated event per target.
       select t.ev into v_event
       from (values
           ('draft',       'pending',     'booking_item_pending'),
           ('draft',       'completed',   'booking_item_completed'),
           ('draft',       'cancelled',   'booking_item_cancelled'),
           ('pending',     'confirmed',   'booking_item_confirmed'),
           ('pending',     'cancelled',   'booking_item_cancelled'),
           ('confirmed',   'in_progress', 'booking_item_in_progress'),
           ('confirmed',   'completed',   'booking_item_completed'),
           ('confirmed',   'cancelled',   'booking_item_cancelled'),
           ('confirmed',   'no_show',     'booking_item_no_show_recorded'),
           ('in_progress', 'completed',   'booking_item_completed'),
           ('in_progress', 'cancelled',   'booking_item_cancelled'),
           ('in_progress', 'no_show',     'booking_item_no_show_recorded')
       ) as t(frm, to_s, ev)
       where t.frm = v_item.base_status_code and t.to_s = p_to_status;

       if v_event is null then
           raise exception 'transition not allowed: % -> %', v_item.base_status_code, p_to_status;
       end if;

       perform app.authorize('UPDATE_BOOKING_ITEM_STATUS');

       -- FINANCE GATE (ADR-0020): confirmed -> in_progress begins execution. If the item is finance-gated,
       -- an approved finance_execution_approval must exist. Ungated items (finance_approval_required=false)
       -- pass through unchanged.
       if v_item.base_status_code = 'confirmed' and p_to_status = 'in_progress'
          and v_item.finance_approval_required
          and coalesce(v_item.finance_approval_status_code, '') <> 'approved' then
           raise exception 'execution blocked: finance approval is required and not approved for this booking item';
       end if;

       v_is_cancel := (p_to_status = 'cancelled');
       v_is_no_show := (p_to_status = 'no_show');

       if v_is_cancel then
           if p_cancellation_reason_code is null then
               raise exception 'cancellation requires a cancellation_reason_code';
           end if;
           if not exists (
               select 1 from public.catalog_values
               where catalog_type_code = 'booking_cancellation_reason_code'
                 and code = p_cancellation_reason_code
           ) then
               raise exception 'unknown booking_cancellation_reason_code: %', p_cancellation_reason_code;
           end if;
       end if;

       -- Optional service-specific sub-status set alongside the transition: the families app.sub_status_family names (canon 13/26).
       if p_sub_status_code is not null then
           v_sub_catalog := app.sub_status_family(v_item.service_type_code);
           if v_sub_catalog is null then
               raise exception 'service_type % does not support a sub_status', v_item.service_type_code;
           end if;
           if not exists (
               select 1 from public.catalog_values
               where catalog_type_code = v_sub_catalog and code = p_sub_status_code
           ) then
               raise exception 'unknown % value: %', v_sub_catalog, p_sub_status_code;
           end if;
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       update public.booking_items
       set base_status_code = p_to_status,
           sub_status_code = coalesce(p_sub_status_code, sub_status_code),
           cancellation_reason_code = case when v_is_cancel then p_cancellation_reason_code
                                           else cancellation_reason_code end,
           cancelled_at = case when v_is_cancel then now() else cancelled_at end,
           cancelled_by = case when v_is_cancel then v_actor else cancelled_by end,
           no_show_at = case when v_is_no_show then now() else no_show_at end,
           no_show_recorded_by = case when v_is_no_show then v_actor else no_show_recorded_by end,
           completed_at = case when p_to_status = 'completed' then now() else completed_at end,
           updated_at = now()
       where id = p_booking_item_id;

       perform app.record_event(
           v_tenant, v_event, 'booking_item', p_booking_item_id, v_actor,
           v_item.base_status_code, p_to_status, p_reason,
           jsonb_build_object('sub_status_code', p_sub_status_code,
                              'cancellation_reason_code', case when v_is_cancel then p_cancellation_reason_code end),
           case when v_is_cancel or v_is_no_show then 'warning' else 'info' end
       );

       return p_to_status;
   end;
   $function$

   ;

   -- ---------------------------------------------------------------------------------------------------
   -- D. Authority helpers (internal; no role may call them directly)
   -- ---------------------------------------------------------------------------------------------------

   -- The caller holds the key by role or override, the same query as app.has_permission without the plan
   -- ceiling: what a caller may hand on is bounded by its authority, not by today's plan.
   create or replace function app.holds_key_by_authority(p_permission_key text)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
     return (
       with me as (
           select u.id, u.tenant_id
           from public.users u
           where u.auth_user_id = (select auth.uid())
             and u.is_active
             and u.tenant_id = app.current_tenant_id()
       ),
       perm as (
           select p.id
           from public.permissions p
           where p.key = p_permission_key and p.is_active
       ),
       override as (
           select g.effect
           from public.user_permission_grants g
           join me on me.id = g.user_id and me.tenant_id = g.tenant_id
           join perm on perm.id = g.permission_id
           where g.is_active
             and g.starts_at <= now()
             and (g.ends_at is null or g.ends_at > now())
       )
       select
           not exists (select 1 from override where effect = 'deny')
           and (
               exists (select 1 from override where effect = 'grant')
               or exists (
                   select 1
                   from me
                   join public.user_role_assignments ura
                       on ura.user_id = me.id
                      and ura.tenant_id = me.tenant_id
                      and ura.is_active
                      and ura.starts_at <= now()
                      and (ura.ends_at is null or ura.ends_at > now())
                   join public.roles r on r.id = ura.role_id and r.is_active
                   join public.role_permissions rp on rp.role_id = ura.role_id
                   join perm on perm.id = rp.permission_id
               )
           )
     );
   end;
   $function$;

   -- VIEW_ALL_BRANCHES sees everything the three narrower view keys see, so its holder covers them. A key no active
   -- role carries (an override-only or plan-gated key: API access, advanced dashboards) is held by nobody by role, so
   -- MANAGE_PERMISSIONS covers it while it is active: the plan ceiling still gates its use, and the platform keys keep
   -- their own refusal in `app.guard_platform_permission_grant`.
   create or replace function app.caller_covers_key(p_permission_key text)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
       return app.holds_key_by_authority(p_permission_key)
           or (p_permission_key in ('VIEW_DEPARTMENT_RECORDS', 'VIEW_DEPARTMENT_QUEUE', 'VIEW_BRANCH_DATA')
               and app.holds_key_by_authority('VIEW_ALL_BRANCHES'))
           or (exists (select 1 from public.permissions p where p.key = p_permission_key and p.is_active)
               and not exists (
                   select 1
                   from public.role_permissions rp
                   join public.roles r on r.id = rp.role_id and r.is_active
                   join public.permissions p on p.id = rp.permission_id
                   where p.key = p_permission_key
               )
               and app.holds_key_by_authority('MANAGE_PERMISSIONS'));
   end;
   $function$;

   create or replace function app.holds_all_role_keys(p_role_id uuid)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
       return not exists (
           select 1
           from public.role_permissions rp
           join public.permissions p on p.id = rp.permission_id and p.is_active
           where rp.role_id = p_role_id
             and not app.caller_covers_key(p.key)
       );
   end;
   $function$;

   create or replace function app.is_live_owner(p_tenant_id uuid, p_user_id uuid)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
       return exists (
           select 1
           from public.users u
           join public.user_role_assignments ura on ura.user_id = u.id and ura.tenant_id = u.tenant_id
           join public.roles r on r.id = ura.role_id
           where u.id = p_user_id
             and u.tenant_id = p_tenant_id
             and u.is_active
             and r.code = 'owner' and r.is_active
             and ura.is_active
             and ura.starts_at <= now()
             and (ura.ends_at is null or ura.ends_at > now())
       );
   end;
   $function$;

   -- VOLATILE on purpose: after the per-tenant lock each statement reads a fresh snapshot, so two sessions
   -- ending the last two owners one at a time cannot both pass.
   create or replace function app.assert_owner_remains(p_tenant_id uuid, p_excluding_user_id uuid,
       p_excluding_assignment_id uuid)
   returns void
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $function$
   begin
       perform pg_advisory_xact_lock(hashtext('app.owner_set:' || p_tenant_id::text));
       if not exists (
           select 1
           from public.users u
           join public.user_role_assignments ura on ura.user_id = u.id and ura.tenant_id = u.tenant_id
           join public.roles r on r.id = ura.role_id
           where u.tenant_id = p_tenant_id
             and u.is_active
             and (p_excluding_user_id is null or u.id <> p_excluding_user_id)
             and (p_excluding_assignment_id is null or ura.id <> p_excluding_assignment_id)
             and r.code = 'owner' and r.is_active
             and ura.is_active
             and ura.starts_at <= now()
             and (ura.ends_at is null or ura.ends_at > now())
       ) then
           raise exception 'a tenant keeps at least one active owner' using errcode = '23514';
       end if;
   end;
   $function$;

   revoke execute on function app.holds_key_by_authority(text) from public, anon, authenticated;
   revoke execute on function app.caller_covers_key(text) from public, anon, authenticated;
   revoke execute on function app.holds_all_role_keys(uuid) from public, anon, authenticated;
   revoke execute on function app.is_live_owner(uuid, uuid) from public, anon, authenticated;
   revoke execute on function app.assert_owner_remains(uuid, uuid, uuid) from public, anon, authenticated;

   -- ---------------------------------------------------------------------------------------------------
   -- E. Role grants: a grant passes only inside the granter's own authority
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.guard_role_assignment_change()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_role_code text;
       v_old_live boolean;
       v_new_live boolean;
   begin
       -- The composite FK is MATCH SIMPLE: a null branch would let any department through.
       if tg_op = 'INSERT' and new.scope_type = 'department' and new.branch_id is null then
           raise exception 'a department-scoped role grant names the department''s branch'
               using errcode = '23514';
       end if;

       if (select auth.uid()) is null then
           return new;
       end if;

       v_new_live := new.is_active and (new.ends_at is null or new.ends_at > now());

       if tg_op = 'UPDATE' then
           if (new.id, new.tenant_id, new.user_id, new.role_id, new.scope_type, new.branch_id,
               new.department_id, new.starts_at, new.created_at)
              is distinct from
              (old.id, old.tenant_id, old.user_id, old.role_id, old.scope_type, old.branch_id,
               old.department_id, old.starts_at, old.created_at) then
               raise exception 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one'
                   using errcode = '23514';
           end if;
           v_old_live := old.is_active and (old.ends_at is null or old.ends_at > now());
           if new.ends_at is distinct from old.ends_at and v_old_live and v_new_live then
               raise exception 'a live role grant''s end moves only by ending it; revoke it and assign a new one'
                   using errcode = '23514';
           end if;
       else
           v_old_live := false;
       end if;

       select r.code into v_role_code from public.roles r where r.id = new.role_id;

       if v_new_live and not v_old_live then
           -- A new grant, or an ended one brought back: the same test either way.
           if new.tenant_id is distinct from app.current_tenant_id() then
               raise exception 'permission denied: the role grant is not in your tenant' using errcode = '42501';
           end if;
           perform app.authorize('MANAGE_USERS');
           if new.scope_type = 'platform' then
               raise exception 'permission denied: a tenant role grant cannot carry platform scope'
                   using errcode = '42501';
           end if;
           if v_role_code in ('owner', 'system_administrator')
              and not app.is_live_owner(new.tenant_id, app.current_user_id()) then
               raise exception 'permission denied: only an owner grants the % role', v_role_code
                   using errcode = '42501';
           end if;
           if not app.holds_all_role_keys(new.role_id) then
               raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                   using errcode = '42501';
           end if;
       elsif v_old_live and not v_new_live then
           perform app.authorize('MANAGE_USERS');
           if v_role_code in ('owner', 'system_administrator')
              and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
               raise exception 'permission denied: only an owner ends the % role', v_role_code
                   using errcode = '42501';
           end if;
           if not app.holds_all_role_keys(old.role_id) then
               raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                   using errcode = '42501';
           end if;
           if v_role_code = 'owner' then
               perform app.assert_owner_remains(old.tenant_id, null, old.id);
           end if;
       end if;

       return new;
   end;
   $function$;

   drop trigger if exists user_role_assignments_guard_change on public.user_role_assignments;
   create trigger user_role_assignments_guard_change
       before insert or update on public.user_role_assignments
       for each row execute function app.guard_role_assignment_change();

   -- E2. The audit of a role change no longer re-checks authority after the change (see the guard above).
   create or replace function app.emit_role_change()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       -- SCALARS, NOT A RECORD. plpgsql binds every referenced variable as a query parameter before
       -- the statement runs, so reading a field of an unassigned RECORD raises 55000 before any guard
       -- can short-circuit -- the failure mode SPEC-159-A hit. Branching on tg_op into scalars is the
       -- shape that survives all three operations.
       v_tenant   uuid;
       v_user     uuid;
       v_role_id  uuid;
       v_assign   uuid;
       v_scope    text;
       v_branch   uuid;
       v_dept     uuid;
       v_role     text;
       v_actor    uuid;
       v_was_live boolean;
       v_now_live boolean;
   begin
       if tg_op = 'DELETE' then
           v_tenant := old.tenant_id; v_user := old.user_id; v_role_id := old.role_id;
           v_assign := old.id; v_scope := old.scope_type;
           v_branch := old.branch_id; v_dept := old.department_id;
           v_was_live := old.is_active and (old.ends_at is null or old.ends_at > now());
           v_now_live := false;
       elsif tg_op = 'INSERT' then
           v_tenant := new.tenant_id; v_user := new.user_id; v_role_id := new.role_id;
           v_assign := new.id; v_scope := new.scope_type;
           v_branch := new.branch_id; v_dept := new.department_id;
           v_was_live := false;
           v_now_live := new.is_active and (new.ends_at is null or new.ends_at > now());
       else
           v_tenant := new.tenant_id; v_user := new.user_id; v_role_id := new.role_id;
           v_assign := new.id; v_scope := new.scope_type;
           v_branch := new.branch_id; v_dept := new.department_id;
           v_was_live := old.is_active and (old.ends_at is null or old.ends_at > now());
           v_now_live := new.is_active and (new.ends_at is null or new.ends_at > now());
       end if;

       -- EFFECTIVE ACCESS is what is audited, not column churn. Correcting a typo in `scope_type`
       -- is not a privilege change and must not look like one in the spine; flipping `is_active`,
       -- or setting `ends_at` into the past, is. Both columns are read because either one alone
       -- can end a grant -- SPEC-148 proved the resolution primitives honour both.
       if v_was_live = v_now_live then
           return case when tg_op = 'DELETE' then old else new end;
       end if;

       -- Platform paths (provisioning, migrations, service_role) carry no session and are outside
       -- per-table enforcement, exactly as in SPEC-145/149 and `app.enforce_archive_authority`. They
       -- are still AUDITED -- the exemption is from the permission check, never from the record.
       if (select auth.uid()) is not null then
           -- `authorize`, not `has_permission`: changing who holds a role costs the same step-up through
           -- direct DML as through the RPC. An INSERT or UPDATE was already authorized by
           -- user_role_assignments_guard_change BEFORE the row changed (SPEC-353); checking again here,
           -- after the change, would refuse an owner stepping down from the very role that held the key.
           -- DELETE has no BEFORE guard, so it is checked here.
           if tg_op = 'DELETE' then
               perform app.authorize('MANAGE_USERS');
           end if;
           v_actor := app.current_user_id();
       end if;

       select r.code into v_role from public.roles r where r.id = v_role_id;

       perform app.record_event(
           v_tenant,
           case when v_now_live then 'role_assigned' else 'role_removed' end,
           'user', v_user, v_actor,
           case when v_now_live then null else v_role end,
           case when v_now_live then v_role else null end,
           tg_op,
           jsonb_build_object('role_code', v_role, 'scope_type', v_scope,
                              'branch_id', v_branch, 'department_id', v_dept,
                              'assignment_id', v_assign),
           'security');

       return case when tg_op = 'DELETE' then old else new end;
   end;
   $function$;

   -- ---------------------------------------------------------------------------------------------------
   -- F. Permission overrides: the same bound, and no administrator denies itself
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.guard_permission_grant_authority()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_actor uuid;
       v_key text;
       v_old_live boolean := false;
       v_new_live boolean;
   begin
       if (select auth.uid()) is null then
           return new;
       end if;
       if new.tenant_id is distinct from app.current_tenant_id() then
           raise exception 'permission denied: the permission grant is not in your tenant' using errcode = '42501';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');

       v_actor := app.current_user_id();
       if app.is_live_owner(new.tenant_id, new.user_id) and not app.is_live_owner(new.tenant_id, v_actor) then
           raise exception 'permission denied: only an owner sets a permission override on an owner'
               using errcode = '42501';
       end if;

       v_new_live := new.is_active and (new.ends_at is null or new.ends_at > now());
       if tg_op = 'UPDATE' then
           v_old_live := old.is_active and (old.ends_at is null or old.ends_at > now());
       end if;

       if new.user_id = v_actor and new.effect = 'deny' and v_new_live
          and not (tg_op = 'UPDATE' and v_old_live and old.effect = 'deny') then
           raise exception 'permission denied: an administrator does not deny itself' using errcode = '42501';
       end if;
       if tg_op = 'UPDATE' and old.user_id = v_actor and old.effect = 'deny' and v_old_live and not v_new_live then
           raise exception 'permission denied: an administrator does not lift a deny on itself' using errcode = '42501';
       end if;

       if new.effect = 'grant' and v_new_live
          and not (tg_op = 'UPDATE' and v_old_live and old.effect = 'grant') then
           select p.key into v_key from public.permissions p where p.id = new.permission_id;
           if not app.caller_covers_key(v_key) then
               raise exception 'permission denied: you do not hold %', v_key using errcode = '42501';
           end if;
       end if;

       return new;
   end;
   $function$;

   -- ---------------------------------------------------------------------------------------------------
   -- G. Memberships: only an owner changes an owner, and the last owner stays
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.guard_membership_authority()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_role record;
   begin
       if (select auth.uid()) is null then
           return new;
       end if;

       if tg_op = 'UPDATE' then
           if old.auth_user_id is null
              and new.auth_user_id = (select auth.uid())
              and new.tenant_id        is not distinct from old.tenant_id
              and new.email            is not distinct from old.email
              and new.is_active        is not distinct from old.is_active
              and new.is_platform_user is not distinct from old.is_platform_user
           then
               return new;
           end if;
       end if;

       perform app.authorize('MANAGE_USERS');

       if tg_op = 'UPDATE' then
           if app.is_live_owner(old.tenant_id, old.id)
              and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
               raise exception 'permission denied: only an owner changes an owner''s membership'
                   using errcode = '42501';
           end if;

           if new.is_active is distinct from old.is_active then
               -- Turning a member on or off turns their roles on or off: the caller must hold them all.
               for v_role in
                   select ura.role_id, r.code
                   from public.user_role_assignments ura
                   join public.roles r on r.id = ura.role_id
                   where ura.user_id = old.id and ura.tenant_id = old.tenant_id
                     and ura.is_active and (ura.ends_at is null or ura.ends_at > now())
               loop
                   if not app.holds_all_role_keys(v_role.role_id) then
                       raise exception 'permission denied: the member holds the % role, which carries keys you do not hold',
                           v_role.code using errcode = '42501';
                   end if;
               end loop;
               if old.is_active and not new.is_active and app.is_live_owner(old.tenant_id, old.id) then
                   perform app.assert_owner_remains(old.tenant_id, old.id, null);
               end if;
           end if;
       end if;

       return new;
   end;
   $function$;

   -- ---------------------------------------------------------------------------------------------------
   -- H. A department-scoped grant names a department of its own branch
   -- ---------------------------------------------------------------------------------------------------
   alter table public.user_role_assignments
       add constraint user_role_assignments_department_in_branch_fkey
       foreign key (tenant_id, branch_id, department_id)
       references public.departments (tenant_id, branch_id, id)
       on delete restrict;

   -- ---------------------------------------------------------------------------------------------------
   -- I. A branch edit is recorded, as a department edit is
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.emit_branch_change()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_prev jsonb;
       v_next jsonb;
   begin
       if (select auth.uid()) is null then
           return null;
       end if;

       v_prev := jsonb_build_object('name', old.name, 'branch_type', old.branch_type,
           'primary_phone', old.primary_phone, 'address', old.address, 'is_active', old.is_active);
       v_next := jsonb_build_object('name', new.name, 'branch_type', new.branch_type,
           'primary_phone', new.primary_phone, 'address', new.address, 'is_active', new.is_active);
       if v_prev = v_next then
           return null;
       end if;

       perform app.record_event(
           new.tenant_id, 'branch_changed', 'branch', new.id, null,
           case when old.is_active then 'active' else 'inactive' end,
           case when new.is_active then 'active' else 'inactive' end, null,
           jsonb_build_object('previous', v_prev, 'current', v_next),
           'info');
       return null;
   end;
   $function$;

   revoke execute on function app.emit_branch_change() from public, anon, authenticated;

   create trigger branches_emit_change
       after update on public.branches
       for each row execute function app.emit_branch_change();

   -- ---------------------------------------------------------------------------------------------------
   -- J. Admin doors. SECURITY INVOKER: RLS and the triggers above decide; each RPC adds the tenant check.
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.update_tenant_user(p_user_id uuid, p_full_name text, p_phone text)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_USERS');
       if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
           raise exception 'target user is not in your tenant';
       end if;
       update public.users
          set full_name = coalesce(nullif(btrim(p_full_name), ''), full_name),
              phone     = coalesce(nullif(btrim(p_phone), ''), phone)
        where id = p_user_id and tenant_id = v_tenant;
   end;
   $function$;

   create or replace function app.set_user_active(p_user_id uuid, p_is_active boolean)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_USERS');
       if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
           raise exception 'target user is not in your tenant';
       end if;
       update public.users set is_active = p_is_active
        where id = p_user_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
   end;
   $function$;

   create or replace function app.update_branch(p_branch_id uuid, p_name text, p_branch_type text,
       p_primary_phone text, p_address text)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_BRANCHES');
       if not exists (select 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant) then
           raise exception 'branch is not in your tenant';
       end if;
       update public.branches
          set name          = coalesce(nullif(btrim(p_name), ''), name),
              branch_type   = coalesce(nullif(btrim(p_branch_type), ''), branch_type),
              primary_phone = coalesce(nullif(btrim(p_primary_phone), ''), primary_phone),
              address       = coalesce(nullif(btrim(p_address), ''), address)
        where id = p_branch_id and tenant_id = v_tenant;
   end;
   $function$;

   create or replace function app.set_branch_active(p_branch_id uuid, p_is_active boolean)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_BRANCHES');
       if not exists (select 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant) then
           raise exception 'branch is not in your tenant';
       end if;
       update public.branches set is_active = p_is_active
        where id = p_branch_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
   end;
   $function$;

   create or replace function app.update_department(p_department_id uuid, p_name text, p_department_type_code text)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_DEPARTMENTS');
       if not exists (select 1 from public.departments d where d.id = p_department_id and d.tenant_id = v_tenant) then
           raise exception 'department is not in your tenant';
       end if;
       update public.departments
          set name                 = coalesce(nullif(btrim(p_name), ''), name),
              department_type_code = coalesce(nullif(btrim(p_department_type_code), ''), department_type_code)
        where id = p_department_id and tenant_id = v_tenant;
   end;
   $function$;

   create or replace function app.set_department_active(p_department_id uuid, p_is_active boolean)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_DEPARTMENTS');
       if not exists (select 1 from public.departments d where d.id = p_department_id and d.tenant_id = v_tenant) then
           raise exception 'department is not in your tenant';
       end if;
       update public.departments set is_active = p_is_active
        where id = p_department_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
   end;
   $function$;

   create or replace function app.end_user_branch(p_assignment_id uuid)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_USERS');
       if not exists (select 1 from public.user_branch_assignments a
                      where a.id = p_assignment_id and a.tenant_id = v_tenant) then
           raise exception 'branch assignment is not in your tenant';
       end if;
       update public.user_branch_assignments
          set ends_at = greatest(now(), starts_at)
        where id = p_assignment_id and tenant_id = v_tenant
          and (ends_at is null or ends_at > now());
   end;
   $function$;

   create or replace function app.grant_user_permission(p_user_id uuid, p_permission_key text,
       p_effect text default 'grant', p_ends_at timestamptz default null)
   returns uuid
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_permission uuid;
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       select p.id into v_permission from public.permissions p where p.key = p_permission_key and p.is_active;
       if v_permission is null then
           raise exception 'unknown permission key: %', p_permission_key;
       end if;
       if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
           raise exception 'target user is not in your tenant';
       end if;
       insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, ends_at)
       values (v_tenant, p_user_id, v_permission, coalesce(p_effect, 'grant'), p_ends_at)
       on conflict (tenant_id, user_id, permission_id, effect) do update
          set is_active = true, starts_at = now(), ends_at = excluded.ends_at
       returning id into v_id;
       return v_id;
   end;
   $function$;

   create or replace function app.revoke_user_permission(p_grant_id uuid)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       if not exists (select 1 from public.user_permission_grants g
                      where g.id = p_grant_id and g.tenant_id = v_tenant) then
           raise exception 'permission grant is not in your tenant';
       end if;
       -- ends_at must stay after starts_at (table CHECK), so an override that starts now ends a microsecond on.
       update public.user_permission_grants
          set is_active = false,
              ends_at = case when ends_at is null or ends_at > now()
                             then greatest(now(), starts_at + interval '1 microsecond')
                             else ends_at end
        where id = p_grant_id and tenant_id = v_tenant and is_active;
   end;
   $function$;

   revoke execute on function app.update_tenant_user(uuid, text, text) from public;
   revoke execute on function app.set_user_active(uuid, boolean) from public;
   revoke execute on function app.update_branch(uuid, text, text, text, text) from public;
   revoke execute on function app.set_branch_active(uuid, boolean) from public;
   revoke execute on function app.update_department(uuid, text, text) from public;
   revoke execute on function app.set_department_active(uuid, boolean) from public;
   revoke execute on function app.end_user_branch(uuid) from public;
   revoke execute on function app.grant_user_permission(uuid, text, text, timestamptz) from public;
   revoke execute on function app.revoke_user_permission(uuid) from public;
   revoke execute on function app.update_tenant_user(uuid, text, text) from anon;
   revoke execute on function app.set_user_active(uuid, boolean) from anon;
   revoke execute on function app.update_branch(uuid, text, text, text, text) from anon;
   revoke execute on function app.set_branch_active(uuid, boolean) from anon;
   revoke execute on function app.update_department(uuid, text, text) from anon;
   revoke execute on function app.set_department_active(uuid, boolean) from anon;
   revoke execute on function app.end_user_branch(uuid) from anon;
   revoke execute on function app.grant_user_permission(uuid, text, text, timestamptz) from anon;
   revoke execute on function app.revoke_user_permission(uuid) from anon;
   grant execute on function app.update_tenant_user(uuid, text, text) to authenticated;
   grant execute on function app.set_user_active(uuid, boolean) to authenticated;
   grant execute on function app.update_branch(uuid, text, text, text, text) to authenticated;
   grant execute on function app.set_branch_active(uuid, boolean) to authenticated;
   grant execute on function app.update_department(uuid, text, text) to authenticated;
   grant execute on function app.set_department_active(uuid, boolean) to authenticated;
   grant execute on function app.end_user_branch(uuid) to authenticated;
   grant execute on function app.grant_user_permission(uuid, text, text, timestamptz) to authenticated;
   grant execute on function app.revoke_user_permission(uuid) to authenticated;

   create or replace function public.update_tenant_user(p_user_id uuid, p_full_name text, p_phone text)
   returns void language sql set search_path to ''
   as $function$ select app.update_tenant_user(p_user_id => p_user_id, p_full_name => p_full_name, p_phone => p_phone); $function$;

   create or replace function public.set_user_active(p_user_id uuid, p_is_active boolean)
   returns void language sql set search_path to ''
   as $function$ select app.set_user_active(p_user_id => p_user_id, p_is_active => p_is_active); $function$;

   create or replace function public.update_branch(p_branch_id uuid, p_name text, p_branch_type text,
       p_primary_phone text, p_address text)
   returns void language sql set search_path to ''
   as $function$ select app.update_branch(p_branch_id => p_branch_id, p_name => p_name, p_branch_type => p_branch_type,
       p_primary_phone => p_primary_phone, p_address => p_address); $function$;

   create or replace function public.set_branch_active(p_branch_id uuid, p_is_active boolean)
   returns void language sql set search_path to ''
   as $function$ select app.set_branch_active(p_branch_id => p_branch_id, p_is_active => p_is_active); $function$;

   create or replace function public.update_department(p_department_id uuid, p_name text, p_department_type_code text)
   returns void language sql set search_path to ''
   as $function$ select app.update_department(p_department_id => p_department_id, p_name => p_name,
       p_department_type_code => p_department_type_code); $function$;

   create or replace function public.set_department_active(p_department_id uuid, p_is_active boolean)
   returns void language sql set search_path to ''
   as $function$ select app.set_department_active(p_department_id => p_department_id, p_is_active => p_is_active); $function$;

   create or replace function public.end_user_branch(p_assignment_id uuid)
   returns void language sql set search_path to ''
   as $function$ select app.end_user_branch(p_assignment_id => p_assignment_id); $function$;

   create or replace function public.grant_user_permission(p_user_id uuid, p_permission_key text,
       p_effect text default 'grant', p_ends_at timestamptz default null)
   returns uuid language sql set search_path to ''
   as $function$ select app.grant_user_permission(p_user_id => p_user_id, p_permission_key => p_permission_key,
       p_effect => p_effect, p_ends_at => p_ends_at); $function$;

   create or replace function public.revoke_user_permission(p_grant_id uuid)
   returns void language sql set search_path to ''
   as $function$ select app.revoke_user_permission(p_grant_id => p_grant_id); $function$;

   revoke execute on function public.update_tenant_user(uuid, text, text) from public, anon, authenticated;
   revoke execute on function public.set_user_active(uuid, boolean) from public, anon, authenticated;
   revoke execute on function public.update_branch(uuid, text, text, text, text) from public, anon, authenticated;
   revoke execute on function public.set_branch_active(uuid, boolean) from public, anon, authenticated;
   revoke execute on function public.update_department(uuid, text, text) from public, anon, authenticated;
   revoke execute on function public.set_department_active(uuid, boolean) from public, anon, authenticated;
   revoke execute on function public.end_user_branch(uuid) from public, anon, authenticated;
   revoke execute on function public.grant_user_permission(uuid, text, text, timestamptz) from public, anon, authenticated;
   revoke execute on function public.revoke_user_permission(uuid) from public, anon, authenticated;
   grant execute on function public.update_tenant_user(uuid, text, text) to authenticated;
   grant execute on function public.set_user_active(uuid, boolean) to authenticated;
   grant execute on function public.update_branch(uuid, text, text, text, text) to authenticated;
   grant execute on function public.set_branch_active(uuid, boolean) to authenticated;
   grant execute on function public.update_department(uuid, text, text) to authenticated;
   grant execute on function public.set_department_active(uuid, boolean) to authenticated;
   grant execute on function public.end_user_branch(uuid) to authenticated;
   grant execute on function public.grant_user_permission(uuid, text, text, timestamptz) to authenticated;
   grant execute on function public.revoke_user_permission(uuid) to authenticated;

   -- ---------------------------------------------------------------------------------------------------
   -- K. Tags on customers and leads
   -- ---------------------------------------------------------------------------------------------------
   create table public.customer_tags (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       customer_id uuid not null,
       tag_code text not null,
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       removed_at timestamptz,
       removed_by uuid,
       constraint customer_tags_customer_fkey foreign key (tenant_id, customer_id)
           references public.customers (tenant_id, id) on delete restrict,
       constraint customer_tags_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint customer_tags_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );

   create table public.lead_tags (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       lead_id uuid not null,
       tag_code text not null,
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       removed_at timestamptz,
       removed_by uuid,
       constraint lead_tags_lead_fkey foreign key (tenant_id, lead_id)
           references public.leads (tenant_id, id) on delete restrict,
       constraint lead_tags_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint lead_tags_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );

   create unique index customer_tags_one_active_idx on public.customer_tags (tenant_id, customer_id, tag_code) where is_active;
   create index customer_tags_tenant_id_idx on public.customer_tags (tenant_id);
   create index customer_tags_customer_id_idx on public.customer_tags (customer_id);
   create unique index lead_tags_one_active_idx on public.lead_tags (tenant_id, lead_id, tag_code) where is_active;
   create index lead_tags_tenant_id_idx on public.lead_tags (tenant_id);
   create index lead_tags_lead_id_idx on public.lead_tags (lead_id);

   -- A tag row keeps who placed it on what; the only change is its removal, stamped with who and when.
   create or replace function app.guard_record_tag_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_assigned uuid;
   begin
       if tg_op = 'UPDATE' then
           if (to_jsonb(new) - array['is_active', 'removed_at', 'removed_by'])
              is distinct from (to_jsonb(old) - array['is_active', 'removed_at', 'removed_by'])
              or not (old.is_active and not new.is_active) then
               raise exception 'a tag is only removed; place a new one instead' using errcode = '23514';
           end if;
           new.removed_at := now();
           new.removed_by := app.current_user_id();
       end if;

       if (select auth.uid()) is null then
           return new;
       end if;

       if tg_table_name = 'customer_tags' then
           perform app.authorize('CREATE_CUSTOMER');
           if not exists (select 1 from public.customers c
                          where c.id = new.customer_id and c.tenant_id = new.tenant_id) then
               raise exception 'customer is not in your tenant' using errcode = '42501';
           end if;
       else
           select l.assigned_user_id into v_assigned
           from public.leads l
           where l.id = new.lead_id and l.tenant_id = new.tenant_id;
           if not found then
               raise exception 'lead is not in your tenant' using errcode = '42501';
           end if;
           perform app.require_lead_handler(v_assigned);
       end if;
       return new;
   end;
   $function$;

   revoke execute on function app.guard_record_tag_change() from public, anon, authenticated;

   create trigger customer_tags_derive_created_by before insert or update on public.customer_tags
       for each row execute function app.derive_created_by();
   create trigger customer_tags_enforce_catalog_codes before insert or update on public.customer_tags
       for each row execute function app.enforce_catalog_codes('tag_code', 'record_tag');
   create trigger customer_tags_enforce_subscription_write_gate before insert or update or delete on public.customer_tags
       for each row execute function app.enforce_subscription_write_gate();
   create trigger customer_tags_guard_change before insert or update on public.customer_tags
       for each row execute function app.guard_record_tag_change();

   create trigger lead_tags_derive_created_by before insert or update on public.lead_tags
       for each row execute function app.derive_created_by();
   create trigger lead_tags_enforce_catalog_codes before insert or update on public.lead_tags
       for each row execute function app.enforce_catalog_codes('tag_code', 'record_tag');
   create trigger lead_tags_enforce_subscription_write_gate before insert or update or delete on public.lead_tags
       for each row execute function app.enforce_subscription_write_gate();
   create trigger lead_tags_guard_change before insert or update on public.lead_tags
       for each row execute function app.guard_record_tag_change();

   alter table public.customer_tags enable row level security;
   alter table public.lead_tags enable row level security;

   create policy scope_isolation on public.customer_tags for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.customers p where p.id = customer_tags.customer_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.customers p where p.id = customer_tags.customer_id));

   create policy scope_isolation on public.lead_tags for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.leads p where p.id = lead_tags.lead_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.leads p where p.id = lead_tags.lead_id));

   revoke all on table public.customer_tags from public, anon, authenticated;
   revoke all on table public.lead_tags from public, anon, authenticated;
   grant select, insert, update on table public.customer_tags to authenticated;
   grant select, insert, update on table public.lead_tags to authenticated;

   create or replace function app.add_customer_tag(p_customer_id uuid, p_tag_code text)
   returns uuid
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_CUSTOMER');
       if not exists (select 1 from public.customers c where c.id = p_customer_id and c.tenant_id = v_tenant) then
           raise exception 'customer is not in your tenant';
       end if;
       insert into public.customer_tags (tenant_id, customer_id, tag_code)
       values (v_tenant, p_customer_id, p_tag_code)
       on conflict (tenant_id, customer_id, tag_code) where is_active do nothing
       returning id into v_id;
       if v_id is null then
           select t.id into v_id from public.customer_tags t
           where t.tenant_id = v_tenant and t.customer_id = p_customer_id and t.tag_code = p_tag_code and t.is_active;
       end if;
       return v_id;
   end;
   $function$;

   create or replace function app.remove_customer_tag(p_customer_id uuid, p_tag_code text)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_CUSTOMER');
       if not exists (select 1 from public.customers c where c.id = p_customer_id and c.tenant_id = v_tenant) then
           raise exception 'customer is not in your tenant';
       end if;
       update public.customer_tags set is_active = false
        where tenant_id = v_tenant and customer_id = p_customer_id and tag_code = p_tag_code and is_active;
   end;
   $function$;

   create or replace function app.add_lead_tag(p_lead_id uuid, p_tag_code text)
   returns uuid
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_assigned uuid;
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       select l.assigned_user_id into v_assigned from public.leads l where l.id = p_lead_id and l.tenant_id = v_tenant;
       if not found then
           raise exception 'lead is not in your tenant' using errcode = '42501';
       end if;
       perform app.require_lead_handler(v_assigned);
       insert into public.lead_tags (tenant_id, lead_id, tag_code)
       values (v_tenant, p_lead_id, p_tag_code)
       on conflict (tenant_id, lead_id, tag_code) where is_active do nothing
       returning id into v_id;
       if v_id is null then
           select t.id into v_id from public.lead_tags t
           where t.tenant_id = v_tenant and t.lead_id = p_lead_id and t.tag_code = p_tag_code and t.is_active;
       end if;
       return v_id;
   end;
   $function$;

   create or replace function app.remove_lead_tag(p_lead_id uuid, p_tag_code text)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_assigned uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       select l.assigned_user_id into v_assigned from public.leads l where l.id = p_lead_id and l.tenant_id = v_tenant;
       if not found then
           raise exception 'lead is not in your tenant' using errcode = '42501';
       end if;
       perform app.require_lead_handler(v_assigned);
       update public.lead_tags set is_active = false
        where tenant_id = v_tenant and lead_id = p_lead_id and tag_code = p_tag_code and is_active;
   end;
   $function$;

   revoke execute on function app.add_customer_tag(uuid, text) from public, anon;
   revoke execute on function app.remove_customer_tag(uuid, text) from public, anon;
   revoke execute on function app.add_lead_tag(uuid, text) from public, anon;
   revoke execute on function app.remove_lead_tag(uuid, text) from public, anon;
   grant execute on function app.add_customer_tag(uuid, text) to authenticated;
   grant execute on function app.remove_customer_tag(uuid, text) to authenticated;
   grant execute on function app.add_lead_tag(uuid, text) to authenticated;
   grant execute on function app.remove_lead_tag(uuid, text) to authenticated;

   create or replace function public.add_customer_tag(p_customer_id uuid, p_tag_code text)
   returns uuid language sql set search_path to ''
   as $function$ select app.add_customer_tag(p_customer_id => p_customer_id, p_tag_code => p_tag_code); $function$;

   create or replace function public.remove_customer_tag(p_customer_id uuid, p_tag_code text)
   returns void language sql set search_path to ''
   as $function$ select app.remove_customer_tag(p_customer_id => p_customer_id, p_tag_code => p_tag_code); $function$;

   create or replace function public.add_lead_tag(p_lead_id uuid, p_tag_code text)
   returns uuid language sql set search_path to ''
   as $function$ select app.add_lead_tag(p_lead_id => p_lead_id, p_tag_code => p_tag_code); $function$;

   create or replace function public.remove_lead_tag(p_lead_id uuid, p_tag_code text)
   returns void language sql set search_path to ''
   as $function$ select app.remove_lead_tag(p_lead_id => p_lead_id, p_tag_code => p_tag_code); $function$;

   revoke execute on function public.add_customer_tag(uuid, text) from public, anon, authenticated;
   revoke execute on function public.remove_customer_tag(uuid, text) from public, anon, authenticated;
   revoke execute on function public.add_lead_tag(uuid, text) from public, anon, authenticated;
   revoke execute on function public.remove_lead_tag(uuid, text) from public, anon, authenticated;
   grant execute on function public.add_customer_tag(uuid, text) to authenticated;
   grant execute on function public.remove_customer_tag(uuid, text) to authenticated;
   grant execute on function public.add_lead_tag(uuid, text) to authenticated;
   grant execute on function public.remove_lead_tag(uuid, text) to authenticated;
   ```

   The resulting file's Git blob is a760dae08c52b684bcf40427467b8945479bbab1.

2. Check whether `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql` contains `-- pgTAP: an administrator can grant only what it holds, only an owner touches an owner, a tenant ne`; if so record Already Applied when its Git blob is 36fbbde86969daa3d86fa97d25282a5988f6d6aa, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of admin authority: granting only what the caller holds, owner protection, the last owner, the platform scope and the department-in-branch key), and change nothing else:

   ```text
   -- pgTAP: an administrator can grant only what it holds, only an owner touches an owner, a tenant never loses its last
   -- owner, and a department binds only inside its own branch (SPEC-353, G14).
   --
   -- FOUND: the admin write surface was guarded by RLS keys alone. A holder of MANAGE_USERS could assign itself owner
   -- through public.assign_user_role and then hold MANAGE_PERMISSIONS, assign a role with scope_type platform, bind a
   -- department of one branch under another branch, and insert an owner assignment directly; a ceo could end or
   -- deactivate the owner, and the owner could end the tenant's last owner assignment.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
   -- G14: escalation (self-owner, a role with keys the caller lacks, a platform scope, a direct insert), owner protection
   -- (ceo assigns owner, ends the owner, denies the owner, edits the owner), the last owner (revoke and deactivate), the
   -- department-in-branch key, read-scope dominance (owner assigns department roles), tenant isolation, a plain
   -- employee, the session-less provisioning path, and the keys no role carries (MANAGE_PERMISSIONS covers an active one).
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(32);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   insert into auth.users (id, email) values
     ('c2040000-0000-0000-0000-0000000000a1','owner204@example.com'),
     ('c2040000-0000-0000-0000-0000000000a2','admin204@example.com'),
     ('c2040000-0000-0000-0000-0000000000a3','target204@example.com'),
     ('c2040000-0000-0000-0000-0000000000a4','ceo204@example.com'),
     ('c2040000-0000-0000-0000-0000000000a5','seller204@example.com'),
     ('c2040000-0000-0000-0000-0000000000b1','rival204@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2040000-0000-0000-0000-000000000001','Bounded Travel','bounded-travel-204','active'),
     ('c2040000-0000-0000-0000-000000000002','Rival Travel','rival-travel-204','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2040000-0000-0000-0000-000000000001','c2040000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2040000-0000-0000-0000-00000000000a','c2040000-0000-0000-0000-000000000001','Aswan','aswan'),
     ('c2040000-0000-0000-0000-00000000000b','c2040000-0000-0000-0000-000000000001','Dahab','dahab'),
     ('c2040000-0000-0000-0000-00000000000c','c2040000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2040000-0000-0000-0000-0000000000c1','c2040000-0000-0000-0000-000000000001','c2040000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2040000-0000-0000-0000-0000000000c3','c2040000-0000-0000-0000-000000000002','c2040000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2040000-0000-0000-0000-000000000011','c2040000-0000-0000-0000-000000000001','Owner','owner204@example.com',true,'c2040000-0000-0000-0000-0000000000a1'),
     ('c2040000-0000-0000-0000-000000000012','c2040000-0000-0000-0000-000000000001','Admin','admin204@example.com',true,'c2040000-0000-0000-0000-0000000000a2'),
     ('c2040000-0000-0000-0000-000000000013','c2040000-0000-0000-0000-000000000001','Target','target204@example.com',true,'c2040000-0000-0000-0000-0000000000a3'),
     ('c2040000-0000-0000-0000-000000000014','c2040000-0000-0000-0000-000000000001','Chief','ceo204@example.com',true,'c2040000-0000-0000-0000-0000000000a4'),
     ('c2040000-0000-0000-0000-000000000015','c2040000-0000-0000-0000-000000000001','Seller','seller204@example.com',true,'c2040000-0000-0000-0000-0000000000a5'),
     ('c2040000-0000-0000-0000-000000000021','c2040000-0000-0000-0000-000000000002','Rival','rival204@example.com',true,'c2040000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select 'c2040000-0000-0000-0000-000000000001', u, 'c2040000-0000-0000-0000-00000000000a', 'c2040000-0000-0000-0000-0000000000c1', true
   from unnest(array['c2040000-0000-0000-0000-000000000011','c2040000-0000-0000-0000-000000000012',
                     'c2040000-0000-0000-0000-000000000013','c2040000-0000-0000-0000-000000000014',
                     'c2040000-0000-0000-0000-000000000015']::uuid[]) as u;
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2040000-0000-0000-0000-000000000002','c2040000-0000-0000-0000-000000000021','c2040000-0000-0000-0000-00000000000c','c2040000-0000-0000-0000-0000000000c3',true);
   -- Session-less, as provision_tenant and the seeds write: the guards exempt it.
   insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type)
   select v.id, v.tid, v.uid, r.id, 'tenant'
   from (values ('c2040000-0000-0000-0000-000000000031'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2040000-0000-0000-0000-000000000032'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2040000-0000-0000-0000-000000000033'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000013'::uuid,'employee'),
                ('c2040000-0000-0000-0000-000000000034'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000014'::uuid,'ceo'),
                ('c2040000-0000-0000-0000-000000000035'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000015'::uuid,'employee'),
                ('c2040000-0000-0000-0000-000000000041'::uuid,'c2040000-0000-0000-0000-000000000002'::uuid,'c2040000-0000-0000-0000-000000000021'::uuid,'owner')) as v(id, tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   -- The admin is an employee with a MANAGE_USERS override: it may manage users, never grant beyond itself.
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000012', p.id, 'grant', 'pgTAP 204 admin'
   from public.permissions p where p.key = 'MANAGE_USERS';
   -- The ceo carries one deny it must not lift on itself.
   insert into public.user_permission_grants (id, tenant_id, user_id, permission_id, effect, reason)
   select 'c2040000-0000-0000-0000-000000000051', 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000014', p.id, 'deny', 'pgTAP 204 ceo deny'
   from public.permissions p where p.key = 'MANAGE_MARKETING_CAMPAIGN';

   select ok(exists (select 1 from pg_constraint
                     where conrelid = 'public.user_role_assignments'::regclass
                       and conname = 'user_role_assignments_department_in_branch_fkey'),
             'a role assignment''s department is keyed to its branch, as user_branch_assignments already is');

   -- The MANAGE_USERS holder.
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a2');
   set local role authenticated;

   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000012', 'owner') $$,
                    '42501', 'permission denied: only an owner grants the owner role', 'P1: a MANAGE_USERS holder cannot make itself owner');
   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'ceo') $$,
                    '42501', 'permission denied: the ceo role carries keys you do not hold', 'a MANAGE_USERS holder cannot grant a role holding keys it does not hold');
   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'employee', 'platform') $$,
                    '42501', 'permission denied: a tenant role grant cannot carry platform scope', 'P2: a tenant role grant cannot carry platform scope');
   select throws_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000012', r.id, 'tenant'
                       from public.roles r where r.code = 'owner' $$,
                    '42501', 'permission denied: only an owner grants the owner role', 'P4: a direct owner insert is refused like the RPC');
   select throws_ok($$ update public.users set is_active = false where id = 'c2040000-0000-0000-0000-000000000011' $$,
                    '42501', 'permission denied: only an owner changes an owner''s membership', 'a MANAGE_USERS holder cannot deactivate the owner');
   select lives_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'employee', 'department',
                                                     'c2040000-0000-0000-0000-00000000000a', 'c2040000-0000-0000-0000-0000000000c1') $$,
                   'a MANAGE_USERS holder grants a role whose keys it holds');
   select lives_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000033') $$,
                   'a MANAGE_USERS holder ends a role whose keys it holds');
   select throws_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000034') $$,
                    '42501', 'permission denied: the ceo role carries keys you do not hold',
                    'a MANAGE_USERS holder cannot end a role holding keys it does not hold');
   select throws_ok($$ update public.users set is_active = false where id = 'c2040000-0000-0000-0000-000000000014' $$,
                    '42501', 'permission denied: the member holds the ceo role, which carries keys you do not hold',
                    'turning a member off turns its roles off, so the caller must hold their keys');

   -- The ceo: every key the owner holds, but not owner.
   reset role;
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a4');
   set local role authenticated;

   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'owner') $$,
                    '42501', 'permission denied: only an owner grants the owner role', 'only an owner assigns owner');
   select throws_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000031') $$,
                    '42501', 'permission denied: only an owner ends the owner role', 'only an owner ends an owner assignment');
   select throws_ok($$ update public.users set full_name = 'Renamed' where id = 'c2040000-0000-0000-0000-000000000011' $$,
                    '42501', 'permission denied: only an owner changes an owner''s membership', 'only an owner edits an owner''s membership');
   select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000011', p.id, 'deny', 'pgTAP 204'
                       from public.permissions p where p.key = 'MANAGE_USERS' $$,
                    '42501', 'permission denied: only an owner sets a permission override on an owner', 'only an owner sets a permission override on an owner');
   select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000014', p.id, 'deny', 'pgTAP 204'
                       from public.permissions p where p.key = 'MANAGE_USERS' $$,
                    '42501', 'permission denied: an administrator does not deny itself', 'no administrator denies itself');
   select throws_ok($$ update public.user_permission_grants set is_active = false where id = 'c2040000-0000-0000-0000-000000000051' $$,
                    '42501', 'permission denied: an administrator does not lift a deny on itself',
                    'no administrator lifts a deny on itself');
   select lives_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                      select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                      from public.permissions p where p.key = 'VIEW_ALL_BRANCHES' $$,
                   'a MANAGE_PERMISSIONS holder grants a key it holds');
   -- A key no active role carries (here API read access) is held by nobody by role: MANAGE_PERMISSIONS covers it.
   select lives_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                      select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                      from public.permissions p where p.key = 'ACCESS_API_READ_ONLY' $$,
                   'a MANAGE_PERMISSIONS holder grants an active key that no role carries');
   reset role;
   update public.permissions set is_active = false where key = 'ACCESS_API_FULL';
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a4');
   set local role authenticated;
   select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                       from public.permissions p where p.key = 'ACCESS_API_FULL' $$,
                    '42501', 'permission denied: you do not hold ACCESS_API_FULL',
                    'an inactive key that no role carries is covered by nobody');

   -- The owner.
   reset role;
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'employee', 'department',
                                                      'c2040000-0000-0000-0000-00000000000b', 'c2040000-0000-0000-0000-0000000000c1') $$,
                    '23503', 'insert or update on table "user_role_assignments" violates foreign key constraint "user_role_assignments_department_in_branch_fkey"', 'P3: a department binds only inside its own branch');
   select lives_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000015', 'department_manager', 'department',
                                                     'c2040000-0000-0000-0000-00000000000a', 'c2040000-0000-0000-0000-0000000000c1') $$,
                   'tenant scope reads every department, so the owner grants a department role (read-scope dominance)');
   select throws_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000031') $$,
                    '23514', 'a tenant keeps at least one active owner', 'the tenant''s last owner assignment cannot be ended');
   select throws_ok($$ update public.users set is_active = false where id = 'c2040000-0000-0000-0000-000000000011' $$,
                    '23514', 'a tenant keeps at least one active owner', 'the tenant''s last owner cannot be deactivated');
   select throws_ok($$ update public.user_role_assignments set ends_at = now() + interval '30 days'
                       where id = 'c2040000-0000-0000-0000-000000000035' $$,
                    '23514', 'a live role grant''s end moves only by ending it; revoke it and assign a new one',
                    'a live grant''s end is not moved in place');
   select lives_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000013', 'owner') $$,
                   'an owner assigns another owner');
   select lives_ok($$ select public.revoke_user_role('c2040000-0000-0000-0000-000000000031') $$,
                   'with another live owner, an owner may step down');

   -- Another tenant's owner.
   reset role;
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000b1');
   set local role authenticated;

   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000015', 'employee') $$,
                    'P0001', 'target user is not in your tenant', 'another tenant''s owner cannot assign here');
   select throws_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', r.id, 'tenant'
                       from public.roles r where r.code = 'employee' $$,
                    '42501', 'permission denied: the role grant is not in your tenant', 'another tenant''s owner cannot insert here');
   select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', p.id, 'grant', 'pgTAP 204'
                       from public.permissions p where p.key = 'VIEW_BRANCH_DATA' $$,
                    '42501', 'permission denied: the permission grant is not in your tenant',
                    'another tenant''s owner sets no permission override here');

   -- A plain employee.
   reset role;
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a5');
   set local role authenticated;

   select throws_ok($$ select public.assign_user_role('c2040000-0000-0000-0000-000000000015', 'owner') $$,
                    '42501', 'permission denied: MANAGE_USERS', 'an employee without MANAGE_USERS assigns nothing');

   -- Session-less provisioning is unaffected.
   reset role;
   select set_config('request.jwt.claims', '', true);
   select lives_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
                      select 'c2040000-0000-0000-0000-000000000002', 'c2040000-0000-0000-0000-000000000021', r.id, 'tenant'
                      from public.roles r where r.code = 'ceo' $$,
                   'a session-less write (provision_tenant, seeds) passes the guards');
   select throws_ok($$ insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, department_id)
                       select 'c2040000-0000-0000-0000-000000000001', 'c2040000-0000-0000-0000-000000000015', r.id, 'department',
                              'c2040000-0000-0000-0000-0000000000c1'
                       from public.roles r where r.code = 'employee' $$,
                    '23514', 'a department-scoped role grant names the department''s branch',
                    'a department grant without its branch is refused, session or none');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 36fbbde86969daa3d86fa97d25282a5988f6d6aa.

3. Check whether `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql` contains `-- pgTAP: the admin screens edit, deactivate and end people, branches, departments, placements and p`; if so record Already Applied when its Git blob is 355202ce0463cbda2cf6a780e99021ed459db2d2, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of the nine admin RPCs within authority and tenant), and change nothing else:

   ```text
   -- pgTAP: the admin screens edit, deactivate and end people, branches, departments, placements and permission
   -- overrides only through bounded RPCs, inside the caller's tenant and authority, and every branch edit is recorded
   -- (SPEC-353, G14).
   --
   -- FOUND: the API offered only create and assign. No RPC edited or deactivated a user, branch or department, ended a
   -- placement, or granted or ended a permission override, so an admin screen could do none of it without direct table
   -- writes, and a branch edit wrote no event (departments already record department_changed).
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE OBSERVABILITY
   -- The surface (nine wrappers, authenticated only), a plain employee, a MANAGE_PERMISSIONS holder granting a key it
   -- does not hold, a ceo against the owner, another tenant's owner, the owner's happy path with the stored result, the
   -- last owner, an unknown key, the branch_changed record, and the session-less call.
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(33);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   insert into auth.users (id, email) values
     ('c2050000-0000-0000-0000-0000000000a1','owner205@example.com'),
     ('c2050000-0000-0000-0000-0000000000a2','admin205@example.com'),
     ('c2050000-0000-0000-0000-0000000000a3','target205@example.com'),
     ('c2050000-0000-0000-0000-0000000000a4','ceo205@example.com'),
     ('c2050000-0000-0000-0000-0000000000a5','seller205@example.com'),
     ('c2050000-0000-0000-0000-0000000000b1','rival205@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2050000-0000-0000-0000-000000000001','Edited Travel','edited-travel-205','active'),
     ('c2050000-0000-0000-0000-000000000002','Rival Travel','rival-travel-205','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-000000000001','Aswan','aswan'),
     ('c2050000-0000-0000-0000-00000000000b','c2050000-0000-0000-0000-000000000001','Dahab','dahab'),
     ('c2050000-0000-0000-0000-00000000000c','c2050000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2050000-0000-0000-0000-0000000000c1','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2050000-0000-0000-0000-0000000000c2','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-00000000000a','operations','Aswan Ops'),
     ('c2050000-0000-0000-0000-0000000000c3','c2050000-0000-0000-0000-000000000002','c2050000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2050000-0000-0000-0000-000000000011','c2050000-0000-0000-0000-000000000001','Owner','owner205@example.com',true,'c2050000-0000-0000-0000-0000000000a1'),
     ('c2050000-0000-0000-0000-000000000012','c2050000-0000-0000-0000-000000000001','Admin','admin205@example.com',true,'c2050000-0000-0000-0000-0000000000a2'),
     ('c2050000-0000-0000-0000-000000000013','c2050000-0000-0000-0000-000000000001','Target','target205@example.com',true,'c2050000-0000-0000-0000-0000000000a3'),
     ('c2050000-0000-0000-0000-000000000014','c2050000-0000-0000-0000-000000000001','Chief','ceo205@example.com',true,'c2050000-0000-0000-0000-0000000000a4'),
     ('c2050000-0000-0000-0000-000000000015','c2050000-0000-0000-0000-000000000001','Seller','seller205@example.com',true,'c2050000-0000-0000-0000-0000000000a5'),
     ('c2050000-0000-0000-0000-000000000021','c2050000-0000-0000-0000-000000000002','Rival','rival205@example.com',true,'c2050000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (id, tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2050000-0000-0000-0000-000000000051','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000011','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
     ('c2050000-0000-0000-0000-000000000052','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000012','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
     ('c2050000-0000-0000-0000-000000000053','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000013','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
     ('c2050000-0000-0000-0000-000000000054','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000014','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
     ('c2050000-0000-0000-0000-000000000055','c2050000-0000-0000-0000-000000000001','c2050000-0000-0000-0000-000000000015','c2050000-0000-0000-0000-00000000000a','c2050000-0000-0000-0000-0000000000c1',true),
     ('c2050000-0000-0000-0000-000000000056','c2050000-0000-0000-0000-000000000002','c2050000-0000-0000-0000-000000000021','c2050000-0000-0000-0000-00000000000c','c2050000-0000-0000-0000-0000000000c3',true);
   -- Session-less, as provision_tenant and the seeds write: the guards exempt it.
   insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type)
   select v.id, v.tid, v.uid, r.id, 'tenant'
   from (values ('c2050000-0000-0000-0000-000000000031'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2050000-0000-0000-0000-000000000032'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2050000-0000-0000-0000-000000000033'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000013'::uuid,'employee'),
                ('c2050000-0000-0000-0000-000000000034'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000014'::uuid,'ceo'),
                ('c2050000-0000-0000-0000-000000000035'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000015'::uuid,'employee'),
                ('c2050000-0000-0000-0000-000000000041'::uuid,'c2050000-0000-0000-0000-000000000002'::uuid,'c2050000-0000-0000-0000-000000000021'::uuid,'owner')) as v(id, tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   -- The admin is an employee with a MANAGE_PERMISSIONS override; the seller holds one override to be ended.
   insert into public.user_permission_grants (id, tenant_id, user_id, permission_id, effect, reason)
   select v.id, 'c2050000-0000-0000-0000-000000000001', v.uid, p.id, 'grant', 'pgTAP 205'
   from (values ('c2050000-0000-0000-0000-000000000061'::uuid,'c2050000-0000-0000-0000-000000000012'::uuid,'MANAGE_PERMISSIONS'),
                ('c2050000-0000-0000-0000-000000000062'::uuid,'c2050000-0000-0000-0000-000000000015'::uuid,'VIEW_BRANCH_DATA')) as v(id, uid, pkey)
   join public.permissions p on p.key = v.pkey;

   select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('update_tenant_user','set_user_active','update_branch','set_branch_active','update_department',
                                  'set_department_active','end_user_branch','grant_user_permission','revoke_user_permission')
                and has_function_privilege('authenticated', p.oid, 'execute')
                and not has_function_privilege('anon', p.oid, 'execute')),
             9, 'the nine admin RPCs are exposed to authenticated and not to anon');

   -- A plain employee.
   select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a5');
   set local role authenticated;

   select throws_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000013', 'Hijacked', null) $$,
                    '42501', 'permission denied: MANAGE_USERS', 'an employee without MANAGE_USERS edits no user');
   select throws_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Hijacked', null, null, null) $$,
                    '42501', 'permission denied: MANAGE_BRANCHES', 'an employee without MANAGE_BRANCHES edits no branch');
   select throws_ok($$ select public.end_user_branch('c2050000-0000-0000-0000-000000000055') $$,
                    '42501', 'permission denied: MANAGE_USERS', 'an employee ends no placement, not even its own');
   select throws_ok($$ select public.revoke_user_permission('c2050000-0000-0000-0000-000000000062') $$,
                    '42501', 'permission denied: MANAGE_PERMISSIONS', 'an employee ends no permission override, not even its own');

   -- The MANAGE_PERMISSIONS holder.
   reset role;
   select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a2');
   set local role authenticated;

   select throws_ok($$ select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'MANAGE_BRANCHES', 'grant', null) $$,
                    '42501', 'permission denied: you do not hold MANAGE_BRANCHES', 'a MANAGE_PERMISSIONS holder cannot grant a key it does not hold');
   select lives_ok($$ select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'MANAGE_PERMISSIONS', 'grant', null) $$,
                   'a MANAGE_PERMISSIONS holder grants a key it holds');

   -- The ceo: every key the owner holds, but not owner.
   reset role;
   select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a4');
   set local role authenticated;

   select throws_ok($$ select public.set_user_active('c2050000-0000-0000-0000-000000000011', false) $$,
                    '42501', 'permission denied: only an owner changes an owner''s membership', 'a ceo cannot deactivate the owner');
   select throws_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000011', 'Renamed', null) $$,
                    '42501', 'permission denied: only an owner changes an owner''s membership', 'a ceo cannot edit the owner');

   -- Another tenant's owner.
   reset role;
   select pg_temp.as_user('c2050000-0000-0000-0000-0000000000b1');
   set local role authenticated;

   select throws_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000013', 'Hijacked', null) $$,
                    'P0001', 'target user is not in your tenant', 'another tenant''s owner edits no user here');
   select throws_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Hijacked', null, null, null) $$,
                    'P0001', 'branch is not in your tenant', 'another tenant''s owner edits no branch here');
   select throws_ok($$ select public.update_department('c2050000-0000-0000-0000-0000000000c1', 'Hijacked', 'sales') $$,
                    'P0001', 'department is not in your tenant', 'another tenant''s owner edits no department here');
   select throws_ok($$ select public.revoke_user_permission('c2050000-0000-0000-0000-000000000062') $$,
                    'P0001', 'permission grant is not in your tenant', 'another tenant''s owner ends no override here');
   select throws_ok($$ select public.end_user_branch('c2050000-0000-0000-0000-000000000055') $$,
                    'P0001', 'branch assignment is not in your tenant', 'another tenant''s owner ends no placement here');

   -- The owner.
   reset role;
   select pg_temp.as_user('c2050000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select lives_ok($$ select public.update_tenant_user('c2050000-0000-0000-0000-000000000013', 'Target Renamed', '+201000000205') $$,
                   'the owner edits a user''s name and phone');
   select lives_ok($$ select public.set_user_active('c2050000-0000-0000-0000-000000000013', false) $$,
                   'the owner deactivates a user');
   select throws_ok($$ select public.set_user_active('c2050000-0000-0000-0000-000000000011', false) $$,
                    '23514', 'a tenant keeps at least one active owner', 'the tenant''s last owner cannot deactivate itself');
   select lives_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Dahab Bay', 'office', '+20690000205', 'Lighthouse Road') $$,
                   'the owner edits a branch');
   select lives_ok($$ select public.set_branch_active('c2050000-0000-0000-0000-00000000000b', false) $$,
                   'the owner deactivates a branch');
   select lives_ok($$ select public.update_department('c2050000-0000-0000-0000-0000000000c1', 'Aswan Ticketing', 'ticketing') $$,
                   'the owner edits a department');
   select lives_ok($$ select public.set_department_active('c2050000-0000-0000-0000-0000000000c2', false) $$,
                   'the owner deactivates a department');
   select lives_ok($$ select public.end_user_branch('c2050000-0000-0000-0000-000000000055') $$,
                   'the owner ends a placement');
   select isnt((select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'VIEW_ALL_BRANCHES', 'grant', null)),
               null, 'the owner grants an override and receives its id');
   select throws_ok($$ select public.grant_user_permission('c2050000-0000-0000-0000-000000000015', 'NO_SUCH_KEY', 'grant', null) $$,
                    'P0001', 'unknown permission key: NO_SUCH_KEY', 'an unknown key is refused by name');
   select lives_ok($$ select public.revoke_user_permission('c2050000-0000-0000-0000-000000000062') $$,
                   'the owner ends an override');

   -- What the RPCs stored, read as the table owner.
   reset role;
   select is((select concat_ws('|', full_name, phone, email, is_active) from public.users
              where id = 'c2050000-0000-0000-0000-000000000013'),
             'Target Renamed|+201000000205|target205@example.com|f',
             'the user keeps its email and carries the new name, phone and inactive state');
   select is((select concat_ws('|', name, slug, branch_type, primary_phone, address, is_active) from public.branches
              where id = 'c2050000-0000-0000-0000-00000000000b'),
             'Dahab Bay|dahab|office|+20690000205|Lighthouse Road|f',
             'the branch keeps its slug and carries the edit and the inactive state');
   select ok(exists (select 1 from public.events
                     where tenant_id = 'c2050000-0000-0000-0000-000000000001'
                       and event_type_code = 'branch_changed'
                       and entity_type = 'branch'
                       and entity_id = 'c2050000-0000-0000-0000-00000000000b'
                       and actor_user_id = 'c2050000-0000-0000-0000-000000000011'),
             'a branch edit is recorded as branch_changed with the owner as actor');
   select is((select concat_ws('|', d1.name, d1.department_type_code, d1.is_active, d2.is_active)
              from public.departments d1, public.departments d2
              where d1.id = 'c2050000-0000-0000-0000-0000000000c1' and d2.id = 'c2050000-0000-0000-0000-0000000000c2'),
             'Aswan Ticketing|ticketing|t|f',
             'the department carries the edit, and the other one is inactive');
   select ok((select ends_at is not null from public.user_branch_assignments
              where id = 'c2050000-0000-0000-0000-000000000055'),
             'the ended placement carries ends_at');
   select ok((select not is_active and ends_at is not null from public.user_permission_grants
              where id = 'c2050000-0000-0000-0000-000000000062'),
             'the ended override is inactive and carries ends_at');
   select ok(exists (select 1 from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
                     where g.user_id = 'c2050000-0000-0000-0000-000000000015' and p.key = 'VIEW_ALL_BRANCHES'
                       and g.effect = 'grant' and g.is_active
                       and g.created_by = 'c2050000-0000-0000-0000-000000000011'),
             'the granted override is live and attributed to the owner');

   -- Session-less: there is no tenant to act in.
   select set_config('request.jwt.claims', '', true);
   select throws_ok($$ select public.update_branch('c2050000-0000-0000-0000-00000000000b', 'Nobody', null, null, null) $$,
                    'P0001', 'no active tenant for caller', 'a session-less call has no tenant and changes nothing');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 355202ce0463cbda2cf6a780e99021ed459db2d2.

4. Check whether `supabase/tests/206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql` contains `-- pgTAP: customers and leads carry catalog tags only through the caller's own authority and tenant,`; if so record Already Applied when its Git blob is 9293de15b8f46170f8cdeb67dbb83c987356a7af, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of record tags, the department types and the sub-status families at the door), and change nothing else:

   ```text
   -- pgTAP: customers and leads carry catalog tags only through the caller's own authority and tenant, the six
   -- missing department types exist, and the five service types that had no sub-status vocabulary now have one that
   -- the booking-item door and the table door both enforce (SPEC-353, G15, G8, G9).
   --
   -- FOUND: no table held a customer or lead tag; department_type stopped at seven values with no visa, hotels,
   -- tourism, umrah_hajj, human_resources or marketing; app.sub_status_family mapped only flight_ticket, visa and hotel,
   -- and create_booking_item and advance_booking_item each repeated that mapping in their own CASE.
   --
   -- ATTACK-CLASSES: TENANT AUTH STATE OBSERVABILITY
   -- The surface (two RLS tables, four wrappers), a trainee without CREATE_CUSTOMER at the RPC and the table door, an
   -- employee who is not the lead's handler, the handler's happy path with idempotent add, removal and re-add, an
   -- unknown tag, another tenant's owner, the stored attribution, the new department types, the five families at the
   -- RPC and the table door, a family-crossing value, custom_service without a family, and the session-less call.
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(36);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   insert into auth.users (id, email) values
     ('c2060000-0000-0000-0000-0000000000a1','owner206@example.com'),
     ('c2060000-0000-0000-0000-0000000000a2','handler206@example.com'),
     ('c2060000-0000-0000-0000-0000000000a3','other206@example.com'),
     ('c2060000-0000-0000-0000-0000000000a4','trainee206@example.com'),
     ('c2060000-0000-0000-0000-0000000000b1','rival206@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2060000-0000-0000-0000-000000000001','Tagged Travel','tagged-travel-206','active'),
     ('c2060000-0000-0000-0000-000000000002','Rival Travel','rival-travel-206','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2060000-0000-0000-0000-00000000000a','c2060000-0000-0000-0000-000000000001','Luxor','luxor'),
     ('c2060000-0000-0000-0000-00000000000c','c2060000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2060000-0000-0000-0000-0000000000c1','c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a','sales','Luxor Sales'),
     ('c2060000-0000-0000-0000-0000000000c3','c2060000-0000-0000-0000-000000000002','c2060000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2060000-0000-0000-0000-000000000011','c2060000-0000-0000-0000-000000000001','Owner','owner206@example.com',true,'c2060000-0000-0000-0000-0000000000a1'),
     ('c2060000-0000-0000-0000-000000000012','c2060000-0000-0000-0000-000000000001','Handler','handler206@example.com',true,'c2060000-0000-0000-0000-0000000000a2'),
     ('c2060000-0000-0000-0000-000000000013','c2060000-0000-0000-0000-000000000001','Other','other206@example.com',true,'c2060000-0000-0000-0000-0000000000a3'),
     ('c2060000-0000-0000-0000-000000000014','c2060000-0000-0000-0000-000000000001','Trainee','trainee206@example.com',true,'c2060000-0000-0000-0000-0000000000a4'),
     ('c2060000-0000-0000-0000-000000000021','c2060000-0000-0000-0000-000000000002','Rival','rival206@example.com',true,'c2060000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select v.tid, v.uid, v.bid, v.did, true
   from (values ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000011'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
                ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000012'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
                ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000013'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
                ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000014'::uuid,'c2060000-0000-0000-0000-00000000000a'::uuid,'c2060000-0000-0000-0000-0000000000c1'::uuid),
                ('c2060000-0000-0000-0000-000000000002'::uuid,'c2060000-0000-0000-0000-000000000021'::uuid,'c2060000-0000-0000-0000-00000000000c'::uuid,'c2060000-0000-0000-0000-0000000000c3'::uuid)) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000013'::uuid,'employee'),
                ('c2060000-0000-0000-0000-000000000001'::uuid,'c2060000-0000-0000-0000-000000000014'::uuid,'trainee'),
                ('c2060000-0000-0000-0000-000000000002'::uuid,'c2060000-0000-0000-0000-000000000021'::uuid,'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2060000-0000-0000-0000-0000000000d1','c2060000-0000-0000-0000-000000000001','person','Tagged Customer');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
   values ('c2060000-0000-0000-0000-0000000000f1','c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a',
           'c2060000-0000-0000-0000-0000000000c1','c2060000-0000-0000-0000-0000000000d1','confirmed','Pilgrimage Booking','F206-REF-1',
           'c2060000-0000-0000-0000-000000000011');
   -- Unassigned first: app.require_assignment_history refuses an assignee with no current lead_assignments row.
   insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title)
   values ('c2060000-0000-0000-0000-0000000000e1','c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a',
           'c2060000-0000-0000-0000-0000000000c1','direct_call','new','Tagged Lead');
   insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id, is_current)
   values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000e1','c2060000-0000-0000-0000-000000000012',true);
   update public.leads set assigned_user_id = 'c2060000-0000-0000-0000-000000000012',
                           owner_user_id    = 'c2060000-0000-0000-0000-000000000012',
                           lead_status_code = 'assigned'
    where id = 'c2060000-0000-0000-0000-0000000000e1';

   -- The surface.
   select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'public' and c.relname in ('customer_tags','lead_tags') and c.relkind = 'r' and c.relrowsecurity),
             2, 'customer_tags and lead_tags exist with row level security on');
   select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('add_customer_tag','remove_customer_tag','add_lead_tag','remove_lead_tag')
                and has_function_privilege('authenticated', p.oid, 'execute')
                and not has_function_privilege('anon', p.oid, 'execute')),
             4, 'the four tag RPCs are exposed to authenticated and not to anon');
   select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'public' and c.relname in ('customer_tags','lead_tags')
                and not has_table_privilege('anon', c.oid, 'select')
                and not has_table_privilege('authenticated', c.oid, 'delete')),
             2, 'anon reads no tag and nobody deletes one: removal is a recorded state');

   -- A trainee: no CREATE_CUSTOMER.
   select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a4');
   set local role authenticated;

   select throws_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                    '42501', 'permission denied: CREATE_CUSTOMER', 'a trainee without CREATE_CUSTOMER tags no customer through the RPC');
   select throws_ok($$ insert into public.customer_tags (tenant_id, customer_id, tag_code)
                       values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000d1','vip') $$,
                    '42501', 'permission denied: CREATE_CUSTOMER', 'nor through the table door');

   -- An employee who is not the lead's handler and holds no ASSIGN_LEAD.
   reset role;
   select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a3');
   set local role authenticated;

   select throws_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'vip') $$,
                    '42501', 'permission denied: not the assigned handler and lacks ASSIGN_LEAD', 'an employee who is not the handler tags no lead');

   -- The handler.
   reset role;
   select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a2');
   set local role authenticated;

   select lives_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                   'an employee with CREATE_CUSTOMER tags a customer');
   select is(public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip'),
             (select id from public.customer_tags
               where customer_id = 'c2060000-0000-0000-0000-0000000000d1' and tag_code = 'vip' and is_active),
             'adding the same tag again returns the active row, not a second one');
   select lives_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'repeat') $$,
                   'the handler tags its own lead');
   select throws_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'no_such_tag') $$,
                    '23514', 'lead_tags .tag_code : "no_such_tag" is not an active value of catalog family "record_tag"', 'an unknown tag is refused by the catalog');
   select lives_ok($$ select public.remove_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'repeat') $$,
                   'the handler removes the tag');
   select is((select count(*)::int from public.lead_tags
               where lead_id = 'c2060000-0000-0000-0000-0000000000e1' and is_active),
             0, 'no active tag remains after removal');
   select lives_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'repeat') $$,
                   'a removed tag may be added again');
   select is((select count(*)::int || '|' || count(*) filter (where is_active)::int from public.lead_tags
               where lead_id = 'c2060000-0000-0000-0000-0000000000e1'),
             '2|1', 're-adding writes a new active row and keeps the removed one as history');
   select lives_ok($$ select public.remove_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'corporate') $$,
                   'removing a tag the customer does not carry changes nothing and does not fail');

   -- Another tenant's owner.
   reset role;
   select pg_temp.as_user('c2060000-0000-0000-0000-0000000000b1');
   set local role authenticated;

   select throws_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                    'P0001', 'customer is not in your tenant', 'another tenant''s owner tags no customer of ours');
   select throws_ok($$ select public.add_lead_tag('c2060000-0000-0000-0000-0000000000e1', 'vip') $$,
                    '42501', 'lead is not in your tenant', 'nor a lead of ours');
   select is((select count(*)::int from public.customer_tags), 0, 'and reads none of our customer tags');

   -- Stored state, as postgres, with no session left over from the rival.
   reset role;
   select set_config('request.jwt.claims', '', true);
   select is((select tag_code || '|' || is_active || '|' || created_by::text || '|' || (removed_at is null) from public.customer_tags
               where customer_id = 'c2060000-0000-0000-0000-0000000000d1'),
             'vip|true|c2060000-0000-0000-0000-000000000012|true', 'one active customer tag, attributed to the handler');
   select is((select count(*)::int from public.lead_tags
               where lead_id = 'c2060000-0000-0000-0000-0000000000e1' and not is_active and removed_at is not null),
             1, 'the removed lead tag keeps its removal time');

   -- G8: department types.
   select is((select count(*)::int from public.catalog_values
               where catalog_type_code = 'department_type' and tenant_id is null and is_active
                 and code in ('visa','hotels','tourism','umrah_hajj','human_resources','marketing')),
             6, 'the six missing department types exist');
   select lives_ok($$ insert into public.departments (tenant_id, branch_id, department_type_code, name)
                      values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-00000000000a','umrah_hajj','Luxor Pilgrimage') $$,
                   'a department of a new type can be created');

   -- G9: sub-status families.
   select is((select count(*)::int from public.catalog_types
               where code in ('umrah_sub_status','hajj_sub_status','tour_sub_status','insurance_sub_status','transport_sub_status')
                 and is_active),
             5, 'the five new sub-status families exist');
   select is((select count(*)::int from public.catalog_values
               where catalog_type_code in ('umrah_sub_status','hajj_sub_status','tour_sub_status','insurance_sub_status','transport_sub_status')
                 and tenant_id is null and is_active),
             20, 'each new family has its four values');
   select is(array[app.sub_status_family('umrah'), app.sub_status_family('hajj'), app.sub_status_family('tour_package'),
                   app.sub_status_family('insurance'), app.sub_status_family('transport')],
             array['umrah_sub_status','hajj_sub_status','tour_sub_status','insurance_sub_status','transport_sub_status'],
             'sub_status_family maps each of the five service types to its family');
   select is(app.sub_status_family('custom_service'), null, 'custom_service keeps no family');

   select pg_temp.as_user('c2060000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select lives_ok($$ select public.create_booking_item('c2060000-0000-0000-0000-0000000000f1', 'umrah', 'EGP', 0, 0, null, 'visa_submitted', false) $$,
                   'the booking-item door accepts an umrah item with an umrah sub-status');
   select throws_ok($$ select public.create_booking_item('c2060000-0000-0000-0000-0000000000f1', 'custom_service', 'EGP', 0, 0, null, 'reserved', false) $$,
                    'P0001', 'service_type custom_service does not support a sub_status',
                    'the booking-item door refuses a sub-status on custom_service');
   select throws_ok($$ select public.create_booking_item('c2060000-0000-0000-0000-0000000000f1', 'umrah', 'EGP', 0, 0, null, 'ticketed', false) $$,
                    'P0001', 'unknown umrah_sub_status value: ticketed',
                    'the booking-item door refuses a value of another family');

   reset role;
   select is((select sub_status_code from public.booking_items
               where booking_id = 'c2060000-0000-0000-0000-0000000000f1' and service_type_code = 'umrah'),
             'visa_submitted', 'the umrah item stores its sub-status');
   select lives_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, sub_status_code, currency_code)
                      values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000f1','hajj','draft','permit_issued','EGP') $$,
                   'the table door accepts a hajj item with a hajj sub-status');
   select throws_ok($$ insert into public.booking_items (tenant_id, booking_id, service_type_code, base_status_code, sub_status_code, currency_code)
                       values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000f1','transport','draft','reserved','EGP') $$,
                    '23514', 'unknown or inactive transport_sub_status value: reserved',
                    'the table door refuses a value of another family');

   -- No session.
   select set_config('request.jwt.claims', '', true);
   select throws_ok($$ select public.add_customer_tag('c2060000-0000-0000-0000-0000000000d1', 'vip') $$,
                    'P0001', 'no active tenant for caller', 'a session-less caller tags nothing');
   select throws_ok($$ update public.customer_tags set tag_code = 'corporate'
                       where customer_id = 'c2060000-0000-0000-0000-0000000000d1' and tag_code = 'vip' $$,
                    '23514', 'a tag is only removed; place a new one instead',
                    'a placed tag is never rewritten, session or none');
   -- The guard's one exemption, the session-less platform write, pinned per table (Test 10 credits it by name).
   select lives_ok($$ insert into public.customer_tags (tenant_id, customer_id, tag_code)
                      values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000d1','corporate') $$,
                   'a session-less platform write places a customer tag: the guard''s one exemption');
   select lives_ok($$ insert into public.lead_tags (tenant_id, lead_id, tag_code)
                      values ('c2060000-0000-0000-0000-000000000001','c2060000-0000-0000-0000-0000000000e1','corporate') $$,
                   'a session-less platform write places a lead tag: the guard''s one exemption');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 9293de15b8f46170f8cdeb67dbb83c987356a7af.

5. Check whether `supabase/tests/10_grant_model_test.sql` contains `-- every signed-in caller on INSERT and UPDATE; the tag's own immutability refusal comes before the`; if so record Already Applied when its Git blob is 4452b2e09140deed7cada5d44e947e1bba52113c, and otherwise stop and report. Otherwise make exactly these 3 edits (the grant model inventory crediting customer_tags and lead_tags as bespoke-guarded), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   -- each guard. The exchange-rate guard's citation refusal comes before the exemption and binds every writer.
   ```
   insert
   ```text
   --
   -- IT WENT FROM SEVENTEEN TO NINETEEN ON 2026-12-07 (SPEC-353, `20261207100000`). `customer_tags` and
   -- `lead_tags` joined through `app.guard_record_tag_change`: a customer tag charges
   -- `app.authorize('CREATE_CUSTOMER')`, a lead tag `app.require_lead_handler` (the lead's handler, or
   -- ASSIGN_LEAD). `guard_write_capability` has no mapping for these tables. Each charge is UNCONDITIONAL for
   -- every signed-in caller on INSERT and UPDATE; the tag's own immutability refusal comes before the
   -- exemption and binds every writer; the one exemption, the SESSION-LESS platform write, is pinned per table
   -- by `206_...`.
   ```

   b) replace the line
   ```text
     array['catalog_values','chart_of_accounts','departments','document_retention_policies','document_versions','exchange_rates','invoices','lead_interactions','payment_allocations',
   ```
   with
   ```text
     array['catalog_values','chart_of_accounts','customer_tags','departments','document_retention_policies','document_versions','exchange_rates','invoices','lead_interactions','lead_tags','payment_allocations',
   ```

   c) replace the line
   ```text
     'MEAS-2: exactly these SEVENTEEN tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168.');
   ```
   with
   ```text
     'MEAS-2: exactly these NINETEEN tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql.');
   ```

   The resulting file's Git blob is 4452b2e09140deed7cada5d44e947e1bba52113c.

6. Check whether `supabase/tests/12_catalog_code_enforcement_test.sql` contains `--      and, since SPEC-353 (G9), umrah_/hajj_/tour_/insurance_/transport_sub_status`; if so record Already Applied when its Git blob is 8a11ee75c1ae2edc3546af753ea98cffd56e49f2, and otherwise stop and report. Otherwise make exactly these 2 edits (the catalog code test counting the new catalogs and the five sub-status families), each matched once, and change nothing else:

   a) replace the line
   ```text
   --    * ticket_/hotel_/visa_sub_status  -- CAT-5. The governing family DEPENDS ON `service_type_code`,
   ```
   with
   ```text
   --    * ticket_/hotel_/visa_sub_status
   --      and, since SPEC-353 (G9), umrah_/hajj_/tour_/insurance_/transport_sub_status
   --                                      -- CAT-5. The governing family DEPENDS ON `service_type_code`,
   ```

   b) replace the lines
   ```text
     || 'document_storage_finding_type,event_severity_code,event_type,hotel_sub_status,'
     || 'otp_challenge_status,related_entity_type,security_event_type,ticket_sub_status,'
     || 'usage_metric_code,verification_method,visa_sub_status',
     'COMPLETENESS: every active catalog family without an enforce_catalog_codes site is one of these fourteen, each excused for a measured reason in the comment above. trusted_device_status was silently absent from this list until 202607061700 -- seeding a family and never wiring it now fails HERE instead of waiting for someone to attack the column');
   ```
   with
   ```text
     || 'document_storage_finding_type,event_severity_code,event_type,hajj_sub_status,hotel_sub_status,'
     || 'insurance_sub_status,otp_challenge_status,related_entity_type,security_event_type,ticket_sub_status,'
     || 'tour_sub_status,transport_sub_status,umrah_sub_status,usage_metric_code,verification_method,visa_sub_status',
     'COMPLETENESS: every active catalog family without an enforce_catalog_codes site is one of these nineteen, each excused for a measured reason in the comment above. trusted_device_status was silently absent from this list until 202607061700 -- seeding a family and never wiring it now fails HERE instead of waiting for someone to attack the column');
   ```

   The resulting file's Git blob is 8a11ee75c1ae2edc3546af753ea98cffd56e49f2.

7. Check whether `supabase/tests/53_api_surface_test.sql` contains `-- SPEC-353 (2026-12-07): the administration endpoints (G14) and the record tags (G15). Each wrapper`; if so record Already Applied when its Git blob is a86bd0c94b782e474a7a4a5b75c12a8673ea744f, and otherwise stop and report. Otherwise make exactly these 3 edits (the API surface test counting the administration and tag endpoints), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   insert into _expected_endpoints (name) values ('withdraw_finance_approval');
   ```
   insert
   ```text
   -- SPEC-353 (2026-12-07): the administration endpoints (G14) and the record tags (G15). Each wrapper is
   -- SECURITY INVOKER over an app function that authorizes the caller: MANAGE_USERS for people and their
   -- branch placements, MANAGE_BRANCHES for branches and departments, MANAGE_PERMISSIONS for direct grants,
   -- and the record's own edit key for a tag.
   insert into _expected_endpoints (name) values
       ('add_customer_tag'),
       ('add_lead_tag'),
       ('end_user_branch'),
       ('grant_user_permission'),
       ('remove_customer_tag'),
       ('remove_lead_tag'),
       ('revoke_user_permission'),
       ('set_branch_active'),
       ('set_department_active'),
       ('set_user_active'),
       ('update_branch'),
       ('update_department'),
       ('update_tenant_user');
   ```

   b) replace the line
   ```text
     84,
   ```
   with
   ```text
     97,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 84 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 97 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is a86bd0c94b782e474a7a4a5b75c12a8673ea744f.

8. Check whether `supabase/tests/76_tenant_administration_test.sql` contains `-- 15-17. TENANT LOCKOUT. Zero owners is unreachable. Until SPEC-353 that held only by accident`; if so record Already Applied when its Git blob is f14ca0510ca8d6e64a29bc76047db21b3dec25a9, and otherwise stop and report. Otherwise make exactly these 2 edits (the tenant administration test pinned to the named last-owner refusal), each matched once, and change nothing else:

   a) replace the lines
   ```text
   -- 15-17. TENANT LOCKOUT. Zero owners is structurally unreachable -- but only because
   --        `emit_role_change` is an AFTER trigger that re-checks MANAGE_USERS once the granting row
   --        is already inactive. That protection is REAL and ACCIDENTAL, so it is pinned here: a
   --        future refactor moving that trigger to BEFORE, or dropping its authorize() call, would
   --        make a tenant permanently unadministrable with nothing else noticing.
   ```
   with
   ```text
   -- 15-17. TENANT LOCKOUT. Zero owners is unreachable. Until SPEC-353 that held only by accident
   --        (`emit_role_change`, an AFTER trigger, re-checked MANAGE_USERS once the granting row was
   --        already inactive). SPEC-353 made it deliberate: `app.assert_owner_remains`, called by the
   --        role-grant guard and the membership guard, refuses by name the change that would leave a
   --        tenant with no active owner, and `emit_role_change` no longer re-authorizes an UPDATE.
   ```

   b) replace the line
   ```text
     '42501', null,
   ```
   with
   ```text
     '23514', 'a tenant keeps at least one active owner',
   ```

   The resulting file's Git blob is f14ca0510ca8d6e64a29bc76047db21b3dec25a9.

9. Check whether `supabase/tests/92_capability_grant_model_test.sql` contains `-- First, tenant isolation on the new table itself, at two layers. The session acts as TENANT 1's OW`; if so record Already Applied when its Git blob is 4d7275e445248b3a6fe435a6138fac64ea37c1e0, and otherwise stop and report. Otherwise make exactly these 4 edits (the capability grant model test asserting both the guard's tenant door and the created_by foreign key), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(26);
   ```
   with
   ```text
   select plan(27);
   ```

   b) replace the lines
   ```text
   -- First, tenant isolation on the new table itself. The session acts as TENANT 1's OWNER at aal2 (since
   -- Batch 6 slice 51 an employee is refused MANAGE_PERMISSIONS before the FK is ever reached), so
   -- `derive_created_by` stamps a tenant-1 actor onto a tenant-2 row -- and the composite
   -- FK refuses it. This is TENANT-1's rule holding on a table added years after it, and it is asserted
   -- rather than worked around because the first draft of the statement below hit it for real.
   ```
   with
   ```text
   -- First, tenant isolation on the new table itself, at two layers. The session acts as TENANT 1's OWNER
   -- at aal2 writing a tenant-2 row: since SPEC-353 the grant guard's tenant door refuses it by name before
   -- any constraint runs. Under it the composite created_by FK still holds on its own: a session-less write
   -- (provisioning keeps explicit attribution and the guard exempts it) that records a tenant-1 actor on a
   -- tenant-2 row is refused by the FK. This is TENANT-1's rule holding on a table added years after it,
   -- and it is asserted rather than worked around because the first draft of the statement below hit it.
   ```

   c) replace the lines
   ```text
     '23503', null,
     'TENANT ISOLATION: a grant cannot record an actor from another tenant -- the composite created_by FK, not a convention');
   ```
   with
   ```text
     '42501', 'permission denied: the permission grant is not in your tenant',
     'TENANT ISOLATION: a session cannot write a grant into another tenant -- the guard''s tenant door refuses first');
   ```

   d) immediately after the lines
   ```text
     'TENANT ISOLATION: a session cannot write a grant into another tenant -- the guard''s tenant door refuses first');

   select set_config('request.jwt.claims', null, true);
   ```
   insert
   ```text
   select throws_ok(
     $$insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, created_by)
       select '92000000-0000-0000-0000-000000000002','92000000-0000-0000-0000-000000000013', p.id, 'grant',
              '92000000-0000-0000-0000-000000000012'
       from public.permissions p where p.key='MANAGE_SUPPLIER_CREDIT'$$,
     '23503', 'insert or update on table "user_permission_grants" violates foreign key constraint "user_permission_grants_created_by_fkey"',
     'TENANT ISOLATION: a grant cannot record an actor from another tenant -- the composite created_by FK, not a convention');

   ```

   The resulting file's Git blob is 4d7275e445248b3a6fe435a6138fac64ea37c1e0.

10. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `'PRIVILEGE (measured, not a defect): all 81 tables enable RLS and none FORCES it, so every SECURITY`; if so record Already Applied when its Git blob is ac80648063f6c2d635eca6f646a93c504f7aa458, and otherwise stop and report. Otherwise make exactly this one edit (the definer surface test counting 81 RLS tables), each matched once, and change nothing else:

   a) replace the lines
   ```text
     79,
     'PRIVILEGE (measured, not a defect): all 79 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     81,
     'PRIVILEGE (measured, not a defect): all 81 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is ac80648063f6c2d635eca6f646a93c504f7aa458.

11. Check whether `supabase/tests/118_membership_authority_and_audit_test.sql` contains `--        exit. Since SPEC-353 a tenant keeps at least one active owner (pgTAP 204 pins the lone own`; if so record Already Applied when its Git blob is 4e43f09c973b50229355259a7e5e27f64e5b5fc7, and otherwise stop and report. Otherwise make exactly these 2 edits (the membership authority test seating a co-owner before the owner self-deactivation case), each matched once, and change nothing else:

   a) replace the line
   ```text
   --        exit.
   ```
   with
   ```text
   --        exit. Since SPEC-353 a tenant keeps at least one active owner (pgTAP 204 pins the lone owner's
   --        refusal), so a second owner is seated first, session-less, and the administrator's exit stays
   --        what this pins.
   ```

   b) immediately after the lines
   ```text
   --        what this pins.
   -- =================================================================================================
   ```
   insert
   ```text
   reset role;
   select set_config('request.jwt.claims', null, true);
   insert into public.users (id, tenant_id, full_name, email, is_active) values
     ('78000000-0000-0000-0000-00000000001f','78000000-0000-0000-0000-000000000001','MA Co-owner','coowner@ma.test',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select '78000000-0000-0000-0000-000000000001','78000000-0000-0000-0000-00000000001f', r.id,'tenant'
   from public.roles r where r.code = 'owner';
   select set_config('request.jwt.claims','{"sub":"78000000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
   set local role authenticated;
   ```

   The resulting file's Git blob is 4e43f09c973b50229355259a7e5e27f64e5b5fc7.

12. Check whether `supabase/tests/162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` contains `and pg_get_triggerdef(oid) like '%BEFORE INSERT OR UPDATE ON public.user_role_assignments%'),`; if so record Already Applied when its Git blob is 5880bc7ad56935df0a6649377d49ad4bf4f4b955, and otherwise stop and report. Otherwise make exactly these 12 edits (the role grant test pinned to the widened guard trigger and its exact refusal texts), each matched once, and change nothing else:

   a) replace the line
   ```text
        and pg_get_triggerdef(oid) like '%BEFORE UPDATE ON public.user_role_assignments%'),
   ```
   with
   ```text
        and pg_get_triggerdef(oid) like '%BEFORE INSERT OR UPDATE ON public.user_role_assignments%'),
   ```

   b) replace the line
   ```text
     'the guard fires BEFORE UPDATE');
   ```
   with
   ```text
     'the guard fires BEFORE INSERT and UPDATE (SPEC-353 added INSERT)');
   ```

   c) replace the lines
   ```text
     $$select app.assign_user_role('16200000-0000-0000-0000-000000000013', 'owner')$$,
     '42501', null,
   ```
   with
   ```text
     $$select app.assign_user_role('16200000-0000-0000-0000-000000000013', 'owner')$$,
     '42501', 'multi-factor authentication required for this role',
   ```

   d) replace the lines
   ```text
     $$update public.user_role_assignments set role_id = (select id from public.roles where code = 'owner')
        where id = '16200000-0000-0000-0000-0000000000e3'$$,
     '23514', null,
   ```
   with
   ```text
     $$update public.user_role_assignments set role_id = (select id from public.roles where code = 'owner')
        where id = '16200000-0000-0000-0000-0000000000e3'$$,
     '23514', 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one',
   ```

   e) replace the lines
   ```text
     $$update public.user_role_assignments set user_id = '16200000-0000-0000-0000-000000000014'
        where id = '16200000-0000-0000-0000-0000000000e2'$$,
     '23514', null,
   ```
   with
   ```text
     $$update public.user_role_assignments set user_id = '16200000-0000-0000-0000-000000000014'
        where id = '16200000-0000-0000-0000-0000000000e2'$$,
     '23514', 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one',
   ```

   f) replace the lines
   ```text
        where id = '16200000-0000-0000-0000-0000000000e4'$$,
     '23514', null,
   ```
   with
   ```text
        where id = '16200000-0000-0000-0000-0000000000e4'$$,
     '23514', 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one',
   ```

   g) replace the lines
   ```text
        where id = '16200000-0000-0000-0000-0000000000e2'$$,
     '23514', null,
   ```
   with
   ```text
        where id = '16200000-0000-0000-0000-0000000000e2'$$,
     '23514', 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one',
   ```

   h) replace the lines
   ```text
        where id = '16200000-0000-0000-0000-0000000000e3'$$,
     '23514', null,
   ```
   with
   ```text
        where id = '16200000-0000-0000-0000-0000000000e3'$$,
     '23514', 'a live role grant''s end moves only by ending it; revoke it and assign a new one',
   ```

   i) replace the lines
   ```text
     '42501', null,
     'control: ending a grant at aal1 is still refused by app.emit_role_change (RBAC-1, unchanged)');
   ```
   with
   ```text
     '42501', 'multi-factor authentication required for this role',
     'control: ending a grant at aal1 is still refused (RBAC-1; since SPEC-353 the guard''s MANAGE_USERS check refuses it first)');
   ```

   j) replace the lines
   ```text
        where id = '16200000-0000-0000-0000-0000000000e5'$$,
     '23514', null,
   ```
   with
   ```text
        where id = '16200000-0000-0000-0000-0000000000e5'$$,
     '23514', 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one',
   ```

   k) replace the line
   ```text
     '23514', null,
   ```
   with
   ```text
     '23514', 'a role grant''s holder, role, scope and start are fixed; revoke it and assign a new one',
   ```

   l) replace the lines
   ```text
     '42501', null,
     'control: ADMIN-2 still refuses the lone owner''s revoke');
   ```
   with
   ```text
     '23514', 'a tenant keeps at least one active owner',
     'control: the lone owner''s revoke is refused (ADMIN-2; since SPEC-353 the last-owner check refuses it by name)');
   ```

   The resulting file's Git blob is 5880bc7ad56935df0a6649377d49ad4bf4f4b955.

13. Check whether `supabase/tests/179_the_role_matrix_is_written_by_no_member_and_an_inactive_role_or_permission_grants_nothing_test.sql` contains `-- SPEC-353: a grant needs a caller who holds the key, and nobody holds a deactivated one, so even t`; if so record Already Applied when its Git blob is b7cc9ac80e8396deb8215b7cee4dba040bac7347, and otherwise stop and report. Otherwise make exactly these 3 edits (the role matrix test: a deactivated permission is refused to the owner and its fixture grant is written session-less), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(14);
   ```
   with
   ```text
   select plan(15);
   ```

   b) replace the line
   ```text
   -- the grant guard asks who grants: the tenant's owner at aal2, who holds MANAGE_PERMISSIONS
   ```
   with
   ```text
   -- SPEC-353: a grant needs a caller who holds the key, and nobody holds a deactivated one, so even the owner at aal2
   -- cannot stage a grant that would come alive when the key is reactivated.
   ```

   c) immediately after the lines
   ```text
   -- cannot stage a grant that would come alive when the key is reactivated.
   select set_config('request.jwt.claims', '{"sub":"17900000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
   ```
   insert
   ```text
   set local role authenticated;
   select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect)
                       select '17900000-0000-0000-0000-000000000001', '17900000-0000-0000-0000-000000000012', id, 'grant'
                       from public.permissions where key = 'CLOSE_LEAD' $$,
                    '42501', 'permission denied: you do not hold CLOSE_LEAD',
                    'the owner cannot grant a deactivated permission');
   reset role;
   -- A grant written before the deactivation, here session-less as provisioning writes, still grants nothing.
   select set_config('request.jwt.claims', null, true);
   ```

   The resulting file's Git blob is b7cc9ac80e8396deb8215b7cee4dba040bac7347.

14. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `('complaints'),('conversation_messages'),('conversations'),('customer_contact_methods'),('customer_t`; if so record Already Applied when its Git blob is 01c94337c86ec94f96b81aef84603f49c378255a, and otherwise stop and report. Otherwise make exactly these 4 edits (the ceiling inventory naming the member-insertable tables including the two tag tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   --     Test 10 `<= 56`  -- 52 `public` tables `authenticated` may INSERT into;
   ```
   with
   ```text
   --     Test 10 `<= 56`  -- 54 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`) `authenticated` may INSERT into;
   ```

   b) replace the line
   ```text
              ('complaints'),('conversation_messages'),('conversations'),('customer_contact_methods'),
   ```
   with
   ```text
              ('complaints'),('conversation_messages'),('conversations'),('customer_contact_methods'),('customer_tags'),
   ```

   c) replace the line
   ```text
              ('lead_assignments'),('lead_interactions'),('leads'),('marketing_campaigns'),('offline_conversions'),
   ```
   with
   ```text
              ('lead_assignments'),('lead_interactions'),('lead_tags'),('leads'),('marketing_campaigns'),('offline_conversions'),
   ```

   d) replace the line
   ```text
     'EC-7: the 52 member-insertable tables are named (Test 10 <= 56)'
   ```
   with
   ```text
     'EC-7: the 54 member-insertable tables are named (Test 10 <= 56)'
   ```

   The resulting file's Git blob is 01c94337c86ec94f96b81aef84603f49c378255a.

15. Check whether `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql` contains `-- SPEC-353 (G9) gave umrah a sub-status family; custom_service is the service type still without on`; if so record Already Applied when its Git blob is 06cdc110f0434168555089c6b9307fd23f8a5d84, and otherwise stop and report. Otherwise make exactly these 3 edits (the function refusal test using custom_service as the service type without a sub-status family), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   select set_config('l.i', app.create_booking_item(current_setting('l.b')::uuid,'umrah','EGP',100,200)::text, true);
   ```
   insert
   ```text
   -- SPEC-353 (G9) gave umrah a sub-status family; custom_service is the service type still without one, so the
   -- 'does not support a sub_status' refusals are reached on a custom_service item.
   select set_config('l.ic', app.create_booking_item(current_setting('l.b')::uuid,'custom_service','EGP',100,200)::text, true);
   ```

   b) replace the line
   ```text
   select throws_ok($q$select app.advance_booking_item(p_booking_item_id => current_setting('l.i')::uuid, p_to_status => 'cancelled', p_reason => 'spec338 reason', p_sub_status_code => 'new', p_cancellation_reason_code => 'customer_cancelled')$q$, 'P0001', $m$service_type umrah does not support a sub_status$m$, $d$app.advance_booking_item#8 refuses$d$);
   ```
   with
   ```text
   select throws_ok($q$select app.advance_booking_item(p_booking_item_id => current_setting('l.ic')::uuid, p_to_status => 'cancelled', p_reason => 'spec338 reason', p_sub_status_code => 'new', p_cancellation_reason_code => 'customer_cancelled')$q$, 'P0001', $m$service_type custom_service does not support a sub_status$m$, $d$app.advance_booking_item#8 refuses$d$);
   ```

   c) replace the line
   ```text
   select throws_ok($q$select app.create_booking_item(p_booking_id => current_setting('l.b')::uuid, p_service_type_code => 'umrah', p_currency_code => 'EGP', p_cost_amount => 100, p_selling_amount => 200, p_supplier_id => current_setting('l.s')::uuid, p_sub_status_code => 'new', p_finance_approval_required => null)$q$, 'P0001', $m$service_type umrah does not support a sub_status$m$, $d$app.create_booking_item#7 refuses$d$);
   ```
   with
   ```text
   select throws_ok($q$select app.create_booking_item(p_booking_id => current_setting('l.b')::uuid, p_service_type_code => 'custom_service', p_currency_code => 'EGP', p_cost_amount => 100, p_selling_amount => 200, p_supplier_id => current_setting('l.s')::uuid, p_sub_status_code => 'new', p_finance_approval_required => null)$q$, 'P0001', $m$service_type custom_service does not support a sub_status$m$, $d$app.create_booking_item#7 refuses$d$);
   ```

   The resulting file's Git blob is 06cdc110f0434168555089c6b9307fd23f8a5d84.

16. Check whether `supabase/tests/198_each_trigger_refusal_is_reached_test.sql` contains `select is(pg_temp.t338o($p$select set_config('l.ic', app.create_booking_item(current_setting('l.b'):`; if so record Already Applied when its Git blob is 965e20dfe8913bb9a22a07ef7e06820682bc470b, and otherwise stop and report. Otherwise make exactly this one edit (the trigger refusal test using custom_service as the service type without a sub-status family), each matched once, and change nothing else:

   a) replace the line
   ```text
   select is(pg_temp.t338o($p$select 1$p$, $q$update public.booking_items set sub_status_code='zz' where id=current_setting('l.i')::uuid$q$), $m$23514|service_type umrah does not support a sub_status (canon 26 Sub-Status Rule)|app.enforce_sub_status_code$m$, $d$app.enforce_sub_status_code#1 refuses$d$);
   ```
   with
   ```text
   select is(pg_temp.t338o($p$select set_config('l.ic', app.create_booking_item(current_setting('l.b')::uuid,'custom_service','EGP',100,200)::text, true)$p$, $q$update public.booking_items set sub_status_code='zz' where id=current_setting('l.ic')::uuid$q$), $m$23514|service_type custom_service does not support a sub_status (canon 26 Sub-Status Rule)|app.enforce_sub_status_code$m$, $d$app.enforce_sub_status_code#1 refuses$d$);
   ```

   The resulting file's Git blob is 965e20dfe8913bb9a22a07ef7e06820682bc470b.

17. Check whether `scripts/verify_api_end_to_end.ps1` contains `# 19a. ADMINISTRATION AND TAGS (SPEC-353). Each new door over HTTP with a real JWT: the holder of`; if so record Already Applied when its Git blob is 91124b4069eb25560d4480ffe55cfdb4a3a75a91, and otherwise stop and report. Otherwise make exactly this one edit (the HTTP end-to-end check of each administration and tag door with a real JWT), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       Check "company profit = gross - commission = 5400" ([decimal]$row.company_profit -eq 5400) "company=$($row.company_profit)"
   }

   ```
   insert
   ```text
   # =============================================================================================
   # 19a. ADMINISTRATION AND TAGS (SPEC-353). Each new door over HTTP with a real JWT: the holder of
   #      the key succeeds and the state really changes; a caller without it, or from another tenant,
   #      is refused; and the last active owner cannot be switched off.
   # =============================================================================================
   Write-Host "`n-- administration and tags --"
   $r = Rpc $jwtEmp 'add_customer_tag' @{ p_customer_id = $customerId; p_tag_code = 'vip' }
   $custTag = Val $r
   Check "the employee tags their customer VIP over HTTP" (($r.StatusCode -eq 200) -and $custTag) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtEmp 'remove_customer_tag' @{ p_customer_id = $customerId; p_tag_code = 'vip' }
   $live = (Psql "select is_active from public.customer_tags where id = '$custTag';").Trim()
   Check "...and removes it; the row stays as history, inactive" (($r.StatusCode -lt 300) -and $live -eq 'f') "$($r.StatusCode) is_active=$live"

   $r = Rpc $jwtEmp 'add_lead_tag' @{ p_lead_id = $leadId; p_tag_code = 'repeat' }
   $leadTag = Val $r
   Check "the assigned handler tags the lead over HTTP" (($r.StatusCode -eq 200) -and $leadTag) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtEmp 'remove_lead_tag' @{ p_lead_id = $leadId; p_tag_code = 'repeat' }
   $live = (Psql "select is_active from public.lead_tags where id = '$leadTag';").Trim()
   Check "...and removes it" (($r.StatusCode -lt 300) -and $live -eq 'f') "$($r.StatusCode) is_active=$live"

   $r = Rpc $jwtOther 'add_customer_tag' @{ p_customer_id = $customerId; p_tag_code = 'vip' }
   Check "the rival agency's owner cannot tag this agency's customer" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtOther 'add_lead_tag' @{ p_lead_id = $leadId; p_tag_code = 'vip' }
   Check "...nor its lead" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

   $r = Rpc $jwtEmp 'update_branch' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_name = 'Taken Over'; p_branch_type = $null; p_primary_phone = $null; p_address = $null }
   Check "an employee cannot edit a branch" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtEmp 'grant_user_permission' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_permission_key = 'ASSIGN_LEAD'; p_effect = 'grant' }
   Check "...nor grant themselves a permission" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

   $r = Rpc $jwtOwner 'update_branch' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_name = 'Cairo HQ'; p_branch_type = $null; p_primary_phone = '+20 2 0000 0000'; p_address = $null }
   $name = (Psql "select name from public.branches where id = '0a710000-0000-0000-0000-00000000aa01';").Trim()
   Check "the owner renames the branch over HTTP" (($r.StatusCode -lt 300) -and $name -eq 'Cairo HQ') "$($r.StatusCode) name=$name $($r.Content)"
   $r1 = Rpc $jwtOwner 'set_branch_active' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_is_active = $false }
   $off = (Psql "select is_active from public.branches where id = '0a710000-0000-0000-0000-00000000aa01';").Trim()
   $r2 = Rpc $jwtOwner 'set_branch_active' @{ p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_is_active = $true }
   $on = (Psql "select is_active from public.branches where id = '0a710000-0000-0000-0000-00000000aa01';").Trim()
   Check "...switches it off and on again" (($r1.StatusCode -lt 300) -and ($r2.StatusCode -lt 300) -and $off -eq 'f' -and $on -eq 't') "$($r1.StatusCode)/$($r2.StatusCode) off=$off on=$on"

   $r = Rpc $jwtOwner 'update_department' @{ p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_name = 'Sales Floor'; p_department_type_code = 'sales' }
   $name = (Psql "select name from public.departments where id = '0a710000-0000-0000-0000-00000000aa02';").Trim()
   Check "the owner renames the department over HTTP" (($r.StatusCode -lt 300) -and $name -eq 'Sales Floor') "$($r.StatusCode) name=$name $($r.Content)"
   $r1 = Rpc $jwtOwner 'set_department_active' @{ p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_is_active = $false }
   $off = (Psql "select is_active from public.departments where id = '0a710000-0000-0000-0000-00000000aa02';").Trim()
   $r2 = Rpc $jwtOwner 'set_department_active' @{ p_department_id = '0a710000-0000-0000-0000-00000000aa02'; p_is_active = $true }
   $on = (Psql "select is_active from public.departments where id = '0a710000-0000-0000-0000-00000000aa02';").Trim()
   Check "...switches it off and on again" (($r1.StatusCode -lt 300) -and ($r2.StatusCode -lt 300) -and $off -eq 'f' -and $on -eq 't') "$($r1.StatusCode)/$($r2.StatusCode) off=$off on=$on"

   $r = Rpc $jwtOwner 'update_tenant_user' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_full_name = 'Mona Employee'; p_phone = '+20 100 000 0000' }
   $phone = (Psql "select phone from public.users where id = '0a710000-0000-0000-0000-00000000aa04';").Trim()
   Check "the owner edits the employee's profile over HTTP" (($r.StatusCode -lt 300) -and $phone -eq '+20 100 000 0000') "$($r.StatusCode) phone=$phone $($r.Content)"
   $r1 = Rpc $jwtOwner 'set_user_active' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_is_active = $false }
   $off = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa04';").Trim()
   $r2 = Rpc $jwtOwner 'set_user_active' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_is_active = $true }
   $on = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa04';").Trim()
   Check "...deactivates and reactivates the employee" (($r1.StatusCode -lt 300) -and ($r2.StatusCode -lt 300) -and $off -eq 'f' -and $on -eq 't') "$($r1.StatusCode)/$($r2.StatusCode) off=$off on=$on"
   $r = Rpc $jwtOwner 'set_user_active' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa03'; p_is_active = $false }
   $on = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa03';").Trim()
   Check "the last active owner cannot switch themselves off" (($r.StatusCode -ge 400) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"

   $r = Rpc $jwtOwner 'grant_user_permission' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_permission_key = 'ASSIGN_LEAD'; p_effect = 'grant' }
   $grantId = Val $r
   Check "the owner grants the employee ASSIGN_LEAD over HTTP" (($r.StatusCode -eq 200) -and $grantId) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtOwner 'revoke_user_permission' @{ p_grant_id = $grantId }
   $live = (Psql "select is_active from public.user_permission_grants where id = '$grantId';").Trim()
   Check "...and revokes it" (($r.StatusCode -lt 300) -and $live -eq 'f') "$($r.StatusCode) is_active=$live"

   $r = Rpc $jwtOwner 'assign_user_branch' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa04'; p_branch_id = '0a710000-0000-0000-0000-00000000aa01'; p_is_primary = $false; p_transfer_type_code = 'permanent' }
   $asg = (Psql "select id from public.user_branch_assignments where user_id = '0a710000-0000-0000-0000-00000000aa04' and not is_primary order by created_at desc limit 1;").Trim()
   Check "a second posting exists to end" (($r.StatusCode -lt 300) -and $asg) "$($r.StatusCode) id=$asg $($r.Content)"
   $r = Rpc $jwtOwner 'end_user_branch' @{ p_assignment_id = $asg }
   $ended = (Psql "select (ends_at is not null and ends_at <= now())::text from public.user_branch_assignments where id = '$asg';").Trim()
   Check "the owner ends that posting over HTTP" (($r.StatusCode -lt 300) -and $ended -eq 'true') "$($r.StatusCode) ended=$ended $($r.Content)"

   ```

   The resulting file's Git blob is 91124b4069eb25560d4480ffe55cfdb4a3a75a91.

18. Check whether `scripts/verify_database.sql` contains `-- Expected values track the frozen baseline: 81 public base tables, 77 catalog types, 658 catalog`; if so record Already Applied when its Git blob is 6c41fe9f74044d5100b4bdfafcd5f5c47ee84212, and otherwise stop and report. Otherwise make exactly these 6 edits (the database smoke at 81 public tables, 77 catalog types and 658 catalog values), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 77 public base tables, 71 catalog types, 626 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 81 public base tables, 77 catalog types, 658 catalog
   -- (the counts below this line are history; the CHECK constants and their comments are current).
   -- Earlier baseline: 77 public base tables, 71 catalog types, 626 catalog
   ```

   b) replace the line
   ```text
       if n <> 79 then raise exception 'CHECK 2 FAILED: expected 79 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 81 since 20261207100000 (SPEC-353, G15): `customer_tags` and `lead_tags` hold the record_tag codes
       -- placed on a customer or a lead, one live row per code.
       if n <> 81 then raise exception 'CHECK 2 FAILED: expected 81 public tables, found %', n; end if;
   ```

   c) replace the lines
   ```text
                               'notification_deliveries','customer_notes','offline_conversions');
       if n <> 22 then raise exception 'CHECK 5c FAILED: expected 22 scope_isolation policies, found %', n; end if;
   ```
   with
   ```text
                               'notification_deliveries','customer_notes','offline_conversions',
                               'customer_tags','lead_tags');
       if n <> 24 then raise exception 'CHECK 5c FAILED: expected 24 scope_isolation policies, found %', n; end if;
   ```

   d) replace the line
   ```text
       if n <> 71 then raise exception 'CHECK 6a FAILED: expected 71 catalog_types, found %', n; end if;
   ```
   with
   ```text
       -- 71 -> 77: SPEC-353 registered record_tag (G15) and the five sub-status families the booking item
       -- had no list for: umrah, hajj, tour, insurance and transport (G9).
       if n <> 77 then raise exception 'CHECK 6a FAILED: expected 77 catalog_types, found %', n; end if;
   ```

   e) replace the line
   ```text
       if n <> 626 then raise exception 'CHECK 6b FAILED: expected 626 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 626 -> 658: SPEC-353 registered 6 department types (G8), 5 record tags (G15), 4 values in each of
       -- the 5 new sub-status families (G9) and branch_changed at sort_order 939, the record of a branch edit.
       if n <> 658 then raise exception 'CHECK 6b FAILED: expected 658 catalog_values, found %', n; end if;
   ```

   f) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (79 tables, RLS + policies, resolver + read-scope model, 71/626 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (81 tables, RLS + policies, resolver + read-scope model, 77/658 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 6c41fe9f74044d5100b4bdfafcd5f5c47ee84212.

19. Check whether `apps/web/src/lib/database.types.ts` contains `"customer_tags": {`; if so record Already Applied when its Git blob is ba2775847b337f79c11583b9607cf52593501955, and otherwise stop and report. Otherwise make exactly these 12 edits (the database types with the two tag tables and the 13 new functions), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         foreignKeyName: "customer_notes_tenant_id_fkey"
         columns: ["tenant_id"]
   ```
   insert
   ```text
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"customer_tags": {
                     Row: {
                       "created_at": string,"created_by": string | null,"customer_id": string,"id": string,"is_active": boolean,"removed_at": string | null,"removed_by": string | null,"tag_code": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"customer_id": string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code": string,"tenant_id": string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_tags_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_tags_customer_fkey"
         columns: ["tenant_id","customer_id"]
   isOneToOne: false
         referencedRelation: "customers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_tags_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_tags_tenant_id_fkey"
         columns: ["tenant_id"]
   ```

   b) immediately after the lines
   ```text
         foreignKeyName: "lead_interactions_user_id_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       }
                     ]
                   },"lead_tags": {
                     Row: {
                       "created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"lead_id": string,"removed_at": string | null,"removed_by": string | null,"tag_code": string,"tenant_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"lead_id": string,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code": string,"tenant_id": string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"lead_id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"tag_code"?: string,"tenant_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "lead_tags_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_tags_lead_fkey"
         columns: ["tenant_id","lead_id"]
   isOneToOne: false
         referencedRelation: "leads"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_tags_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "lead_tags_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```

   c) immediately after the lines
   ```text
         foreignKeyName: "user_role_assignments_department_id_fkey"
         columns: ["tenant_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "user_role_assignments_department_in_branch_fkey"
         columns: ["tenant_id","branch_id","department_id"]
   isOneToOne: false
         referencedRelation: "departments"
         referencedColumns: ["tenant_id","branch_id","id"]
   ```

   d) immediately after the lines
   ```text
   { Args: { "p_customer_id": string,"p_idempotency_key"?: string,"p_is_confidential"?: boolean,"p_is_pinned"?: boolean,"p_note_text": string }; Returns: string
                              },
   ```
   insert
   ```text
   "add_customer_tag":
   { Args: { "p_customer_id": string,"p_tag_code": string }; Returns: string
                              },
   ```

   e) immediately after the lines
   ```text
   { Args: { "p_document_id": string,"p_file_name": string,"p_file_size"?: number,"p_file_type_code": string }; Returns: string
                              },
   ```
   insert
   ```text
   "add_lead_tag":
   { Args: { "p_lead_id": string,"p_tag_code": string }; Returns: string
                              },
   ```

   f) immediately after the lines
   ```text
                 "action_kind": string,"capability_group": string,"effective": boolean,"from_role": boolean,"permission_key": string,"plan_allows": boolean,"user_deny": boolean,"user_grant": boolean
               }[]
                              },
   ```
   insert
   ```text
   "end_user_branch":
   { Args: { "p_assignment_id": string }; Returns: undefined
                              },
   ```

   g) immediately after the lines
   ```text
                 "customer_id": string,"full_name": string,"matched_signal_type": string,"matched_value": string
               }[]
                              },
   ```
   insert
   ```text
   "grant_user_permission":
   { Args: { "p_effect"?: string,"p_ends_at"?: string,"p_permission_key": string,"p_user_id": string }; Returns: string
                              },
   ```

   h) immediately after the lines
   ```text
   { Args: { "p_token": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "remove_customer_tag":
   { Args: { "p_customer_id": string,"p_tag_code": string }; Returns: undefined
                              },
   "remove_lead_tag":
   { Args: { "p_lead_id": string,"p_tag_code": string }; Returns: undefined
                              },
   ```

   i) immediately after the lines
   ```text
   { Args: { "p_device_id": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "revoke_user_permission":
   { Args: { "p_grant_id": string }; Returns: undefined
                              },
   ```

   j) immediately after the lines
   ```text
   { Args: { "p_body"?: string,"p_conversation_id": string,"p_message_direction_code": string,"p_sender_type_code": string }; Returns: string
                              },
   ```
   insert
   ```text
   "set_branch_active":
   { Args: { "p_branch_id": string,"p_is_active": boolean }; Returns: undefined
                              },
   "set_department_active":
   { Args: { "p_department_id": string,"p_is_active": boolean }; Returns: undefined
                              },
   ```

   k) immediately after the lines
   ```text
   { Args: { "p_active": boolean,"p_document_id": string,"p_reason": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "set_user_active":
   { Args: { "p_is_active": boolean,"p_user_id": string }; Returns: undefined
                              },
   ```

   l) immediately after the lines
   ```text
                 "feature_code": string,"is_enabled": boolean,"limit_value": number
               }[]
                              },
   ```
   insert
   ```text
   "update_branch":
   { Args: { "p_address": string,"p_branch_id": string,"p_branch_type": string,"p_name": string,"p_primary_phone": string }; Returns: undefined
                              },
   "update_department":
   { Args: { "p_department_id": string,"p_department_type_code": string,"p_name": string }; Returns: undefined
                              },
   "update_tenant_user":
   { Args: { "p_full_name": string,"p_phone": string,"p_user_id": string }; Returns: undefined
                              },
   ```

   The resulting file's Git blob is ba2775847b337f79c11583b9607cf52593501955.

20. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_user_id uuid, p_permission_key text, p_effect text, p_ends_at timestamp with time zone`; if so record Already Applied when its Git blob is 67bcc65124cedde4288b3d5b3b5c22c6b432cfb8, and otherwise stop and report. Otherwise make exactly these 12 edits (the generated API contract with the 13 new endpoints), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `add_customer_note` | p_customer_id uuid, p_note_text text, p_is_pinned boolean, p_is_confidential boolean, p... | `uuid` | invoker | CREATE_CUSTOMER | customer_notes | - | 3 | yes |
   ```
   insert
   ```text
   | `add_customer_tag` | p_customer_id uuid, p_tag_code text | `uuid` | invoker | CREATE_CUSTOMER | customer_tags | - | 2 | yes |
   ```

   b) immediately after the line
   ```text
   | `add_document_version` | p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint | `uuid` | invoker | CREATE_DOCUMENT_VERSION | document_versions | document_versions, documents | 4 | yes |
   ```
   insert
   ```text
   | `add_lead_tag` | p_lead_id uuid, p_tag_code text | `uuid` | invoker | assigned handler or ASSIGN_LEAD (TRANS-2) | lead_tags | - | 2 | yes |
   ```

   c) immediately after the line
   ```text
   | `effective_permissions` | p_user_id uuid | `TABLE(permission_key text, capability_group text, action_kind text, from_role boolean, user_grant boolean, user_deny boolean, plan_allows boolean, effective boolean)` | invoker | inline has_permission check | - | - | 0 | yes |
   ```
   insert
   ```text
   | `end_user_branch` | p_assignment_id uuid | `void` | invoker | MANAGE_USERS | - | user_branch_assignments | 2 | yes |
   ```

   d) immediately after the line
   ```text
   | `find_customer_duplicates` | p_phone text, p_email text, p_whatsapp text, p_passport_number text, p_document_number ... | `TABLE(customer_id uuid, full_name text, matched_signal_type text, matched_value text)` | invoker | - | - | - | 0 | yes |
   ```
   insert
   ```text
   | `grant_user_permission` | p_user_id uuid, p_permission_key text, p_effect text, p_ends_at timestamp with time zone | `uuid` | invoker | MANAGE_PERMISSIONS | user_permission_grants | - | 3 | yes |
   ```

   e) immediately after the line
   ```text
   | `redeem_license_token` | p_token text | `void` | invoker | MANAGE_TENANT_SETTINGS | security_events | tenant_license_activations | 3 | yes |
   ```
   insert
   ```text
   | `remove_customer_tag` | p_customer_id uuid, p_tag_code text | `void` | invoker | CREATE_CUSTOMER | - | customer_tags | 2 | yes |
   | `remove_lead_tag` | p_lead_id uuid, p_tag_code text | `void` | invoker | assigned handler or ASSIGN_LEAD (TRANS-2) | - | lead_tags | 2 | yes |
   ```

   f) immediately after the line
   ```text
   | `revoke_trusted_device` | p_device_id uuid | `void` | invoker | - | - | trusted_devices | 2 | yes |
   ```
   insert
   ```text
   | `revoke_user_permission` | p_grant_id uuid | `void` | invoker | MANAGE_PERMISSIONS | - | user_permission_grants | 2 | yes |
   ```

   g) immediately after the line
   ```text
   | `send_conversation_message` | p_conversation_id uuid, p_message_direction_code text, p_sender_type_code text, p_body ... | `uuid` | invoker | SEND_MESSAGE | conversation_messages | - | 3 | yes |
   ```
   insert
   ```text
   | `set_branch_active` | p_branch_id uuid, p_is_active boolean | `void` | invoker | MANAGE_BRANCHES | - | branches | 2 | yes |
   | `set_department_active` | p_department_id uuid, p_is_active boolean | `void` | invoker | MANAGE_DEPARTMENTS | - | departments | 2 | yes |
   ```

   h) immediately after the line
   ```text
   | `set_document_legal_hold` | p_document_id uuid, p_active boolean, p_reason text | `void` | invoker | - | - | documents | 5 | yes |
   ```
   insert
   ```text
   | `set_user_active` | p_user_id uuid, p_is_active boolean | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
   ```

   i) immediately after the line
   ```text
   | `tenant_capabilities` |  | `TABLE(feature_code text, is_enabled boolean, limit_value numeric)` | invoker | - | - | - | 0 | yes |
   ```
   insert
   ```text
   | `update_branch` | p_branch_id uuid, p_name text, p_branch_type text, p_primary_phone text, p_address text | `void` | invoker | MANAGE_BRANCHES | - | branches | 2 | yes |
   | `update_department` | p_department_id uuid, p_name text, p_department_type_code text | `void` | invoker | MANAGE_DEPARTMENTS | - | departments | 2 | yes |
   | `update_tenant_user` | p_user_id uuid, p_full_name text, p_phone text | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
   ```

   j) replace the line
   ```text
   **80 RPC endpoints executable by `authenticated`; 80 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **93 RPC endpoints executable by `authenticated`; 93 exercised over HTTP by a suite.**
   ```

   k) immediately after the line
   ```text
   | `customer_notes` | `SIU-` | yes | conditional | scope_isolation |
   ```
   insert
   ```text
   | `customer_tags` | `SIU-` | yes | conditional | scope_isolation |
   ```

   l) immediately after the line
   ```text
   | `lead_interactions` | `SI--` | yes | conditional | scope_isolation |
   ```
   insert
   ```text
   | `lead_tags` | `SIU-` | yes | conditional | scope_isolation |
   ```

   The resulting file's Git blob is 67bcc65124cedde4288b3d5b3b5c22c6b432cfb8.

21. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-07 (CRM SPEC-353`; if so record Already Applied when its Git blob is c547a974a8da269bebce5c4a74cc872f8fccf683, and otherwise stop and report. Otherwise make exactly this one edit (the dated SPEC-353 header with the older one kept as Previously), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` become `language plpgsql` with the same queries, so each keeps its plan for the session instead of being planned again on every call, and `app.item_financials` asks the financial permission once per booking item instead of six times, so the profit, sales-performance and list reads that timed out the gate return in milliseconds (PERF-4); and every client action form stays disabled until React has hydrated, so a click can no longer post a form natively and draw a blank page (the pre-hydration submit defect recorded in the FE-4 UI lane on 2026-12-01).)
   ```
   with
   ```text
   Last updated: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: an administrator acts only within its own authority, an owner is touched only by an owner, the last owner cannot be ended and a department binds only inside its branch, with nine bounded admin RPCs and a record of every branch edit (ADMIN-4); customers and leads carry catalog tags (TAG-1); the six missing department types (CAT-10) and the five missing sub-status families (CAT-11) are added.)

   Previously: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` become `language plpgsql` with the same queries, so each keeps its plan for the session instead of being planned again on every call, and `app.item_financials` asks the financial permission once per booking item instead of six times, so the profit, sales-performance and list reads that timed out the gate return in milliseconds (PERF-4); and every client action form stays disabled until React has hydrated, so a click can no longer post a form natively and draw a blank page (the pre-hydration submit defect recorded in the FE-4 UI lane on 2026-12-01).)
   ```

   The resulting file's Git blob is c547a974a8da269bebce5c4a74cc872f8fccf683.

22. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-07 (CRM SPEC-353`; if so record Already Applied when its Git blob is 99d2cb5fbeb9f381cf424407d3534a82ca286116, and otherwise stop and report. Otherwise make exactly these 3 edits (ADMIN-4, TAG-1, CAT-10 and CAT-11 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found: PERF-4 registers and fixes the permission helpers being planned again on every call and `app.item_financials` asking the permission six times per booking item, so the ceo's booking profit read took 12-15 s and nine gate tests timed out. Proven on the local stack, red before the migration and green after.)
   ```
   with
   ```text
   Last updated: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: ADMIN-4 registers and fixes an administrator escalating past its own authority, touching an owner or ending the last owner, and a department bound under another branch; TAG-1 adds customer and lead tags; CAT-10 adds the six missing department types; CAT-11 adds the five missing sub-status families. ADMIN-2 is now enforced explicitly. Proven on the local stack, red before the migration and green after.)

   Previously: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found: PERF-4 registers and fixes the permission helpers being planned again on every call and `app.item_financials` asking the permission six times per booking item, so the ceo's booking profit read took 12-15 s and nine gate tests timed out. Proven on the local stack, red before the migration and green after.)
   ```

   b) replace the line
   ```text
   | ADMIN-2 | Tenant lockout (zero owners) is unreachable — but by ACCIDENT, and the error message is wrong | governance / resilience | Low | R | 6 | A | 📋 | **PROVEN NOT A DEFECT, and now pinned.** Established by a DISCRIMINATING EXPERIMENT rather than assumed: with **two** owner grants the first revoke SUCCEEDS and the last is REFUSED. `emit_role_change` is an `AFTER I/U/D` trigger that re-checks `app.authorize('MANAGE_USERS')`, by which point the granting row is already inactive — so the caller no longer holds the permission they just gave up. The protection is real and correct in effect, and `authenticated` holds no DELETE on the table, so zero-owner is unreachable on every path. It is also **fragile and undocumented**: moving that trigger to BEFORE, or dropping its `authorize` call, would make a tenant permanently unadministrable with nothing noticing — test 76 assertions 15-17 pin it. **RESIDUAL, unfixed:** the message is `permission denied: MANAGE_USERS` shown to someone who demonstrably holds it, so an owner attempting a handover gets an inscrutable error. Not fixed because the alternative is duplicating the rule in a second authority, which `AGENTS.md` One-Authority forbids; revisit if handover becomes a real workflow. **2026-11-11 (SPEC-302): it did not hold for a re-point: a lone owner changed their own grant's role by direct UPDATE, which the emitter never charged (URA-3); with a grant's holder, role, scope and start fixed for every session, zero owners is again unreachable on every session path.** | — | api-3-admin-2026-08-30 | 08-30 | 08-30 |
   ```
   with
   ```text
   | ADMIN-2 | Tenant lockout (zero owners) is unreachable — but by ACCIDENT, and the error message is wrong | governance / resilience | Low | R | 6 | A | 📋 | **PROVEN NOT A DEFECT, and now pinned.** Established by a DISCRIMINATING EXPERIMENT rather than assumed: with **two** owner grants the first revoke SUCCEEDS and the last is REFUSED. `emit_role_change` is an `AFTER I/U/D` trigger that re-checks `app.authorize('MANAGE_USERS')`, by which point the granting row is already inactive — so the caller no longer holds the permission they just gave up. The protection is real and correct in effect, and `authenticated` holds no DELETE on the table, so zero-owner is unreachable on every path. It is also **fragile and undocumented**: moving that trigger to BEFORE, or dropping its `authorize` call, would make a tenant permanently unadministrable with nothing noticing — test 76 assertions 15-17 pin it. **RESIDUAL, unfixed:** the message is `permission denied: MANAGE_USERS` shown to someone who demonstrably holds it, so an owner attempting a handover gets an inscrutable error. Not fixed because the alternative is duplicating the rule in a second authority, which `AGENTS.md` One-Authority forbids; revisit if handover becomes a real workflow. **2026-11-11 (SPEC-302): it did not hold for a re-point: a lone owner changed their own grant's role by direct UPDATE, which the emitter never charged (URA-3); with a grant's holder, role, scope and start fixed for every session, zero owners is again unreachable on every session path.** **2026-12-07 (CRM SPEC-353, ADMIN-4): the protection no longer rests on the emitter: `app.assert_owner_remains` refuses the end of the last owner's grant and the deactivation of the last owner explicitly, with its own message.** | — | api-3-admin-2026-08-30 | 08-30 | 08-30 |
   ```

   c) immediately after the line
   ```text
   | PERF-4 | **A permission check was planned again on every call, and one booking item's financials asked it six times** | performance / authorization helpers | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-06 (CRM SPEC-352, `20261206100000`).** MEASURED on the local stack at `922e056` (281 migrations, the Sinai Trips demo tenant, `track_functions = all`, impersonated `authenticated`, rolled back): `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` were `language sql stable security definer set search_path = '`; a SECURITY DEFINER function with a SET clause is never inlined and the SQL-function executor plans its query again on every call, and every RLS policy, `app.*` reader and masked column calls them. `app.item_financials` reads `g.ok` in six columns and the planner flattened the `g` lateral into each, so `has_permission` ran six times per item. The ceo's read of `public.booking_item_profit` took 12-15 s and the seller's 10.7 s, `my_sales_performance` 2.72 s, the documents list 259 ms, bookings 236 ms and leads 208 ms; nine Playwright tests of the FE-4 S7 gate timed out. Repair: the four helpers become `language plpgsql` returning the same query, so PL/pgSQL keeps each plan for the session; names, arguments, return types, volatility, SECURITY DEFINER, the empty search_path, owner, grants and comments are unchanged; `app.item_financials` gains `offset 0` in the `g` lateral, so the permission is asked once per item. After: ceo 0.21-0.73 s, seller 108 ms, `my_sales_performance` 55 ms, documents 88 ms, bookings 24 ms, leads 26 ms. Converting the `visible_*` helpers was measured and gained nothing, so they are unchanged. Deferred, owner Claude: the `events` RLS keeps a timeline at 0.3-0.6 s (trigger: a timeline over 1 s; containment: detail pages only); the document triggers keep an upload near 0.5 s (trigger: an upload over 1 s; containment: one write per request). Guard: `203_permission_checks_are_planned_once_test.sql` (the helpers' language, security, volatility, search_path and grants; one permission call per item; the same masking for finance, the item's seller, a peer, another tenant, an active deny, the active-tenant switch and the plan ceiling) | — | SPEC-352-permission-checks-are-planned-once | 12-06 | 12-06 |
   ```
   insert
   ```text
   | ADMIN-4 | **An administrator could act past its own authority: assign itself owner, grant a role or key it does not hold, touch an owner, end the last owner, or bind a department under another branch** | security · authorization | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-07 (CRM SPEC-353, `20261207100000`).** MEASURED on the local stack at `528a5b6` (282 migrations): the admin write surface was bounded by RLS keys alone. A `MANAGE_USERS` holder assigned itself `owner` through `public.assign_user_role` and then held `MANAGE_PERMISSIONS`; a role with `scope_type` `platform` was accepted from a tenant session; a department of one branch was bound under another; a direct insert placed an owner grant; a ceo ended or deactivated the owner; and nothing but the emitter's re-check kept the last owner (ADMIN-2). The API had no edit, deactivate, end-placement or override RPC, so an admin screen could do none of it without direct table writes. Repair: `app.holds_all_role_keys` and `app.caller_covers_key` (read-scope dominance), `app.is_live_owner` and `app.assert_owner_remains`; `app.guard_role_assignment_change` widened to INSERT OR UPDATE; `app.guard_permission_grant_authority` and the extended `app.guard_membership_authority`; the composite department-in-branch key on `user_role_assignments`; nine bounded RPCs (`update_tenant_user`, `set_user_active`, `update_branch`, `set_branch_active`, `update_department`, `set_department_active`, `end_user_branch`, `grant_user_permission`, `revoke_user_permission`); and `branch_changed` on every branch edit. Guards: `204_admin_writes_are_bounded_by_the_callers_authority_test.sql` and `205_admin_rpcs_change_identity_records_within_authority_test.sql`, plus a two-session last-owner race serialized by the guard's row lock | — | SPEC-353-admin-writes-stay-within-authority-and-tags-arrive | 12-07 | 12-07 |
   | TAG-1 | **No customer or lead could carry a tag** | product · data model | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-07 (CRM SPEC-353, `20261207100000`).** MEASURED at `528a5b6`: the `customer_tag` catalog family existed and no table held a tag. Repair: `public.customer_tags` and `public.lead_tags` (tenant-composite keys to the record and the author, one active tag per code, RLS, no client DELETE), `app.guard_record_tag_change` (a tag is only removed, stamped with who and when; a customer tag needs `CREATE_CUSTOMER`, a lead tag the lead's handler) and four bounded RPCs (`add_customer_tag`, `remove_customer_tag`, `add_lead_tag`, `remove_lead_tag`). Guard: `206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql` | — | SPEC-353-admin-writes-stay-within-authority-and-tags-arrive | 12-07 | 12-07 |
   | CAT-10 | **Six department types an agency organizes by did not exist** | product · catalog | Low | R | 6 | M | ✅ | **✅ FIXED 2026-12-07 (CRM SPEC-353, `20261207100000`).** MEASURED at `528a5b6`: `department_type` stopped at seven values, with no `visa`, `hotels`, `tourism`, `umrah_hajj`, `human_resources` or `marketing`. Repair: the six global values. Guard: test 206 | — | SPEC-353-admin-writes-stay-within-authority-and-tags-arrive | 12-07 | 12-07 |
   | CAT-11 | **Five service types had no sub-status vocabulary, and the mapping was repeated in three places** | product · catalog / state | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-07 (CRM SPEC-353, `20261207100000`).** MEASURED at `528a5b6`: `app.sub_status_family` mapped only `flight_ticket`, `visa` and `hotel`, and `create_booking_item` and `advance_booking_item` each repeated that mapping in their own CASE. Repair: `umrah_sub_status`, `hajj_sub_status`, `tour_sub_status`, `insurance_sub_status` and `transport_sub_status` with four values each; `app.sub_status_family` is the one mapping both RPCs read, and the table door enforces the same family; `custom_service` still carries none. Guard: test 206 | — | SPEC-353-admin-writes-stay-within-authority-and-tags-arrive | 12-07 | 12-07 |
   ```

   The resulting file's Git blob is 99d2cb5fbeb9f381cf424407d3534a82ca286116.

23. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `are recorded as AUDITED, born with their contract (TAG-1), so coverage is 81 of 81.`; if so record Already Applied when its Git blob is 269918bbffd64377718a9dbf6b044a193ef4174d, and otherwise stop and report. Otherwise make exactly these 8 edits (the dated SPEC-353 header, the two tag tables AUDITED and the changed rows, coverage 81 of 81), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-06 (CRM SPEC-352: `booking_items` gains PERF-4, fixed, a read-cost defect of the permission helpers and `app.item_financials` over this table. Coverage stays 79 of 79 and no disposition changes.)
   ```
   with
   ```text
   Last updated: 2026-12-07 (CRM SPEC-353: `customer_tags` and `lead_tags` are recorded as AUDITED, born with their contract (TAG-1), so coverage is 81 of 81. `user_role_assignments`, `user_permission_grants`, `users` and `branches` gain ADMIN-4 and `catalog_values` gains CAT-10 and CAT-11, all fixed; no other disposition changes.)

   Previously: 2026-12-06 (CRM SPEC-352: `booking_items` gains PERF-4, fixed, a read-cost defect of the permission helpers and `app.item_financials` over this table. Coverage stays 79 of 79 and no disposition changes.)
   ```

   b) replace the line
   ```text
   **79 of 79 recorded · 63 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **81 of 81 recorded · 65 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 79 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 81 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) replace the line
   ```text
   | `branches` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-226-branch-door-audit-record` | BRANCH-1, BRANCH-2 | `130_branch_door_audit_test.sql` proves the RPC and the child `branch_business_hours` door refuse an `aal1` owner step-up, the other tenant can be neither planted into, relocated into nor updated, a non-holder's INSERT is refused and its UPDATE changes nothing, DELETE has no grant and a slug is unique per tenant; an installed/restored mutation of each `scope_insert` conjunct shows the tenant and permission refusals come from that policy. CRM SPEC-320 and Test 130 verify MANAGE_BRANCHES and MFA on direct INSERT and UPDATE. Independent Platinum Primary readback verified migration `20261120122927`, the enabled capability trigger and structural parity. **BRANCH-2** remains open because direct creation still records no `branch_created`. Its enablement trigger stands. Swept and classified as non-defects: `is_active`, `name`, `slug`, `branch_type` and the contact columns have no reader; `created_at` is caller-writable here as on every table with such a column (SPEC-216's recorded schema-wide question) and nothing reads it; `max_branches` is unenforced on every door by canon 28; every inbound reference is a composite `(tenant_id, id)` key. BRANCH-1 is a member of **STEPUP-1** |
   ```
   with
   ```text
   | `branches` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-226-branch-door-audit-record` | BRANCH-1, BRANCH-2, ADMIN-4 | `130_branch_door_audit_test.sql` proves the RPC and the child `branch_business_hours` door refuse an `aal1` owner step-up, the other tenant can be neither planted into, relocated into nor updated, a non-holder's INSERT is refused and its UPDATE changes nothing, DELETE has no grant and a slug is unique per tenant; an installed/restored mutation of each `scope_insert` conjunct shows the tenant and permission refusals come from that policy. CRM SPEC-320 and Test 130 verify MANAGE_BRANCHES and MFA on direct INSERT and UPDATE. Independent Platinum Primary readback verified migration `20261120122927`, the enabled capability trigger and structural parity. **BRANCH-2** remains open because direct creation still records no `branch_created`. Its enablement trigger stands. Swept and classified as non-defects: `is_active`, `name`, `slug`, `branch_type` and the contact columns have no reader; `created_at` is caller-writable here as on every table with such a column (SPEC-216's recorded schema-wide question) and nothing reads it; `max_branches` is unenforced on every door by canon 28; every inbound reference is a composite `(tenant_id, id)` key. BRANCH-1 is a member of **STEPUP-1** **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `public.update_branch` and `public.set_branch_active` are the bounded edit doors, and every branch edit is recorded once as `branch_changed` (`app.emit_branch_change`), as `department_changed` already is; `205_admin_rpcs_change_identity_records_within_authority_test.sql` pins it. The disposition stays `AUDITED-OPEN` on its recorded findings. |
   ```

   e) replace the line
   ```text
   | `catalog_values` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | CAT-7, CAT-8, CAT-9 | `168_a_tenant_catalog_value_extends_only_open_families_and_keeps_its_code_test.sql` (11 assertions, ten attack classes declared, TENANT, STATE, CONCURRENCY, REPLAY and OBSERVABILITY N/A) proves that an owner adds a tenant value only at `aal2`, only to a family open to tenants, never as a system value; that a value keeps its family and code while its label and activation stay editable, so the supplier using it still finds it; that an employee is refused; and that a session-less platform write lands. Test 64 (its owner now at `aal2`) moved for that reason; 07, 08, 11, 12, 15, 22, 25, 35, 42, 47, 93, 100, 104, 106, 114 and 115 pass unchanged. **Swept and classified as non-defects:** global values stay read-only to tenants (the unchanged policies); no DELETE grant. **Recorded position:** a tenant value's label, order or activation change is not recorded (a tenant setting; no event type is added). 0 hosted tenant values; the 626 global values are unchanged. |
   ```
   with
   ```text
   | `catalog_values` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | CAT-7, CAT-8, CAT-9, CAT-10, CAT-11 | `168_a_tenant_catalog_value_extends_only_open_families_and_keeps_its_code_test.sql` (11 assertions, ten attack classes declared, TENANT, STATE, CONCURRENCY, REPLAY and OBSERVABILITY N/A) proves that an owner adds a tenant value only at `aal2`, only to a family open to tenants, never as a system value; that a value keeps its family and code while its label and activation stay editable, so the supplier using it still finds it; that an employee is refused; and that a session-less platform write lands. Test 64 (its owner now at `aal2`) moved for that reason; 07, 08, 11, 12, 15, 22, 25, 35, 42, 47, 93, 100, 104, 106, 114 and 115 pass unchanged. **Swept and classified as non-defects:** global values stay read-only to tenants (the unchanged policies); no DELETE grant. **Recorded position:** a tenant value's label, order or activation change is not recorded (a tenant setting; no event type is added). 0 hosted tenant values; the 626 global values are unchanged. **2026-12-07 (CRM SPEC-353): CAT-10** fixed: `department_type` gains `visa`, `hotels`, `tourism`, `umrah_hajj`, `human_resources` and `marketing`. **CAT-11** fixed: `umrah`, `hajj`, `tour`, `insurance` and `transport` gain a sub-status family of four values each, and `app.sub_status_family` is the one mapping `create_booking_item` and `advance_booking_item` read; test 206 pins both at the RPC and the table door. |
   ```

   f) immediately after the line
   ```text
   | `customer_notes` | **AUDITED** | ADVERSARIAL | `SPEC-310-a-customer-note-stays-with-its-customer-and-its-author` | CUST-15, CUST-16 | `173_a_customer_note_stays_with_its_customer_and_its_author_test.sql` (14 assertions; DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that the guard is installed and the grants are unchanged; that a note added at the table door has its text trimmed and a blank one is refused, as through the RPC; that the author may still correct their own note; that a note cannot be moved to another customer, even by its author; that an employee cannot rewrite or blank the `owner`'s note but may still pin it; that `created_at` is kept on update; and that `app.add_customer_note` still adds its trimmed note. Tests 10, 19, 53, 58, 67, 71, 85, 111, 142 and 144 pass unchanged, and test 71 (the merge) catches a guard that does not pass `postgres` through. **Swept and classified as non-defects:** the author is derived, never named; a confidential note is invisible to others and only its author may mark it (`scope_isolation`); no DELETE grant (an employee and an `owner` at `aal2`); archiving needs ARCHIVE_RECORD, so an employee is refused; a role without CREATE_CUSTOMER is refused on both doors; another tenant reads no note and cannot add one; anonymous REST is refused (401) and does not reach the RPC (404). **Recorded positions:** `created_at` is caller-supplied on INSERT (SPEC-216's schema-wide question); an archived note may be inserted at the door; archiving a note also needs CREATE_CUSTOMER, so a `finance_manager` holding ARCHIVE_RECORD is refused; notes record no event on any door, the RPC's included; pinning stays open to every writer in scope. 0 hosted notes. |
   ```
   insert
   ```text
   | `customer_tags` | **AUDITED** | ADVERSARIAL | `SPEC-353-admin-writes-stay-within-authority-and-tags-arrive` | TAG-1 | `206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql` (36 assertions; TENANT, AUTH, STATE and OBSERVABILITY declared) proves that the table has row level security, no `anon` read and no client DELETE; that a tag is a `customer_tag` catalog code and an unknown code is refused; that a trainee without `CREATE_CUSTOMER` is refused at the RPC and at the table door; that the holder adds a tag once, a repeated add changes nothing, and a removal is the only change, stamped with who and when, after which the tag may be placed again; that the author is derived, never supplied; and that another tenant's owner reaches nothing. Born with the table, in the contract that adds it. |
   ```

   g) immediately after the line
   ```text
   | `lead_interactions` | AUDITED-OPEN | ADVERSARIAL | `session-2026-09-08-batch6-slice8-lead-interactions` | LI-1, LI-2, LEAD-7, DC-2 | LI-3 open by choice — the door enforces the RPC's authority and none of its derived state; `108_...` assertion 14 fails when that is repaired. CRM SPEC-346 (2026-11-30): LEAD-7 is fixed at this door too (`app.guard_lead_interaction_authority` through `app.require_lead_handler`), and `record_lead_interaction` takes an idempotency key (DC-2); Tests 199 and 200. |
   ```
   insert
   ```text
   | `lead_tags` | **AUDITED** | ADVERSARIAL | `SPEC-353-admin-writes-stay-within-authority-and-tags-arrive` | TAG-1 | `206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql` (36 assertions; TENANT, AUTH, STATE and OBSERVABILITY declared) proves the same door for a lead, where the authority is the lead's handler (`app.require_lead_handler`, as for `lead_interactions`): an employee who is not the handler is refused at the RPC and at the table door, the handler adds, removes and re-adds, an unknown code is refused, and another tenant's owner reaches nothing. Born with the table, in the contract that adds it. |
   ```

   h) replace the lines
   ```text
   | `user_permission_grants` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | USR-3, RBAC-7 | `167_a_permission_grant_changes_only_with_step_up_and_every_move_is_recorded_test.sql` (10 assertions, ten attack classes declared, TENANT, STATE, INPUT, CONCURRENCY, REPLAY and BUSINESS N/A) proves that a ceo grants only at `aal2` and an employee cannot grant itself `MANAGE_PERMISSIONS`; that a live grant moved to another user is recorded as revoked from the first and granted to the second, a grant turned into a deny as the grant leaving and the deny taking effect, and a reason edit records nothing; and that a session-less platform write lands. Tests 10 (MEAS-2: seventeen tables), 92, 96 and 99 (a leftover claim cleared before a system-path grant write, as test 38 since SPEC-300; test 92's foreign-key proof by the owner at `aal2`) moved for those reasons; 35, 83, 98, 103, 106, 116, 120, 126, 131, 134, 141 and 150 pass unchanged. **Swept and classified as non-defects:** an employee is refused by RLS; the platform-permission guard (SUB-3) is unchanged. **Recorded positions:** `created_at` is caller-supplied on INSERT and read by nothing that decides (SPEC-216's schema-wide question); the grant events keep the `warning` severity they have carried since `202607059800`, where canon 27 lists `security`. 0 hosted grants. |
   | `user_role_assignments` | **AUDITED** | ADVERSARIAL | `SPEC-302-a-role-grant-changes-only-by-revoke-and-assign` | URA-1, URA-2, URA-3 | `162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` (19 assertions, ten attack classes declared, CONCURRENCY and REPLAY N/A) proves that a password-only (`aal1`) session is refused every re-point of a live grant (role, holder, branch scope, start) and a live grant's end extension, as the RPC refuses it; that a stepped-up session is refused a re-point too and the grant is unchanged; that the RPC revoke, a direct expiry and a reactivation still work and are each recorded once with the actor while refused and no-op updates record nothing; that a lone owner cannot demote their own grant and ADMIN-2 still refuses their revoke; and that a session-less platform write is still admitted. Positions: a grant issued with a future start records `role_assigned` at issue; a `platform` scope from a tenant session is accepted and read by nothing. |
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit |
   ```
   with
   ```text
   | `user_permission_grants` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | USR-3, RBAC-7, ADMIN-4 | `167_a_permission_grant_changes_only_with_step_up_and_every_move_is_recorded_test.sql` (10 assertions, ten attack classes declared, TENANT, STATE, INPUT, CONCURRENCY, REPLAY and BUSINESS N/A) proves that a ceo grants only at `aal2` and an employee cannot grant itself `MANAGE_PERMISSIONS`; that a live grant moved to another user is recorded as revoked from the first and granted to the second, a grant turned into a deny as the grant leaving and the deny taking effect, and a reason edit records nothing; and that a session-less platform write lands. Tests 10 (MEAS-2: seventeen tables), 92, 96 and 99 (a leftover claim cleared before a system-path grant write, as test 38 since SPEC-300; test 92's foreign-key proof by the owner at `aal2`) moved for those reasons; 35, 83, 98, 103, 106, 116, 120, 126, 131, 134, 141 and 150 pass unchanged. **Swept and classified as non-defects:** an employee is refused by RLS; the platform-permission guard (SUB-3) is unchanged. **Recorded positions:** `created_at` is caller-supplied on INSERT and read by nothing that decides (SPEC-216's schema-wide question); the grant events keep the `warning` severity they have carried since `202607059800`, where canon 27 lists `security`. 0 hosted grants. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_permission_grant_authority` refuses a grant of a key the caller does not hold and any grant or deny on an owner by a non-owner; `public.grant_user_permission` and `public.revoke_user_permission` are the bounded doors. Tests 204 and 205 pin it. |
   | `user_role_assignments` | **AUDITED** | ADVERSARIAL | `SPEC-302-a-role-grant-changes-only-by-revoke-and-assign` | URA-1, URA-2, URA-3, ADMIN-4 | `162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` (19 assertions, ten attack classes declared, CONCURRENCY and REPLAY N/A) proves that a password-only (`aal1`) session is refused every re-point of a live grant (role, holder, branch scope, start) and a live grant's end extension, as the RPC refuses it; that a stepped-up session is refused a re-point too and the grant is unchanged; that the RPC revoke, a direct expiry and a reactivation still work and are each recorded once with the actor while refused and no-op updates record nothing; that a lone owner cannot demote their own grant and ADMIN-2 still refuses their revoke; and that a session-less platform write is still admitted. Positions: a grant issued with a future start records `role_assigned` at issue; a `platform` scope from a tenant session is accepted and read by nothing. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_role_assignment_change` now runs on INSERT as on UPDATE and refuses, on every session write, a role whose keys the caller does not hold (`app.holds_all_role_keys`), an `owner` grant or an owner's grant touched by a non-owner, a `platform` scope from a tenant session (the earlier position that such a scope is accepted and read by nothing is withdrawn), and the end of the tenant's last owner (`app.assert_owner_remains`, so ADMIN-2 no longer rests on the emitter); a department now binds only inside its own branch through the composite key `(tenant_id, branch_id, department_id)`. `204_admin_writes_are_bounded_by_the_callers_authority_test.sql` (32 assertions) pins it. |
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. |
   ```

   The resulting file's Git blob is 269918bbffd64377718a9dbf6b044a193ef4174d.

24. Check whether `_ORVION_CANONICAL/13_booking_statuses_and_rules.md` contains `Umrah sub-statuses: documents_pending, visa_submitted, visa_issued, travelled.`; if so record Already Applied when its Git blob is 1c15b74de436a424846873f88a1a797095cc2909, and otherwise stop and report. Otherwise make exactly this one edit (the umrah, hajj, tour, insurance and transport sub-statuses), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   - checked_out

   ```
   insert
   ```text
   Umrah sub-statuses: documents_pending, visa_submitted, visa_issued, travelled.

   Hajj sub-statuses: registered, permit_issued, visa_issued, travelled.

   Tour package sub-statuses: reserved, confirmed, in_progress, completed.

   Insurance sub-statuses: requested, issued, claim_open, claim_closed.

   Transport sub-statuses: requested, confirmed, dispatched, completed.

   Custom service carries no sub-status. `app.sub_status_family` maps each service type to its catalog (canon 25); a sub-status outside the family is refused (SPEC-353, gap G9).

   ```

   The resulting file's Git blob is 1c15b74de436a424846873f88a1a797095cc2909.

25. Check whether `_ORVION_CANONICAL/25_catalog_registry.md` contains `- Filtering and segmenting customers and leads`; if so record Already Applied when its Git blob is 39cabeba114eb59c38dd9528a3a186438d0510ae, and otherwise stop and report. Otherwise make exactly these 3 edits (the record_tag catalog, the six department types and the five sub-status catalogs), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   - Future localization

   ```
   insert
   ```text
   ## record_tag

   Ownership: Tenant-Extendable System Catalog

   Values (system):

   - vip
   - corporate
   - repeat
   - group
   - family

   Usage:

   - Tags an agent places on a customer (`customer_tags`) or a lead (`lead_tags`) through `app.add_customer_tag`, `app.remove_customer_tag`, `app.add_lead_tag` and `app.remove_lead_tag` (SPEC-353, gap G15)
   - Filtering and segmenting customers and leads

   Tenant additions:

   Allowed through the catalog screen once tenants can edit catalogs. Until then the five system tags are the vocabulary.

   ```

   b) immediately after the lines
   ```text
   - administration
   - management
   ```
   insert
   ```text
   - visa
   - hotels
   - tourism
   - umrah_hajj
   - human_resources
   - marketing

   The last six were added by SPEC-353 (migration `20261207100000`, gap G8) so an agency can create the departments it actually runs.
   ```

   c) immediately after the lines
   ```text
   - Hotel booking item detail

   ```
   insert
   ```text
   ## umrah_sub_status

   Ownership: System Catalog

   Values:

   - documents_pending
   - visa_submitted
   - visa_issued
   - travelled

   Usage:

   - Umrah booking item detail (SPEC-353, gap G9)

   ## hajj_sub_status

   Ownership: System Catalog

   Values:

   - registered
   - permit_issued
   - visa_issued
   - travelled

   Usage:

   - Hajj booking item detail (SPEC-353, gap G9)

   ## tour_sub_status

   Ownership: System Catalog

   Values:

   - reserved
   - confirmed
   - in_progress
   - completed

   Usage:

   - Tour package booking item detail (SPEC-353, gap G9)

   ## insurance_sub_status

   Ownership: System Catalog

   Values:

   - requested
   - issued
   - claim_open
   - claim_closed

   Usage:

   - Insurance booking item detail (SPEC-353, gap G9)

   ## transport_sub_status

   Ownership: System Catalog

   Values:

   - requested
   - confirmed
   - dispatched
   - completed

   Usage:

   - Transport booking item detail (SPEC-353, gap G9)

   `custom_service` has no sub-status vocabulary: `app.sub_status_family` returns null for it and a sub-status is refused.

   ```

   The resulting file's Git blob is 39cabeba114eb59c38dd9528a3a186438d0510ae.

26. Check whether `_ORVION_CANONICAL/26_state_machines.md` contains `- Umrah: documents_pending, visa_submitted, visa_issued, travelled`; if so record Already Applied when its Git blob is b482dacef85205e92560b24e66fd5b4fdfd15e6e, and otherwise stop and report. Otherwise make exactly these 2 edits (the sub-status families in the booking item state machine), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - Hotel: reserved, confirmed, checked_in, checked_out
   ```
   insert
   ```text
   - Umrah: documents_pending, visa_submitted, visa_issued, travelled
   - Hajj: registered, permit_issued, visa_issued, travelled
   - Tour package: reserved, confirmed, in_progress, completed
   - Insurance: requested, issued, claim_open, claim_closed
   - Transport: requested, confirmed, dispatched, completed

   Custom service has no sub-status; `app.sub_status_family` (SPEC-353) is the one map from service type to sub-status catalog, read by `app.create_booking_item`, `app.advance_booking_item` and `app.enforce_sub_status_code`.
   ```

   b) immediately after the lines
   ```text
   - marketing_campaign_archived

   ---

   ```
   insert
   ```text
   # Record Tag State Machine

   Implemented by SPEC-353 (`20261207100000`). A tag on a customer (`customer_tags`) or a lead (`lead_tags`) is placed active and leaves only by removal:

   | From | To | Rule |
   | --- | --- | --- |
   | (none) | active | `app.add_customer_tag` / `app.add_lead_tag`; one active row per record and tag |
   | active | removed | `app.remove_customer_tag` / `app.remove_lead_tag`; the trigger stamps `removed_at` and `removed_by` |

   `removed` is terminal: a removed row is never reactivated or rewritten (`23514` 'a tag is only removed; place a new one instead'), and no role holds DELETE. Placing the tag again inserts a new row, so the history stays. `app.guard_record_tag_change` enforces it on the table door for every session caller; session-less platform writes are its one exemption (canon 35 principle 6).

   ---

   ```

   The resulting file's Git blob is b482dacef85205e92560b24e66fd5b4fdfd15e6e.

27. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `## branch_changed`; if so record Already Applied when its Git blob is 4980cdfc42b8f28cd73631923ed82e6f638c20fc, and otherwise stop and report. Otherwise make exactly this one edit (the branch_changed event), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   ## branch_created

   Severity: info

   ```
   insert
   ```text
   ## branch_changed

   Severity: info

   Recorded on every branch edit that changes the name, type, phone, address or active state, with the previous and current values in the payload (SPEC-353, `app.emit_branch_change`), as `department_changed` already is for departments. An edit that changes none of them records nothing.

   ```

   The resulting file's Git blob is 4980cdfc42b8f28cd73631923ed82e6f638c20fc.

28. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `# Administrative Authority`; if so record Already Applied when its Git blob is f6f99196e36c125d258dfa6aa93002f60b2a7393, and otherwise stop and report. Otherwise make exactly these 2 edits (the administrative authority section: covered keys, owner protection and the last owner), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   `changes/SPEC-138-rbac-write-authority.md`.

   ---

   ```
   insert
   ```text
   # Administrative Authority

   Implemented by SPEC-353 (`20261207100000`, gap G14). Holding `MANAGE_USERS` or `MANAGE_PERMISSIONS` lets a
   user act only within their own authority. The checks live in the table triggers
   (`app.guard_role_assignment_change`, `app.guard_permission_grant_authority`, `app.guard_membership_authority`),
   so the RPCs and a direct table write are refused alike.

   - **No escalation.** A role is granted, reactivated or ended only by a caller who holds every key the role
     carries (`app.holds_all_role_keys`); a per-user grant or deny only by a caller who covers its key
     (`app.caller_covers_key`). `VIEW_ALL_BRANCHES` covers `VIEW_BRANCH_DATA`, `VIEW_DEPARTMENT_QUEUE` and
     `VIEW_DEPARTMENT_RECORDS`. An active key that no active role carries is covered by `MANAGE_PERMISSIONS`.
   - **Owner and system administrator are owner acts.** Only a live owner grants, ends or overrides the
     `owner` and `system_administrator` roles, or edits or deactivates an owner. An administrator never denies
     itself or lifts a deny on itself, and only an owner sets an override on an owner.
   - **A tenant keeps at least one active owner.** `app.assert_owner_remains`, serialized per tenant by an
     advisory lock, refuses the act that would leave none (`23514` 'a tenant keeps at least one active owner').
   - **Scope is bounded.** A tenant grant never carries platform scope; a department-scoped grant names its
     branch and the department must sit in that branch (composite FK).

   | Door | Key |
   | --- | --- |
   | `app.update_tenant_user`, `app.set_user_active`, `app.end_user_branch`, `app.assign_user_role` | MANAGE_USERS |
   | `app.update_branch`, `app.set_branch_active` | MANAGE_BRANCHES |
   | `app.update_department`, `app.set_department_active` | MANAGE_DEPARTMENTS |
   | `app.grant_user_permission`, `app.revoke_user_permission` | MANAGE_PERMISSIONS |
   | `app.add_customer_tag`, `app.remove_customer_tag` | CREATE_CUSTOMER |
   | `app.add_lead_tag`, `app.remove_lead_tag` | the lead's handler, or ASSIGN_LEAD |

   Every door is SECURITY INVOKER: RLS and the triggers decide; the RPC adds the tenant and name checks.

   ---

   ```

   b) replace the lines
   ```text
   `MANAGE_ROLES` and `MANAGE_PERMISSIONS` have no enforcement point by design: `roles`, `permissions`
   and `role_permissions` grant `authenticated` SELECT only, so no tenant user has a writable surface to
   guard.
   ```
   with
   ```text
   `MANAGE_ROLES` has no enforcement point by design: `roles`, `permissions` and `role_permissions` grant
   `authenticated` SELECT only, so no tenant user has a writable surface to guard. `MANAGE_PERMISSIONS`
   guards only per-user grants (`user_permission_grants`; Administrative Authority above).
   ```

   The resulting file's Git blob is f6f99196e36c125d258dfa6aa93002f60b2a7393.

29. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-353 pre-deploy verification.`; if so record Already Applied when its Git blob is d7fdeda564f1dc012bf4d744d541efd691f86d2d, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 283, Platinum Primary verified separately at 282), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 282 migrations** (latest `20261206100000`), ledger `80c242f03128b4fcde8ed54b4180658f`. full-function-surface hash `945f710201e55b0a485a2eff54e43084` (366 functions), structural-surface hash `4db53b5e228511fc8c527680a8823140` (3,228 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-06. **80 client RPCs**. Suite **203 files / 4088 assertions**.
   ```
   with
   ```text
   Live state: SPEC-353 pre-deploy verification. **Repository and local stack at 283 migrations** (latest `20261207100000`), ledger `2b6b7bd7e401efbbb8a63317d393520d`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 282 migrations** (latest `20261206100000`, ledger `80c242f03128b4fcde8ed54b4180658f`), with the SPEC-353 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **93 client RPCs**. Suite **206 files / 4191 assertions**.
   ```

   The resulting file's Git blob is d7fdeda564f1dc012bf4d744d541efd691f86d2d.

30. **Establish readiness and the exact Primary preflight.**
    - Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 81 public tables, API generation and Git blob comparison with the baseline contract.
    - Verify 283 migrations, latest `20261207100000`, fingerprint `2b6b7bd7e401efbbb8a63317d393520d`, 206 files and 4191 assertions. Compare the catalog against the isolated evidence.
    - Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 282 migrations, latest `20261206100000`, fingerprint `80c242f03128b4fcde8ed54b4180658f`, the target absent and certified Primary parity. Require zero department-scope rows of `user_role_assignments` outside their branch or without a branch; a non-zero count stops the Gate.
    - Preserve the scoped baseline row counts for `user_role_assignments`, `user_permission_grants`, `users`, `branches` and `departments`, fresh lock evidence and the native exact-DDL and recovery prerequisites.
    - Verify the migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route.
    - While these measurements agree, the manifest keeps the pre-deploy Live state of Step 29.
    - Require the unchanged consistency guard to report only the missing exact Primary row under RECOVER-1.
    - In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal.
    - The real implementation commit and DONE belong after the Primary readback, parity and record updates.

31. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.**
    - Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`.
    - Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write.
    - Apply `20261207100000`.
    - Afterward verify:
      - the expected ledger row;
      - the role-assignment guard trigger `BEFORE INSERT OR UPDATE`;
      - the extended permission-grant and membership guards;
      - `user_role_assignments_department_in_branch_fkey`;
      - `customer_tags` and `lead_tags` with RLS enabled and their grants;
      - the 21 named `app` functions and the 13 public wrappers (34 signatures) with their grants, and the replaced guard and event functions;
      - 77 catalog types and 658 values;
      - the catalog fingerprints and the scoped row counts.
    - If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven.
    - On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry.
    - A reversal requires a separately authorized corrective migration.

32. **Record verified closure and resolve RECOVER-1.**
    - From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method.
    - Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, carrying the matched hashes and their counts.
    - Retain the suite count and regenerate discovery.
    - No other payload file changes after Step 29.
    - Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

33. **Verify and release through the native lifecycle.**
    - Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence.
    - Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`.
    - Make no Founder Secondary write, `supabase config push`, deployment or key change.
    - Set `Last Completed: **SPEC-353: Admin writes stay within authority and tags arrive.**`, clear the active pointer, regenerate discovery and bind the exact candidate.
    - Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The G14/G15/G8/G9 migration exists exactly. `check: blob supabase/migrations/20261207100000_admin_authority_tags_catalogs.sql a760dae08c52b684bcf40427467b8945479bbab1`
- [x] The admin authority test exists exactly. `check: blob supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql 36fbbde86969daa3d86fa97d25282a5988f6d6aa`
- [x] The admin RPC test exists exactly. `check: blob supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql 355202ce0463cbda2cf6a780e99021ed459db2d2`
- [x] The tags and catalogs test exists exactly. `check: blob supabase/tests/206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql 9293de15b8f46170f8cdeb67dbb83c987356a7af`
- [x] The grant model inventory credits the tag tables. `check: blob supabase/tests/10_grant_model_test.sql 4452b2e09140deed7cada5d44e947e1bba52113c`
- [x] The catalog code test counts the new catalogs. `check: blob supabase/tests/12_catalog_code_enforcement_test.sql 8a11ee75c1ae2edc3546af753ea98cffd56e49f2`
- [x] The API surface test counts the new endpoints. `check: blob supabase/tests/53_api_surface_test.sql a86bd0c94b782e474a7a4a5b75c12a8673ea744f`
- [x] The tenant administration test pins the named last-owner refusal. `check: blob supabase/tests/76_tenant_administration_test.sql f14ca0510ca8d6e64a29bc76047db21b3dec25a9`
- [x] The capability grant test asserts both tenant layers. `check: blob supabase/tests/92_capability_grant_model_test.sql 4d7275e445248b3a6fe435a6138fac64ea37c1e0`
- [x] The definer surface test counts 81 RLS tables. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql ac80648063f6c2d635eca6f646a93c504f7aa458`
- [x] The membership authority test seats a co-owner. `check: blob supabase/tests/118_membership_authority_and_audit_test.sql 4e43f09c973b50229355259a7e5e27f64e5b5fc7`
- [x] The role grant test pins the widened guard. `check: blob supabase/tests/162_a_role_grant_changes_only_by_revoke_and_assign_test.sql 5880bc7ad56935df0a6649377d49ad4bf4f4b955`
- [x] The role matrix test refuses a deactivated permission. `check: blob supabase/tests/179_the_role_matrix_is_written_by_no_member_and_an_inactive_role_or_permission_grants_nothing_test.sql b7cc9ac80e8396deb8215b7cee4dba040bac7347`
- [x] The ceiling inventory names the tag tables. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql 01c94337c86ec94f96b81aef84603f49c378255a`
- [x] The function refusal test uses a service without a family. `check: blob supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql 06cdc110f0434168555089c6b9307fd23f8a5d84`
- [x] The trigger refusal test uses a service without a family. `check: blob supabase/tests/198_each_trigger_refusal_is_reached_test.sql 965e20dfe8913bb9a22a07ef7e06820682bc470b`
- [x] The HTTP end-to-end check covers the new doors. `check: blob scripts/verify_api_end_to_end.ps1 91124b4069eb25560d4480ffe55cfdb4a3a75a91`
- [x] The database smoke counts 81 tables and 77/658 catalogs. `check: blob scripts/verify_database.sql 6c41fe9f74044d5100b4bdfafcd5f5c47ee84212`
- [x] The database types are regenerated. `check: blob apps/web/src/lib/database.types.ts ba2775847b337f79c11583b9607cf52593501955`
- [x] The generated API contract is regenerated. `check: blob reports/master/MASTER_API_CONTRACT.md 67bcc65124cedde4288b3d5b3b5c22c6b432cfb8`
- [x] The plan records the dated header. `check: blob reports/master/MASTER_EXECUTION_PLAN.md c547a974a8da269bebce5c4a74cc872f8fccf683`
- [x] The gap register records ADMIN-4, TAG-1, CAT-10 and CAT-11. `check: blob reports/master/MASTER_GAP_REGISTER.md 99d2cb5fbeb9f381cf424407d3534a82ca286116`
- [x] The disposition records the tag tables and the changed rows. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 269918bbffd64377718a9dbf6b044a193ef4174d`
- [x] The booking statuses canon names the sub-statuses. `check: blob _ORVION_CANONICAL/13_booking_statuses_and_rules.md 1c15b74de436a424846873f88a1a797095cc2909`
- [x] The catalog registry canon names the new catalogs. `check: blob _ORVION_CANONICAL/25_catalog_registry.md 39cabeba114eb59c38dd9528a3a186438d0510ae`
- [x] The state machines canon names the sub-status families. `check: blob _ORVION_CANONICAL/26_state_machines.md b482dacef85205e92560b24e66fd5b4fdfd15e6e`
- [x] The event catalog canon names branch_changed. `check: blob _ORVION_CANONICAL/27_event_catalog.md 4980cdfc42b8f28cd73631923ed82e6f638c20fc`
- [x] The permissions matrix canon names the administrative authority. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md f6f99196e36c125d258dfa6aa93002f60b2a7393`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The root package manifest is unchanged. `check: same package.json @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The root lockfile is unchanged. `check: same package-lock.json @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **206 files / 4191 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; ADMIN-4, TAG-1, CAT-10 and CAT-11 are closed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest 76 of 76, Knip, build, 122 end-to-end runs with zero axe violations against the local stack, and 54 HTTP checks) pass in the native Finish; nothing is deployed beyond the one approved migration.

## Execution Log

None.


### 2026-12-07 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6 and every source anchor matched there; Draft allocated as 49dda7c and approved as c44f6b5 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261207100000_admin_authority_tags_catalogs.sql` edited exactly as the step states; blob a760dae08c52b684bcf40427467b8945479bbab1 (1417 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql` edited exactly as the step states; blob 36fbbde86969daa3d86fa97d25282a5988f6d6aa (219 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql` edited exactly as the step states; blob 355202ce0463cbda2cf6a780e99021ed459db2d2 (204 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql` edited exactly as the step states; blob 9293de15b8f46170f8cdeb67dbb83c987356a7af (233 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/tests/10_grant_model_test.sql` edited exactly as the step states; blob 4452b2e09140deed7cada5d44e947e1bba52113c (10 insertions, 2 deletions).
- Step 7 Applied: `supabase/tests/12_catalog_code_enforcement_test.sql` edited exactly as the step states; blob 8a11ee75c1ae2edc3546af753ea98cffd56e49f2 (7 insertions, 5 deletions).
- Step 8 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob a86bd0c94b782e474a7a4a5b75c12a8673ea744f (20 insertions, 2 deletions).
- Step 9 Applied: `supabase/tests/76_tenant_administration_test.sql` edited exactly as the step states; blob f14ca0510ca8d6e64a29bc76047db21b3dec25a9 (6 insertions, 6 deletions).
- Step 10 Applied: `supabase/tests/92_capability_grant_model_test.sql` edited exactly as the step states; blob 4d7275e445248b3a6fe435a6138fac64ea37c1e0 (17 insertions, 8 deletions).
- Step 11 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob ac80648063f6c2d635eca6f646a93c504f7aa458 (2 insertions, 2 deletions).
- Step 12 Applied: `supabase/tests/118_membership_authority_and_audit_test.sql` edited exactly as the step states; blob 4e43f09c973b50229355259a7e5e27f64e5b5fc7 (12 insertions, 1 deletions).
- Step 13 Applied: `supabase/tests/162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` edited exactly as the step states; blob 5880bc7ad56935df0a6649377d49ad4bf4f4b955 (14 insertions, 14 deletions).
- Step 14 Applied: `supabase/tests/179_the_role_matrix_is_written_by_no_member_and_an_inactive_role_or_permission_grants_nothing_test.sql` edited exactly as the step states; blob b7cc9ac80e8396deb8215b7cee4dba040bac7347 (12 insertions, 2 deletions).
- Step 15 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob 01c94337c86ec94f96b81aef84603f49c378255a (4 insertions, 4 deletions).
- Step 16 Applied: `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql` edited exactly as the step states; blob 06cdc110f0434168555089c6b9307fd23f8a5d84 (5 insertions, 2 deletions).
- Step 17 Applied: `supabase/tests/198_each_trigger_refusal_is_reached_test.sql` edited exactly as the step states; blob 965e20dfe8913bb9a22a07ef7e06820682bc470b (1 insertions, 1 deletions).
- Step 18 Applied: `scripts/verify_api_end_to_end.ps1` edited exactly as the step states; blob 91124b4069eb25560d4480ffe55cfdb4a3a75a91 (74 insertions, 0 deletions).
- Step 19 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 6c41fe9f74044d5100b4bdfafcd5f5c47ee84212 (16 insertions, 7 deletions).
- Step 20 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob ba2775847b337f79c11583b9607cf52593501955 (121 insertions, 0 deletions).
- Step 21 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 67bcc65124cedde4288b3d5b3b5c22c6b432cfb8 (16 insertions, 1 deletions).
- Step 22 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob c547a974a8da269bebce5c4a74cc872f8fccf683 (3 insertions, 1 deletions).
- Step 23 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 99d2cb5fbeb9f381cf424407d3534a82ca286116 (8 insertions, 2 deletions).
- Step 24 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 269918bbffd64377718a9dbf6b044a193ef4174d (12 insertions, 8 deletions).
- Step 25 Applied: `_ORVION_CANONICAL/13_booking_statuses_and_rules.md` edited exactly as the step states; blob 1c15b74de436a424846873f88a1a797095cc2909 (12 insertions, 0 deletions).
- Step 26 Applied: `_ORVION_CANONICAL/25_catalog_registry.md` edited exactly as the step states; blob 39cabeba114eb59c38dd9528a3a186438d0510ae (106 insertions, 0 deletions).
- Step 27 Applied: `_ORVION_CANONICAL/26_state_machines.md` edited exactly as the step states; blob b482dacef85205e92560b24e66fd5b4fdfd15e6e (20 insertions, 0 deletions).
- Step 28 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob 4980cdfc42b8f28cd73631923ed82e6f638c20fc (6 insertions, 0 deletions).
- Step 29 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob f6f99196e36c125d258dfa6aa93002f60b2a7393 (35 insertions, 3 deletions).
- Step 30 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 29, pre-deploy Live state, blob d7fdeda564f1dc012bf4d744d541efd691f86d2d); Draft Step 32 then replaced that Live state with the verified 283 state, committed blob c8e7a2a283110dbc713ad2ed2f767a0e9e868482 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 30 Applied: native DATABASE readiness passed (pgTAP 206 files / 4191 twice, Result PASS; smoke ALL CHECKS PASSED at 81 public tables; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec353/runtime/original-step30-readiness.log); local ledger 283 / 20261207100000 / 2b6b7bd7e401efbbb8a63317d393520d MATCH; generated API contract blob 67bcc65124cedde4288b3d5b3b5c22c6b432cfb8 equals the tracked file and the Draft output (original-step30-local.log); Primary read-only preflight 282 / 20261206100000 / 80c242f03128b4fcde8ed54b4180658f, target absent, department-scope rows outside or without a branch 0, scoped baseline rows 0, no scoped exclusive locks, no other client sessions, certified parity combined 4db53b5e228511fc8c527680a8823140 (3228) equal to the SPEC-352 post-deploy (primary-preflight-read.log, primary-preflight-step30.log); consistency guard reported only RECOVER-1 (original-implement-consistency.log).
- Draft Step 31 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256 06E417BB2FDBB7D2009BABC72D92CCA4B7ADF067F7507CC61520A0D79C3B8236, 20261207100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 7cfeddc973e788ce58139dd21f0a356d, gate2-transcription-md5.log; connector version 20261207204439 renamed by the guarded block original-primary-rename.sql, row count 1); post-deploy ledger 283 / 20261207100000 / 2b6b7bd7e401efbbb8a63317d393520d, the target facts equal local-target-facts-283.json in every field, and all ten ACL parity surfaces plus combined ee9526415d298753eee8daf317c45903 (3317) equal the local 283 state (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 32 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 283-entry ledger read from Primary at 2026-12-07 20:48:26 UTC (fingerprint 2b6b7bd7e401efbbb8a63317d393520d), function surface b54cb05d811c7fce033c16165fd6ad49 (399) and structural surface ee9526415d298753eee8daf317c45903 (3317), blob 266f1b7d6d65874acfec7e98a986494c87ac637f (11 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step32.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-07 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-353 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner instruction of 2026-12-03 to fix at its root any backend error or gap found during the front-end and never build on it while flawed (owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt, SHA-256 425d82f861908bb9c37a89443c5f406e1bf0d4c89342e9b9b12eb220848a37db), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the owner words of 2026-12-07 to continue the current tasks (SHA-256 6832ADFF04EBF6213C10018D7F71F405A36066F7012CF979E995D02DE1D982A3), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 06E417BB2FDBB7D2009BABC72D92CCA4B7ADF067F7507CC61520A0D79C3B8236, Git blob b838f3d8e59328c4de7b9815a53c0a9af686ac0c, CRM baseline 528a5b6 (SPEC-352 Complete, bound and released). Fixes ADMIN-4, TAG-1, CAT-10 and CAT-11, found by the FE-4 admin and record screens, in one migration 20261207100000 with pgTAP 204-206: admin writes bounded by the caller's authority (covered keys, owner protection, a named last-owner refusal, the department-in-branch key) with nine admin RPCs, customer and lead tags with four tag RPCs, six department types and five sub-status families. Native isolated Approve 9d270a2 (25 source anchors match), implement replayed the literal steps (files: 29, mismatches: 0), criterion checks 42 of 42 passed on the rehearsal tree, local pgTAP 206 files 4191 tests, HTTP 54 of 54 and Playwright 122 of 122 passed on the prototype, and the isolated implement commit was refused only by RECOVER-1 for the one undeployed migration (sandbox-implement-consistency.log SHA-256 762A7EE807A019EC27C4EE658123E12EBF6985FBB160C77514DD66481296C4D7; prototype final-tree log SHA-256 45ECC49D9EDD422DA44999FC4F154B1F8668E41CF1181F04EBE97F02B7BCADFA). This record is Gate 1 only; Gate 2 is decided in GATE2-SPEC-353-DELEGATED.md under the standing Gate 2 words after the Step 30 readiness and a live Primary preflight. Immediately before allocation the hash, the Draft blob b838f3d8e59328c4de7b9815a53c0a9af686ac0c, all 25 source anchors, the baseline HEAD 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6 against refreshed origin/main 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 49dda7c. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 06E417BB2FDBB7D2009BABC72D92CCA4B7ADF067F7507CC61520A0D79C3B8236, allocated blob b838f3d8e59328c4de7b9815a53c0a9af686ac0c, the 29 literal outputs (the migration, its three pgTAP tests, the twelve updated tests and checks, the regenerated database types and API contract, the four master registers, the five canon files and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 13 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 422d41bb39de4b8f9111c5c7f8e9be62956d2e1ca1d0c623dc9f51db535d07de, finishHead a64acbed8e1a2784396a74240667c0e7ceecbe87, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 422d41bb39de4b8f9111c5c7f8e9be62956d2e1ca1d0c623dc9f51db535d07de and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 528a5b686d96ba65a7cc65050c24ac5ddbdc3fa6 (SPEC-352 Complete and released; CRM main at 528a5b6).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-12-03 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt`, SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB: errors or gaps found while working on the front-end are fixed, never ignored, left or built upon while flawed.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-gate2-standing-when-agent-and-constitution-yes.txt`, SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE: every Gate 2 is approved once the agent's and the constitution's recommendations both say yes and pass.
- 2026-11-30 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-continue-all-fe-roadmap-test-asap.txt`, SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546: continue through the whole frontend roadmap; the owner will test the CRM as soon as it is ready.
- 2026-11-30 ~18:58 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-30-fe-spec-first-reuse-open-source-world-class.txt`, SHA-256 CAFF261BCADE91EA4187E8AABD663F8AA0AF2EA426B114E4A139A98FD51BB564: define every frontend step, learn first and reuse free open source for a world-class CRM interface that integrates with the existing tables and back end without data loss, conflicts, redundancy or inconsistency.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe3-then-roadmap-codex-local-start.txt`, SHA-256 D60D1341B9637676061004B9B8E2F9F045A9E1E58541165A708364517DFD7271: continue the roadmap without weakening any safeguard or gate, and without Codex reviews.
- 2026-11-29 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-11-29-fe1-approved-frontend-ownership.txt`, SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F: the frontend is delegated to a complete local prototype.
- 2026-11-28 ~19:23 Cairo, `data/records/WS-054/owner-words/owner-2026-11-28-constitution-approves-and-answered-twice.txt`, SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2: do whatever the constitution approves.
- 2026-11-21, `data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0: the constitution decides in the owner's absence.
- 2026-11-23, `data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73: AFK Mode is a tool that decides by the project's rules and widens nothing.

The G14 decisions are Workbench `data/records/batch6/fe4/g14/DECISION-SPEC-353.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/g14/` and `data/records/batch6/fe4/spec353/runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/10_grant_model_test.sql` | `942107d11b89dfa2a6c515f39995f26219e9f624` |
| `supabase/tests/12_catalog_code_enforcement_test.sql` | `4a045646e1fb51684ecdce22f9bd012496346a89` |
| `supabase/tests/53_api_surface_test.sql` | `1140fc51edb176d1486c6cda8fa292480cb8a436` |
| `supabase/tests/76_tenant_administration_test.sql` | `a600dd0cf9a2f17870a3d4973418b3538c38251b` |
| `supabase/tests/92_capability_grant_model_test.sql` | `ece170cfd15da7c102001687313d681cbef2917f` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `87a3675861c4a5cb6cdac3fc4d41da520bc2af39` |
| `supabase/tests/118_membership_authority_and_audit_test.sql` | `3a45399676d3fa00c4f8741760134ca35dd08b6c` |
| `supabase/tests/162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` | `eac192dd08669d6c79ef2fed2190a7b4962e3984` |
| `supabase/tests/179_the_role_matrix_is_written_by_no_member_and_an_inactive_role_or_permission_grants_nothing_test.sql` | `37c661d051d0184c8a25cacddd843a7b0e7db219` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `4b7acb723de2ecea6b5ea08190af4b5161566ad3` |
| `supabase/tests/196_each_function_refusal_is_reached_by_a_call_test.sql` | `ed6542eebeee21869968c6a113ad22430f504450` |
| `supabase/tests/198_each_trigger_refusal_is_reached_test.sql` | `4865e7f8d5d7859d333965f83af04e07f2c5fa3f` |
| `scripts/verify_api_end_to_end.ps1` | `27cb53aca4ef7cd34ca2d128ed1617d351dc748e` |
| `scripts/verify_database.sql` | `7c9e8b737a8d9a5e97715375fcbfd874aac2761d` |
| `apps/web/src/lib/database.types.ts` | `ed04817612d49e65b0160d7ff8e934c684f6404c` |
| `reports/master/MASTER_API_CONTRACT.md` | `4226167877ca8447bcddd4c80f94aa657d733c18` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `2361232bbd63b210dd8cf4b4417d90e5796b4d53` |
| `reports/master/MASTER_GAP_REGISTER.md` | `fdb43bbd45a8cf53445cb77c2c74f6375f44f55f` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `587c0a2ac5eaa0b2b07a98ab10bc39cb7738031f` |
| `_ORVION_CANONICAL/13_booking_statuses_and_rules.md` | `4d9c52e5f1dfa8d69ee3e1926590a7d4f7872d9f` |
| `_ORVION_CANONICAL/25_catalog_registry.md` | `2c1ed3c858d0016138f60427d41a8f3910987791` |
| `_ORVION_CANONICAL/26_state_machines.md` | `fd8d5e1229f151cbfaa6303677d0aae6f9f0aae0` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `674b32d83e880da1ddbb9dfe7a0e04f2e22eae7c` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `1fba0d518eefff9420d7ee8119d26d722f93a98a` |
| `_ORVION_CANONICAL/manifest.md` | `af89c19b8156d3bda779ed7f5f45cd92e1ab82eb` |
