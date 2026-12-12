# Change Request — SPEC-356

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Make account control follow the organisation chart and keep customers inside their branch, as the owner instructed on 2026-12-08, in one forward migration, delegated under the owner's frontend delegation and the owner's instruction of 2026-12-03 to fix every backend gap found during the front-end, and applied to Platinum Primary only under the recorded Gate 2. G19 (USR-6): any `MANAGE_USERS` holder could change any member of the tenant, bounded only by holding all of the role's keys, and branch and department managers held no `MANAGE_USERS`, so the owner's chart (owner over ceo over branch manager over department manager over staff) could not be expressed for roles, placement, suspension, password reset or TOTP reset. G26 (BRANCH-3): `public.customers` and its child tables were tenant-wide, so an employee of one branch read another branch's customers. `20261209100000_account_control_and_branch_customers.sql` ranks roles (`app.role_rank`, `app.user_rank`, `app.caller_rank`), computes the caller's manager units and reach (`app.caller_units`, `app.position_in_caller_units`, `app.can_reach_user`), and bounds the four existing BEFORE guards on `users`, `user_branch_assignments`, `user_role_assignments` and `user_permission_grants` by reach down the chart. It adds `public.request_user_security_action(p_user_id, p_action)` as the one door for suspend, unsuspend, password reset and TOTP reset, with a 20-per-10-minutes per-actor limit (SQLSTATE PT429) recorded in `app.user_security_requests`, and gives customers an owning branch (`customers.branch_id`, tenant-qualified, backfilled from `first_registered_branch_id`) with branch row policies on customers and their child tables, a branch-change guard and the audited `public.reassign_customer_branch`. The `user-security` Edge Function is the only holder of the Auth admin key and acts only after the door admits the caller; `supabase/templates/recovery.html` and its `config.toml` block carry the token hash to the app's confirm route. pgTAP 209 and 210 are the regression tests; twelve tests follow the new chart and branch ownership; pgTAP 53 pins 101 public functions; the DATABASE smoke pins 660 catalog values; the HTTP check gains section 19c. The generated database types and API contract, the master registers, canon 05 and 28 and the pre-deploy manifest are updated. No existing refusal, tenant isolation or column privilege is weakened. No hosting, key, secret, `supabase config push` or production integration is touched; the one Edge Function deploy uses the key the hosted runtime already injects.

## Business Reason

The owner requires that control flows downward through the hierarchy and that branches are completely independent, with only the company manager seeing both (2026-12-08). On the local stack at 284 migrations, pgTAP 209 failed 41 of its 44 assertions and pgTAP 210 failed on the tenant-wide customer reads (Workbench `data/records/batch6/fe4/spec356/pgtap209-red.log`, `pgtap210-red.log`): a branch manager could not suspend a staff member of their branch, any `MANAGE_USERS` holder could change a member of another branch, and an Alexandria employee read Cairo's customers. Rejected: a separate permission table for reach (a parallel model beside roles and placements), guarding in `apps/web` (a direct REST call bypasses the screen), and calling the Auth admin API from the browser or a server action holding the secret key (the owner: no design that exposes a key). The fix extends the four existing guards, RLS, `app.authorize` and the public-wrapper pattern, keeps one door for the Auth admin actions, and adds one table only for the rate limit (DEC-30, DEC-33 rules 3, 6 and 12).

## Risks

The migration adds one column to `public.customers`, backfilled with its triggers disabled inside the migration, one index, one table (`app.user_security_requests`, RLS on, no client grant) and functions, triggers and policies; it rewrites no other row. Primary holds zero rows in `customers`, `users`, `user_role_assignments` and `user_branch_assignments` (read 2026-12-12 01:44 UTC), so the backfill and the new column take no measurable lock. A target's rank counts every role not yet ended, scheduled ones too (fail closed); one active owner always remains. Contract changes, deliberate and pinned by tests:
- pgTAP 53 pins 101 public functions (two new endpoints);
- the client RPC count is 97;
- the DATABASE smoke pins 660 catalog values (`totp_reset` 940, `customer_branch_reassigned` 941);
- customers and their child rows are branch-scoped; canon 05 and 28 are amended under the owner's live instruction (DEC-02).

Deferred, owner Claude, each with its trigger and containment in Workbench `data/records/batch6/fe4/spec356/DECISION-SPEC-356.md`: the duplicate-phone existence reveal (G24 review; only existence leaks), users read scope across branches and `app.effective_permissions` (S9; writes are already bound by reach), `approval_requests` without a branch (G23/G24; tenant isolation unchanged), passengers with no customer (G24), a member with no placement and no role (S9; rank 1 only), and the hosted recovery email template and the hosted `ORVION_SITE_URL` value (owner review or a hosting CR; no hosted frontend exists, and the hosted default recovery email still carries a working link).

The rollback path is a separately authorized corrective migration and an Edge Function delete. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none. Amends canon 05 §Customer Cross-Branch Awareness and canon 28 §Read Scope Enforcement under the owner's live instruction of 2026-12-08. Depends on:
- SPEC-355 (Complete and released at 3312fcf5077fd5e68d25e136c302798f26fc31a7);
- SPEC-354 (the 99 pinned public functions and 95 client RPCs this change extends);
- the existing `app.authorize`, `app.current_tenant_id`, the four user guards and the customer RLS.

Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-356-account-control-follows-the-org-chart.md`
- `supabase/migrations/20261209100000_account_control_and_branch_customers.sql`
- `supabase/tests/209_account_control_follows_the_org_chart_test.sql`
- `supabase/tests/210_customers_stay_inside_their_branch_test.sql`
- `supabase/functions/user-security/index.ts`
- `supabase/templates/recovery.html`
- `supabase/config.toml`
- `supabase/tests/125_conversation_creation_parity_test.sql`
- `supabase/tests/149_a_service_request_begins_requested_under_its_creator_test.sql`
- `supabase/tests/154_a_complaint_begins_new_under_its_creator_test.sql`
- `supabase/tests/38_class_a_events_test.sql`
- `supabase/tests/163_the_consent_record_audit_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `supabase/tests/189_a_contact_method_change_is_refused_at_the_update_door_test.sql`
- `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql`
- `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql`
- `supabase/tests/21_read_scope_model_test.sql`
- `supabase/tests/27_event_visibility_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `scripts/verify_database.sql`
- `scripts/verify_api_end_to_end.ps1`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `_ORVION_CANONICAL/05_customer_identity.md`
- `_ORVION_CANONICAL/manifest.md`
- `reports/evidence/primary-ledger-evidence.json`
- `ai-map.json`
- `repository-index.md`

## Out of Scope — Files Forbidden to Modify

- `GOVERNANCE.md`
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

Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-354-team-sales-and-dashboard-in-one-call.md`: the pinned public surface this change extends.
- `reports/master/MASTER_GAP_REGISTER.md`: USR-6 and BRANCH-3.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `users`, `user_role_assignments`, `user_branch_assignments`, `user_permission_grants` and `customers` rows.
- `_ORVION_CANONICAL/05_customer_identity.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`.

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

Pass 1 Design: Twenty-eight literal steps, each file bound by its exact Git blob:
- the migration, its pgTAP files 209 and 210, the `user-security` Edge Function, the recovery email template and its `config.toml` block;
- the twelve existing pgTAP files that follow the new chart and branch ownership, among them the API surface test;
- the DATABASE smoke and the HTTP end-to-end check that follow the deliberate contract change;
- the regenerated database types and API contract;
- the plan, gap register and disposition records, each with its older header kept and naming SPEC-356;
- canon 05 and 28.

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec356/DECISION-SPEC-356.md`. The design was built and proven in the isolated sandbox clone `proto356` at 3312fcf5077fd5e68d25e136c302798f26fc31a7.

Pass 2 Adversarial Review: The rejected alternatives:
- A separate reach or delegation table: a parallel authority model beside roles and placements that every guard would have to consult twice.
- New guards beside the four existing ones: two checks on one write path that can disagree; extending the existing guards gives every RPC, policy and the new door one check.
- Guarding in `apps/web`: a direct REST call bypasses the screen; the screen only hides buttons the database would refuse.
- The Auth admin API from the browser or a server action: the secret key would leave the Edge runtime (the owner: no design that exposes a key).
- Customers tenant-wide with a branch filter in the screen: an employee of one branch would still read another's customers over REST.
- Deriving the customer's branch on every read from its bookings: no branch for a customer without bookings, and a costly policy.

Other design choices:
- The owner reaches everyone; nobody changes their own roles, placement or suspension except a live owner for roles and placement; one active owner always remains.
- Suspend is `ban_duration` 876000h and unsuspend `ban_duration` "none", proven end to end (`e2e-user-security/run1.log`).
- Only a company-wide reader moves a customer between branches, through the audited RPC.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-12.

At the baseline, on the local stack at 284 migrations (Workbench `data/records/batch6/fe4/spec356/`):
- pgTAP 209 failed 41 of 44 assertions and pgTAP 210 failed on the tenant-wide customer reads (`pgtap209-red.log`, `pgtap210-red.log`).

On a fresh reset of `proto356` at 3312fcf5077fd5e68d25e136c302798f26fc31a7 with the 28-path payload (Workbench `data/records/batch6/fe4/spec356/runtime/`):
- the full pgTAP run passed 210 files and 4321 assertions twice (`test-db-1.log`, `test-db-2.log`), and the DATABASE smoke passed at 81 tables with 77 catalog types and 660 values (`verify-database-1.log`);
- the HTTP end-to-end check passed 74 of 74, section 19c included (`verify-api-e2e-1.log`);
- the stack is at 285 migrations, latest `20261209100000`, ledger fingerprint `cfed5e78c8751e4d6ac739a98a98c62c` (`proto-ledger.log`);
- the types diff against the database exits 0 (`proto-types-db-diff-final.log`);
- repository consistency reports only RECOVER-1 (`consistency-proto356-final.log`);
- Vitest passed 76 of 76, with typecheck, lint, Knip and the production build exit 0, and the end-to-end suite passed 122 of 122 (`proto356-checks.log`);
- the security door passed 26 of 26 end-to-end checks and the password recovery flow 29 of 29 (`../e2e-user-security/run1.log`, `../e2e-recovery/recovery-run5.log`).

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-12 at 01:44 UTC (`primary-preflight-read.log`):
- 284 migrations, latest `20261208100000`, ledger fingerprint `7e0f185211ccedb54ecb6be8f767b9ed`, `20261209100000` absent;
- 81 public tables, 658 catalog values, the new functions, `app.user_security_requests` and `customers.branch_id` absent;
- zero rows in `customers`, `users`, `user_role_assignments` and `user_branch_assignments`;
- only the `storage-executor` Edge Function deployed.

Recheck live at the deployment boundary.

Selected Version: SPEC-356; selected: make account control follow the organisation chart and keep customers inside their branch, as the owner instructed on 2026-12-08 (G19: owner over ceo over branch manager over department manager over staff, for roles, placement, suspension, password reset and TOTP reset; G26: branches are independent and only the company manager sees both), by one migration that ranks roles and bounds the four existing write guards by reach down the chart, adds public.request_user_security_action as the one door for suspend, unsuspend, password reset and TOTP reset with a per-actor rate limit, and gives customers an owning branch with branch row policies on customers and their child tables and an audited reassign RPC, with the user-security Edge Function as the only holder of the Auth admin key, the recovery email template, two new pgTAP tests (209, 210) and twelve updated ones, the database smoke, the HTTP check, the regenerated types and API contract, the master registers and the amended canon 05 and 28, proven on the local stack (210 files and 4321 assertions, the HTTP check, 26 of 26 security-door and 29 of 29 recovery end-to-end checks) and applied to Platinum Primary only under the recorded Gate 2 (the migration once and the Edge Function deploy)

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The four user guards bounded by reach | `admin_*` RPCs, the user admin policies, pgTAP 204, 205 and 209, canon 28 | WRITE | A caller changes only a member of lower rank placed inside their own manager units; the owner reaches everyone; rival tenants and self-changes are refused; one active owner remains. |
| `public.request_user_security_action` and `app.user_security_requests` | The `user-security` Edge Function, PostgREST, the types, the contract, section 19c, pgTAP 209 | WRITE | Reach checked before any Auth admin call; 20 requests per 10 minutes per actor (PT429); the table has RLS on and no client grant. |
| The `user-security` Edge Function | The admin member page, the Auth admin API | WRITE | The only holder of the injected secret key; acts only on the door's admitted target; 26 of 26 end-to-end checks. |
| `customers.branch_id`, branch RLS on customers and their children, `public.reassign_customer_branch` | Every customer read and write, pgTAP 210 and the eleven updated tests, section 19c, canon 05 and 28 | WRITE | Each branch sees only its customers and their child rows; the company manager sees both; only a company-wide reader moves a customer, with an audit event. |
| Two new public endpoints and two event types | pgTAP 53, the client RPC count, the DATABASE smoke | WRITE | 101 pinned public functions; 97 client RPCs; 660 catalog values; types regenerated (the diff exits 0). |
| The recovery email template and its `config.toml` block | Local GoTrue, the app's `/auth/confirm` route | WRITE | Local only (`supabase config push` stays out of scope); the recovery flow passes 29 of 29. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 210 files and 4321 assertions. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | USR-6 and BRANCH-3 registered and fixed, the changed disposition rows updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 30 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 29 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 31 | Step 32 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 29 | Step 30 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 30 | Step 31 | Step 32 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: The database's row-level security, grants and column privileges, the four BEFORE guards on the user tables, `app.authorize` with the role's MFA, `app.current_tenant_id`, the public SECURITY INVOKER wrapper pattern, the Edge runtime's injected key, the pgTAP suite, and `.github/workflows/migration-ci.yml` and `.github/workflows/web-ci.yml`.

Added Property: Every change to a member's roles, placement, permission grants or suspension, and every password or TOTP reset, is admitted only for a caller who reaches the member down the organisation chart; the Auth admin key stays inside one Edge Function that acts only on the door's answer; and every customer row and its child rows are visible only inside their owning branch, except to company-wide readers. The suite fails any change that removes a reach check, the rate limit or a branch policy.

Causal Negative: At the baseline pgTAP 209 fails 41 of 44 assertions and pgTAP 210 fails on the tenant-wide customer reads (Workbench `data/records/batch6/fe4/spec356/pgtap209-red.log`, `pgtap210-red.log`). This change adds the reach, the door and the branch ownership.

Positive Test Design: pgTAP 209 and 210 pass their 44 and 48 assertions. The full suite passes 210 files and 4321 assertions. The HTTP check passes 74 of 74. Vitest passes 76 of 76, and the Playwright suite passes 122 of 122.

Negative Test Design:
- A department manager cannot change a member of another department, a branch manager a member of another branch, or anyone a member of equal or higher rank.
- Nobody suspends, demotes or moves themselves, except a live owner for roles and placement; the last active owner cannot be removed.
- A rival tenant's owner reaches nobody here; a session-less call is refused.
- The 21st security request within 10 minutes is refused with PT429.
- An employee of one branch reads none of another branch's customers or their child rows, and cannot move a customer.

Non-Empty Population Obligation: Before testing the refusals, the tests establish:
- two tenants;
- in one tenant two branches with departments, an owner, a ceo, branch managers, department managers and staff placed in each;
- customers owned by each branch with contact methods, consents, bookings and events;
- a rival tenant's owner and customer.

Mutation Obligation: Removing the `app.can_reach_user` call from a guard in a rolled-back transaction must turn pgTAP 209's refusals red, and removing a customer branch policy must turn pgTAP 210 red.

Post-Implementation Proof Obligation: All of the following must hold:
- a fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints, and the `user-security` Edge Function is deployed and listed;
- the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures;
- the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261209100000_account_control_and_branch_customers.sql` contains `-- SPEC-356 G19 + G26: account control follows the org chart; customers stay inside their branch.`; if so record Already Applied when its Git blob is 890bba02bf02291768805faac2ecb693146af9a8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the G19/G26 migration: role rank and reach helpers, the four write guards bounded by reach down the chart, public.request_user_security_action with its rate limit, customers.branch_id with branch row policies on customers and their children, the branch-change guard and the audited reassign RPC), and change nothing else:

   ```text
   -- SPEC-356 G19 + G26: account control follows the org chart; customers stay inside their branch.
   --
   -- FOUND (local stack at 20261208100000, pg_get_functiondef / pg_policies / role_permissions):
   --   * Any MANAGE_USERS holder could change any member of the tenant (roles, placements, is_active),
   --     bounded only by "holds all the role's keys"; branch_manager and department_manager did not hold
   --     MANAGE_USERS / MANAGE_PERMISSIONS at all, so the chart the owner set (owner > ceo > branch
   --     manager > department manager > staff) could not be expressed.
   --   * public.customers and its child tables were tenant-wide: an employee of branch A read branch B's
   --     customers. The owner's rule: branches are independent; only the company manager sees both.
   --   * authenticated holds no DELETE on users, user_branch_assignments, user_role_assignments or
   --     user_permission_grants, so every write path is an INSERT or UPDATE the BEFORE triggers see.
   --
   -- THE SHAPE:
   --   * Rank by role code (owner 5; ceo, system_administrator 4; branch_manager, finance_manager 3;
   --     department_manager 2; any other 1). A caller reaches a member only when the member's rank is
   --     below the caller's and every placement and role of the member lies inside the caller's units
   --     (the scopes of the caller's own manager-rank roles). A live owner reaches everyone; rank 4
   --     reaches everyone below 4. Nobody changes their own roles, placement or suspension, except a
   --     live owner for roles and placement, and a live owner leaving (one active owner always remains).
   --   * The four existing guards enforce it on every write path, so the RPCs, the policies and the
   --     new security door all meet the same check.
   --   * public.request_user_security_action: the one door for suspend, unsuspend, password reset and
   --     TOTP reset. It checks reach and a 20-per-10-minutes per-actor limit (SQLSTATE PT429 -> HTTP 429)
   --     and returns the target's auth user id; the Auth admin call itself lives only in the
   --     user-security Edge Function, the only holder of the secret key.
   --   * customers.branch_id (backfilled from first_registered_branch_id), branch RLS on customers and
   --     its children, a guard so only a company-wide reader moves a customer, the reassign RPC with an
   --     audit event, and an explicit branch assert in the DEFINER customer functions.
   --
   -- NOT CHANGED: tenant isolation, the owner-only rules for owner and system_administrator, the
   -- holds-all-keys rule, consent evidence, the credit column grants (no credit column is granted).
   -- Recorded leaks and deferrals (DECISION-SPEC-356): the duplicate-phone check and the FK still reveal
   -- that a customer exists; the users read scope is S9; approval_requests has no branch column;
   -- passengers with no customer stay tenant-wide; app.effective_permissions(user) reads tenant-wide;
   -- a member with no placement and no role is reachable by every manager until placed.

   -- ---------------------------------------------------------------------------------------------
   -- 1. Rank and reach helpers
   -- ---------------------------------------------------------------------------------------------

   create or replace function app.role_rank(p_role_code text)
   returns integer
   language sql
   immutable
   set search_path to ''
   as $$
       select case p_role_code
           when 'owner' then 5
           when 'ceo' then 4
           when 'system_administrator' then 4
           when 'branch_manager' then 3
           when 'finance_manager' then 3
           when 'department_manager' then 2
           else 1
       end
   $$;

   -- A target's rank counts every role not yet ended, scheduled ones too: fail closed.
   create or replace function app.user_rank(p_user_id uuid)
   returns integer
   language sql
   stable
   security definer
   set search_path to ''
   as $$
       select coalesce(max(app.role_rank(r.code)), 0)
       from public.user_role_assignments ura
       join public.roles r on r.id = ura.role_id and r.is_active
       where ura.user_id = p_user_id
         and ura.is_active
         and (ura.ends_at is null or ura.ends_at > now())
   $$;

   -- The caller's rank counts only roles in force now.
   create or replace function app.caller_rank()
   returns integer
   language sql
   stable
   security definer
   set search_path to ''
   as $$
       select coalesce(max(app.role_rank(r.code)), 0)
       from public.user_role_assignments ura
       join public.roles r on r.id = ura.role_id and r.is_active
       where ura.user_id = app.current_user_id()
         and ura.tenant_id = app.current_tenant_id()
         and ura.is_active
         and ura.starts_at <= now()
         and (ura.ends_at is null or ura.ends_at > now())
   $$;

   create or replace function app.caller_units()
   returns table (scope_type text, branch_id uuid, department_id uuid)
   language sql
   stable
   security definer
   set search_path to ''
   as $$
       select ura.scope_type, ura.branch_id, ura.department_id
       from public.user_role_assignments ura
       join public.roles r on r.id = ura.role_id and r.is_active
       where ura.user_id = app.current_user_id()
         and ura.tenant_id = app.current_tenant_id()
         and ura.is_active
         and ura.starts_at <= now()
         and (ura.ends_at is null or ura.ends_at > now())
         and app.role_rank(r.code) >= 2
   $$;

   -- Whether a position (a placement, or a role's scope) lies inside the part of the organisation the
   -- caller manages.
   create or replace function app.position_in_caller_units(p_branch_id uuid, p_department_id uuid, p_tenant_scope boolean)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path to ''
   as $$
   begin
       if app.is_live_owner(app.current_tenant_id(), app.current_user_id()) or app.caller_rank() >= 4 then
           return true;
       end if;
       if exists (select 1 from app.caller_units() u where u.scope_type = 'tenant') then
           return true;
       end if;
       if p_tenant_scope then
           return false;
       end if;
       return exists (
           select 1 from app.caller_units() u
           where (u.scope_type = 'branch' and u.branch_id = p_branch_id)
              or (u.scope_type = 'department' and p_department_id is not null
                  and u.department_id = p_department_id and u.branch_id = p_branch_id)
       );
   end;
   $$;

   create or replace function app.can_reach_user(p_target uuid)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path to ''
   as $$
   declare
       v_me uuid := app.current_user_id();
       v_tenant uuid := app.current_tenant_id();
       v_rank integer;
   begin
       if v_me is null or p_target is null or p_target = v_me then
           return false;
       end if;
       if not exists (select 1 from public.users u where u.id = p_target and u.tenant_id = v_tenant) then
           return false;
       end if;
       if app.is_live_owner(v_tenant, v_me) then
           return true;
       end if;
       v_rank := app.caller_rank();
       if v_rank < 2 or app.user_rank(p_target) >= v_rank then
           return false;
       end if;
       if v_rank >= 4 then
           return true;
       end if;
       -- Every placement not yet ended (scheduled ones too) must lie inside the caller's units.
       if exists (
           select 1 from public.user_branch_assignments uba
           where uba.user_id = p_target and uba.tenant_id = v_tenant
             and (uba.ends_at is null or uba.ends_at > now())
             and not app.position_in_caller_units(uba.branch_id, uba.department_id, false)
       ) then
           return false;
       end if;
       if exists (
           select 1 from public.user_role_assignments ura
           where ura.user_id = p_target and ura.tenant_id = v_tenant
             and ura.is_active and (ura.ends_at is null or ura.ends_at > now())
             and not app.position_in_caller_units(ura.branch_id, ura.department_id, ura.scope_type = 'tenant')
       ) then
           return false;
       end if;
       return true;
   end;
   $$;

   revoke execute on function app.role_rank(text) from public, anon, authenticated;
   revoke execute on function app.user_rank(uuid) from public, anon, authenticated;
   revoke execute on function app.caller_rank() from public, anon, authenticated;
   revoke execute on function app.caller_units() from public, anon, authenticated;
   revoke execute on function app.position_in_caller_units(uuid, uuid, boolean) from public, anon, authenticated;
   revoke execute on function app.can_reach_user(uuid) from public, anon, authenticated;

   -- ---------------------------------------------------------------------------------------------
   -- 2. Managers hold the user keys; a branch reader covers the department keys
   -- ---------------------------------------------------------------------------------------------

   insert into public.role_permissions (role_id, permission_id)
   select r.id, p.id
   from public.roles r
   cross join public.permissions p
   where r.code in ('branch_manager', 'department_manager')
     and p.key in ('MANAGE_USERS', 'MANAGE_PERMISSIONS')
   on conflict do nothing;

   CREATE OR REPLACE FUNCTION app.caller_covers_key(p_permission_key text)
    RETURNS boolean
    LANGUAGE plpgsql
    STABLE SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   begin
       return app.holds_key_by_authority(p_permission_key)
           or (p_permission_key in ('VIEW_DEPARTMENT_RECORDS', 'VIEW_DEPARTMENT_QUEUE', 'VIEW_BRANCH_DATA')
               and app.holds_key_by_authority('VIEW_ALL_BRANCHES'))
           -- A branch reader covers its departments' views (SPEC-356 G19).
           or (p_permission_key in ('VIEW_DEPARTMENT_RECORDS', 'VIEW_DEPARTMENT_QUEUE')
               and app.holds_key_by_authority('VIEW_BRANCH_DATA'))
           -- A key no role carries is covered only by a company-wide administrator, now that branch and
           -- department managers hold MANAGE_PERMISSIONS (SPEC-356 G19).
           or (exists (select 1 from public.permissions p where p.key = p_permission_key and p.is_active)
               and not exists (
                   select 1
                   from public.role_permissions rp
                   join public.roles r on r.id = rp.role_id and r.is_active
                   join public.permissions p on p.id = rp.permission_id
                   where p.key = p_permission_key
               )
               and app.holds_key_by_authority('MANAGE_PERMISSIONS')
               and (app.caller_rank() >= 4
                    or app.is_live_owner(app.current_tenant_id(), app.current_user_id())));
   end;
   $function$
   ;

   -- ---------------------------------------------------------------------------------------------
   -- 3. The four guards
   -- ---------------------------------------------------------------------------------------------

   CREATE OR REPLACE FUNCTION app.guard_role_assignment_change()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_role_code text;
       v_old_live boolean;
       v_new_live boolean;
       v_me uuid;
       v_owner boolean;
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
       v_me := app.current_user_id();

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
           -- SPEC-353 (G14) first: what the caller may grant at all (owner roles, keys it holds); the
           -- org chart (SPEC-356 G19) then narrows whom and where. Every check must pass; the order only
           -- picks which refusal is reported, and keeps each earlier rule's own message.
           if v_role_code in ('owner', 'system_administrator')
              and not app.is_live_owner(new.tenant_id, app.current_user_id()) then
               raise exception 'permission denied: only an owner grants the % role', v_role_code
                   using errcode = '42501';
           end if;
           if not app.holds_all_role_keys(new.role_id) then
               raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                   using errcode = '42501';
           end if;
           v_owner := app.is_live_owner(new.tenant_id, v_me);
           -- SPEC-356 G19: control flows down the org chart.
           if new.user_id = v_me and not v_owner then
               raise exception 'permission denied: you do not change your own roles' using errcode = '42501';
           end if;
           if new.user_id <> v_me and not app.can_reach_user(new.user_id) then
               raise exception 'permission denied: the user is outside the part of the organisation you manage'
                   using errcode = '42501';
           end if;
           if not v_owner and app.role_rank(v_role_code) >= app.caller_rank() then
               raise exception 'permission denied: the % role is not below yours', v_role_code
                   using errcode = '42501';
           end if;
           if not app.position_in_caller_units(new.branch_id, new.department_id, new.scope_type = 'tenant') then
               raise exception 'permission denied: the scope is outside the part of the organisation you manage'
                   using errcode = '42501';
           end if;
       elsif v_old_live and not v_new_live then
           perform app.authorize('MANAGE_USERS');
           -- SPEC-353 first, then the org chart, as for a grant.
           if v_role_code in ('owner', 'system_administrator')
              and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
               raise exception 'permission denied: only an owner ends the % role', v_role_code
                   using errcode = '42501';
           end if;
           if not app.holds_all_role_keys(old.role_id) then
               raise exception 'permission denied: the % role carries keys you do not hold', v_role_code
                   using errcode = '42501';
           end if;
           v_owner := app.is_live_owner(old.tenant_id, v_me);
           if old.user_id = v_me and not v_owner then
               raise exception 'permission denied: you do not change your own roles' using errcode = '42501';
           end if;
           if old.user_id <> v_me and not app.can_reach_user(old.user_id) then
               raise exception 'permission denied: the user is outside the part of the organisation you manage'
                   using errcode = '42501';
           end if;
           if not v_owner and app.role_rank(v_role_code) >= app.caller_rank() then
               raise exception 'permission denied: the % role is not below yours', v_role_code
                   using errcode = '42501';
           end if;
           if not app.position_in_caller_units(old.branch_id, old.department_id, old.scope_type = 'tenant') then
               raise exception 'permission denied: the scope is outside the part of the organisation you manage'
                   using errcode = '42501';
           end if;
           if v_role_code = 'owner' then
               perform app.assert_owner_remains(old.tenant_id, null, old.id);
           end if;
       end if;

       return new;
   end;
   $function$
   ;

   CREATE OR REPLACE FUNCTION app.guard_placement_authority()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_me uuid;
       v_owner boolean;
   begin
       if (select auth.uid()) is null then
           return new;
       end if;
       perform app.authorize('MANAGE_USERS');

       -- SPEC-356 G19: a placement is set only by a manager above the member, inside the manager's units.
       v_me := app.current_user_id();
       v_owner := app.is_live_owner(new.tenant_id, v_me);
       if (new.user_id = v_me or (tg_op = 'UPDATE' and old.user_id = v_me)) and not v_owner then
           raise exception 'permission denied: you do not move yourself' using errcode = '42501';
       end if;
       if (new.user_id <> v_me and not app.can_reach_user(new.user_id))
          or (tg_op = 'UPDATE' and old.user_id <> v_me and not app.can_reach_user(old.user_id)) then
           raise exception 'permission denied: the user is outside the part of the organisation you manage'
               using errcode = '42501';
       end if;
       if not app.position_in_caller_units(new.branch_id, new.department_id, false)
          or (tg_op = 'UPDATE' and not app.position_in_caller_units(old.branch_id, old.department_id, false)) then
           raise exception 'permission denied: the scope is outside the part of the organisation you manage'
               using errcode = '42501';
       end if;
       return new;
   end;
   $function$
   ;

   CREATE OR REPLACE FUNCTION app.guard_membership_authority()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_role record;
       v_me uuid;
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
           v_me := app.current_user_id();
           if app.is_live_owner(old.tenant_id, old.id)
              and not app.is_live_owner(old.tenant_id, app.current_user_id()) then
               raise exception 'permission denied: only an owner changes an owner''s membership'
                   using errcode = '42501';
           end if;

           -- SPEC-353 first (the keys a member's roles carry), then the org chart, as in the role guard.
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
           end if;

           -- A live owner may still leave (assert_owner_remains keeps one active owner); nobody else
           -- suspends or restores their own membership.
           if new.is_active is distinct from old.is_active and old.id = v_me
              and not app.is_live_owner(old.tenant_id, old.id) then
               raise exception 'permission denied: you do not suspend or restore yourself'
                   using errcode = '42501';
           end if;

           -- SPEC-356 G19: a member is changed only by a manager above them, inside the manager's units.
           if old.id is distinct from v_me and not app.can_reach_user(old.id) then
               raise exception 'permission denied: the user is outside the part of the organisation you manage'
                   using errcode = '42501';
           end if;

           if new.is_active is distinct from old.is_active then
               if old.is_active and not new.is_active and app.is_live_owner(old.tenant_id, old.id) then
                   perform app.assert_owner_remains(old.tenant_id, old.id, null);
               end if;
           end if;
       end if;

       return new;
   end;
   $function$
   ;

   CREATE OR REPLACE FUNCTION app.guard_permission_grant_authority()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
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

       -- SPEC-356 G19: an override is set only by a manager above the member, inside the manager's units.
       if (new.user_id is distinct from v_actor and not app.can_reach_user(new.user_id))
          or (tg_op = 'UPDATE' and old.user_id is distinct from v_actor and not app.can_reach_user(old.user_id)) then
           raise exception 'permission denied: the user is outside the part of the organisation you manage'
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
   $function$
   ;

   -- ---------------------------------------------------------------------------------------------
   -- 4. The account security door
   -- ---------------------------------------------------------------------------------------------

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   select null::uuid, v.t, v.c, v.l, v.s, true, true
   from (values
       ('event_type', 'totp_reset', 'Totp Reset', 940),
       ('event_type', 'customer_branch_reassigned', 'Customer Branch Reassigned', 941)
   ) v(t, c, l, s);

   create table app.user_security_requests (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants(id),
       actor_user_id uuid not null references public.users(id),
       target_user_id uuid not null references public.users(id),
       action text not null check (action in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa')),
       created_at timestamptz not null default now()
   );
   alter table app.user_security_requests enable row level security;
   create index user_security_requests_actor_created_idx
       on app.user_security_requests (actor_user_id, created_at);
   revoke all on table app.user_security_requests from public, anon, authenticated;

   create or replace function app.request_user_security_action(p_user_id uuid, p_action text)
   returns uuid
   language plpgsql
   security definer
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_me uuid;
       v_auth uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_action is null or p_action not in ('suspend', 'unsuspend', 'reset_password', 'reset_mfa') then
           raise exception 'unknown account security action: %', p_action using errcode = '22023';
       end if;
       perform app.authorize('MANAGE_USERS');
       v_me := app.current_user_id();

       select u.auth_user_id into v_auth
       from public.users u
       where u.id = p_user_id and u.tenant_id = v_tenant;
       if not found then
           raise exception 'target user is not in your tenant';
       end if;
       if p_user_id = v_me then
           raise exception 'permission denied: you do not change your own account security here'
               using errcode = '42501';
       end if;
       if not app.can_reach_user(p_user_id) then
           raise exception 'permission denied: the user is outside the part of the organisation you manage'
               using errcode = '42501';
       end if;

       -- One actor's requests are counted in series, so two parallel calls cannot both pass the limit.
       perform pg_advisory_xact_lock(hashtextextended('user_security_requests:' || v_me::text, 0));
       if (select count(*) from app.user_security_requests r
            where r.actor_user_id = v_me and r.created_at > now() - interval '10 minutes') >= 20 then
           raise exception 'too many account security requests; try again in a few minutes'
               using errcode = 'PT429';
       end if;

       if v_auth is null then
           raise exception 'the user has no sign-in identity yet';
       end if;

       if p_action in ('suspend', 'unsuspend') then
           -- users_guard_membership_authority checks the same reach again, and users_emit_membership_change
           -- records the event.
           update public.users
              set is_active = (p_action = 'unsuspend')
            where id = p_user_id and tenant_id = v_tenant;
       else
           perform app.record_event(v_tenant,
               case p_action when 'reset_mfa' then 'totp_reset' else 'password_reset' end,
               'user', p_user_id, v_me, null, null, null,
               jsonb_build_object('action', p_action), 'security');
       end if;

       insert into app.user_security_requests (tenant_id, actor_user_id, target_user_id, action)
       values (v_tenant, v_me, p_user_id, p_action);

       return v_auth;
   end;
   $$;

   revoke execute on function app.request_user_security_action(uuid, text) from public, anon;
   grant execute on function app.request_user_security_action(uuid, text) to authenticated;

   create or replace function public.request_user_security_action(p_user_id uuid, p_action text)
   returns uuid
   language sql
   set search_path to ''
   as $$ select app.request_user_security_action(p_user_id => p_user_id, p_action => p_action); $$;

   revoke execute on function public.request_user_security_action(uuid, text) from public, anon, authenticated;
   grant execute on function public.request_user_security_action(uuid, text) to authenticated;

   -- ---------------------------------------------------------------------------------------------
   -- 5. G26: customers belong to a branch
   -- ---------------------------------------------------------------------------------------------

   alter table public.customers add column branch_id uuid;
   -- Tenant-qualified like every other branch reference (test 14): no single-column cross-tenant path.
   alter table public.customers add constraint customers_branch_id_fkey
       foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict;

   -- The backfill is a data fix, not a business write: the subscription gate, updated_at and the
   -- write-capability triggers stay out of it.
   alter table public.customers disable trigger user;
   update public.customers
      set branch_id = first_registered_branch_id
    where branch_id is null and first_registered_branch_id is not null;
   -- A tenant with one branch has nowhere else for its customers to belong.
   update public.customers c
      set branch_id = (select b.id from public.branches b where b.tenant_id = c.tenant_id and b.is_active)
    where c.branch_id is null
      and (select count(*) from public.branches b where b.tenant_id = c.tenant_id and b.is_active) = 1;
   alter table public.customers enable trigger user;

   create index customers_tenant_branch_idx on public.customers (tenant_id, branch_id);

   grant select (branch_id) on public.customers to authenticated;

   -- The owning branch is, in order: the one given, the registering branch, the creator's primary
   -- placement, or the tenant's only active branch. A multi-branch tenant's customer with none of
   -- these stays NULL: only a company-wide reader sees it until reassign_customer_branch places it
   -- (fail closed). DEFINER so the sole-branch count is the tenant's, not the caller's visible set.
   create or replace function app.derive_customer_owning_branch()
   returns trigger
   language plpgsql
   security definer
   set search_path to ''
   as $$
   begin
       new.branch_id := coalesce(new.branch_id, new.first_registered_branch_id,
                                 (select cp.branch_id from app.current_placement() cp));
       if new.branch_id is null then
           select min(b.id::text)::uuid into new.branch_id
             from public.branches b
            where b.tenant_id = new.tenant_id and b.is_active
           having count(*) = 1;
       end if;
       return new;
   end;
   $$;

   create trigger customers_derive_owning_branch
       before insert on public.customers
       for each row execute function app.derive_customer_owning_branch();

   create or replace function app.guard_customer_branch_change()
   returns trigger
   language plpgsql
   set search_path to ''
   as $$
   begin
       if new.branch_id is distinct from old.branch_id
          and (select auth.uid()) is not null
          and not app.has_tenant_wide_read() then
           raise exception 'only a company-wide manager may move a customer between branches'
               using errcode = '42501';
       end if;
       return new;
   end;
   $$;

   create trigger customers_guard_branch_change
       before update on public.customers
       for each row execute function app.guard_customer_branch_change();

   revoke execute on function app.derive_customer_owning_branch() from public, anon, authenticated;
   revoke execute on function app.guard_customer_branch_change() from public, anon, authenticated;

   drop policy tenant_isolation on public.customers;
   create policy tenant_isolation on public.customers
       as permissive for all to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids())))
       with check (tenant_id = (select app.current_tenant_id())
              and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids())));

   -- Children follow their customer.
   drop policy tenant_isolation on public.customer_contact_methods;
   create policy tenant_isolation on public.customer_contact_methods
       as permissive for all to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and exists (select 1 from public.customers c where c.id = customer_contact_methods.customer_id))
       with check (tenant_id = (select app.current_tenant_id())
              and exists (select 1 from public.customers c where c.id = customer_contact_methods.customer_id));

   drop policy tenant_isolation on public.customer_identity_signals;
   create policy tenant_isolation on public.customer_identity_signals
       as permissive for all to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and exists (select 1 from public.customers c where c.id = customer_identity_signals.customer_id))
       with check (tenant_id = (select app.current_tenant_id())
              and exists (select 1 from public.customers c where c.id = customer_identity_signals.customer_id));

   drop policy scope_isolation on public.customer_notes;
   create policy scope_isolation on public.customer_notes
       as permissive for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and ((not is_confidential) or (created_by = (select app.current_user_id()))
                   or (select app.has_tenant_wide_read()))
              and exists (select 1 from public.customers c where c.id = customer_notes.customer_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and ((not is_confidential) or (created_by = (select app.current_user_id()))
                   or (select app.has_tenant_wide_read()))
              and exists (select 1 from public.customers c where c.id = customer_notes.customer_id));

   drop policy tenant_isolation on public.passengers;
   create policy tenant_isolation on public.passengers
       as permissive for all to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and (customer_id is null
                   or exists (select 1 from public.customers c where c.id = passengers.customer_id)))
       with check (tenant_id = (select app.current_tenant_id())
              and (customer_id is null
                   or exists (select 1 from public.customers c where c.id = passengers.customer_id)));

   drop policy tenant_isolation on public.customer_consents;
   create policy tenant_isolation on public.customer_consents
       as permissive for select to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and exists (select 1 from public.customers c where c.id = customer_consents.customer_id));

   drop policy tenant_isolation on public.customer_identity_merges;
   create policy tenant_isolation on public.customer_identity_merges
       as permissive for all to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and (exists (select 1 from public.customers c where c.id = customer_identity_merges.source_customer_id)
                   or exists (select 1 from public.customers c where c.id = customer_identity_merges.target_customer_id)))
       with check (tenant_id = (select app.current_tenant_id())
              and (exists (select 1 from public.customers c where c.id = customer_identity_merges.source_customer_id)
                   or exists (select 1 from public.customers c where c.id = customer_identity_merges.target_customer_id)));

   create or replace function app.customer_in_caller_branches(p_customer_id uuid)
   returns boolean
   language sql
   stable
   security definer
   set search_path to ''
   as $$
       select app.has_tenant_wide_read()
           or exists (select 1 from public.customers c
                       where c.id = p_customer_id
                         and c.tenant_id = app.current_tenant_id()
                         and c.branch_id in (select app.visible_branch_ids()))
   $$;
   revoke execute on function app.customer_in_caller_branches(uuid) from public, anon, authenticated;

   create or replace function app.reassign_customer_branch(p_customer_id uuid, p_branch_id uuid)
   returns void
   language plpgsql
   set search_path to ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_old uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('VIEW_ALL_BRANCHES');
       if not exists (select 1 from public.branches b where b.id = p_branch_id and b.tenant_id = v_tenant) then
           raise exception 'branch is not in your tenant' using errcode = '42501';
       end if;
       select c.branch_id into v_old
       from public.customers c
       where c.id = p_customer_id and c.tenant_id = v_tenant
       for update;
       if not found then
           raise exception 'customer is not in your tenant';
       end if;
       if v_old is not distinct from p_branch_id then
           return;
       end if;
       update public.customers set branch_id = p_branch_id where id = p_customer_id and tenant_id = v_tenant;
       perform app.record_event(v_tenant, 'customer_branch_reassigned', 'customer', p_customer_id,
           app.current_user_id(), v_old::text, p_branch_id::text, null,
           jsonb_build_object('from_branch_id', v_old, 'to_branch_id', p_branch_id));
   end;
   $$;

   revoke execute on function app.reassign_customer_branch(uuid, uuid) from public, anon;
   grant execute on function app.reassign_customer_branch(uuid, uuid) to authenticated;

   create or replace function public.reassign_customer_branch(p_customer_id uuid, p_branch_id uuid)
   returns void
   language sql
   set search_path to ''
   as $$ select app.reassign_customer_branch(p_customer_id => p_customer_id, p_branch_id => p_branch_id); $$;

   revoke execute on function public.reassign_customer_branch(uuid, uuid) from public, anon, authenticated;
   grant execute on function public.reassign_customer_branch(uuid, uuid) to authenticated;

   -- ---------------------------------------------------------------------------------------------
   -- 6. The DEFINER customer functions check the branch themselves (they bypass RLS)
   -- ---------------------------------------------------------------------------------------------

   CREATE OR REPLACE FUNCTION app.customer_credit(p_customer_id uuid)
    RETURNS TABLE(credit_limit_amount numeric, credit_limit_currency_code text, may_view boolean, exposure numeric, over_limit boolean, unconvertible_currencies text[])
    LANGUAGE plpgsql
    STABLE SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       -- The row must be visible to the CALLER, not merely to this DEFINER function.
       if not exists (select 1 from public.customers c
                       where c.id = p_customer_id and c.tenant_id = v_tenant) then
           raise exception 'customer is not in your tenant' using errcode = '42501';
       end if;
       if not app.customer_in_caller_branches(p_customer_id) then
           raise exception 'customer is outside your branches' using errcode = '42501';
       end if;

       if not app.has_permission('VIEW_FINANCIAL_DOCUMENTS') then
           return query select null::numeric, null::text, false, null::numeric, null::boolean, null::text[];
           return;
       end if;

       return query
       select c.credit_limit_amount,
              c.credit_limit_currency_code,
              true,
              e.exposure,
              case when c.credit_limit_amount is null then null else e.exposure > c.credit_limit_amount end,
              e.unconvertible
       from public.customers c
       left join lateral app.customer_exposure_in_limit_currency(v_tenant, c.id, c.credit_limit_currency_code) e
              on c.credit_limit_currency_code is not null
       where c.id = p_customer_id and c.tenant_id = v_tenant;
   end;
   $function$
   ;

   CREATE OR REPLACE FUNCTION app.record_customer_consent(p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code text, p_evidence text DEFAULT NULL::text)
    RETURNS uuid
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid := app.current_user_id();
       v_survivor uuid;
       v_id uuid;
   begin
       if v_tenant is null or v_actor is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_CUSTOMER');

       -- The lock serializes every decision for this customer, and a merge (which takes it FOR UPDATE),
       -- so `seq`, allocated by the INSERT below, follows that serial order.
       perform 1 from public.customers
        where id = p_customer_id and tenant_id = v_tenant
        for no key update;
       if not found then
           raise exception 'customer is not in your tenant';
       end if;
       if not app.customer_in_caller_branches(p_customer_id) then
           raise exception 'customer is outside your branches' using errcode = '42501';
       end if;
       -- Read under the lock: a merged identity takes no new decisions, so every later decision for the
       -- logical customer is serialized on the survivor's row.
       select m.target_customer_id into v_survivor
         from public.customer_identity_merges m
        where m.tenant_id = v_tenant and m.source_customer_id = p_customer_id;
       if found then
           raise exception 'customer was merged into % -- record consent for the surviving customer', v_survivor;
       end if;

       insert into public.customer_consents
           (tenant_id, customer_id, purpose_code, consent_status_code, channel_code, evidence)
       values
           (v_tenant, p_customer_id, p_purpose_code, p_consent_status_code, p_channel_code,
            nullif(btrim(p_evidence), ''))
       returning id into v_id;
       return v_id;
   end;
   $function$
   ;

   CREATE OR REPLACE FUNCTION app.merge_customer_identity(p_source_customer_id uuid, p_target_customer_id uuid, p_reason text DEFAULT NULL::text)
    RETURNS uuid
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO ''
   AS $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_src_archived boolean;
       v_target_archived boolean;
       v_merged_into uuid;
       r record;
       v_sql text;
   begin
       if v_tenant is null then raise exception 'no active tenant for caller'; end if;
       perform app.authorize('MERGE_CUSTOMER_IDENTITY');
       -- Lock both identities before reading lifecycle state. A consistent order prevents opposite
       -- merges from validating stale row versions and archiving both survivors (ADR-0019).
       perform 1 from public.customers
        where tenant_id = v_tenant and id in (p_source_customer_id, p_target_customer_id)
        order by id for update;
       if p_source_customer_id = p_target_customer_id then
           raise exception 'source and target customer must differ';
       end if;
       select is_archived into v_src_archived from public.customers
        where id = p_source_customer_id and tenant_id = v_tenant;
       if not found then raise exception 'source customer is not in your tenant'; end if;
       if v_src_archived then raise exception 'source customer is already archived (merged?)'; end if;
       select is_archived into v_target_archived from public.customers
        where id = p_target_customer_id and tenant_id = v_tenant;
       if not found then raise exception 'target customer is not in your tenant'; end if;
       if v_target_archived then raise exception 'target customer is already archived'; end if;
       -- SPEC-356 G26: both identities must lie in the caller's branches.
       if not app.customer_in_caller_branches(p_source_customer_id)
          or not app.customer_in_caller_branches(p_target_customer_id) then
           raise exception 'customer is outside your branches' using errcode = '42501';
       end if;
       -- The record, not the archive flag, says whether an identity was merged away: an un-archived
       -- source is still merged, and merging it, or into it, again would fork or close the lineage the
       -- consent reader follows (MRG-2).
       select m.target_customer_id into v_merged_into from public.customer_identity_merges m
        where m.tenant_id = v_tenant and m.source_customer_id = p_source_customer_id;
       if found then raise exception 'source customer was already merged into %', v_merged_into; end if;
       select m.target_customer_id into v_merged_into from public.customer_identity_merges m
        where m.tenant_id = v_tenant and m.source_customer_id = p_target_customer_id;
       if found then raise exception 'target customer was merged into %', v_merged_into; end if;
       select id into v_actor from public.users
        where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       -- Resolve the two uniqueness collisions that are normal when duplicate identities are merged:
       -- the survivor keeps an existing value and its primary designation; a source-only value is
       -- retained but demoted when the target already has a primary of that type.
       delete from public.customer_contact_methods s
        where s.tenant_id=v_tenant and s.customer_id=p_source_customer_id
          and exists (select 1 from public.customer_contact_methods t
                       where t.tenant_id=v_tenant and t.customer_id=p_target_customer_id
                         and t.contact_method_type_code=s.contact_method_type_code and t.value=s.value);
       update public.customer_contact_methods s set is_primary=false
        where s.tenant_id=v_tenant and s.customer_id=p_source_customer_id and s.is_primary
          and exists (select 1 from public.customer_contact_methods t
                       where t.tenant_id=v_tenant and t.customer_id=p_target_customer_id
                         and t.contact_method_type_code=s.contact_method_type_code and t.is_primary);

       for r in
           select cl.relname as tbl,
                  max(a.attname) filter (where fa.attname = 'id') as customer_col,
                  max(a.attname) filter (where fa.attname = 'tenant_id') as tenant_col
           from pg_constraint c
           join pg_class cl on cl.oid = c.conrelid
           join pg_namespace n on n.oid = cl.relnamespace
           join unnest(c.conkey) with ordinality lk(attnum,ord) on true
           join unnest(c.confkey) with ordinality fk(attnum,ord) on fk.ord=lk.ord
           join pg_attribute a on a.attrelid=c.conrelid and a.attnum=lk.attnum
           join pg_attribute fa on fa.attrelid=c.confrelid and fa.attnum=fk.attnum
           where c.contype='f' and c.confrelid='public.customers'::regclass
             -- ADR-0019's documented exclusions: the merge record itself, and consent evidence, which is
             -- never rewritten -- `app.customer_consent_status` follows the merge record instead (PH8-4).
             and n.nspname='public' and cl.relname not in ('customer_identity_merges', 'customer_consents')
           group by c.oid,cl.relname
       loop
           if r.customer_col is null then
               raise exception 'merge aborted: the foreign key on public.% has no column referencing customers.id', r.tbl;
           end if;
           v_sql := format('update public.%I set %I=$1 where %I=$2',r.tbl,r.customer_col,r.customer_col);
           if r.tenant_col is not null then
               v_sql := v_sql || format(' and %I=$3',r.tenant_col);
               execute v_sql using p_target_customer_id,p_source_customer_id,v_tenant;
           else
               execute v_sql using p_target_customer_id,p_source_customer_id;
           end if;
       end loop;
       insert into public.customer_identity_merges(tenant_id,source_customer_id,target_customer_id,merged_by,reason)
       values(v_tenant,p_source_customer_id,p_target_customer_id,v_actor,p_reason);
       update public.customers set is_archived=true,archived_at=now(),archived_by=v_actor,
         archive_reason=coalesce(p_reason,'merged into '||p_target_customer_id::text),updated_at=now()
         where id=p_source_customer_id;
       perform app.record_event(v_tenant,'customer_identity_merged','customer',p_target_customer_id,v_actor,null,null,p_reason,
         jsonb_build_object('source_customer_id',p_source_customer_id,'target_customer_id',p_target_customer_id),'critical');
       return p_target_customer_id;
   end;
   $function$
   ;
   ```

   The resulting file's Git blob is 890bba02bf02291768805faac2ecb693146af9a8.

2. Check whether `supabase/tests/209_account_control_follows_the_org_chart_test.sql` contains `-- pgTAP: account control follows the organisation chart (SPEC-356, G19).`; if so record Already Applied when its Git blob is a876f936222a1c17c0715b7eb913e11b0f7e33ac, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of account control down the chart: roles, placement, suspension, password and TOTP reset requests, rival tenants and the rate limit), and change nothing else:

   ```text
   -- pgTAP: account control follows the organisation chart (SPEC-356, G19).
   --
   -- FOUND: every MANAGE_USERS holder could act on every member of the tenant whose role keys it held: a department
   -- manager on a member of another branch, a branch manager on a peer branch manager, an administrator on itself. The
   -- owner's order of 2026-12-08: control flows downward only, owner over ceo, ceo over branch managers, branch managers
   -- over department managers, department managers over the staff of their own department; suspending an account and
   -- resetting its password or TOTP follow the same chart.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS REPLAY
   -- G19: rank (a role at or above the caller's), reach (a member outside the caller's branch or department), self (own
   -- roles, own suspension, own move), scope (a grant or a placement outside the caller's part), onboarding (an unplaced
   -- newcomer), the security door (suspend, unsuspend, reset_mfa, reset_password) under the same bounds, its audit
   -- events, its rate limit, a plain employee and a rival tenant.
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(44);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;
   create function pg_temp.try_text(p_sql text) returns text language plpgsql as $$
   declare v text;
   begin
     execute p_sql into v;
     return coalesce(v, '<null>');
   exception when others then
     return 'ERROR ' || sqlstate || ': ' || sqlerrm;
   end $$;

   insert into auth.users (id, email) values
     ('c2090000-0000-0000-0000-0000000000a1','owner209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a2','ceo209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a3','bma209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a4','bmb209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a5','dma209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a6','dmb209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a7','empa209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a8','empb209@example.com'),
     ('c2090000-0000-0000-0000-0000000000a9','empa2209@example.com'),
     ('c2090000-0000-0000-0000-0000000000b1','rival209@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2090000-0000-0000-0000-000000000001','Chart Travel','chart-travel-209','active'),
     ('c2090000-0000-0000-0000-000000000002','Rival Travel','rival-travel-209','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-000000000001','Alexandria','alexandria-209'),
     ('c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-000000000001','Beni Suef','beni-suef-209'),
     ('c2090000-0000-0000-0000-00000000000c','c2090000-0000-0000-0000-000000000002','Siwa','siwa-209');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2090000-0000-0000-0000-0000000000c1','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
     ('c2090000-0000-0000-0000-0000000000c4','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-00000000000a','operations','Alexandria Operations'),
     ('c2090000-0000-0000-0000-0000000000c2','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-00000000000b','sales','Beni Suef Sales'),
     ('c2090000-0000-0000-0000-0000000000c3','c2090000-0000-0000-0000-000000000002','c2090000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   -- The newcomer is invited and not yet bound to a sign-in identity: no auth_user_id, no role, no placement.
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2090000-0000-0000-0000-000000000011','c2090000-0000-0000-0000-000000000001','Owner','owner209@example.com',true,'c2090000-0000-0000-0000-0000000000a1'),
     ('c2090000-0000-0000-0000-000000000012','c2090000-0000-0000-0000-000000000001','Chief','ceo209@example.com',true,'c2090000-0000-0000-0000-0000000000a2'),
     ('c2090000-0000-0000-0000-000000000013','c2090000-0000-0000-0000-000000000001','Manager A','bma209@example.com',true,'c2090000-0000-0000-0000-0000000000a3'),
     ('c2090000-0000-0000-0000-000000000014','c2090000-0000-0000-0000-000000000001','Manager B','bmb209@example.com',true,'c2090000-0000-0000-0000-0000000000a4'),
     ('c2090000-0000-0000-0000-000000000015','c2090000-0000-0000-0000-000000000001','Head A','dma209@example.com',true,'c2090000-0000-0000-0000-0000000000a5'),
     ('c2090000-0000-0000-0000-000000000016','c2090000-0000-0000-0000-000000000001','Head B','dmb209@example.com',true,'c2090000-0000-0000-0000-0000000000a6'),
     ('c2090000-0000-0000-0000-000000000017','c2090000-0000-0000-0000-000000000001','Staff A','empa209@example.com',true,'c2090000-0000-0000-0000-0000000000a7'),
     ('c2090000-0000-0000-0000-000000000018','c2090000-0000-0000-0000-000000000001','Staff B','empb209@example.com',true,'c2090000-0000-0000-0000-0000000000a8'),
     ('c2090000-0000-0000-0000-000000000019','c2090000-0000-0000-0000-000000000001','Staff A2','empa2209@example.com',true,'c2090000-0000-0000-0000-0000000000a9'),
     ('c2090000-0000-0000-0000-00000000001a','c2090000-0000-0000-0000-000000000001','Newcomer','new209@example.com',true,null),
     ('c2090000-0000-0000-0000-000000000021','c2090000-0000-0000-0000-000000000002','Rival','rival209@example.com',true,'c2090000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000011','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000012','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000013','c2090000-0000-0000-0000-00000000000a',null,true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000014','c2090000-0000-0000-0000-00000000000b',null,true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000015','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000016','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2',true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000017','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000018','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2',true),
     ('c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000019','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1',true),
     ('c2090000-0000-0000-0000-000000000002','c2090000-0000-0000-0000-000000000021','c2090000-0000-0000-0000-00000000000c','c2090000-0000-0000-0000-0000000000c3',true);
   -- Session-less, as provision_tenant and the seeds write: the guards exempt it.
   insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select v.id, v.tid, v.uid, r.id, v.scope, v.bid, v.did
   from (values
     ('c2090000-0000-0000-0000-000000000031'::uuid,'c2090000-0000-0000-0000-000000000001'::uuid,'c2090000-0000-0000-0000-000000000011'::uuid,'owner','tenant',null::uuid,null::uuid),
     ('c2090000-0000-0000-0000-000000000032','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000012','ceo','tenant',null,null),
     ('c2090000-0000-0000-0000-000000000033','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000013','branch_manager','branch','c2090000-0000-0000-0000-00000000000a',null),
     ('c2090000-0000-0000-0000-000000000034','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000014','branch_manager','branch','c2090000-0000-0000-0000-00000000000b',null),
     ('c2090000-0000-0000-0000-000000000035','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000015','department_manager','department','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1'),
     ('c2090000-0000-0000-0000-000000000036','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000016','department_manager','department','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2'),
     ('c2090000-0000-0000-0000-000000000037','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000017','employee','department','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1'),
     ('c2090000-0000-0000-0000-000000000038','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000018','employee','department','c2090000-0000-0000-0000-00000000000b','c2090000-0000-0000-0000-0000000000c2'),
     ('c2090000-0000-0000-0000-000000000039','c2090000-0000-0000-0000-000000000001','c2090000-0000-0000-0000-000000000019','employee','department','c2090000-0000-0000-0000-00000000000a','c2090000-0000-0000-0000-0000000000c1'),
     ('c2090000-0000-0000-0000-000000000041','c2090000-0000-0000-0000-000000000002','c2090000-0000-0000-0000-000000000021','owner','tenant',null,null)
   ) as v(id, tid, uid, role_code, scope, bid, did)
   join public.roles r on r.code = v.role_code;

   select ok(exists (select 1 from public.catalog_values where tenant_id is null and catalog_type_code = 'event_type' and code = 'totp_reset'),
             'a TOTP reset has its own audit event type');

   -- The department manager of Alexandria Sales.
   select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a5');
   set local role authenticated;

   select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'senior_employee', 'department',
                                                     'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                   'a department manager grants a staff role inside its own department');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000018', 'employee', 'department',
                                                      'c2090000-0000-0000-0000-00000000000b', 'c2090000-0000-0000-0000-0000000000c2') $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a department manager does not reach a member of another branch');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'department_manager', 'department',
                                                      'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                    '42501', 'permission denied: the department_manager role is not below yours',
                    'a department manager does not grant its own rank');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'employee') $$,
                    '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                    'a department manager does not grant a tenant-wide role');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'employee', 'department',
                                                      'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c4') $$,
                    '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                    'a department manager does not grant a role in another department of its branch');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000015', 'senior_employee', 'department',
                                                      'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                    '42501', 'permission denied: you do not change your own roles',
                    'a manager does not change its own roles');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000013', 'reset_password') $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a department manager does not reset its branch manager''s password');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000015', 'suspend') $$,
                    '42501', 'permission denied: you do not change your own account security here',
                    'the security door refuses the caller''s own account');
   select throws_ok($$ update public.users set is_active = false where id = 'c2090000-0000-0000-0000-000000000015' $$,
                    '42501', 'permission denied: you do not suspend or restore yourself',
                    'the table path refuses self-suspension too');
   select lives_ok($$ update public.users set full_name = 'Head A (Sales)' where id = 'c2090000-0000-0000-0000-000000000015' $$,
                   'a manager still edits its own profile');
   select lives_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000019', 'suspend') $$,
                   'a department manager suspends a member of its department');
   select is((select is_active from public.users where id = 'c2090000-0000-0000-0000-000000000019'), false,
             'the suspension turns the membership off');
   select lives_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000019', 'unsuspend') $$,
                   'a department manager restores a member of its department');
   select is((select is_active from public.users where id = 'c2090000-0000-0000-0000-000000000019'), true,
             'the restoration turns the membership back on');
   select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_mfa')::text $q$),
             'c2090000-0000-0000-0000-0000000000a7',
             'a TOTP reset passes the check and names the sign-in identity the server acts on');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'delete') $$,
                    '22023', null, 'an unknown action is refused');
   select lives_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                      values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-00000000001a',
                              'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1', true) $$,
                   'a department manager places an unplaced newcomer into its own department');
   select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-00000000001a', 'employee', 'department',
                                                     'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1') $$,
                   'and grants the newcomer a staff role there');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-00000000001a', 'reset_password') $$,
                    'P0001', 'the user has no sign-in identity yet', 'a reset needs a bound sign-in identity');
   select throws_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                       values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000018',
                               'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c1', false) $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a department manager does not pull a member of another branch into its department');
   select throws_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                       values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000015',
                               'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c4', false) $$,
                    '42501', 'permission denied: you do not move yourself', 'a manager does not move itself');
   select throws_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                       select 'c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000018', p.id, 'grant', 'pgTAP 209'
                       from public.permissions p where p.key = 'VIEW_DEPARTMENT_QUEUE' $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a key override follows the same chart');
   select lives_ok($$ insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
                      select 'c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000017', p.id, 'grant', 'pgTAP 209'
                      from public.permissions p where p.key = 'VIEW_DEPARTMENT_QUEUE' $$,
                   'a department manager sets a key override on its own staff');
   -- Rate limit: suspend, unsuspend and reset_mfa above already count 3 of the caller's 20 in ten minutes.
   select lives_ok($$ do $d$ begin
                        for i in 1..17 loop
                          perform public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_password');
                        end loop;
                      end $d$ $$,
                   'twenty account security actions in ten minutes pass');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_password') $$,
                    'PT429', null, 'the twenty-first in ten minutes is refused as too many requests');

   -- The branch manager of Alexandria.
   reset role;
   select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a3');
   set local role authenticated;

   select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000019', 'department_manager', 'department',
                                                     'c2090000-0000-0000-0000-00000000000a', 'c2090000-0000-0000-0000-0000000000c4') $$,
                   'a branch manager appoints a department manager anywhere in its branch');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000018', 'employee', 'branch',
                                                      'c2090000-0000-0000-0000-00000000000b', null) $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a branch manager does not reach another branch');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'branch_manager', 'branch',
                                                      'c2090000-0000-0000-0000-00000000000a', null) $$,
                    '42501', 'permission denied: the branch_manager role is not below yours',
                    'a branch manager does not grant its own rank');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000017', 'employee') $$,
                    '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                    'a branch manager does not grant a tenant-wide role');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000012', 'reset_password') $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a branch manager does not act on the ceo');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000014', 'suspend') $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'a branch manager does not suspend a peer branch manager');
   select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000015', 'reset_password')::text $q$),
             'c2090000-0000-0000-0000-0000000000a5',
             'a branch manager resets the password of a department manager in its branch');
   select throws_ok($$ update public.users set is_active = false where id = 'c2090000-0000-0000-0000-000000000018' $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'the table path follows the chart: a branch manager does not suspend staff of another branch');
   select throws_ok($$ insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
                       values ('c2090000-0000-0000-0000-000000000001', 'c2090000-0000-0000-0000-000000000017',
                               'c2090000-0000-0000-0000-00000000000b', 'c2090000-0000-0000-0000-0000000000c2', false) $$,
                    '42501', 'permission denied: the scope is outside the part of the organisation you manage',
                    'a branch manager does not place its staff into another branch');

   -- The ceo.
   reset role;
   select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a2');
   set local role authenticated;

   select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000014', 'reset_mfa')::text $q$),
             'c2090000-0000-0000-0000-0000000000a4', 'the ceo resets the TOTP of a branch manager');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000011', 'suspend') $$,
                    '42501', 'permission denied: the user is outside the part of the organisation you manage',
                    'the ceo does not suspend the owner');
   select throws_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000013', 'ceo') $$,
                    '42501', 'permission denied: the ceo role is not below yours', 'the ceo does not appoint another ceo');
   select lives_ok($$ select public.assign_user_role('c2090000-0000-0000-0000-000000000016', 'branch_manager', 'branch',
                                                     'c2090000-0000-0000-0000-00000000000b', null) $$,
                   'the ceo appoints a branch manager in any branch');

   -- The owner.
   reset role;
   select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select is(pg_temp.try_text($q$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000012', 'reset_password')::text $q$),
             'c2090000-0000-0000-0000-0000000000a2', 'the owner resets the ceo''s password');
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000011', 'reset_mfa') $$,
                    '42501', 'permission denied: you do not change your own account security here',
                    'the owner does not reset its own TOTP through the door');

   -- A rival owner and a plain employee.
   reset role;
   select pg_temp.as_user('c2090000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'suspend') $$,
                    'P0001', 'target user is not in your tenant', 'a rival tenant''s owner does not reach this tenant');

   reset role;
   select pg_temp.as_user('c2090000-0000-0000-0000-0000000000a8');
   set local role authenticated;
   select throws_ok($$ select public.request_user_security_action('c2090000-0000-0000-0000-000000000017', 'reset_password') $$,
                    '42501', 'permission denied: MANAGE_USERS', 'a plain employee holds no account control');

   -- Audit.
   reset role;
   select is((select count(*)::int from public.events
              where tenant_id = 'c2090000-0000-0000-0000-000000000001' and event_type_code = 'totp_reset'
                and severity_code = 'security' and entity_id = 'c2090000-0000-0000-0000-000000000017'
                and actor_user_id = 'c2090000-0000-0000-0000-000000000015'),
             1, 'each TOTP reset leaves a security event naming the actor');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is a876f936222a1c17c0715b7eb913e11b0f7e33ac.

3. Check whether `supabase/tests/210_customers_stay_inside_their_branch_test.sql` contains `-- pgTAP: customers stay inside their branch (SPEC-356, G26).`; if so record Already Applied when its Git blob is cd5d96321641d9489cddaffade1e7535950db34d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of branch customers: each branch sees only its customers and their child rows, the company manager sees both, only a company-wide reader moves a customer), and change nothing else:

   ```text
   -- pgTAP: customers stay inside their branch (SPEC-356, G26).
   --
   -- FOUND: the customer record and every row hung on it were scoped to the tenant only: a member of one branch read,
   -- searched and changed the customers of every other branch, and the definer functions (credit, consent, merge)
   -- trusted the tenant alone. The owner's order of 2026-12-08: each branch is independent, branches neither see nor
   -- control one another, and only the company manager sees both branches, together or apart.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
   -- G26: the customer carries its branch (derived on insert, backfilled from where it was first registered); a member
   -- reads only the customers of its own branches; the rows hung on a customer (contact methods, identity signals,
   -- notes, tags, passengers, consents, merges, events) follow the customer; the duplicate search follows it; the
   -- definer functions refuse a customer outside the caller's branches; a customer moves between branches only through
   -- reassign_customer_branch, by a company-wide manager, inside the tenant, with an audit event; a customer with no
   -- branch is visible company-wide only (fail closed); a rival tenant sees nothing.
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim. pg_temp.try_text keeps a missing column
   -- or function a failed check instead of an aborted run, so the red run reports every check.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(48);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;
   create function pg_temp.try_text(p_sql text) returns text language plpgsql as $$
   declare v text;
   begin
     execute p_sql into v;
     return coalesce(v, '<null>');
   exception when others then
     return 'ERROR ' || sqlstate || ': ' || sqlerrm;
   end $$;

   insert into auth.users (id, email) values
     ('c2100000-0000-0000-0000-0000000000a1','owner210@example.com'),
     ('c2100000-0000-0000-0000-0000000000a2','ceo210@example.com'),
     ('c2100000-0000-0000-0000-0000000000a3','bma210@example.com'),
     ('c2100000-0000-0000-0000-0000000000a4','bmb210@example.com'),
     ('c2100000-0000-0000-0000-0000000000a7','empa210@example.com'),
     ('c2100000-0000-0000-0000-0000000000a8','empb210@example.com'),
     ('c2100000-0000-0000-0000-0000000000b1','rival210@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2100000-0000-0000-0000-000000000001','Branch Travel','branch-travel-210','active'),
     ('c2100000-0000-0000-0000-000000000002','Rival Travel','rival-travel-210','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-000000000001','Alexandria','alexandria-210'),
     ('c2100000-0000-0000-0000-00000000000b','c2100000-0000-0000-0000-000000000001','Beni Suef','beni-suef-210'),
     ('c2100000-0000-0000-0000-00000000000c','c2100000-0000-0000-0000-000000000002','Siwa','siwa-210');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2100000-0000-0000-0000-0000000000c1','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
     ('c2100000-0000-0000-0000-0000000000c2','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-00000000000b','sales','Beni Suef Sales'),
     ('c2100000-0000-0000-0000-0000000000c3','c2100000-0000-0000-0000-000000000002','c2100000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2100000-0000-0000-0000-000000000011','c2100000-0000-0000-0000-000000000001','Owner','owner210@example.com',true,'c2100000-0000-0000-0000-0000000000a1'),
     ('c2100000-0000-0000-0000-000000000012','c2100000-0000-0000-0000-000000000001','Chief','ceo210@example.com',true,'c2100000-0000-0000-0000-0000000000a2'),
     ('c2100000-0000-0000-0000-000000000013','c2100000-0000-0000-0000-000000000001','Manager A','bma210@example.com',true,'c2100000-0000-0000-0000-0000000000a3'),
     ('c2100000-0000-0000-0000-000000000014','c2100000-0000-0000-0000-000000000001','Manager B','bmb210@example.com',true,'c2100000-0000-0000-0000-0000000000a4'),
     ('c2100000-0000-0000-0000-000000000017','c2100000-0000-0000-0000-000000000001','Staff A','empa210@example.com',true,'c2100000-0000-0000-0000-0000000000a7'),
     ('c2100000-0000-0000-0000-000000000018','c2100000-0000-0000-0000-000000000001','Staff B','empb210@example.com',true,'c2100000-0000-0000-0000-0000000000a8'),
     ('c2100000-0000-0000-0000-000000000021','c2100000-0000-0000-0000-000000000002','Rival','rival210@example.com',true,'c2100000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000011','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1',true),
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000012','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1',true),
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000013','c2100000-0000-0000-0000-00000000000a',null,true),
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000014','c2100000-0000-0000-0000-00000000000b',null,true),
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000017','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1',true),
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000018','c2100000-0000-0000-0000-00000000000b','c2100000-0000-0000-0000-0000000000c2',true),
     ('c2100000-0000-0000-0000-000000000002','c2100000-0000-0000-0000-000000000021','c2100000-0000-0000-0000-00000000000c','c2100000-0000-0000-0000-0000000000c3',true);
   insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select v.id, v.tid, v.uid, r.id, v.scope, v.bid, v.did
   from (values
     ('c2100000-0000-0000-0000-000000000031'::uuid,'c2100000-0000-0000-0000-000000000001'::uuid,'c2100000-0000-0000-0000-000000000011'::uuid,'owner','tenant',null::uuid,null::uuid),
     ('c2100000-0000-0000-0000-000000000032','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000012','ceo','tenant',null,null),
     ('c2100000-0000-0000-0000-000000000033','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000013','branch_manager','branch','c2100000-0000-0000-0000-00000000000a',null),
     ('c2100000-0000-0000-0000-000000000034','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000014','branch_manager','branch','c2100000-0000-0000-0000-00000000000b',null),
     ('c2100000-0000-0000-0000-000000000037','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000017','employee','department','c2100000-0000-0000-0000-00000000000a','c2100000-0000-0000-0000-0000000000c1'),
     ('c2100000-0000-0000-0000-000000000038','c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-000000000018','employee','department','c2100000-0000-0000-0000-00000000000b','c2100000-0000-0000-0000-0000000000c2'),
     ('c2100000-0000-0000-0000-000000000041','c2100000-0000-0000-0000-000000000002','c2100000-0000-0000-0000-000000000021','owner','tenant',null,null)
   ) as v(id, tid, uid, role_code, scope, bid, did)
   join public.roles r on r.code = v.role_code;
   -- Manager A holds the merge key by a personal grant, so the merge check proves the branch bound, not the key.
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason, created_by)
   select 'c2100000-0000-0000-0000-000000000001', 'c2100000-0000-0000-0000-000000000013', p.id, 'grant',
          'G26 fixture: merge key without company-wide read', 'c2100000-0000-0000-0000-000000000011'
   from public.permissions p where p.key = 'MERGE_CUSTOMER_IDENTITY';

   -- Customers, written session-less as the seeds and imports write them. d1 in A, d2 in B, d3 with no branch,
   -- d4 the rival's, d5 an archived B identity merged into d2.
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone, first_registered_branch_id) values
     ('c2100000-0000-0000-0000-0000000000d1','c2100000-0000-0000-0000-000000000001','person','Customer A','+201000021001','c2100000-0000-0000-0000-00000000000a'),
     ('c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-000000000001','person','Customer B','+201000021002','c2100000-0000-0000-0000-00000000000b'),
     ('c2100000-0000-0000-0000-0000000000d3','c2100000-0000-0000-0000-000000000001','person','Customer Nowhere','+201000021003',null),
     ('c2100000-0000-0000-0000-0000000000d4','c2100000-0000-0000-0000-000000000002','person','Customer Siwa','+201000021004','c2100000-0000-0000-0000-00000000000c'),
     ('c2100000-0000-0000-0000-0000000000d5','c2100000-0000-0000-0000-000000000001','person','Customer B Old','+201000021005','c2100000-0000-0000-0000-00000000000b');
   update public.customers set is_archived = true, archived_at = now(), archive_reason = 'merged into Customer B'
    where id = 'c2100000-0000-0000-0000-0000000000d5';
   insert into public.customer_identity_merges (tenant_id, source_customer_id, target_customer_id, reason) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d5','c2100000-0000-0000-0000-0000000000d2','G26 fixture');
   insert into public.customer_contact_methods (tenant_id, customer_id, contact_method_type_code, value, is_primary) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','primary_phone','+201000021002',true);
   insert into public.customer_identity_signals (tenant_id, customer_id, signal_type_code, signal_value) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','phone','+201000021002');
   insert into public.customer_notes (tenant_id, customer_id, note_text) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','Prefers morning calls');
   insert into public.customer_tags (tenant_id, customer_id, tag_code) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','vip');
   insert into public.passengers (tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','Mona','Beni','Mona Beni','adult');
   insert into public.customer_consents (tenant_id, customer_id, purpose_code, consent_status_code, channel_code) values
     ('c2100000-0000-0000-0000-000000000001','c2100000-0000-0000-0000-0000000000d2','ad_user_data','granted','phone');

   -- Shape: the column, the event type, the backfill and the fail-closed default.
   select has_column('public', 'customers', 'branch_id', 'a customer carries the branch it belongs to');
   select ok(exists (select 1 from public.catalog_values where tenant_id is null and catalog_type_code = 'event_type'
                     and code = 'customer_branch_reassigned'), 'moving a customer between branches has its own event type');
   select is(pg_temp.try_text($$ select count(*)::text from public.customers
                                 where branch_id is null and first_registered_branch_id is not null $$), '0',
             'every customer that was first registered in a branch belongs to that branch');
   select is(pg_temp.try_text($$ select branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d1' $$),
             'c2100000-0000-0000-0000-00000000000a', 'a customer written without a branch takes the branch it was first registered in');
   select is(pg_temp.try_text($$ select branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d3' $$),
             '<null>', 'a customer with no known branch stays without one');

   -- A member of branch A.
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a7');
   set local role authenticated;

   select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid) $$,
                     'a branch member reads only the customers of its branch, not another branch nor one without a branch');
   select is_empty($$ select * from public.find_customer_duplicates(p_phone => '+201000021002') $$,
                   'the duplicate search does not reveal a customer of another branch');
   select results_eq($$ select customer_id from public.find_customer_duplicates(p_phone => '+201000021001') $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid) $$,
                     'the duplicate search still finds a customer of its own branch');
   select is_empty($$ select 1 from public.customer_contact_methods where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the contact methods of another branch''s customer stay hidden');
   select is_empty($$ select 1 from public.customer_identity_signals where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the identity signals of another branch''s customer stay hidden');
   select is_empty($$ select 1 from public.customer_notes where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the notes of another branch''s customer stay hidden');
   select is_empty($$ select 1 from public.customer_tags where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the tags of another branch''s customer stay hidden');
   select is_empty($$ select 1 from public.passengers where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the passengers of another branch''s customer stay hidden');
   select is_empty($$ select 1 from public.customer_consents where customer_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the consents of another branch''s customer stay hidden');
   select is_empty($$ select 1 from public.customer_identity_merges
                      where target_customer_id = 'c2100000-0000-0000-0000-0000000000d2'
                         or source_customer_id = 'c2100000-0000-0000-0000-0000000000d5' $$,
                   'the merge history of another branch''s customer stays hidden');
   select is_empty($$ select 1 from public.events where entity_type = 'customer'
                      and entity_id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'the history events of another branch''s customer stay hidden');
   select lives_ok($$ update public.customers set full_name = 'Taken Over' where id = 'c2100000-0000-0000-0000-0000000000d2' $$,
                   'an update aimed at another branch''s customer raises nothing it could learn from');
   select throws_ok($$ select public.add_customer_note('c2100000-0000-0000-0000-0000000000d2', 'Call me') $$,
                    'customer is not in your tenant', 'a note cannot be added to another branch''s customer');
   select throws_ok($$ select * from public.customer_credit('c2100000-0000-0000-0000-0000000000d2') $$,
                    '42501', 'customer is outside your branches',
                    'the credit reader refuses a customer of another branch');
   select throws_ok($$ select public.record_customer_consent('c2100000-0000-0000-0000-0000000000d2', 'ad_user_data', 'denied', 'phone') $$,
                    '42501', 'customer is outside your branches',
                    'a consent cannot be recorded for a customer of another branch');
   select throws_ok($$ select public.create_customer('person', 'Planted B', p_primary_phone => '+201000021006',
                                                     p_branch_id => 'c2100000-0000-0000-0000-00000000000b') $$,
                    '42501', 'new row violates row-level security policy for table "customers"',
                    'a branch member cannot create a customer inside another branch');
   select lives_ok($$ select public.create_customer('person', 'Walk In A', p_primary_phone => '+201000021007') $$,
                   'a branch member creates a customer without naming a branch');
   select is(pg_temp.try_text($$ select branch_id::text from public.customers where full_name = 'Walk In A' $$),
             'c2100000-0000-0000-0000-00000000000a', 'and that customer belongs to the member''s own branch');
   select throws_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000b') $$,
                    '42501', 'permission denied: VIEW_ALL_BRANCHES',
                    'a branch member cannot move a customer to another branch');
   select throws_ok($$ update public.customers set branch_id = 'c2100000-0000-0000-0000-00000000000b'
                       where id = 'c2100000-0000-0000-0000-0000000000d1' $$,
                    '42501', 'only a company-wide manager may move a customer between branches',
                    'nor by writing the branch directly');

   reset role;
   select is((select full_name from public.customers where id = 'c2100000-0000-0000-0000-0000000000d2'), 'Customer B',
             'the update aimed at another branch''s customer changed nothing');

   -- The manager of branch A, who holds the merge key.
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a3');
   set local role authenticated;

   select results_eq($$ select id from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                        'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                        'c2100000-0000-0000-0000-0000000000d5') order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid) $$,
                     'a branch manager reads only the customers of its own branch');
   select throws_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000b') $$,
                    '42501', 'permission denied: VIEW_ALL_BRANCHES',
                    'a branch manager cannot move a customer to another branch');
   select throws_ok($$ select public.merge_customer_identity('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-0000000000d2') $$,
                    '42501', 'customer is outside your branches',
                    'a merge key does not reach into another branch as the surviving customer');
   select throws_ok($$ select public.merge_customer_identity('c2100000-0000-0000-0000-0000000000d2', 'c2100000-0000-0000-0000-0000000000d1') $$,
                    '42501', 'customer is outside your branches',
                    'nor as the customer merged away');

   -- A member and the manager of branch B: the positive control.
   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a8');
   set local role authenticated;

   select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d2'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                     'a member of branch B reads the customers of branch B');
   select results_eq($$ select (select count(*) from public.customer_contact_methods where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                               (select count(*) from public.customer_identity_signals where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                               (select count(*) from public.customer_notes where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                               (select count(*) from public.customer_tags where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                               (select count(*) from public.passengers where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                               (select count(*) from public.customer_consents where customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int,
                               (select count(*) from public.customer_identity_merges where target_customer_id = 'c2100000-0000-0000-0000-0000000000d2')::int $$,
                     $$ values (1, 1, 1, 1, 1, 1, 1) $$,
                     'and every row hung on its customer');
   select results_eq($$ select customer_id from public.find_customer_duplicates(p_phone => '+201000021002') $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d2'::uuid) $$,
                     'and finds its customer in the duplicate search');

   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a4');
   set local role authenticated;

   select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d2'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                     'the manager of branch B reads the customers of branch B only');

   -- The company manager sees both branches and moves a customer.
   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a2');
   set local role authenticated;

   select results_eq($$ select id from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                        'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                        'c2100000-0000-0000-0000-0000000000d5') order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid), ('c2100000-0000-0000-0000-0000000000d2'::uuid),
                               ('c2100000-0000-0000-0000-0000000000d3'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                     'the company manager reads the customers of every branch and those without one');
   select throws_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000c') $$,
                    'branch is not in your tenant',
                    'the company manager cannot move a customer into another tenant''s branch');
   select lives_ok($$ select public.reassign_customer_branch('c2100000-0000-0000-0000-0000000000d1', 'c2100000-0000-0000-0000-00000000000b') $$,
                   'the company manager moves a customer from branch A to branch B');
   select is(pg_temp.try_text($$ select branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d1' $$),
             'c2100000-0000-0000-0000-00000000000b', 'the customer now belongs to branch B');
   select is((select count(*)::int from public.events where event_type_code = 'customer_branch_reassigned'
                and entity_type = 'customer' and entity_id = 'c2100000-0000-0000-0000-0000000000d1'
                and actor_user_id = 'c2100000-0000-0000-0000-000000000012'), 1,
             'the move is recorded once, with the company manager as its actor');
   select is(pg_temp.try_text($$ select first_registered_branch_id::text from public.customers where id = 'c2100000-0000-0000-0000-0000000000d1' $$),
             'c2100000-0000-0000-0000-00000000000a', 'the branch that first registered the customer is kept');

   -- After the move the old branch loses the customer and the new branch gains it.
   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a7');
   set local role authenticated;

   select is_empty($$ select 1 from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                      'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                      'c2100000-0000-0000-0000-0000000000d5') $$,
                   'after the move the member of branch A no longer reads the moved customer');
   select is_empty($$ select 1 from public.events where entity_type = 'customer'
                      and entity_id = 'c2100000-0000-0000-0000-0000000000d1' $$,
                   'nor its history');

   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a4');
   set local role authenticated;

   select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid), ('c2100000-0000-0000-0000-0000000000d2'::uuid),
                               ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                     'and the manager of branch B reads it');

   -- The owner, then the rival tenant.
   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select results_eq($$ select id from public.customers where id in ('c2100000-0000-0000-0000-0000000000d1',
                        'c2100000-0000-0000-0000-0000000000d2','c2100000-0000-0000-0000-0000000000d3',
                        'c2100000-0000-0000-0000-0000000000d5') order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d1'::uuid), ('c2100000-0000-0000-0000-0000000000d2'::uuid),
                               ('c2100000-0000-0000-0000-0000000000d3'::uuid), ('c2100000-0000-0000-0000-0000000000d5'::uuid) $$,
                     'the owner reads the customers of every branch');
   select lives_ok($$ select * from public.customer_credit('c2100000-0000-0000-0000-0000000000d2') $$,
                   'the owner reads the credit of a customer in any branch');

   reset role;
   select pg_temp.as_user('c2100000-0000-0000-0000-0000000000b1');
   set local role authenticated;

   select is_empty($$ select 1 from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000001' $$,
                   'a rival tenant reads no customer of the company');
   select throws_ok($$ select * from public.customer_credit('c2100000-0000-0000-0000-0000000000d2') $$,
                    '42501', 'customer is not in your tenant',
                    'and the credit reader still answers a rival with the tenant refusal');
   select results_eq($$ select id from public.customers where tenant_id = 'c2100000-0000-0000-0000-000000000002' order by id $$,
                     $$ values ('c2100000-0000-0000-0000-0000000000d4'::uuid) $$,
                     'the rival owner still reads its own customer');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is cd5d96321641d9489cddaffade1e7535950db34d.

4. Check whether `supabase/functions/user-security/index.ts` contains `// SPEC-356 G19 -- the account security door: suspend, unsuspend, password reset and TOTP reset.`; if so record Already Applied when its Git blob is 0aa465f6125f2594a8df556955815937c70decde, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the user-security Edge Function: the only holder of the Auth admin key, acting only after request_user_security_action admits the caller), and change nothing else:

   ```text
   // SPEC-356 G19 -- the account security door: suspend, unsuspend, password reset and TOTP reset.
   //
   //     THE DATABASE OWNS THE DECISION.   THIS FUNCTION OWNS THE AUTH ADMIN CALL.
   //
   // `public.request_user_security_action` decides everything, as the signed-in caller: the tenant, the
   // MANAGE_USERS key, the org chart (the target ranks below the caller and sits inside the caller's
   // units), nobody acting on themselves, and 20 requests per actor per 10 minutes (PT429 -> HTTP 429).
   // It records the request (and, for suspend and unsuspend, flips `users.is_active`, which cuts the
   // member's database access at once through `app.current_user_id`) and returns the target's auth user
   // id. Only then does this function touch Auth. It decides nothing itself: a second rule set out here
   // would be a second authorization system (canon 35).
   //
   // THE SECRET KEY. The Edge runtime injects `SUPABASE_SERVICE_ROLE_KEY` into this process. It is never
   // created by a person, stored in the repository or the database, returned to a caller or logged
   // (owner, 2026-12-08: no design that exposes a secret key). The caller's own JWT goes only to the RPC.
   //
   // WHAT EACH ACTION DOES AT AUTH:
   //   suspend         ban for 100 years (`ban_duration` '876000h'): no new sign-in, no token refresh.
   //   unsuspend       `ban_duration` 'none' lifts the ban (auth-js 2.119.0 AdminUserAttributes doc).
   //   reset_password  a recovery email to the member's own address. The manager never sees a password
   //                   or a link, so a reset cannot become a takeover.
   //   reset_mfa       every TOTP factor of the member is deleted; the member enrols again at next
   //                   sign-in, which the app requires for a high-risk role.
   //
   // RETRY. The database records the request before Auth is called. A failed Auth call returns 502 and
   // the request may be repeated: every Auth step is idempotent (ban again, unban again, another email,
   // no factors left to delete). The repeat counts toward the rate limit, which bounds a retry loop.

   import { createClient } from "jsr:@supabase/supabase-js@2";

   const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
   const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
   const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
   // Where the recovery email sends the member: the app's own confirm route, which verifies the token
   // hash on the server and opens the new-password page.
   const SITE_URL = Deno.env.get("ORVION_SITE_URL") ?? "http://127.0.0.1:3000";

   const ACTIONS = new Set(["suspend", "unsuspend", "reset_password", "reset_mfa"]);
   const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
   const BAN_FOR_GOOD = "876000h";

   function reply(status: number, body: Record<string, unknown>): Response {
     return new Response(JSON.stringify(body), {
       status,
       headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
     });
   }

   // The database's refusal, as HTTP. PostgREST already maps PT429 to 429; the codes are read here so
   // the reply does not depend on that mapping.
   function refusal(error: { code?: string; message?: string }): Response {
     const message = error.message ?? "refused";
     switch (error.code) {
       case "PT429":
         return reply(429, { error: "rate_limited", message });
       case "42501":
         return reply(403, { error: "forbidden", message });
       case "22023":
         return reply(400, { error: "invalid", message });
       case "PGRST301":
       case "PGRST302":
         return reply(401, { error: "unauthenticated", message: "sign in again" });
       default:
         return reply(400, { error: "refused", message });
     }
   }

   Deno.serve(async (req: Request) => {
     if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

     // The platform has verified that a project JWT is present (verify_jwt). Whose it is, and what they
     // may do, the database decides from that same token.
     const authorization = req.headers.get("Authorization") ?? "";
     if (!authorization.startsWith("Bearer ")) return reply(401, { error: "unauthenticated" });

     let input: { user_id?: unknown; action?: unknown };
     try {
       input = await req.json();
     } catch {
       return reply(400, { error: "invalid", message: "body is not JSON" });
     }
     const userId = typeof input.user_id === "string" ? input.user_id : "";
     const action = typeof input.action === "string" ? input.action : "";
     if (!UUID.test(userId) || !ACTIONS.has(action)) {
       return reply(400, { error: "invalid", message: "user_id (uuid) and action are required" });
     }

     const asCaller = createClient(SUPABASE_URL, ANON_KEY, {
       global: { headers: { Authorization: authorization } },
       auth: { persistSession: false, autoRefreshToken: false },
     });
     const { data: authUserId, error: denied } = await asCaller.rpc("request_user_security_action", {
       p_user_id: userId,
       p_action: action,
     });
     if (denied) return refusal(denied);
     if (typeof authUserId !== "string" || !UUID.test(authUserId)) {
       return reply(502, { error: "failed", message: "the database returned no sign-in identity" });
     }

     const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
       auth: { persistSession: false, autoRefreshToken: false },
     });

     try {
       if (action === "suspend" || action === "unsuspend") {
         const { error } = await admin.auth.admin.updateUserById(authUserId, {
           ban_duration: action === "suspend" ? BAN_FOR_GOOD : "none",
         });
         if (error) throw error;
       } else if (action === "reset_mfa") {
         const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: authUserId });
         if (error) throw error;
         for (const factor of data?.factors ?? []) {
           if (factor.factor_type !== "totp") continue;
           const { error: removeError } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId: authUserId });
           if (removeError) throw removeError;
         }
       } else {
         const { data, error } = await admin.auth.admin.getUserById(authUserId);
         if (error) throw error;
         const email = data.user?.email;
         if (!email) return reply(409, { error: "no_email", message: "the member has no email to send a reset to" });
         // Sent through the public recovery endpoint, so Auth's own email rate limit and template apply.
         const publicAuth = createClient(SUPABASE_URL, ANON_KEY, {
           auth: { persistSession: false, autoRefreshToken: false },
         });
         const { error: sendError } = await publicAuth.auth.resetPasswordForEmail(email, {
           redirectTo: `${SITE_URL}/auth/confirm`,
         });
         if (sendError) {
           if (sendError.status === 429) return reply(429, { error: "rate_limited", message: "too many emails; try again later" });
           throw sendError;
         }
       }
     } catch (e) {
       // The message names no key and no token; the Auth error text is about the request only.
       const message = e instanceof Error ? e.message : "auth admin call failed";
       console.error(`user-security ${action} failed: ${message}`);
       return reply(502, { error: "failed", message: "the account change was recorded but Auth did not apply it; try again" });
     }

     return reply(200, { ok: true, action });
   });
   ```

   The resulting file's Git blob is 0aa465f6125f2594a8df556955815937c70decde.

5. Check whether `supabase/templates/recovery.html` contains `<h2>Reset your ORVION password</h2>`; if so record Already Applied when its Git blob is 5304b46e5a06267035e3213861c10e106649dae9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the recovery email template carrying token_hash to the app's confirm route), and change nothing else:

   ```text
   <h2>Reset your ORVION password</h2>
   <p>Your company administrator asked for a password reset for this account. Follow the link to choose a new password. The link works once and expires in one hour.</p>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery">Choose a new password</a></p>
   <p>If you did not expect this, contact your administrator. Your current password keeps working until you choose a new one.</p>
   <hr>
   <div dir="rtl" lang="ar">
   <h2>إعادة تعيين كلمة مرور ORVION</h2>
   <p>طلب مسؤول شركتك إعادة تعيين كلمة المرور لهذا الحساب. اتبع الرابط لاختيار كلمة مرور جديدة. يعمل الرابط مرة واحدة وتنتهي صلاحيته خلال ساعة.</p>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery">اختر كلمة مرور جديدة</a></p>
   <p>إن لم تكن تتوقع هذه الرسالة فتواصل مع المسؤول. تبقى كلمة مرورك الحالية صالحة حتى تختار كلمة جديدة.</p>
   </div>
   ```

   The resulting file's Git blob is 5304b46e5a06267035e3213861c10e106649dae9.

6. Check whether `supabase/config.toml` contains `[auth.email.template.recovery]`; if so record Already Applied when its Git blob is 7ef6d29abb2c396805e9cc617bfb25f5870cce07, and otherwise stop and report. Otherwise make exactly this one edit (the recovery email template block (local stack)), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   # pass = "env(SENDGRID_API_KEY)"
   # admin_email = "admin@email.com"
   # sender_name = "Admin"

   ```
   insert
   ```text
   # Password recovery (SPEC-356): the link carries token_hash to the app's /auth/confirm route,
   # which calls verifyOtp server-side; the reset is started only by the user-security Edge Function.
   [auth.email.template.recovery]
   subject = "Reset your ORVION password"
   content_path = "./supabase/templates/recovery.html"

   ```

   The resulting file's Git blob is 7ef6d29abb2c396805e9cc617bfb25f5870cce07.

7. Check whether `supabase/tests/125_conversation_creation_parity_test.sql` contains `-- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.`; if so record Already Applied when its Git blob is 6ee3f17188f69d1846affbf00ae1f3e3ee820f45, and otherwise stop and report. Otherwise make exactly this one edit (the conversation parity test with its customer owned by the branch under test), each matched once, and change nothing else:

   a) replace the lines
   ```text
   insert into public.customers(id,tenant_id,customer_type_code,full_name,primary_phone) values
     ('a2190000-0000-0000-0000-0000000000c1','a2190000-0000-0000-0000-000000000001','person','CHAT1 Customer','+201000021900');
   ```
   with
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.
   insert into public.customers(id,tenant_id,customer_type_code,full_name,primary_phone,branch_id) values
     ('a2190000-0000-0000-0000-0000000000c1','a2190000-0000-0000-0000-000000000001','person','CHAT1 Customer','+201000021900','a2190000-0000-0000-0000-000000000002');
   ```

   The resulting file's Git blob is 6ee3f17188f69d1846affbf00ae1f3e3ee820f45.

8. Check whether `supabase/tests/149_a_service_request_begins_requested_under_its_creator_test.sql` contains `-- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.`; if so record Already Applied when its Git blob is 5168e0f26252b33673ddff8937d6ee422689d97e, and otherwise stop and report. Otherwise make exactly this one edit (the service request test with its customer owned by the branch under test), each matched once, and change nothing else:

   a) replace the lines
   ```text
   insert into public.customers(id,tenant_id,customer_type_code,full_name,primary_phone) values
     ('a3570000-0000-0000-0000-0000000000c1','a3570000-0000-0000-0000-000000000001','person','SR257 Customer','+201000025701');
   ```
   with
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.
   insert into public.customers(id,tenant_id,customer_type_code,full_name,primary_phone,branch_id) values
     ('a3570000-0000-0000-0000-0000000000c1','a3570000-0000-0000-0000-000000000001','person','SR257 Customer','+201000025701','a3570000-0000-0000-0000-000000000002');
   ```

   The resulting file's Git blob is 5168e0f26252b33673ddff8937d6ee422689d97e.

9. Check whether `supabase/tests/154_a_complaint_begins_new_under_its_creator_test.sql` contains `-- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.`; if so record Already Applied when its Git blob is 9cd0cf8c0b3650cc32eb797f54f74daa848fb7ae, and otherwise stop and report. Otherwise make exactly this one edit (the complaint test with its customer owned by the branch under test), each matched once, and change nothing else:

   a) replace the lines
   ```text
   insert into public.customers(id,tenant_id,customer_type_code,full_name,primary_phone) values
     ('a3620000-0000-0000-0000-0000000000c1','a3620000-0000-0000-0000-000000000001','person','C262 Customer','+201000026201');
   ```
   with
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.
   insert into public.customers(id,tenant_id,customer_type_code,full_name,primary_phone,branch_id) values
     ('a3620000-0000-0000-0000-0000000000c1','a3620000-0000-0000-0000-000000000001','person','C262 Customer','+201000026201','a3620000-0000-0000-0000-000000000002');
   ```

   The resulting file's Git blob is 9cd0cf8c0b3650cc32eb797f54f74daa848fb7ae.

10. Check whether `supabase/tests/38_class_a_events_test.sql` contains `-- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.`; if so record Already Applied when its Git blob is 3170c26f6259385a925926fbe0b5ca7e16cb080a, and otherwise stop and report. Otherwise make exactly this one edit (the class A events test with its customer owned by the branch under test), each matched once, and change nothing else:

   a) replace the lines
   ```text
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('38000000-0000-0000-0000-0000000000d1','38000000-0000-0000-0000-000000000001','person','WP2 Customer','+201009991111');
   ```
   with
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.
   insert into public.customers(id, tenant_id, customer_type_code, full_name, primary_phone,branch_id) values
     ('38000000-0000-0000-0000-0000000000d1','38000000-0000-0000-0000-000000000001','person','WP2 Customer','+201009991111','38000000-0000-0000-0000-00000000000a');
   ```

   The resulting file's Git blob is 3170c26f6259385a925926fbe0b5ca7e16cb080a.

11. Check whether `supabase/tests/163_the_consent_record_audit_test.sql` contains `-- SPEC-356 (G26): a customer belongs to one branch and only that branch's placed staff see it`; if so record Already Applied when its Git blob is bb4d9a46d7f930345acde2c1a6519128ac675005, and otherwise stop and report. Otherwise make exactly these 2 edits (the consent audit test under branch customers), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     ('16300000-0000-0000-0000-000000000021','16300000-0000-0000-0000-000000000002','Lapsed handler','lapsed@c163.test',true,'16300000-0000-0000-0000-0000000000a3');
   ```
   insert
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch and only that branch's placed staff see it; each tenant gets one
   -- branch, its handler is placed there and its customers are owned by it (the owner reads tenant-wide).
   insert into public.branches (id, tenant_id, name, slug) values
     ('16300000-0000-0000-0000-0000000000b1','16300000-0000-0000-0000-000000000001','Main','consent-main-163'),
     ('16300000-0000-0000-0000-0000000000b2','16300000-0000-0000-0000-000000000002','Main','lapsed-main-163');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, is_primary) values
     ('16300000-0000-0000-0000-000000000001','16300000-0000-0000-0000-000000000012','16300000-0000-0000-0000-0000000000b1',true),
     ('16300000-0000-0000-0000-000000000002','16300000-0000-0000-0000-000000000021','16300000-0000-0000-0000-0000000000b2',true);
   ```

   b) replace the lines
   ```text
   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('16300000-0000-0000-0000-0000000000d1','16300000-0000-0000-0000-000000000001','person','A'),
     ('16300000-0000-0000-0000-0000000000d2','16300000-0000-0000-0000-000000000001','person','B'),
     ('16300000-0000-0000-0000-0000000000d3','16300000-0000-0000-0000-000000000002','person','G');
   ```
   with
   ```text
   insert into public.customers (id, tenant_id, customer_type_code, full_name, branch_id) values
     ('16300000-0000-0000-0000-0000000000d1','16300000-0000-0000-0000-000000000001','person','A','16300000-0000-0000-0000-0000000000b1'),
     ('16300000-0000-0000-0000-0000000000d2','16300000-0000-0000-0000-000000000001','person','B','16300000-0000-0000-0000-0000000000b1'),
     ('16300000-0000-0000-0000-0000000000d3','16300000-0000-0000-0000-000000000002','person','G','16300000-0000-0000-0000-0000000000b2');
   ```

   The resulting file's Git blob is bb4d9a46d7f930345acde2c1a6519128ac675005.

12. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `39 until SPEC-356 began emitting`; if so record Already Applied when its Git blob is 2c5a36bdfd614b98d063c081f8162a39df702bd1, and otherwise stop and report. Otherwise make exactly these 3 edits (the ceiling inventory test counting the new emitted event), each matched once, and change nothing else:

   a) replace the line
   ```text
   --     Test 07 `<= 42`  -- 39 `event_type` codes named by no `app` function and no trigger (reserved vocabulary);
   ```
   with
   ```text
   --     Test 07 `<= 42`  -- 38 `event_type` codes named by no `app` function and no trigger (reserved vocabulary;
   --                         39 until SPEC-356 began emitting `password_reset` from the account security door);
   ```

   b) replace the line
   ```text
              ('password_changed'),('password_reset'),('supplier_assigned_to_booking_item'),('task_overdue'),
   ```
   with
   ```text
              ('password_changed'),('supplier_assigned_to_booking_item'),('task_overdue'),
   ```

   c) replace the line
   ```text
     'EC-7: the 39 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```
   with
   ```text
     'EC-7: the 38 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```

   The resulting file's Git blob is 2c5a36bdfd614b98d063c081f8162a39df702bd1.

13. Check whether `supabase/tests/189_a_contact_method_change_is_refused_at_the_update_door_test.sql` contains `-- SPEC-356: the row policy now admits a child row only when its customer is one the caller sees`; if so record Already Applied when its Git blob is 4de61faecb62c9936f388e4ebdb02ec57f532a36, and otherwise stop and report. Otherwise make exactly this one edit (the contact method test under the branch child-row policy), each matched once, and change nothing else:

   a) replace the line
   ```text
     '23503', null,
   ```
   with
   ```text
     -- SPEC-356: the row policy now admits a child row only when its customer is one the caller sees
     -- (branch-owned customers, G26), so the refusal comes from RLS before the tenant-qualified FK
     -- (Test 14 still pins that FK). Still refused; the earlier, stronger control speaks first.
     '42501', 'new row violates row-level security policy for table "customer_contact_methods"',
   ```

   The resulting file's Git blob is 4de61faecb62c9936f388e4ebdb02ec57f532a36.

14. Check whether `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql` contains `-- SPEC-356 (G19, 2026-12-11): account control follows the org chart, so a MANAGE_USERS holder changes only a member`; if so record Already Applied when its Git blob is 903a938a6286ede9d79fe2a7e4121314a622fd75, and otherwise stop and report. Otherwise make exactly these 8 edits (the admin write bounds test following the chart (one staff member placed as department manager)), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     ('c2040000-0000-0000-0000-0000000000a5','seller204@example.com'),
   ```
   insert
   ```text
     ('c2040000-0000-0000-0000-0000000000a6','clerk204@example.com'),
   ```

   b) immediately after the line
   ```text
     ('c2040000-0000-0000-0000-000000000015','c2040000-0000-0000-0000-000000000001','Seller','seller204@example.com',true,'c2040000-0000-0000-0000-0000000000a5'),
   ```
   insert
   ```text
     ('c2040000-0000-0000-0000-000000000016','c2040000-0000-0000-0000-000000000001','Clerk','clerk204@example.com',true,'c2040000-0000-0000-0000-0000000000a6'),
   ```

   c) replace the line
   ```text
                     'c2040000-0000-0000-0000-000000000015']::uuid[]) as u;
   ```
   with
   ```text
                     'c2040000-0000-0000-0000-000000000015','c2040000-0000-0000-0000-000000000016']::uuid[]) as u;
   ```

   d) replace the line
   ```text
                ('c2040000-0000-0000-0000-000000000032'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000012'::uuid,'employee'),
   ```
   with
   ```text
                ('c2040000-0000-0000-0000-000000000032'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000012'::uuid,'department_manager'),
   ```

   e) immediately after the line
   ```text
                ('c2040000-0000-0000-0000-000000000035'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000015'::uuid,'employee'),
   ```
   insert
   ```text
                ('c2040000-0000-0000-0000-000000000036'::uuid,'c2040000-0000-0000-0000-000000000001'::uuid,'c2040000-0000-0000-0000-000000000016'::uuid,'employee'),
   ```

   f) replace the line
   ```text
   -- The admin is an employee with a MANAGE_USERS override: it may manage users, never grant beyond itself.
   ```
   with
   ```text
   -- SPEC-356 (G19, 2026-12-11): account control follows the org chart, so a MANAGE_USERS holder changes only a member
   -- below it inside its own unit (an employee reaches no one). The admin is therefore the Aswan Sales department manager
   -- and the target and seller employees of that department; the grant ceiling and owner protection this file pins are
   -- unchanged, and the guards report those SPEC-353 refusals before the org-chart ones.
   update public.user_role_assignments
      set scope_type = 'department', branch_id = 'c2040000-0000-0000-0000-00000000000a',
          department_id = 'c2040000-0000-0000-0000-0000000000c1'
    where id in ('c2040000-0000-0000-0000-000000000032','c2040000-0000-0000-0000-000000000033',
                 'c2040000-0000-0000-0000-000000000035','c2040000-0000-0000-0000-000000000036');
   -- The admin also holds a MANAGE_USERS override (its role grants the key since SPEC-356): it may manage users, never
   -- grant beyond itself.
   ```

   g) replace the line
   ```text
   -- A plain employee.
   ```
   with
   ```text
   -- A plain employee. SPEC-356: the seller became a department manager above (read-scope dominance), and a department
   -- manager now holds MANAGE_USERS, so the plain employee is the clerk.
   ```

   h) replace the line
   ```text
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a5');
   ```
   with
   ```text
   select pg_temp.as_user('c2040000-0000-0000-0000-0000000000a6');
   ```

   The resulting file's Git blob is 903a938a6286ede9d79fe2a7e4121314a622fd75.

15. Check whether `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql` contains `-- SPEC-356 (G19, 2026-12-11): account control follows the org chart, so a MANAGE_PERMISSIONS holder changes only a`; if so record Already Applied when its Git blob is aca3f04d59c4b561800eb45a5d3dfea42eaf8d41, and otherwise stop and report. Otherwise make exactly these 2 edits (the admin RPC test following the chart), each matched once, and change nothing else:

   a) replace the line
   ```text
                ('c2050000-0000-0000-0000-000000000032'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000012'::uuid,'employee'),
   ```
   with
   ```text
                ('c2050000-0000-0000-0000-000000000032'::uuid,'c2050000-0000-0000-0000-000000000001'::uuid,'c2050000-0000-0000-0000-000000000012'::uuid,'department_manager'),
   ```

   b) replace the line
   ```text
   -- The admin is an employee with a MANAGE_PERMISSIONS override; the seller holds one override to be ended.
   ```
   with
   ```text
   -- SPEC-356 (G19, 2026-12-11): account control follows the org chart, so a MANAGE_PERMISSIONS holder changes only a
   -- member below it inside its own unit (an employee reaches no one). The admin is therefore the Aswan Sales department
   -- manager and the seller an employee of that department; the key-holding rule this file pins is unchanged.
   update public.user_role_assignments
      set scope_type = 'department', branch_id = 'c2050000-0000-0000-0000-00000000000a',
          department_id = 'c2050000-0000-0000-0000-0000000000c1'
    where id in ('c2050000-0000-0000-0000-000000000032','c2050000-0000-0000-0000-000000000035');
   -- The admin also holds a MANAGE_PERMISSIONS override (its role grants the key since SPEC-356); the seller holds one
   -- override to be ended.
   ```

   The resulting file's Git blob is aca3f04d59c4b561800eb45a5d3dfea42eaf8d41.

16. Check whether `supabase/tests/21_read_scope_model_test.sql` contains `-- SPEC-356 (G26, 2026-12-11): canon 05's tenant-visible customer master is superseded`; if so record Already Applied when its Git blob is bd3d779281229a35782c0dbc7eb52d5545aa5f72, and otherwise stop and report. Otherwise make exactly these 5 edits (the read scope model test with branch-scoped customers), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(25);
   ```
   with
   ```text
   select plan(26);
   ```

   b) replace the lines
   ```text
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('21000000-0000-0000-0000-0000000000d1','21000000-0000-0000-0000-000000000001','person','Shared Customer','+201005551234');
   ```
   with
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.
   insert into public.customers(id, tenant_id, customer_type_code, full_name, primary_phone,branch_id) values
     ('21000000-0000-0000-0000-0000000000d1','21000000-0000-0000-0000-000000000001','person','Shared Customer','+201005551234','21000000-0000-0000-0000-00000000000a');
   ```

   c) replace the lines
   ```text
   -- Canon 05: the customer master is deliberately NOT branch-scoped, or a second branch could not find
   -- a returning customer and would create the duplicate canon 05 forbids.
   ```
   with
   ```text
   -- SPEC-356 (G26, 2026-12-11): canon 05's tenant-visible customer master is superseded by the owner's
   -- live instruction that each branch is completely independent and only the company manager sees both
   -- (DEC-02; recorded in DECISION-SPEC-356). The customer belongs to Cairo, so Alexandria's DAVE no
   -- longer sees it, and the company-wide owner still does -- both directions, as this file requires.
   ```

   d) replace the lines
   ```text
   select is((select count(*)::int from public.customers where id = '21000000-0000-0000-0000-0000000000d1'), 1,
     'DAVE can see the shared customer master across branches (canon 05 cross-branch awareness)');
   ```
   with
   ```text
   select is((select count(*)::int from public.customers where id = '21000000-0000-0000-0000-0000000000d1'), 0,
     'DAVE cannot see a Cairo customer -- each branch is independent (SPEC-356 G26, superseding canon 05)');
   ```

   e) replace the line
   ```text
     '...but not that customer''s bookings in the other branch -- "detailed event content from another branch is not shown"');
   ```
   with
   ```text
     '...nor that customer''s bookings in the other branch -- "detailed event content from another branch is not shown"');
   select set_config('request.jwt.claims', '{"sub":"21000000-0000-0000-0000-0000000000a6"}', true);
   select is((select count(*)::int from public.customers where id = '21000000-0000-0000-0000-0000000000d1'), 1,
     'BOSS, the company-wide owner, sees the Cairo customer that DAVE cannot');
   ```

   The resulting file's Git blob is bd3d779281229a35782c0dbc7eb52d5545aa5f72.

17. Check whether `supabase/tests/27_event_visibility_test.sql` contains `-- SPEC-356 (G26): the customer belongs to Cairo, so the Alexandria employee sees its booking's event`; if so record Already Applied when its Git blob is e8e361b0ed06a0e055b81f516496c696934c7f85, and otherwise stop and report. Otherwise make exactly these 4 edits (the event visibility test with the customer's owning branch), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(9);
   ```
   with
   ```text
   select plan(10);
   ```

   b) replace the lines
   ```text
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('27000000-0000-0000-0000-0000000000d1','27000000-0000-0000-0000-000000000001','person','Timeline Customer','+201009998888');
   ```
   with
   ```text
   -- SPEC-356 (G26): a customer belongs to one branch; this one is owned by the branch of the users under test.
   insert into public.customers(id, tenant_id, customer_type_code, full_name, primary_phone,branch_id) values
     ('27000000-0000-0000-0000-0000000000d1','27000000-0000-0000-0000-000000000001','person','Timeline Customer','+201009998888','27000000-0000-0000-0000-00000000000a');
   ```

   c) replace the line
   ```text
     '...while customer events stay visible, because the customer master itself is tenant-visible by canon 05 -- the rule follows the subject rather than blanket-hiding the table');
   ```
   with
   ```text
     '...while customer events stay visible, because the customer belongs to the caller''s branch (SPEC-356 G26; canon 05''s tenant-visible master superseded) -- the rule follows the subject rather than blanket-hiding the table');
   ```

   d) immediately after the lines
   ```text
   -- The 360 timelines, and the fact that they are not a way around the scope model.
   -- ---------------------------------------------------------------------------------------------
   ```
   insert
   ```text
   -- SPEC-356 (G26): the customer belongs to Cairo, so the Alexandria employee sees its booking's event
   -- and nothing of the customer itself; assembly is proven by the company-wide owner, who sees both.
   select is((select count(*)::int from app.customer_timeline('27000000-0000-0000-0000-0000000000d1')), 1,
     'the Alexandria employee''s timeline holds the own-branch booking event and none of the Cairo customer''s');
   select set_config('request.jwt.claims', '{"sub":"27000000-0000-0000-0000-0000000000a3"}', true);
   ```

   The resulting file's Git blob is e8e361b0ed06a0e055b81f516496c696934c7f85.

18. Check whether `supabase/tests/53_api_surface_test.sql` contains `-- SPEC-356 (2026-12-11): account control down the org chart and branch-owned customers (G25/G26).`; if so record Already Applied when its Git blob is f7680dd9e592927de643753a62010210f540a3c1, and otherwise stop and report. Otherwise make exactly these 3 edits (the API surface test counting the two new endpoints), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       ('workspace_dashboard');
   ```
   insert
   ```text
   -- SPEC-356 (2026-12-11): account control down the org chart and branch-owned customers (G25/G26).
   -- Both wrappers are SECURITY INVOKER over app functions that authorize the caller: the security door
   -- (suspend, restore, password and TOTP reset requests) checks MANAGE_USERS and the caller's reach over
   -- the target and rate-limits itself; the reassignment needs company-wide read and EDIT_CUSTOMER.
   insert into _expected_endpoints (name) values
       ('reassign_customer_branch'),
       ('request_user_security_action');
   ```

   b) replace the line
   ```text
     99,
   ```
   with
   ```text
     101,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 99 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 101 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is f7680dd9e592927de643753a62010210f540a3c1.

19. Check whether `scripts/verify_database.sql` contains `-- 658 -> 660: SPEC-356 registered totp_reset (940) and customer_branch_reassigned (941), the records`; if so record Already Applied when its Git blob is 1c81bab12d36d707e3ec9ff270cd0b2a41e3bbab, and otherwise stop and report. Otherwise make exactly these 3 edits (the database smoke pinning the two new event types (660 catalog values)), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 81 public base tables, 77 catalog types, 658 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 81 public base tables, 77 catalog types, 660 catalog
   ```

   b) replace the line
   ```text
       if n <> 658 then raise exception 'CHECK 6b FAILED: expected 658 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 658 -> 660: SPEC-356 registered totp_reset (940) and customer_branch_reassigned (941), the records
       -- of a TOTP reset through the account security door and of a customer moved to another branch.
       if n <> 660 then raise exception 'CHECK 6b FAILED: expected 660 catalog_values, found %', n; end if;
   ```

   c) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (81 tables, RLS + policies, resolver + read-scope model, 77/658 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (81 tables, RLS + policies, resolver + read-scope model, 77/660 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 1c81bab12d36d707e3ec9ff270cd0b2a41e3bbab.

20. Check whether `scripts/verify_api_end_to_end.ps1` contains `# 19c. ACCOUNT CONTROL AND BRANCH CUSTOMERS (SPEC-356).`; if so record Already Applied when its Git blob is a771c976517df0f50b3333ce4b139bb0939206ef, and otherwise stop and report. Otherwise make exactly this one edit (the HTTP end-to-end check of the security door and branch customers with real JWTs), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Check "the rival agency's owner sees no sale of this agency" (($r.StatusCode -eq 200) -and @($rival | Where-Object { $_.section -eq 'sale' }).Count -eq 0) "$($r.StatusCode) $($r.Content)"

   ```
   insert
   ```text
   # =============================================================================================
   # 19c. ACCOUNT CONTROL AND BRANCH CUSTOMERS (SPEC-356). The owner suspends, restores and resets
   #      the employee's account over HTTP and gets back the sign-in identity the Edge Function acts
   #      on; the employee, the owner on themselves and the rival agency are refused. A customer moves
   #      between branches only by a company-wide manager, and the move really hides the customer
   #      from a branch employee outside the new branch.
   # =============================================================================================
   Write-Host "`n-- account control and branch customers --"
   $AA04 = '0a710000-0000-0000-0000-00000000aa04'
   $r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'suspend' }
   $off = (Psql "select is_active from public.users where id = '$AA04';").Trim()
   Check "the owner suspends the employee over HTTP and gets their sign-in identity" (($r.StatusCode -eq 200) -and ((Val $r) -eq $AU_EMP) -and $off -eq 'f') "$($r.StatusCode) is_active=$off $($r.Content)"
   $r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'unsuspend' }
   $on = (Psql "select is_active from public.users where id = '$AA04';").Trim()
   Check "...and restores them" (($r.StatusCode -eq 200) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"
   $r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'reset_mfa' }
   $ev = (Psql "select count(*) from public.events where tenant_id = '$TA' and event_type_code = 'totp_reset' and severity_code = 'security' and entity_id = '$AA04';").Trim()
   Check "the owner resets the employee's TOTP; a security event records it" (($r.StatusCode -eq 200) -and $ev -eq '1') "$($r.StatusCode) events=$ev $($r.Content)"
   $r = Rpc $jwtEmp 'request_user_security_action' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa03'; p_action = 'suspend' }
   $on = (Psql "select is_active from public.users where id = '0a710000-0000-0000-0000-00000000aa03';").Trim()
   Check "the employee cannot suspend the owner" (($r.StatusCode -ge 400) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"
   $r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = '0a710000-0000-0000-0000-00000000aa03'; p_action = 'reset_password' }
   Check "...nor does the owner act on their own account here" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtOther 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'suspend' }
   $on = (Psql "select is_active from public.users where id = '$AA04';").Trim()
   Check "the rival agency's owner cannot suspend this agency's employee" (($r.StatusCode -ge 400) -and $on -eq 't') "$($r.StatusCode) is_active=$on $($r.Content)"
   $r = Rpc $jwtOwner 'request_user_security_action' @{ p_user_id = $AA04; p_action = 'delete' }
   Check "an unknown account action is refused" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

   # A second branch of the same agency, established as postgres like the fixture above.
   $ALEX = '0a710000-0000-0000-0000-00000000aa05'
   Psql "insert into public.branches (id, tenant_id, name, slug) values ('$ALEX','$TA','Alexandria','journey-alexandria');" | Out-Null
   $r = Rpc $jwtEmp 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = $ALEX }
   $br = (Psql "select branch_id from public.customers where id = '$customerId';").Trim()
   Check "the employee cannot move their customer to another branch" (($r.StatusCode -ge 400) -and $br -eq '0a710000-0000-0000-0000-00000000aa01') "$($r.StatusCode) branch=$br $($r.Content)"
   $r = Rpc $jwtOther 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = $ALEX }
   Check "...nor can the rival agency's owner" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtOwner 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = $ALEX }
   $br = (Psql "select branch_id from public.customers where id = '$customerId';").Trim()
   $ev = (Psql "select count(*) from public.events where tenant_id = '$TA' and event_type_code = 'customer_branch_reassigned' and entity_id = '$customerId';").Trim()
   Check "the owner moves the customer to Alexandria over HTTP; an event records it" (($r.StatusCode -lt 300) -and $br -eq $ALEX -and $ev -eq '1') "$($r.StatusCode) branch=$br events=$ev $($r.Content)"
   $r = Get-Rest $jwtEmp "customers?select=id&id=eq.$customerId"
   Check "...and the Cairo employee no longer sees that customer" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtOwner 'reassign_customer_branch' @{ p_customer_id = $customerId; p_branch_id = '0a710000-0000-0000-0000-00000000aa01' }
   $r2 = Get-Rest $jwtEmp "customers?select=id&id=eq.$customerId"
   Check "moved back to Cairo, the employee sees it again" (($r.StatusCode -lt 300) -and ($r2.StatusCode -eq 200) -and @(Val $r2).Count -eq 1) "$($r.StatusCode)/$($r2.StatusCode) $($r2.Content)"

   ```

   The resulting file's Git blob is a771c976517df0f50b3333ce4b139bb0939206ef.

21. Check whether `apps/web/src/lib/database.types.ts` contains `"request_user_security_action":`; if so record Already Applied when its Git blob is 04ac00ded6dd7e711ac2b88fe2e5609382a3abac, and otherwise stop and report. Otherwise make exactly these 6 edits (the database types with the two new functions and the customer branch column), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"company_name": string | null,"created_at": string,"created_by": string | null,"credit_limit_amount": number | null,"credit_limit_currency_code": string | null,"customer_type_code": string,"duplicate_phone_approved": boolean,"family_name": string | null,"first_name": string | null,"first_registered_branch_id": string | null,"first_registered_user_id": string | null,"full_name": string,"id": string,"is_archived": boolean,"last_interaction_at": string | null,"last_interaction_branch_id": string | null,"last_interaction_user_id": string | null,"marketing_opt_in": boolean,"preferred_contact_method_code": string | null,"preferred_language_code": string | null,"primary_email": string | null,"primary_phone": string | null,"tenant_id": string,"updated_at": string
   ```
   with
   ```text
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"branch_id": string | null,"company_name": string | null,"created_at": string,"created_by": string | null,"credit_limit_amount": number | null,"credit_limit_currency_code": string | null,"customer_type_code": string,"duplicate_phone_approved": boolean,"family_name": string | null,"first_name": string | null,"first_registered_branch_id": string | null,"first_registered_user_id": string | null,"full_name": string,"id": string,"is_archived": boolean,"last_interaction_at": string | null,"last_interaction_branch_id": string | null,"last_interaction_user_id": string | null,"marketing_opt_in": boolean,"preferred_contact_method_code": string | null,"preferred_language_code": string | null,"primary_email": string | null,"primary_phone": string | null,"tenant_id": string,"updated_at": string
   ```

   b) replace the line
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code": string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name": string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id": string,"updated_at"?: string
   ```
   with
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code": string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name": string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id": string,"updated_at"?: string
   ```

   c) replace the line
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code"?: string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id"?: string,"updated_at"?: string
   ```
   with
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"company_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit_limit_amount"?: number | null,"credit_limit_currency_code"?: string | null,"customer_type_code"?: string,"duplicate_phone_approved"?: boolean,"family_name"?: string | null,"first_name"?: string | null,"first_registered_branch_id"?: string | null,"first_registered_user_id"?: string | null,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"last_interaction_at"?: string | null,"last_interaction_branch_id"?: string | null,"last_interaction_user_id"?: string | null,"marketing_opt_in"?: boolean,"preferred_contact_method_code"?: string | null,"preferred_language_code"?: string | null,"primary_email"?: string | null,"primary_phone"?: string | null,"tenant_id"?: string,"updated_at"?: string
   ```

   d) immediately after the lines
   ```text
         foreignKeyName: "customers_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "customers_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
   ```

   e) immediately after the lines
   ```text
   { Args: { "p_booking_item_id": string,"p_operational_owner_user_id"?: string,"p_owner_user_id"?: string,"p_reason": string,"p_sales_owner_user_id"?: string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "reassign_customer_branch":
   { Args: { "p_branch_id": string,"p_customer_id": string }; Returns: undefined
                              },
   ```

   f) immediately after the lines
   ```text
   { Args: { "p_booking_item_id": string,"p_reason"?: string }; Returns: string
                              },
   ```
   insert
   ```text
   "request_user_security_action":
   { Args: { "p_action": string,"p_user_id": string }; Returns: string
                              },
   ```

   The resulting file's Git blob is 04ac00ded6dd7e711ac2b88fe2e5609382a3abac.

22. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_user_id uuid, p_action text`; if so record Already Applied when its Git blob is 2eee86472396361f7dfa06ced85ff22ed1a4f0e9, and otherwise stop and report. Otherwise make exactly these 6 edits (the generated API contract with the two new endpoints), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `customer_credit` | p_customer_id uuid | `TABLE(credit_limit_amount numeric, credit_limit_currency_code text, may_view boolean, exposure numeric, over_limit boolean, unconvertible_currencies text[])` | invoker | inline has_permission check | - | - | 2 | yes |
   ```
   with
   ```text
   | `customer_credit` | p_customer_id uuid | `TABLE(credit_limit_amount numeric, credit_limit_currency_code text, may_view boolean, exposure numeric, over_limit boolean, unconvertible_currencies text[])` | invoker | inline has_permission check | - | - | 3 | yes |
   ```

   b) replace the line
   ```text
   | `merge_customer_identity` | p_source_customer_id uuid, p_target_customer_id uuid, p_reason text | `uuid` | invoker | MERGE_CUSTOMER_IDENTITY | customer_identity_merges | customer_contact_methods, customers | 9 | yes |
   ```
   with
   ```text
   | `merge_customer_identity` | p_source_customer_id uuid, p_target_customer_id uuid, p_reason text | `uuid` | invoker | MERGE_CUSTOMER_IDENTITY | customer_identity_merges | customer_contact_methods, customers | 10 | yes |
   ```

   c) immediately after the line
   ```text
   | `reassign_booking_item` | p_booking_item_id uuid, p_reason text, p_owner_user_id uuid, p_sales_owner_user_id uuid... | `void` | invoker | - | - | booking_items | 5 | yes |
   ```
   insert
   ```text
   | `reassign_customer_branch` | p_customer_id uuid, p_branch_id uuid | `void` | invoker | VIEW_ALL_BRANCHES | - | customers | 3 | yes |
   ```

   d) replace the line
   ```text
   | `record_customer_consent` | p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code tex... | `uuid` | invoker | CREATE_CUSTOMER | customer_consents | - | 3 | yes |
   ```
   with
   ```text
   | `record_customer_consent` | p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code tex... | `uuid` | invoker | CREATE_CUSTOMER | customer_consents | - | 4 | yes |
   ```

   e) immediately after the line
   ```text
   | `request_finance_approval` | p_booking_item_id uuid, p_reason text | `uuid` | invoker | CREATE_BOOKING_ITEM | approval_requests | booking_items | 5 | yes |
   ```
   insert
   ```text
   | `request_user_security_action` | p_user_id uuid, p_action text | `uuid` | invoker | MANAGE_USERS | - | users | 7 | yes |
   ```

   f) replace the line
   ```text
   **95 RPC endpoints executable by `authenticated`; 95 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **97 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```

   The resulting file's Git blob is 2eee86472396361f7dfa06ced85ff22ed1a4f0e9.

23. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-12 (CRM SPEC-356`; if so record Already Applied when its Git blob is 8e9932a24d9e9db6c7ce07f76bc1a46db5c76f8d, and otherwise stop and report. Otherwise make exactly these 2 edits (the dated SPEC-356 header with the older one kept as Previously), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-08 (CRM SPEC-354, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: a holder of `VIEW_FINANCIAL_DOCUMENTS` reads the team's sales, cost, profit and commission per seller in one call (PERF-5); the workspace reads its figures in one invoker call instead of paging four reports (PERF-6).)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-356, gaps the FE vision assessment found, under the owner's instructions of 2026-12-09 and the standing Gate 2 of 2026-11-30: account control follows the org chart, so suspend, password reset and TOTP reset reach only people below the caller through one door and one Edge Function that alone holds the Auth admin key (USR-6); customers and six child tables are scoped to their branch, and only a holder of `VIEW_ALL_BRANCHES` sees or moves them across branches (BRANCH-3). Migration `20261209100000`, tests 209 and 210, and 97 of 97 client functions exercised over HTTP.)
   ```

   b) replace the line
   ```text
   Previously: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: an administrator acts only within its own authority, an owner is touched only by an owner, the last owner cannot be ended and a department binds only inside its branch, with nine bounded admin RPCs and a record of every branch edit (ADMIN-4); customers and leads carry catalog tags (TAG-1); the six missing department types (CAT-10) and the five missing sub-status families (CAT-11) are added.)
   ```
   with
   ```text
   Previously: 2026-12-08 (CRM SPEC-354, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: a holder of `VIEW_FINANCIAL_DOCUMENTS` reads the team's sales, cost, profit and commission per seller in one call (PERF-5); the workspace reads its figures in one invoker call instead of paging four reports (PERF-6).)
   ```

   The resulting file's Git blob is 8e9932a24d9e9db6c7ce07f76bc1a46db5c76f8d.

24. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-12 (CRM SPEC-356`; if so record Already Applied when its Git blob is dfd63be4aaf6f52a62bbd6aa7ff44b7d52a66844, and otherwise stop and report. Otherwise make exactly these 4 edits (USR-6 and BRANCH-3 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-08 (CRM SPEC-354, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: PERF-5 registers and fixes the missing team sales results, read in one finance-gated call instead of a per-item sum that took seconds; PERF-6 registers and fixes the workspace paging every row of four reports to the browser, now one invoker call. Proven on the local stack, red before the migration and green after.)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-356, gaps the FE vision assessment found, under the owner's instructions of 2026-12-09 that account control follows the org chart and that each branch is independent: USR-6 registers and fixes any holder of `MANAGE_USERS` changing any member of the tenant, so suspend, password reset and TOTP reset now reach only people below the caller; BRANCH-3 registers and fixes customers and six child tables being tenant-wide, so a branch employee no longer reads another branch's customers. Both in migration `20261209100000`.)
   ```

   b) replace the line
   ```text
   Previously: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: ADMIN-4 registers and fixes an administrator escalating past its own authority, touching an owner or ending the last owner, and a department bound under another branch; TAG-1 adds customer and lead tags; CAT-10 adds the six missing department types; CAT-11 adds the five missing sub-status families. ADMIN-2 is now enforced explicitly. Proven on the local stack, red before the migration and green after.)
   ```
   with
   ```text
   Previously: 2026-12-08 (CRM SPEC-354, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: PERF-5 registers and fixes the missing team sales results, read in one finance-gated call instead of a per-item sum that took seconds; PERF-6 registers and fixes the workspace paging every row of four reports to the browser, now one invoker call. Proven on the local stack, red before the migration and green after.)
   ```

   c) immediately after the line
   ```text
   | USR-5 | **`MASTER_API_CONTRACT.md`'s `users` row is one line stale after SPEC-203, and the file was frozen Out of Scope by the contract that staled it** | documentation / generated-artifact freshness | Low | R | 6 | — | ✅ | **✅ FIXED 2026-09-20 (`SPEC-205` at `89bba0b`, certified by `SPEC-206`).** Repaired by running the document's own generator, `pwsh -NoProfile -File scripts/generate-api-contract.ps1`, against a clean database derived only from repository migrations — **never hand-edited**. The delta was PROVEN before it was accepted rather than after: 268 lines against 268, differing at exactly ONE line, line 234, the `users` row moving trigger `no` -> `yes` and guard `no` -> `conditional`, with no unrelated generated drift. `check_database_parity.ps1` Check L3 now reports `MASTER_API_CONTRACT.md matches the live surface`. **The method lesson outlives the line and is the reason this row existed:** proving one TABLE of a generated document unaffected is not proving the DOCUMENT unaffected — SPEC-203's Consumer Closure correctly proved the `create_tenant_user` RPC row unchanged cell by cell, then concluded the file was unaffected, while the row that moved was the `users` entry in the per-table section. Original text follows. **OPEN — one line, found by measurement, deliberately NOT repaired in place (Batch 6 slice 12).** MEASURED by regenerating the file and diffing: the committed and generated documents are both 269 lines and differ at **exactly one** line — the tables-section row for `users`, whose trigger and guard cells read `no` / `no` as committed and `yes` / `conditional` as generated. The change is truthful: `public.users` now carries triggers, and the generator classifies `app.guard_membership_authority` as `conditional` because it has early returns — the two exemptions (session-less platform write, `activate_membership` self-claim) that `10_grant_model_test.sql` MEAS-2 now records and that `118_...` pins with named assertions. **Why SPEC-203 did not fix it:** its Consumer Closure swept this file and proved the `create_tenant_user` RPC row unaffected cell by cell — which is CORRECT and still holds, since `inserts` names `users` not `events`, `updates` is `-` and `raises` is 1 — but it reasoned only about the RPC table and not about the per-table section, then listed the file in frozen **Out of Scope**. Regenerating it under SPEC-203 would have been an out-of-scope write the Gate refuses, and widening the scope to absorb it is precisely what four cancelled predecessors did wrong. **It blocks nothing:** `check_repository_consistency.ps1` is CLEAN, and the staleness is visible only through `check_database_parity.ps1` Check L3, whose result SPEC-203 Step 11(j) requires to be RECORDED rather than made green. **Repair is one command** — `pwsh -File scripts/generate-api-contract.ps1` — under any contract that puts the file in Write Scope. **Method note worth more than the line itself:** a consumer sweep that proves one TABLE of a generated document unaffected has not proved the DOCUMENT unaffected. **Reopening trigger:** the next contract that may write `reports/master/MASTER_API_CONTRACT.md` | — | SPEC-203-membership-authority-and-audit | 09-20 | 09-20 |
   ```
   insert
   ```text
   | USR-6 | **Any holder of `MANAGE_USERS` could change any member of the tenant, so account control could not follow the org chart** | security · authorization | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-12 (CRM SPEC-356, `20261209100000`).** The owner's instruction of 2026-12-09: control flows down the hierarchy (owner over the CEO, the CEO over branch managers, branch managers over department managers, department managers over their staff), and suspend, password reset and TOTP reset follow the same chart. A rank model (`app.role_rank`: owner 5; ceo and system_administrator 4; branch_manager and finance_manager 3; department_manager 2; other roles 1) and `app.can_reach_user` (strictly lower rank, and inside the caller's branch or department unless the caller is tenant-wide) now gate the four guards on role assignment, placement, membership and permission grant. One new door, `request_user_security_action(p_user_id, p_action)`, checks `MANAGE_USERS`, the tenant, self (refused), reach (refused) and a rate limit of 20 per 10 minutes, then suspends or unsuspends (`users.is_active`) or records `password_reset` / `totp_reset` for the Edge Function `user-security`, the only holder of the Auth admin key, which performs the Auth change. `209_account_control_follows_the_org_chart_test.sql` (44 assertions) was red before the migration and green after; `204` moves one staff member from employee to department manager to follow the chart, with no assertion weakened; the local web test of the Edge Function passed 26 of 26 including refusals outside the chart, another branch and another tenant. |
   ```

   d) immediately after the line
   ```text
   | BRANCH-2 | **A branch created at the table door records no `branch_created`, while `app.create_branch` records the same act** | audit completeness · observability | Low | R | 6 | — | 📋 | **OPEN — reproduced in Batch 6 Slice 24 and recorded, deliberately not repaired.** MEASURED in rolled-back local transactions: three branches were created in one tenant, one by the owner's `app.create_branch` at `aal2`, one by direct INSERT at `aal2` and one by direct INSERT at `aal1` (BRANCH-1), and the tenant gained exactly one `branch_created` event. `branches` has no creator column, so for a branch created at the table door nothing records who created it. **Low, and the bound is measured:** the only function that names `branch_created` is its producer and nothing consumes the event, so the loss is audit and timeline completeness. CAMP-4's shape on another surface; SUP-5's single AFTER INSERT producer is the existing mechanism if this is repaired. **Not part of this finding:** the same direct INSERT also stored a caller-supplied `created_at = 2001-01-01`. That is the caller-writable `created_at` that SPEC-216 recorded as "a question that stands on every table with such a column" and SPEC-218 left unregistered on `customer_contact_methods`: no function in `app` or `public` assigned `new.created_at` on any table at the time (corrected by SPEC-335: at `676df3e` `app.guard_customer_note_integrity` does, and the caller-writable stamps are STAMP-1), SUP-5's repair left `suppliers.created_at` caller-writable, and nothing reads `branches.created_at`, so repairing this finding would not change it. `130_branch_door_audit_test.sql` assertion 19 pins it OPEN and fails when it is repaired. | — | SPEC-226-branch-door-audit-record | 09-27 | 09-27 |
   ```
   insert
   ```text
   | BRANCH-3 | **Customers and their child tables were tenant-wide, so a branch employee read every branch's customers** | security · tenancy | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-12 (CRM SPEC-356, `20261209100000`).** The owner's instruction of 2026-12-09: each branch is independent, and only the company manager sees both branches. `customers` gains `branch_id`, and branch-scoped RLS now covers `customers`, `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and `customer_identity_merges`; a holder of `VIEW_ALL_BRANCHES` sees all branches. A customer moves only through `reassign_customer_branch(p_customer_id, p_branch_id)`, which requires `VIEW_ALL_BRANCHES`, refuses a branch outside the tenant and records `customer_branch_reassigned`. `210_customers_stay_inside_their_branch_test.sql` (48 assertions) was red before the migration and green after; `verify_api_end_to_end.ps1` section 19c proves the move and the hidden row over HTTP. |
   ```

   The resulting file's Git blob is dfd63be4aaf6f52a62bbd6aa7ff44b7d52a66844.

25. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2026-12-12 (CRM SPEC-356`; if so record Already Applied when its Git blob is 1305a1ad93619350516d9193295140a011f1c349, and otherwise stop and report. Otherwise make exactly these 6 edits (the dated SPEC-356 header and the changed rows), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-08 (CRM SPEC-354: `booking_items` gains PERF-5 and `leads`, `bookings` and `booking_items` gain PERF-6, both fixed, two read functions over existing tables. No table is added, so coverage stays 81 of 81; no disposition changes.)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-356: `users`, `user_role_assignments`, `user_branch_assignments` and `user_permission_grants` gain USR-6, and `customers`, `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and `customer_identity_merges` gain BRANCH-3, both fixed. The new request log `app.user_security_requests` is in the `app` schema, not a public table, so coverage stays 81 of 81; no disposition changes.)
   ```

   b) replace the line
   ```text
   Previously: 2026-12-07 (CRM SPEC-353: `customer_tags` and `lead_tags` are recorded as AUDITED, born with their contract (TAG-1), so coverage is 81 of 81. `user_role_assignments`, `user_permission_grants`, `users` and `branches` gain ADMIN-4 and `catalog_values` gains CAT-10 and CAT-11, all fixed; no other disposition changes.)
   ```
   with
   ```text
   Previously: 2026-12-08 (CRM SPEC-354: `booking_items` gains PERF-5 and `leads`, `bookings` and `booking_items` gain PERF-6, both fixed, two read functions over existing tables. No table is added, so coverage stays 81 of 81; no disposition changes.)
   ```

   c) replace the lines
   ```text
   | `customer_consents` | **AUDITED** | ADVERSARIAL | `SPEC-303-the-consent-record-audit` | — | `163_the_consent_record_audit_test.sql` (9 assertions, ten attack classes declared, CONCURRENCY, REPLAY and OBSERVABILITY N/A) proves that the one writer, `app.record_customer_consent`, charges step-up exactly where `app.requires_mfa` does: an `owner` at `aal1` is refused and the same owner at `aal2` records, while an `employee`, whose role is not MFA-bound, records at `aal1` and the server attributes the decision to the employee. An archived customer that was never merged still takes a withdrawal. A tenant whose billing has ended, refused an ordinary customer write, still records the customer's GRANT, which is then current. Mutants M1-M3 (step-up removed from the writer, the billing gate applied to consents, archived customers refused), each installed and restored md5-identical, are each killed. No finding. Re-measured and held, pinned by `142_...` and `144_...`: no table door, append-only for the table owner too, the server's actor and time, CREATE_CUSTOMER required, another tenant refused, only `ad_user_data` with granted or denied, the channel catalog, blank evidence stored NULL; a merged identity refuses new decisions and the survivor's newer decision governs both. Positions: any CREATE_CUSTOMER holder decides for any customer of the tenant (SPEC-240's authority; customers carry no branch scope); a lapsed tenant records a GRANT as well as a withdrawal, because the decision is the customer's own fact (test 35 states the exemption for withdrawals). Swept and classified as non-defects: `app.customer_consent_status` is `postgres`-only and its one consumer, `app.claim_conversion_deliveries`, gates `qualified_phone_call` on `granted`; the two-session merge proofs are SPEC-244's; `service_role`'s TRUNCATE empties the table with no trigger refusing it, fails closed (no record reads as unspecified, never granted) and is DC-15's `service_role` blast radius (PAR-5), not pinned because those grants differ by environment |
   | `customer_contact_methods` | AUDITED | ADVERSARIAL | SPEC-218-customer-contact-event-parity | CM-3 | — |
   | `customer_identity_merges` | **AUDITED** | ADVERSARIAL | `SPEC-244-the-merge-record-is-written-only-by-the-merge` | MRG-1, MRG-2 | `144_the_merge_record_is_written_only_by_the_merge_test.sql` proves that an `owner` holding MERGE_CUSTOMER_IDENTITY at aal2 is refused writing a merge record at the table and rewriting one, by the missing grant, so a customer's own DENIED keeps governing it, its call is not claimed on another's consent and it still records a withdrawal, while the same call is claimed once the customer itself grants; that the merge is complete (source archived, history on the survivor, one record attributed to the owner at the server's time, one critical event); and that the merge refuses an un-archived source, and a merge back into it, by the record, keeping its archive, self-merge, privilege, step-up and tenant refusals. `verify_role_journeys.ps1` proves the POST and PATCH refusals over HTTP. Installed/restored mutations restoring either grant or removing either record check reopen each attack. Swept and classified as non-defects: six two-session proofs (A→B against B→A and against A→C; a merge against a consent decision on either identity, in both orders) leave one survivor and a coherent consent history; tenant isolation (RLS and composite keys) held; DELETE has no grant; of the 16 references to `customers`, 14 are re-pointed by catalog discovery and two are ADR-0019's documented exclusions; `customer_consents` is append-only with no table door and `events` is read-only to sessions; contact-method collisions stay CUST-1's and CM-2's; an un-archived merged source stays an alias that reads its survivor's consent and records none; `service_role`'s TRUNCATE is PAR-5's |
   | `customer_identity_signals` | **AUDITED** | ADVERSARIAL | `SPEC-309-a-conversation-message-is-timed-and-recorded-and-an-identity-signal-is-normalized-and-never-rewritten` | CUST-13, CUST-14 | `172_a_customer_identity_signal_is_normalized_and_never_rewritten_test.sql` (10 assertions; DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that `authenticated` may add and read a signal and never rewrite or delete one; that a raw phone and a mixed-case email added at the table door are stored as the duplicate reader compares them, and the duplicate check finds the customer by both; that a phone which normalizes to nothing is refused; that an employee cannot move a signal to another customer and an `owner` at `aal2` cannot retype one; and that `app.create_customer` still seeds its normalized signal. Tests 57, 58, 89 and 111 pass unchanged. **Swept and classified as non-defects:** no DELETE grant (an employee and an `owner` at `aal2`); a role without CREATE_CUSTOMER is refused; another tenant reads no signal and cannot add one; anonymous REST is refused (401). **Recorded positions:** signals are readable tenant-wide, as the duplicate check needs; signals record no event on any door, the RPC's included, and the customer's creation is recorded; `created_at` is caller-supplied on INSERT (SPEC-216's question); correcting a wrong signal stays a product question (a new signal is a new row; nothing deletes one). 0 hosted signals. |
   | `customer_notes` | **AUDITED** | ADVERSARIAL | `SPEC-310-a-customer-note-stays-with-its-customer-and-its-author` | CUST-15, CUST-16 | `173_a_customer_note_stays_with_its_customer_and_its_author_test.sql` (14 assertions; DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that the guard is installed and the grants are unchanged; that a note added at the table door has its text trimmed and a blank one is refused, as through the RPC; that the author may still correct their own note; that a note cannot be moved to another customer, even by its author; that an employee cannot rewrite or blank the `owner`'s note but may still pin it; that `created_at` is kept on update; and that `app.add_customer_note` still adds its trimmed note. Tests 10, 19, 53, 58, 67, 71, 85, 111, 142 and 144 pass unchanged, and test 71 (the merge) catches a guard that does not pass `postgres` through. **Swept and classified as non-defects:** the author is derived, never named; a confidential note is invisible to others and only its author may mark it (`scope_isolation`); no DELETE grant (an employee and an `owner` at `aal2`); archiving needs ARCHIVE_RECORD, so an employee is refused; a role without CREATE_CUSTOMER is refused on both doors; another tenant reads no note and cannot add one; anonymous REST is refused (401) and does not reach the RPC (404). **Recorded positions:** `created_at` is caller-supplied on INSERT (SPEC-216's schema-wide question); an archived note may be inserted at the door; archiving a note also needs CREATE_CUSTOMER, so a `finance_manager` holding ARCHIVE_RECORD is refused; notes record no event on any door, the RPC's included; pinning stays open to every writer in scope. 0 hosted notes. |
   ```
   with
   ```text
   | `customer_consents` | **AUDITED** | ADVERSARIAL | `SPEC-303-the-consent-record-audit` | BRANCH-3 | `163_the_consent_record_audit_test.sql` (9 assertions, ten attack classes declared, CONCURRENCY, REPLAY and OBSERVABILITY N/A) proves that the one writer, `app.record_customer_consent`, charges step-up exactly where `app.requires_mfa` does: an `owner` at `aal1` is refused and the same owner at `aal2` records, while an `employee`, whose role is not MFA-bound, records at `aal1` and the server attributes the decision to the employee. An archived customer that was never merged still takes a withdrawal. A tenant whose billing has ended, refused an ordinary customer write, still records the customer's GRANT, which is then current. Mutants M1-M3 (step-up removed from the writer, the billing gate applied to consents, archived customers refused), each installed and restored md5-identical, are each killed. No finding. Re-measured and held, pinned by `142_...` and `144_...`: no table door, append-only for the table owner too, the server's actor and time, CREATE_CUSTOMER required, another tenant refused, only `ad_user_data` with granted or denied, the channel catalog, blank evidence stored NULL; a merged identity refuses new decisions and the survivor's newer decision governs both. Positions: any CREATE_CUSTOMER holder decides for any customer of the tenant (SPEC-240's authority; customers carry no branch scope); a lapsed tenant records a GRANT as well as a withdrawal, because the decision is the customer's own fact (test 35 states the exemption for withdrawals). Swept and classified as non-defects: `app.customer_consent_status` is `postgres`-only and its one consumer, `app.claim_conversion_deliveries`, gates `qualified_phone_call` on `granted`; the two-session merge proofs are SPEC-244's; `service_role`'s TRUNCATE empties the table with no trigger refusing it, fails closed (no record reads as unspecified, never granted) and is DC-15's `service_role` blast radius (PAR-5), not pinned because those grants differ by environment |
   | `customer_contact_methods` | AUDITED | ADVERSARIAL | SPEC-218-customer-contact-event-parity | CM-3, BRANCH-3 | — |
   | `customer_identity_merges` | **AUDITED** | ADVERSARIAL | `SPEC-244-the-merge-record-is-written-only-by-the-merge` | MRG-1, MRG-2, BRANCH-3 | `144_the_merge_record_is_written_only_by_the_merge_test.sql` proves that an `owner` holding MERGE_CUSTOMER_IDENTITY at aal2 is refused writing a merge record at the table and rewriting one, by the missing grant, so a customer's own DENIED keeps governing it, its call is not claimed on another's consent and it still records a withdrawal, while the same call is claimed once the customer itself grants; that the merge is complete (source archived, history on the survivor, one record attributed to the owner at the server's time, one critical event); and that the merge refuses an un-archived source, and a merge back into it, by the record, keeping its archive, self-merge, privilege, step-up and tenant refusals. `verify_role_journeys.ps1` proves the POST and PATCH refusals over HTTP. Installed/restored mutations restoring either grant or removing either record check reopen each attack. Swept and classified as non-defects: six two-session proofs (A→B against B→A and against A→C; a merge against a consent decision on either identity, in both orders) leave one survivor and a coherent consent history; tenant isolation (RLS and composite keys) held; DELETE has no grant; of the 16 references to `customers`, 14 are re-pointed by catalog discovery and two are ADR-0019's documented exclusions; `customer_consents` is append-only with no table door and `events` is read-only to sessions; contact-method collisions stay CUST-1's and CM-2's; an un-archived merged source stays an alias that reads its survivor's consent and records none; `service_role`'s TRUNCATE is PAR-5's |
   | `customer_identity_signals` | **AUDITED** | ADVERSARIAL | `SPEC-309-a-conversation-message-is-timed-and-recorded-and-an-identity-signal-is-normalized-and-never-rewritten` | CUST-13, CUST-14, BRANCH-3 | `172_a_customer_identity_signal_is_normalized_and_never_rewritten_test.sql` (10 assertions; DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that `authenticated` may add and read a signal and never rewrite or delete one; that a raw phone and a mixed-case email added at the table door are stored as the duplicate reader compares them, and the duplicate check finds the customer by both; that a phone which normalizes to nothing is refused; that an employee cannot move a signal to another customer and an `owner` at `aal2` cannot retype one; and that `app.create_customer` still seeds its normalized signal. Tests 57, 58, 89 and 111 pass unchanged. **Swept and classified as non-defects:** no DELETE grant (an employee and an `owner` at `aal2`); a role without CREATE_CUSTOMER is refused; another tenant reads no signal and cannot add one; anonymous REST is refused (401). **Recorded positions:** signals are readable tenant-wide, as the duplicate check needs; signals record no event on any door, the RPC's included, and the customer's creation is recorded; `created_at` is caller-supplied on INSERT (SPEC-216's question); correcting a wrong signal stays a product question (a new signal is a new row; nothing deletes one). 0 hosted signals. |
   | `customer_notes` | **AUDITED** | ADVERSARIAL | `SPEC-310-a-customer-note-stays-with-its-customer-and-its-author` | CUST-15, CUST-16, BRANCH-3 | `173_a_customer_note_stays_with_its_customer_and_its_author_test.sql` (14 assertions; DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that the guard is installed and the grants are unchanged; that a note added at the table door has its text trimmed and a blank one is refused, as through the RPC; that the author may still correct their own note; that a note cannot be moved to another customer, even by its author; that an employee cannot rewrite or blank the `owner`'s note but may still pin it; that `created_at` is kept on update; and that `app.add_customer_note` still adds its trimmed note. Tests 10, 19, 53, 58, 67, 71, 85, 111, 142 and 144 pass unchanged, and test 71 (the merge) catches a guard that does not pass `postgres` through. **Swept and classified as non-defects:** the author is derived, never named; a confidential note is invisible to others and only its author may mark it (`scope_isolation`); no DELETE grant (an employee and an `owner` at `aal2`); archiving needs ARCHIVE_RECORD, so an employee is refused; a role without CREATE_CUSTOMER is refused on both doors; another tenant reads no note and cannot add one; anonymous REST is refused (401) and does not reach the RPC (404). **Recorded positions:** `created_at` is caller-supplied on INSERT (SPEC-216's schema-wide question); an archived note may be inserted at the door; archiving a note also needs CREATE_CUSTOMER, so a `finance_manager` holding ARCHIVE_RECORD is refused; notes record no event on any door, the RPC's included; pinning stays open to every writer in scope. 0 hosted notes. |
   ```

   d) replace the line
   ```text
   | `customers` | AUDITED | ADVERSARIAL | `session-2026-09-09-slice11-closure` | CUST-7, CUST-8, CUST-9, CUST-10, CUST-11, CUST-12, CUST-17, CUST-18, ARCH-2 | CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify that an active customer insert cannot carry caller-supplied archive actor or time. CRM SPEC-346 (2026-11-30) closes CUST-18: the table grant no longer includes the two credit ceiling columns, which are read only through `customer_credit`; Tests 95, 102, 111 and 199 pin it. |
   ```
   with
   ```text
   | `customers` | AUDITED | ADVERSARIAL | `session-2026-09-09-slice11-closure` | CUST-7, CUST-8, CUST-9, CUST-10, CUST-11, CUST-12, CUST-17, CUST-18, ARCH-2, BRANCH-3 | CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify that an active customer insert cannot carry caller-supplied archive actor or time. CRM SPEC-346 (2026-11-30) closes CUST-18: the table grant no longer includes the two credit ceiling columns, which are read only through `customer_credit`; Tests 95, 102, 111 and 199 pin it. |
   ```

   e) replace the line
   ```text
   | `passengers` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-223-frozen-traveller-identity-snapshot` | PAX-7, PAX-8, ARCH-2 | `128_frozen_traveller_identity_snapshot_test.sql` proves a manifest entry derives its ticketed identity from the profile until the freeze and keeps it afterwards while the profile stays editable; an employee is refused rewriting, clearing, reasoned rewriting and swapping by `permission denied: CORRECT_PASSENGER_MANIFEST`; a correction holder needs a fresh reason and a kept name and is server-stamped; a finance manager can correct; swaps take the new traveller's identity; an installed/restored mutation shows the propagation trigger is load-bearing; it pins PAX-8 as still OPEN. CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify the ARCH-2 passenger member on Platinum Primary. PAX-8 remains open. |
   ```
   with
   ```text
   | `passengers` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-223-frozen-traveller-identity-snapshot` | PAX-7, PAX-8, ARCH-2, BRANCH-3 | `128_frozen_traveller_identity_snapshot_test.sql` proves a manifest entry derives its ticketed identity from the profile until the freeze and keeps it afterwards while the profile stays editable; an employee is refused rewriting, clearing, reasoned rewriting and swapping by `permission denied: CORRECT_PASSENGER_MANIFEST`; a correction holder needs a fresh reason and a kept name and is server-stamped; a finance manager can correct; swaps take the new traveller's identity; an installed/restored mutation shows the propagation trigger is load-bearing; it pins PAX-8 as still OPEN. CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify the ARCH-2 passenger member on Platinum Primary. PAX-8 remains open. |
   ```

   f) replace the lines
   ```text
   | `user_branch_assignments` | **AUDITED** | ADVERSARIAL | `SPEC-300-a-placement-changes-only-with-authority-and-a-record` | USR-3, UBA-1, UBA-3, UBA-5 | `160_a_placement_changes_only_with_authority_and_a_record_test.sql` (17 assertions, ten attack classes declared, CONCURRENCY and REPLAY N/A) proves that a password-only (`aal1`) session is refused on the table door as by the RPC, on INSERT and UPDATE; that a department of another branch is refused 23503, a branch of another tenant 23503 and an end before the start 23514; that a stepped-up administrator still writes through the door; that a re-point, an end and a hand-over are each recorded as `user_branch_assignment_changed` with both placements and the actor, for both users on a hand-over, while an edit no reader consumes records nothing and the RPC's own transfer is recorded once; that an employee is still refused by RLS; and that a session-less platform write is exempt. Mutants M1 (guard dropped), M2 (UPDATE emitter removed), M3 (department FK dropped) and M4 (end CHECK dropped) were each killed on the prototype; the causal negative (all removed, the `90a3a72` schema) brought back every measured result. **Swept and sound:** an employee's direct update touches no row; DELETE has no grant; a forged `created_by` is replaced by the derived actor; the one race, two current primaries, is refused by `user_branch_assignments_one_primary_idx`. **Recorded positions, not repaired:** no RPC transfers or ends a placement, so a transfer is a guarded, recorded table write; reopening trigger: a transfer or offboarding flow. The RPC places onto an inactive branch or an inactive user; reopening trigger: a lifecycle flow that must withdraw read scope. USR-3's other half is `user_permission_grants`, its own surface. |
   | `user_permission_grants` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | USR-3, RBAC-7, ADMIN-4 | `167_a_permission_grant_changes_only_with_step_up_and_every_move_is_recorded_test.sql` (10 assertions, ten attack classes declared, TENANT, STATE, INPUT, CONCURRENCY, REPLAY and BUSINESS N/A) proves that a ceo grants only at `aal2` and an employee cannot grant itself `MANAGE_PERMISSIONS`; that a live grant moved to another user is recorded as revoked from the first and granted to the second, a grant turned into a deny as the grant leaving and the deny taking effect, and a reason edit records nothing; and that a session-less platform write lands. Tests 10 (MEAS-2: seventeen tables), 92, 96 and 99 (a leftover claim cleared before a system-path grant write, as test 38 since SPEC-300; test 92's foreign-key proof by the owner at `aal2`) moved for those reasons; 35, 83, 98, 103, 106, 116, 120, 126, 131, 134, 141 and 150 pass unchanged. **Swept and classified as non-defects:** an employee is refused by RLS; the platform-permission guard (SUB-3) is unchanged. **Recorded positions:** `created_at` is caller-supplied on INSERT and read by nothing that decides (SPEC-216's schema-wide question); the grant events keep the `warning` severity they have carried since `202607059800`, where canon 27 lists `security`. 0 hosted grants. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_permission_grant_authority` refuses a grant of a key the caller does not hold and any grant or deny on an owner by a non-owner; `public.grant_user_permission` and `public.revoke_user_permission` are the bounded doors. Tests 204 and 205 pin it. |
   | `user_role_assignments` | **AUDITED** | ADVERSARIAL | `SPEC-302-a-role-grant-changes-only-by-revoke-and-assign` | URA-1, URA-2, URA-3, ADMIN-4 | `162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` (19 assertions, ten attack classes declared, CONCURRENCY and REPLAY N/A) proves that a password-only (`aal1`) session is refused every re-point of a live grant (role, holder, branch scope, start) and a live grant's end extension, as the RPC refuses it; that a stepped-up session is refused a re-point too and the grant is unchanged; that the RPC revoke, a direct expiry and a reactivation still work and are each recorded once with the actor while refused and no-op updates record nothing; that a lone owner cannot demote their own grant and ADMIN-2 still refuses their revoke; and that a session-less platform write is still admitted. Positions: a grant issued with a future start records `role_assigned` at issue; a `platform` scope from a tenant session is accepted and read by nothing. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_role_assignment_change` now runs on INSERT as on UPDATE and refuses, on every session write, a role whose keys the caller does not hold (`app.holds_all_role_keys`), an `owner` grant or an owner's grant touched by a non-owner, a `platform` scope from a tenant session (the earlier position that such a scope is accepted and read by nothing is withdrawn), and the end of the tenant's last owner (`app.assert_owner_remains`, so ADMIN-2 no longer rests on the emitter); a department now binds only inside its own branch through the composite key `(tenant_id, branch_id, department_id)`. `204_admin_writes_are_bounded_by_the_callers_authority_test.sql` (32 assertions) pins it. |
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. |
   ```
   with
   ```text
   | `user_branch_assignments` | **AUDITED** | ADVERSARIAL | `SPEC-300-a-placement-changes-only-with-authority-and-a-record` | USR-3, UBA-1, UBA-3, UBA-5, USR-6 | `160_a_placement_changes_only_with_authority_and_a_record_test.sql` (17 assertions, ten attack classes declared, CONCURRENCY and REPLAY N/A) proves that a password-only (`aal1`) session is refused on the table door as by the RPC, on INSERT and UPDATE; that a department of another branch is refused 23503, a branch of another tenant 23503 and an end before the start 23514; that a stepped-up administrator still writes through the door; that a re-point, an end and a hand-over are each recorded as `user_branch_assignment_changed` with both placements and the actor, for both users on a hand-over, while an edit no reader consumes records nothing and the RPC's own transfer is recorded once; that an employee is still refused by RLS; and that a session-less platform write is exempt. Mutants M1 (guard dropped), M2 (UPDATE emitter removed), M3 (department FK dropped) and M4 (end CHECK dropped) were each killed on the prototype; the causal negative (all removed, the `90a3a72` schema) brought back every measured result. **Swept and sound:** an employee's direct update touches no row; DELETE has no grant; a forged `created_by` is replaced by the derived actor; the one race, two current primaries, is refused by `user_branch_assignments_one_primary_idx`. **Recorded positions, not repaired:** no RPC transfers or ends a placement, so a transfer is a guarded, recorded table write; reopening trigger: a transfer or offboarding flow. The RPC places onto an inactive branch or an inactive user; reopening trigger: a lifecycle flow that must withdraw read scope. USR-3's other half is `user_permission_grants`, its own surface. |
   | `user_permission_grants` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | USR-3, RBAC-7, ADMIN-4, USR-6 | `167_a_permission_grant_changes_only_with_step_up_and_every_move_is_recorded_test.sql` (10 assertions, ten attack classes declared, TENANT, STATE, INPUT, CONCURRENCY, REPLAY and BUSINESS N/A) proves that a ceo grants only at `aal2` and an employee cannot grant itself `MANAGE_PERMISSIONS`; that a live grant moved to another user is recorded as revoked from the first and granted to the second, a grant turned into a deny as the grant leaving and the deny taking effect, and a reason edit records nothing; and that a session-less platform write lands. Tests 10 (MEAS-2: seventeen tables), 92, 96 and 99 (a leftover claim cleared before a system-path grant write, as test 38 since SPEC-300; test 92's foreign-key proof by the owner at `aal2`) moved for those reasons; 35, 83, 98, 103, 106, 116, 120, 126, 131, 134, 141 and 150 pass unchanged. **Swept and classified as non-defects:** an employee is refused by RLS; the platform-permission guard (SUB-3) is unchanged. **Recorded positions:** `created_at` is caller-supplied on INSERT and read by nothing that decides (SPEC-216's schema-wide question); the grant events keep the `warning` severity they have carried since `202607059800`, where canon 27 lists `security`. 0 hosted grants. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_permission_grant_authority` refuses a grant of a key the caller does not hold and any grant or deny on an owner by a non-owner; `public.grant_user_permission` and `public.revoke_user_permission` are the bounded doors. Tests 204 and 205 pin it. |
   | `user_role_assignments` | **AUDITED** | ADVERSARIAL | `SPEC-302-a-role-grant-changes-only-by-revoke-and-assign` | URA-1, URA-2, URA-3, ADMIN-4, USR-6 | `162_a_role_grant_changes_only_by_revoke_and_assign_test.sql` (19 assertions, ten attack classes declared, CONCURRENCY and REPLAY N/A) proves that a password-only (`aal1`) session is refused every re-point of a live grant (role, holder, branch scope, start) and a live grant's end extension, as the RPC refuses it; that a stepped-up session is refused a re-point too and the grant is unchanged; that the RPC revoke, a direct expiry and a reactivation still work and are each recorded once with the actor while refused and no-op updates record nothing; that a lone owner cannot demote their own grant and ADMIN-2 still refuses their revoke; and that a session-less platform write is still admitted. Positions: a grant issued with a future start records `role_assigned` at issue; a `platform` scope from a tenant session is accepted and read by nothing. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_role_assignment_change` now runs on INSERT as on UPDATE and refuses, on every session write, a role whose keys the caller does not hold (`app.holds_all_role_keys`), an `owner` grant or an owner's grant touched by a non-owner, a `platform` scope from a tenant session (the earlier position that such a scope is accepted and read by nothing is withdrawn), and the end of the tenant's last owner (`app.assert_owner_remains`, so ADMIN-2 no longer rests on the emitter); a department now binds only inside its own branch through the composite key `(tenant_id, branch_id, department_id)`. `204_admin_writes_are_bounded_by_the_callers_authority_test.sql` (32 assertions) pins it. |
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. |
   ```

   The resulting file's Git blob is 1305a1ad93619350516d9193295140a011f1c349.

26. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `# Account Control and Branch Customers`; if so record Already Applied when its Git blob is 4cf0f2dd4e1723c58699dd4b6d51158f1f44f794, and otherwise stop and report. Otherwise make exactly these 2 edits (the account control and branch customers section, with customers branch-scoped), each matched once, and change nothing else:

   a) replace the lines
   ```text
   `customers` is deliberately **not** branch-scoped — see `05_customer_identity.md` §Customer
   Cross-Branch Awareness. Branch-scoping the master row would prevent a second branch finding a
   returning customer and would produce the duplicate canon 05 forbids. The customer's *activity* is
   branch-scoped, which is that section's "detailed event content from another branch is not shown".
   ```
   with
   ```text
   `customers` is branch-scoped since SPEC-356 (register BRANCH-3), under the owner's instruction of
   2026-12-08 that each branch is completely independent and only a company-wide manager sees every
   branch. This supersedes the earlier rule that the master row stayed tenant-wide. A returning customer
   still cannot be duplicated: phone uniqueness stays tenant-wide, so a second branch is refused, which
   reveals only that the customer exists (tracked to the G24 review). See §Account Control and Branch
   Customers.
   ```

   b) immediately after the lines
   ```text
   manager without the key is refused. `public.workspace_dashboard` is SECURITY INVOKER: RLS decides each figure.

   ---

   ```
   insert
   ```text
   # Account Control and Branch Customers

   Implemented by SPEC-356 (`20261209100000`, registers USR-6 and BRANCH-3), under the owner's instructions of
   2026-12-08: account control follows the org chart (owner > CEO > branch manager > department manager > staff), and
   each branch is independent.

   - **Rank.** `app.role_rank`: owner 5; ceo and system_administrator 4; branch_manager and finance_manager 3;
     department_manager 2; every other role 1. A member's rank (`app.user_rank`) counts every role not yet ended,
     scheduled ones too (fail closed).
   - **Reach.** `app.can_reach_user(target)` holds only when the target's rank is lower than the caller's and every
     placement and role of the target lies inside the caller's own manager-rank units (`app.caller_units`). A live
     owner reaches everyone. Nobody changes their own roles, placement or suspension, except a live owner for roles
     and placement; one active owner always remains.
   - **One check, every path.** The four guards of §Administrative Authority (role assignment, placement, membership,
     permission grant) carry the reach check, so the RPCs, the policies and a direct table write meet it alike.
   - **Suspend, password reset, TOTP reset.** One door, `public.request_user_security_action(user, action)`, asks
     `MANAGE_USERS`, the tenant, not self, reach, and at most 20 requests per actor per 10 minutes (`PT429`), records
     the event (`password_reset`, `totp_reset`) and returns the target's auth user id. The Auth admin call lives only
     in the `user-security` Edge Function, the only holder of the secret key; no client ever sees it.
   - **Branch customers.** `customers.branch_id` is set on insert (the given branch, the registering branch, the
     creator's placement, or the tenant's only branch; otherwise NULL, seen only company-wide). RLS on `customers`,
     `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and
     `customer_identity_merges` admits a caller with a company-wide read or one whose visible branches hold the
     customer; the children follow their customer.
   - **Moving a customer.** Only `public.reassign_customer_branch(customer, branch)` under `VIEW_ALL_BRANCHES` moves a
     customer, inside the tenant, with the event `customer_branch_reassigned`; a trigger refuses any other change of
     the branch (`42501`).

   | Door | Key |
   | --- | --- |
   | `public.request_user_security_action` | MANAGE_USERS, and reach over the target |
   | `public.reassign_customer_branch` | VIEW_ALL_BRANCHES |

   ---

   ```

   The resulting file's Git blob is 4cf0f2dd4e1723c58699dd4b6d51158f1f44f794.

27. Check whether `_ORVION_CANONICAL/05_customer_identity.md` contains `Amended by SPEC-356 (owner instruction 2026-12-08`; if so record Already Applied when its Git blob is dc969a07a62a7d86fecebe336667dde6858b856e, and otherwise stop and report. Otherwise make exactly this one edit (the amendment: customers are branch-owned under the owner's 2026-12-08 instruction), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Coordination between branches may happen manually outside the system after the summary is seen.

   ```
   insert
   ```text
   Amended by SPEC-356 (owner instruction 2026-12-08: each branch is completely independent; only the company manager
   sees both). A customer belongs to one branch, and only a holder of `VIEW_ALL_BRANCHES` sees customers, and this
   summary, across branches. A branch employee meets another branch's customer only as the refusal of a duplicate
   primary phone, which reveals existence and nothing else (tracked to the G24 review). See canon 28 §Account Control
   and Branch Customers.

   ```

   The resulting file's Git blob is dc969a07a62a7d86fecebe336667dde6858b856e.

28. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-356 pre-deploy verification.`; if so record Already Applied when its Git blob is a168758ef52ed48927e40c85bfb732c4166674c0, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 285, Platinum Primary verified separately at 284), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 284 migrations** (latest `20261208100000`), ledger `7e0f185211ccedb54ecb6be8f767b9ed`. full-function-surface hash `1d984e2b823502fd6519164276dc72d1` (403 functions), structural-surface hash `834a928068db70d9d45f7263a4d75626` (3,321 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-08. **95 client RPCs**. Suite **208 files / 4227 assertions**.
   ```
   with
   ```text
   Live state: SPEC-356 pre-deploy verification. **Repository and local stack at 285 migrations** (latest `20261209100000`), ledger `cfed5e78c8751e4d6ac739a98a98c62c`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 284 migrations** (latest `20261208100000`, ledger `7e0f185211ccedb54ecb6be8f767b9ed`), with the SPEC-356 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **97 client RPCs**. Suite **210 files / 4321 assertions**.
   ```

   The resulting file's Git blob is a168758ef52ed48927e40c85bfb732c4166674c0.

29. **Establish readiness and the exact Primary preflight.**
    - Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 81 public tables, API generation and Git blob comparison with the baseline contract.
    - Verify 285 migrations, latest `20261209100000`, fingerprint `cfed5e78c8751e4d6ac739a98a98c62c`, 210 files and 4321 assertions.
    - Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 284 migrations, latest `20261208100000`, fingerprint `7e0f185211ccedb54ecb6be8f767b9ed`, the target, the new functions, `app.user_security_requests` and `customers.branch_id` absent, only the `storage-executor` Edge Function deployed and certified Primary parity.
    - Preserve the scoped baseline row counts for `customers`, `users`, `user_role_assignments` and `user_branch_assignments`, fresh lock evidence and the native exact-DDL and recovery prerequisites.
    - Verify the migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route.
    - While these measurements agree, the manifest keeps the pre-deploy Live state of Step 28.
    - Require the unchanged consistency guard to report only the missing exact Primary row under RECOVER-1.
    - In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal.
    - The real implementation commit and DONE belong after the Primary readback, parity and record updates.

30. **Apply the one exact migration once and deploy the one Edge Function, after Gate 2 with separately recorded current authority.**
    - Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`.
    - Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write.
    - Apply `20261209100000`.
    - Afterward verify:
      - the expected ledger row;
      - the rank and reach helpers, `app.request_user_security_action` and `app.reassign_customer_branch` with an empty search path, and both public wrappers SECURITY INVOKER;
      - EXECUTE on both public wrappers for `authenticated` only, never `anon` or `public`;
      - `app.user_security_requests` with RLS on and no client grant;
      - `customers.branch_id`, its index, the branch policies and the two customer triggers;
      - 81 public tables, 77 catalog types and 660 values;
      - the scoped row counts.
    - Deploy `supabase/functions/user-security/index.ts` from the exact Draft blob as the `user-security` function with JWT verification on; create no secret (the hosted runtime injects the key); verify it is listed ACTIVE beside `storage-executor`.
    - If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven.
    - On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry.
    - A reversal requires a separately authorized corrective migration and Edge Function delete.

31. **Record verified closure and resolve RECOVER-1.**
    - From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method.
    - Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, carrying the matched hashes and their counts.
    - Retain the suite count and regenerate discovery.
    - No other payload file changes after Step 28.
    - Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

32. **Verify and release through the native lifecycle.**
    - Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence.
    - Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`.
    - Make no Founder Secondary write, `supabase config push`, secret, key or deployment beyond Step 30.
    - Set `Last Completed: **SPEC-356: Account control follows the org chart.**`, clear the active pointer, regenerate discovery and bind the exact candidate.
    - Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The G19/G26 migration exists exactly. `check: blob supabase/migrations/20261209100000_account_control_and_branch_customers.sql 890bba02bf02291768805faac2ecb693146af9a8`
- [x] The account control test exists exactly. `check: blob supabase/tests/209_account_control_follows_the_org_chart_test.sql a876f936222a1c17c0715b7eb913e11b0f7e33ac`
- [x] The branch customers test exists exactly. `check: blob supabase/tests/210_customers_stay_inside_their_branch_test.sql cd5d96321641d9489cddaffade1e7535950db34d`
- [x] The account security Edge Function exists exactly. `check: blob supabase/functions/user-security/index.ts 0aa465f6125f2594a8df556955815937c70decde`
- [x] The recovery email template exists exactly. `check: blob supabase/templates/recovery.html 5304b46e5a06267035e3213861c10e106649dae9`
- [x] The local stack configuration carries the recovery template block. `check: blob supabase/config.toml 7ef6d29abb2c396805e9cc617bfb25f5870cce07`
- [x] The conversation parity test follows branch customers. `check: blob supabase/tests/125_conversation_creation_parity_test.sql 6ee3f17188f69d1846affbf00ae1f3e3ee820f45`
- [x] The service request test follows branch customers. `check: blob supabase/tests/149_a_service_request_begins_requested_under_its_creator_test.sql 5168e0f26252b33673ddff8937d6ee422689d97e`
- [x] The complaint test follows branch customers. `check: blob supabase/tests/154_a_complaint_begins_new_under_its_creator_test.sql 9cd0cf8c0b3650cc32eb797f54f74daa848fb7ae`
- [x] The class A events test follows branch customers. `check: blob supabase/tests/38_class_a_events_test.sql 3170c26f6259385a925926fbe0b5ca7e16cb080a`
- [x] The consent audit test follows branch customers. `check: blob supabase/tests/163_the_consent_record_audit_test.sql bb4d9a46d7f930345acde2c1a6519128ac675005`
- [x] The ceiling inventory test counts the new event. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql 2c5a36bdfd614b98d063c081f8162a39df702bd1`
- [x] The contact method test follows the branch child-row policy. `check: blob supabase/tests/189_a_contact_method_change_is_refused_at_the_update_door_test.sql 4de61faecb62c9936f388e4ebdb02ec57f532a36`
- [x] The admin write bounds test follows the chart. `check: blob supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql 903a938a6286ede9d79fe2a7e4121314a622fd75`
- [x] The admin RPC test follows the chart. `check: blob supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql aca3f04d59c4b561800eb45a5d3dfea42eaf8d41`
- [x] The read scope model test has branch customers. `check: blob supabase/tests/21_read_scope_model_test.sql bd3d779281229a35782c0dbc7eb52d5545aa5f72`
- [x] The event visibility test follows the owning branch. `check: blob supabase/tests/27_event_visibility_test.sql e8e361b0ed06a0e055b81f516496c696934c7f85`
- [x] The API surface test counts the new endpoints. `check: blob supabase/tests/53_api_surface_test.sql f7680dd9e592927de643753a62010210f540a3c1`
- [x] The HTTP end-to-end check covers the door and branch customers. `check: blob scripts/verify_api_end_to_end.ps1 a771c976517df0f50b3333ce4b139bb0939206ef`
- [x] The database types are regenerated. `check: blob apps/web/src/lib/database.types.ts 04ac00ded6dd7e711ac2b88fe2e5609382a3abac`
- [x] The generated API contract is regenerated. `check: blob reports/master/MASTER_API_CONTRACT.md 2eee86472396361f7dfa06ced85ff22ed1a4f0e9`
- [x] The plan records the dated header. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 8e9932a24d9e9db6c7ce07f76bc1a46db5c76f8d`
- [x] The gap register records USR-6 and BRANCH-3. `check: blob reports/master/MASTER_GAP_REGISTER.md dfd63be4aaf6f52a62bbd6aa7ff44b7d52a66844`
- [x] The disposition records the changed rows. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 1305a1ad93619350516d9193295140a011f1c349`
- [x] The permissions matrix canon names account control and branch customers. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 4cf0f2dd4e1723c58699dd4b6d51158f1f44f794`
- [x] The customer identity canon records the branch amendment. `check: blob _ORVION_CANONICAL/05_customer_identity.md dc969a07a62a7d86fecebe336667dde6858b856e`
- [x] The DATABASE smoke pins the two new event types. `check: blob scripts/verify_database.sql 1c81bab12d36d707e3ec9ff270cd0b2a41e3bbab`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The root package manifest is unchanged. `check: same package.json @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The root lockfile is unchanged. `check: same package-lock.json @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @3312fcf5077fd5e68d25e136c302798f26fc31a7`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **210 files / 4321 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree, and the `user-security` Edge Function is deployed; USR-6 and BRANCH-3 are closed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest 76 of 76, Knip, build, 122 end-to-end runs with zero axe violations against the local stack, and 74 HTTP checks) pass in the native Finish; nothing is deployed beyond the one approved migration and the one Edge Function.

## Execution Log

None.


### 2026-12-12 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 3312fcf5077fd5e68d25e136c302798f26fc31a7 and every source anchor matched there; Draft allocated as 1b99b08 and approved as 8f22b71 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261209100000_account_control_and_branch_customers.sql` edited exactly as the step states; blob 890bba02bf02291768805faac2ecb693146af9a8 (1035 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/209_account_control_follows_the_org_chart_test.sql` edited exactly as the step states; blob a876f936222a1c17c0715b7eb913e11b0f7e33ac (279 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/210_customers_stay_inside_their_branch_test.sql` edited exactly as the step states; blob cd5d96321641d9489cddaffade1e7535950db34d (316 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/functions/user-security/index.ts` edited exactly as the step states; blob 0aa465f6125f2594a8df556955815937c70decde (144 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/templates/recovery.html` edited exactly as the step states; blob 5304b46e5a06267035e3213861c10e106649dae9 (11 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/config.toml` edited exactly as the step states; blob 7ef6d29abb2c396805e9cc617bfb25f5870cce07 (6 insertions, 0 deletions).
- Step 8 Applied: `supabase/tests/125_conversation_creation_parity_test.sql` edited exactly as the step states; blob 6ee3f17188f69d1846affbf00ae1f3e3ee820f45 (3 insertions, 2 deletions).
- Step 9 Applied: `supabase/tests/149_a_service_request_begins_requested_under_its_creator_test.sql` edited exactly as the step states; blob 5168e0f26252b33673ddff8937d6ee422689d97e (3 insertions, 2 deletions).
- Step 10 Applied: `supabase/tests/154_a_complaint_begins_new_under_its_creator_test.sql` edited exactly as the step states; blob 9cd0cf8c0b3650cc32eb797f54f74daa848fb7ae (3 insertions, 2 deletions).
- Step 11 Applied: `supabase/tests/38_class_a_events_test.sql` edited exactly as the step states; blob 3170c26f6259385a925926fbe0b5ca7e16cb080a (3 insertions, 2 deletions).
- Step 12 Applied: `supabase/tests/163_the_consent_record_audit_test.sql` edited exactly as the step states; blob bb4d9a46d7f930345acde2c1a6519128ac675005 (12 insertions, 4 deletions).
- Step 13 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob 2c5a36bdfd614b98d063c081f8162a39df702bd1 (4 insertions, 3 deletions).
- Step 14 Applied: `supabase/tests/189_a_contact_method_change_is_refused_at_the_update_door_test.sql` edited exactly as the step states; blob 4de61faecb62c9936f388e4ebdb02ec57f532a36 (4 insertions, 1 deletions).
- Step 15 Applied: `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql` edited exactly as the step states; blob 903a938a6286ede9d79fe2a7e4121314a622fd75 (19 insertions, 5 deletions).
- Step 16 Applied: `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql` edited exactly as the step states; blob aca3f04d59c4b561800eb45a5d3dfea42eaf8d41 (10 insertions, 2 deletions).
- Step 17 Applied: `supabase/tests/21_read_scope_model_test.sql` edited exactly as the step states; blob bd3d779281229a35782c0dbc7eb52d5545aa5f72 (14 insertions, 8 deletions).
- Step 18 Applied: `supabase/tests/27_event_visibility_test.sql` edited exactly as the step states; blob e8e361b0ed06a0e055b81f516496c696934c7f85 (10 insertions, 4 deletions).
- Step 19 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob f7680dd9e592927de643753a62010210f540a3c1 (9 insertions, 2 deletions).
- Step 20 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 1c81bab12d36d707e3ec9ff270cd0b2a41e3bbab (5 insertions, 3 deletions).
- Step 21 Applied: `scripts/verify_api_end_to_end.ps1` edited exactly as the step states; blob a771c976517df0f50b3333ce4b139bb0939206ef (47 insertions, 0 deletions).
- Step 22 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 04ac00ded6dd7e711ac2b88fe2e5609382a3abac (15 insertions, 3 deletions).
- Step 23 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 2eee86472396361f7dfa06ced85ff22ed1a4f0e9 (6 insertions, 4 deletions).
- Step 24 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 8e9932a24d9e9db6c7ce07f76bc1a46db5c76f8d (2 insertions, 2 deletions).
- Step 25 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob dfd63be4aaf6f52a62bbd6aa7ff44b7d52a66844 (4 insertions, 2 deletions).
- Step 26 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 1305a1ad93619350516d9193295140a011f1c349 (13 insertions, 13 deletions).
- Step 27 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob 4cf0f2dd4e1723c58699dd4b6d51158f1f44f794 (41 insertions, 4 deletions).
- Step 28 Applied: `_ORVION_CANONICAL/05_customer_identity.md` edited exactly as the step states; blob dc969a07a62a7d86fecebe336667dde6858b856e (6 insertions, 0 deletions).
- Step 29 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 28, pre-deploy Live state, blob a168758ef52ed48927e40c85bfb732c4166674c0); Draft Step 31 then replaced that Live state with the verified 285 state, committed blob 71797aa89f5f395a146ec4b638c200f9cc438ab2 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 29 Applied: native DATABASE readiness passed (pgTAP 210 files / 4321 twice, Result PASS; native HTTP 74 passed, 0 failed; smoke ALL CHECKS PASSED at 81 tables and 77/660 catalog; DATABASE RUNTIME VERIFICATION PASSED; READINESS EXIT 0) (Workbench spec356/runtime/original-step29-readiness.log); local ledger 285 / 20261209100000 / cfed5e78c8751e4d6ac739a98a98c62c MATCH, migration blob 890bba02bf02291768805faac2ecb693146af9a8 MATCH, generated API contract blob 2eee86472396361f7dfa06ced85ff22ed1a4f0e9 equals the tracked file and the Draft output (original-step29-local.log); Primary read-only preflight 284 / 20261208100000 / 7e0f185211ccedb54ecb6be8f767b9ed, target and the 13 new functions absent, app.user_security_requests and customers.branch_id absent, scoped rows 0, no scoped exclusive locks, no other client sessions, certified parity combined 834a928068db70d9d45f7263a4d75626 (3321) equal to the SPEC-354 post-deploy, user-security absent (primary-preflight-read.log, primary-preflight-step29.log); consistency guard reported only RECOVER-1 (original-implement-consistency.log).
- Draft Step 30 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256 22232FDC3217AA50B05EE723BB84B769BF9B8B45A84C6DDB0B00D7FF00762169, 20261209100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 032a584a93756f8ccf49a09158f75eb6, gate2-transcription-md5.log; connector version renamed by the guarded block original-primary-rename.sql, row count 1); post-deploy ledger 285 / 20261209100000 / cfed5e78c8751e4d6ac739a98a98c62c, the target facts equal local-target-facts-285.json in every field but the row counts of Primary itself (0, equal to its pre-apply values), and all ten ACL parity surfaces plus combined 5ce70fb318ea760f524bd3c95edc2ebc (3353) and functions 83d038d7f921a3353489eb9b16c8f2bb (416) equal the local 285 state; Edge Function user-security deployed once, ACTIVE version 1, verify_jwt true, no secret created, deployed index.ts byte-equal to the repository file (SHA-256 7d4117cf...7c81a6) (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 31 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 285-entry ledger read from Primary at 2026-12-12 05:50:30 UTC (fingerprint cfed5e78c8751e4d6ac739a98a98c62c), function surface 83d038d7f921a3353489eb9b16c8f2bb (416) and structural surface 5ce70fb318ea760f524bd3c95edc2ebc (3353), blob e1641a698bc19049973083d701b26b82eee011b6 (11 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step31.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-12 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-356 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner words of 2026-12-08 that account control follows the org chart (owner-2026-12-08-account-hierarchy-modules-training.txt, SHA-256 12D10D332E08B524DBBF229D9877CFF07F8BECA41E744EB0BDA0CAA0CEEFAC85), that each branch is independent (owner-2026-12-08-branch-independence-and-key-question.txt, SHA-256 FDFD8FB4B75528E8E226F90228DE215BB1398873B5E69031D14CF56AC946D1D5), the approval of the design with no key exposure (owner-2026-12-08-approve-design-no-key-exposure.txt, SHA-256 D78C50C59AB85CBEA129B5E94498B216C4C559BC1229157A7A7E04D10C8E8EFE) and the SPEC-356 order (owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22), then the owner instruction of 2026-12-03 to fix backend gaps found during the front-end (SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the owner words of 2026-12-07 (SHA-256 6832ADFF04EBF6213C10018D7F71F405A36066F7012CF979E995D02DE1D982A3), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 22232FDC3217AA50B05EE723BB84B769BF9B8B45A84C6DDB0B00D7FF00762169, Git blob b6427f7dbc158f5d181cd9dea3dbaaac4d0dc4f6, CRM baseline 3312fcf (SPEC-355 Complete, bound and released). Migration 20261209100000: account control follows the org chart (rank and reach gate the role, placement, membership and grant guards; one door request_user_security_action for suspend and password or TOTP reset, the Auth change done only by the Edge Function user-security, the sole holder of the Auth admin key) and customers stay inside their branch (customers.branch_id, branch read and write policies, reassign_customer_branch). pgTAP 209 and 210 red before and green after; fresh-reset suite 210 files 4321 assertions twice; verify_database and verify_api_end_to_end 74 of 74; Edge Function web test 26 of 26; final-tree consistency RECOVER-1 only; native isolated Approve 83089de, implement files 28 mismatches 0 refused only by RECOVER-1, criterion checks 40 of 40 passed on the rehearsal tree. Gate 1 only; Gate 2 is decided in its own record under the standing Gate 2 words (SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE) only after the Step 29 readiness passes. Immediately before allocation the hash, the Draft blob b6427f7dbc158f5d181cd9dea3dbaaac4d0dc4f6, all 23 source anchors, the baseline HEAD 3312fcf5077fd5e68d25e136c302798f26fc31a7 against refreshed origin/main 3312fcf5077fd5e68d25e136c302798f26fc31a7 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 1b99b08. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 22232FDC3217AA50B05EE723BB84B769BF9B8B45A84C6DDB0B00D7FF00762169, allocated blob b6427f7dbc158f5d181cd9dea3dbaaac4d0dc4f6, the 28 literal outputs (the migration, the user-security Edge Function, the recovery email template and its config block, the two new and twelve updated pgTAP tests, the database smoke, the HTTP check, the regenerated database types and API contract, the three master registers, canon 05 and 28 and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 12 unchanged files and the declared scope verified; the migration applied once and the Edge Function deployed to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt a356315a7390c0938f54b2c3bc035d35bf2e2326a9b6a6a251f5b4a571438426, finishHead 3fad1cab3d8462cb23f802a3afcff3934283f9d9, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt a356315a7390c0938f54b2c3bc035d35bf2e2326a9b6a6a251f5b4a571438426 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity, the deployed Edge Function and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 3312fcf5077fd5e68d25e136c302798f26fc31a7 (SPEC-355 Complete and released; CRM main at 3312fcf).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-12-08 ~18:07 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-08-account-hierarchy-modules-training.txt`, SHA-256 12D10D332E08B524DBBF229D9877CFF07F8BECA41E744EB0BDA0CAA0CEEFAC85: account control flows down the hierarchy owner, CEO, branch manager, department manager, staff, for roles, suspension, password reset and TOTP reset.
- 2026-12-08 ~18:18 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-08-branch-independence-and-key-question.txt`, SHA-256 FDFD8FB4B75528E8E226F90228DE215BB1398873B5E69031D14CF56AC946D1D5: each branch is completely independent; only the company manager sees both branches.
- 2026-12-08 ~18:34 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-08-approve-design-no-key-exposure.txt`, SHA-256 D78C50C59AB85CBEA129B5E94498B216C4C559BC1229157A7A7E04D10C8E8EFE: the owner agrees with the suggested design and accepts no scenario that exposes a key.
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

The decisions are Workbench `data/records/batch6/fe4/spec356/DECISION-SPEC-356.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec356/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/config.toml` | `d94ae27763ac175bea9aa56b87d6ca8b36809881` |
| `supabase/tests/125_conversation_creation_parity_test.sql` | `d66c4bdfbebe4ca068ad7d2f932e4d43832a2003` |
| `supabase/tests/149_a_service_request_begins_requested_under_its_creator_test.sql` | `f4e8ca615ec95b698725e6e1a49bc2192bed25e6` |
| `supabase/tests/154_a_complaint_begins_new_under_its_creator_test.sql` | `76063a98e7c954852a29178595540e96a29b4f26` |
| `supabase/tests/38_class_a_events_test.sql` | `25e481393523dae92d61feb3b7b0949b4a45624a` |
| `supabase/tests/163_the_consent_record_audit_test.sql` | `b636fc860e16127d63e5beb48fcb87b011743c5e` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `01c94337c86ec94f96b81aef84603f49c378255a` |
| `supabase/tests/189_a_contact_method_change_is_refused_at_the_update_door_test.sql` | `85f9d02296a20357411b5df659b9eeab9bb3d36e` |
| `supabase/tests/204_admin_writes_are_bounded_by_the_callers_authority_test.sql` | `36fbbde86969daa3d86fa97d25282a5988f6d6aa` |
| `supabase/tests/205_admin_rpcs_change_identity_records_within_authority_test.sql` | `355202ce0463cbda2cf6a780e99021ed459db2d2` |
| `supabase/tests/21_read_scope_model_test.sql` | `062dfa0a0f6b9b9f093c236d86956b0ca8451f16` |
| `supabase/tests/27_event_visibility_test.sql` | `8c4ce988b12aea39d9fedc7b78a709dce5406ebf` |
| `supabase/tests/53_api_surface_test.sql` | `cc95abeb0bccb79c14c8f58cdbab9011817c93b8` |
| `scripts/verify_database.sql` | `6c41fe9f74044d5100b4bdfafcd5f5c47ee84212` |
| `scripts/verify_api_end_to_end.ps1` | `8bd7f485e6028fbd49576712b62b68a7aabd7468` |
| `apps/web/src/lib/database.types.ts` | `0293a7333746658cb69119c40845cc175f4d366e` |
| `reports/master/MASTER_API_CONTRACT.md` | `cec392e57d0e1a4e8ce1273fd1dbf97645012273` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `47518768faeadb8ae2ccf02154366f80bfb15ae3` |
| `reports/master/MASTER_GAP_REGISTER.md` | `6ca2c378a93127a697b1e0aa83345159b1dca33d` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `d1e1bb3fe067a9d2d2680a22de23d4495cbc0452` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `6a4fb8ad4023f2afbb680c0d66c91de53952a99c` |
| `_ORVION_CANONICAL/05_customer_identity.md` | `871995f41b4d107380f6f70e41be9c3fafca4019` |
| `_ORVION_CANONICAL/manifest.md` | `d2432df4e83cdc16dfa5962dcb6f9f2f0fb1cf50` |
