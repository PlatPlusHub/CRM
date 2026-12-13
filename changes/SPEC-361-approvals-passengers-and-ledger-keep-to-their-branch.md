# Change Request — SPEC-361

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Keep approval requests, passengers with no customer, the ledger and the financial accounts inside their branch at the database door (BRANCH-4), in one forward migration, and add the local-only seed of a fictional training company with two branches, delegated under the owner's frontend delegation and the SPEC-356 order of 2026-12-08 (G24).

## Business Reason

G24 gives the owner a fictional company, Horizon Gate Travel, with a Cairo and an Alexandria branch and an account for every rung of the hierarchy, so the CRM can be tested as a real company would use it. Seeding the two branches showed that a Cairo staff member read every Alexandria approval request, every passenger with no customer (passport and visa data), and every journal entry, line and financial account without a finance key (BRANCH-4). The owner's rule is that each branch is completely independent and only the company manager sees both.

## Risks

The migration changes four live tables:
- `public.approval_requests`: `scope_read` reads through a visible booking item, the requester, whole-tenant read, or (no booking item) the reviewer key of the request's type; `scope_insert` requires a visible booking item;
- `public.passengers`: adds `branch_id` with the tenant-qualified FK `passengers_branch_id_fkey`, the index `passengers_tenant_branch_idx`, a backfill, `app.derive_passenger_owning_branch` (DEFINER) and `app.guard_passenger_branch_change` (INVOKER) with their triggers, and a branch-aware `tenant_isolation` policy;
- `public.journal_entries` and `public.journal_entry_lines`: `scope_read` requires `VIEW_FINANCIAL_DOCUMENTS` or whole-tenant read, and a line follows a visible header;
- `public.financial_accounts`: `tenant_isolation` is replaced by `scope_read` (finance key) and tenant-only `scope_insert` and `scope_update`.

It moves pinned facts:
- test 102 gives its plain employee the fixture role `fa102_ledger_reader` (only `VIEW_FINANCIAL_DOCUMENTS`), so assertion 6 is still the UPDATE guard's refusal and not invisibility;
- test 193 pins the `journal_entries.scope_read` text at md5 `762d13e83f60d25fd7c8686940102423`;
- the public table count stays 87, and the catalog stays 82 types and 686 values.

The seed `apps/web/scripts/seed-training.mjs` writes only to a local API host and never writes its password to a file.

Deferred, owner and trigger in Workbench `data/records/batch6/fe4/spec361/DECISION-SPEC-361.md` item 12: finance keys read the whole tenant's ledger (no branch dimension in the ledger; trigger: a branch-level accounting requirement); a request with no booking item is read by every holder of its reviewer key; a NULL-branch passenger with no customer is seen only company-wide or through a visible booking item.

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-360 (Complete and released at 51277aa78d911bf616d9b091302464ae2da3c54a), migrations `20261209100000` and `20261211100000` (the customers and company-assets branch pattern) and `app.authorize`. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-361-approvals-passengers-and-ledger-keep-to-their-branch.md`
- `supabase/migrations/20261213100000_branch_scope_for_approvals_passengers_and_ledger.sql`
- `supabase/tests/213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql`
- `apps/web/scripts/seed-training.mjs`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/193_structural_control_presence_test.sql`
- `apps/web/package.json`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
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
- `apps/web/package-lock.json`

Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-360-company-assets-carry-kind-dates-branch-and-private-cost.md`: the branch pattern this change reuses.
- `reports/master/MASTER_GAP_REGISTER.md`: BRANCH-3.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `approval_requests`, `passengers`, `journal_entries`, `journal_entry_lines` and `financial_accounts` rows.
- `_ORVION_CANONICAL/28_permissions_matrix.md`.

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
Pass 1 Design: Thirteen literal steps, each file bound by its exact Git blob, then four closing steps:
- `supabase/migrations/20261213100000_branch_scope_for_approvals_passengers_and_ledger.sql`: the G24 migration: approval requests, passengers with no customer, the ledger and the accounts keep to their branch (`a49d95ddfc43b5fb8b725fd8c72bdb1a26e602fe`).
- `supabase/tests/213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql`: the test that approvals, passengers and the ledger stay inside their branch (`7c223cd708047058b0860161aad7a11b4a43c028`).
- `apps/web/scripts/seed-training.mjs`: the local-only seed of the fictional training company (`c088b52f503f7b60731d5380491b27e1c8c46424`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: test 102 keeps its UPDATE-guard assertion through the fixture role fa102_ledger_reader (`47a5285d1243a01e3792d2e69fcacf5c406787a9`).
- `supabase/tests/193_structural_control_presence_test.sql`: test 193 pins the new journal_entries read policy (`cb63778447c7227de81667fa38af49cdbeed21fc`).
- `apps/web/package.json`: the seed:training script line (`bcb810696b2cee0a86269ab1f83739a293653520`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`88e2d42279ec580d6ef33d9de327057bd1862351`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`d7a68025cece43f633b9442cfa41f09c501dbde0`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-361 (`3b23679460b24dc465f0c7c5887504a1d01c017a`).
- `reports/master/MASTER_GAP_REGISTER.md`: BRANCH-4 registered and fixed (`3c63df7ad47273a19df10e81f42ddca73419eeaf`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the five surface rows updated and audited (`ad53dc05303b03ad3357ce9cf224561afa0e1714`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: the branch scope of approvals, passengers and the ledger (`67587bc457b7a1fd7e674397369daa0113ffa53c`).
- `_ORVION_CANONICAL/manifest.md`: the pre-deploy Live state and the suite count: repository and local stack at 288, Platinum Primary verified separately at 287 (`26fb4dd982a37421b251189ee2ed9bf0f9f38cb4`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec361/DECISION-SPEC-361.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- a `created_by` filter on passengers: it would hide a passenger from a colleague in the same branch;
- deferring the leaks to a later change: the training company is the owner's test and would leak across its own branches;
- weakening test 102 assertion 6 to accept invisibility: the fixture role keeps it proving the UPDATE guard;
- an HTTP copy of test 213 in `verify_api_end_to_end.ps1`: PostgREST runs as `authenticated`, which test 213 already is, and the existing HTTP check passes 86 of 86;
- renaming the migration's policies to give the API contract step a unique marker: it would break the `scope_*` naming (decision item 15).

Other design choices:
- the passenger's branch is the given branch, else the creator's placement, else the tenant's only active branch, as for customers and assets; the backfill takes the customer's branch, else the only active branch, else NULL (fail closed);
- a branch move is refused (42501) unless the writer reads the whole tenant, and test 213 pins the guard's own message;
- approval reviewers reuse the reviewer-key mapping `scope_update` already uses;
- ledger and account writes stay tenant-only, because the write capability is charged by the existing trigger (test 102).

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-13.

At the baseline, on the local stack (Workbench `data/records/batch6/fe4/spec361/runtime/red-green/`, method `rig-scripts/spec361-red-green.ps1`, a fresh reset before each case):
- test 213 fails 20 of its 30 assertions before the migration (`pgtap213-red.log`), and passes after it (`pgtap213-green.log`);
- dropping the guard trigger fails tests 3 and 28; dropping the derive trigger fails all 30; removing the passengers branch fails all 30;
- a tenant-only approvals read fails tests 12, 15, 17 and 23; a tenant-only approvals insert fails 21 and 23;
- a tenant-only ledger read fails 13 and 19; a tenant-only accounts read fails 13 and 19.

On a fresh reset of `proto361` at 51277aa78d911bf616d9b091302464ae2da3c54a with the 13-path payload (Workbench `data/records/batch6/fe4/spec361/runtime/run1/`):
- the reset exits 0 and both full pgTAP runs exit 0 (`db-reset-1.log`, `test-db-1.log`, `test-db-2.log`);
- the HTTP end-to-end check reports 86 passed and 0 failed (`verify-api-e2e-1.log`);
- the DATABASE smoke passes at 87 tables and 82 catalog types with 686 values (`verify-database-1.log`);
- the ledger reads 288, `20261213100000`, `35708ffbda1a3426141dc1c0b542333e` (`proto-ledger.log`);
- the regenerated types equal the payload (`proto-types-db-diff-final.log`);
- repository consistency reports only RECOVER-1 (`consistency-proto361-final.log`);
- the suite is 213 files and 4430 assertions;
- the seeded training company keeps its branches apart for seven of its users (`runtime/training-visibility.log`);
- the web checks were not run here; the native Finish runs them.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-13 at 12:08 UTC (`primary-preflight-read.log`):
- the ledger reads 287, `20261211100000`, `94dee697c31fbd5b531b56e6c71a8d09`;
- 87 public tables; `passengers.branch_id`, both new functions and `20261213100000` absent;
- 82 catalog types and 686 values;
- 0 rows in `passengers`, `approval_requests`, `journal_entries`, `journal_entry_lines`, `financial_accounts`, `branches` and `tenants`.

Recheck live at the deployment boundary.

Selected Version: SPEC-361; selected: the next unreserved number after SPEC-360, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `approval_requests` read and insert policies | Requesters, reviewers and branch members through the REST door | WRITE | Test 213 proves reads and inserts per branch, requester, company-wide read and reviewer key. |
| `passengers` column, FK, index, triggers and policy | Members writing and reading passengers | WRITE | Test 213 proves the owning branch, the derive trigger and the move guard; existing passenger tests pass. |
| `journal_entries`, `journal_entry_lines` and `financial_accounts` policies | Finance readers and every other member | WRITE | Tests 213 and 102 prove the finance-key read and the unchanged UPDATE guard; test 193 pins the new text. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Public table count and catalog | Tests 10, 187 and the DATABASE smoke | UNAFFECTED | 87 tables, 82 types and 686 values. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 213 files and 4430 assertions. |
| The web package manifest | `npm run` scripts | WRITE | One `seed:training` script line; the dependencies are unchanged. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | BRANCH-4 registered and fixed, five disposition rows updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 15 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 14 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 16 | Step 17 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 14 | Step 15 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 15 | Step 16 | Step 17 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: the customers and company-assets branch pattern of migrations `20261209100000` and `20261211100000` (composite branch key, DEFINER derive trigger, INVOKER move guard, branch-aware policy), `app.authorize`, and the `VIEW_FINANCIAL_DOCUMENTS` read convention of payments.

Added Property: an approval request is visible only through what it concerns, its requester, whole-tenant read or its reviewer key; a passenger with no customer is visible only inside its owning branch below company-wide authority and cannot move between branches without whole-tenant read; the ledger and the accounts are read only with `VIEW_FINANCIAL_DOCUMENTS` or whole-tenant read.

Causal Negative: at the baseline test 213 fails 20 of 30 assertions (`runtime/red-green/pgtap213-red.log`); with the migration it passes.

Positive Test Design: a branch member reads and inserts approvals on visible booking items; a requester reads their own request; a company-wide member reads both branches; a reviewer-key holder reads requests with no booking item; a finance-key holder reads the ledger and the accounts.

Negative Test Design:
- another branch's approval request and passenger with no customer are not visible below company-wide authority;
- an approval request on an invisible booking item is refused at insert;
- a branch move without whole-tenant read is refused with the guard's own message;
- the ledger and the accounts are not visible without `VIEW_FINANCIAL_DOCUMENTS`;
- another tenant's rows are not visible;
- `anon` is refused.

Non-Empty Population Obligation: Before testing the refusals, the tests establish:
- two tenants, and two branches in the first;
- approval requests, passengers, journal entries, lines and accounts in each branch and in the other tenant.

Mutation Obligation: dropping the guard trigger fails tests 3 and 28; dropping the derive trigger or the passengers branch fails all 30; a tenant-only approvals read fails 12, 15, 17 and 23; a tenant-only approvals insert fails 21 and 23; a tenant-only ledger or accounts read fails 13 and 19.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the ledger row, the policies, the passengers column, FK, index, triggers and functions;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps


1. Check whether `supabase/migrations/20261213100000_branch_scope_for_approvals_passengers_and_ledger.sql` contains `-- SPEC-361 G24: branch scope for approval requests, passengers with no customer, and the ledger.`; if so record Already Applied when its Git blob is a49d95ddfc43b5fb8b725fd8c72bdb1a26e602fe, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the G24 migration: approval requests, passengers with no customer, the ledger and the accounts keep to their branch), and change nothing else:

   ```text
   -- SPEC-361 G24: branch scope for approval requests, passengers with no customer, and the ledger.
   --
   -- FOUND (live schema, measured on the training tenant of G24):
   --   * public.approval_requests.scope_read was tenant-only, so every member of a tenant read every
   --     approval request of every branch: who asked, for which booking item, and why.
   --   * public.passengers.tenant_isolation let a passenger with no customer through on the tenant alone, so
   --     passport and visa data of such a passenger crossed branches.
   --   * public.journal_entries.scope_read, public.journal_entry_lines.scope_read and the single
   --     public.financial_accounts.tenant_isolation policy were tenant-only, so any member read the ledger and
   --     every account's opening balance. Every writer of them already holds VIEW_FINANCIAL_DOCUMENTS.
   --
   -- THE SHAPE:
   --   * approval_requests: a member reads a request when the booking item it names is visible to them,
   --     when they asked for it, when they read the whole tenant, or, for a request with no booking item,
   --     when they hold the reviewer key of its type (scope_update's own CASE). A request on a booking item is
   --     inserted only when that item is visible. scope_update stays: it reads through scope_read.
   --   * passengers: an owning branch_id, derived and guarded exactly as customers (G26) and company assets
   --     (G23) have one. A passenger with a customer follows the customer; one without is seen tenant-wide, in
   --     its owning branch, or through a visible booking item it travels on. An existing passenger takes its
   --     customer's branch or its tenant's only branch; any other stays NULL (fail closed).
   --   * journal_entries and financial_accounts: read only with VIEW_FINANCIAL_DOCUMENTS or tenant-wide read
   --     (the payments convention); journal_entry_lines follow their visible header. The financial_accounts
   --     write policies stay tenant-only: the capability is charged by its trigger, not in RLS (test 102).
   --
   -- Decided with reasons in DECISION-SPEC-361.md.

   -- =============================================================================================
   -- A. APPROVAL REQUESTS
   -- =============================================================================================
   drop policy scope_read on public.approval_requests;
   create policy scope_read on public.approval_requests
       for select to authenticated
       using (
           tenant_id = (select app.current_tenant_id())
           and (
               (select app.has_tenant_wide_read())
               or requested_by = (select app.current_user_id())
               or (booking_item_id is not null
                   and exists (select 1 from public.booking_items bi where bi.id = approval_requests.booking_item_id))
               or (booking_item_id is null
                   and case approval_type_code
                           when 'finance_execution_approval' then (select app.has_permission('APPROVE_FINANCE'))
                           when 'subscription_approval' then (select app.has_permission('REVIEW_SUBSCRIPTION_PAYMENT'))
                           else (select app.has_permission('REVIEW_APPROVAL_REQUEST'))
                       end)
           )
       );

   -- A member may not plant a request on a booking item of a branch it cannot see: the item must be visible.
   drop policy scope_insert on public.approval_requests;
   create policy scope_insert on public.approval_requests
       for insert to authenticated
       with check (
           tenant_id = (select app.current_tenant_id())
           and (booking_item_id is null
                or exists (select 1 from public.booking_items bi where bi.id = approval_requests.booking_item_id))
       );

   -- =============================================================================================
   -- B. PASSENGERS WITH NO CUSTOMER: AN OWNING BRANCH, AS CUSTOMERS AND COMPANY ASSETS HAVE
   -- =============================================================================================
   alter table public.passengers add column branch_id uuid;

   -- Tenant-qualified like every other branch reference (test 14): no single-column cross-tenant path.
   alter table public.passengers add constraint passengers_branch_id_fkey
       foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict;

   -- The backfill is a data fix, not a business write: the subscription gate, updated_at and the
   -- write-capability triggers stay out of it. A passenger takes its customer's branch; a tenant with one
   -- active branch has nowhere else for the rest to belong; any other existing passenger stays NULL, seen
   -- only company-wide or through a visible booking item (fail closed).
   alter table public.passengers disable trigger user;
   update public.passengers p
      set branch_id = c.branch_id
     from public.customers c
    where c.id = p.customer_id and p.branch_id is null and c.branch_id is not null;
   update public.passengers p
      set branch_id = (select b.id from public.branches b where b.tenant_id = p.tenant_id and b.is_active)
    where p.branch_id is null
      and (select count(*) from public.branches b where b.tenant_id = p.tenant_id and b.is_active) = 1;
   alter table public.passengers enable trigger user;

   create index passengers_tenant_branch_idx on public.passengers (tenant_id, branch_id);

   -- The owning branch is the one given, else the creator's primary placement, else the tenant's only
   -- active branch. DEFINER so the sole-branch count is the tenant's, not the caller's visible set. The
   -- body never names the table: test 103 pins every function that does.
   create or replace function app.derive_passenger_owning_branch()
   returns trigger
   language plpgsql
   security definer
   set search_path to ''
   as $function$
   begin
       new.branch_id := coalesce(new.branch_id, (select cp.branch_id from app.current_placement() cp));
       if new.branch_id is null then
           select min(b.id::text)::uuid into new.branch_id
             from public.branches b
            where b.tenant_id = new.tenant_id and b.is_active
           having count(*) = 1;
       end if;
       return new;
   end;
   $function$;

   create trigger passengers_derive_owning_branch
       before insert on public.passengers
       for each row execute function app.derive_passenger_owning_branch();

   create or replace function app.guard_passenger_branch_change()
   returns trigger
   language plpgsql
   set search_path to ''
   as $function$
   begin
       if new.branch_id is distinct from old.branch_id
          and (select auth.uid()) is not null
          and not app.has_tenant_wide_read() then
           raise exception 'only a company-wide manager may move a passenger between branches'
               using errcode = '42501';
       end if;
       return new;
   end;
   $function$;

   create trigger passengers_guard_branch_change
       before update on public.passengers
       for each row execute function app.guard_passenger_branch_change();

   revoke execute on function app.derive_passenger_owning_branch() from public, anon, authenticated;
   revoke execute on function app.guard_passenger_branch_change() from public, anon, authenticated;

   -- A passenger with a customer follows the customer. One without is seen company-wide, in its owning
   -- branch, or through a visible booking item it travels on.
   drop policy tenant_isolation on public.passengers;
   create policy tenant_isolation on public.passengers
       for all to authenticated
       using (
           tenant_id = (select app.current_tenant_id())
           and (
               (customer_id is not null
                and exists (select 1 from public.customers c where c.id = passengers.customer_id))
               or (customer_id is null
                   and ((select app.has_tenant_wide_read())
                        or branch_id in (select app.visible_branch_ids())
                        or exists (select 1 from public.booking_item_passengers bip where bip.passenger_id = passengers.id)))
           )
       )
       with check (
           tenant_id = (select app.current_tenant_id())
           and (
               (customer_id is not null
                and exists (select 1 from public.customers c where c.id = passengers.customer_id))
               or (customer_id is null
                   and ((select app.has_tenant_wide_read())
                        or branch_id in (select app.visible_branch_ids())
                        or exists (select 1 from public.booking_item_passengers bip where bip.passenger_id = passengers.id)))
           )
       );

   -- =============================================================================================
   -- C. THE LEDGER: JOURNAL ENTRIES AND THEIR LINES
   -- =============================================================================================
   drop policy scope_read on public.journal_entries;
   create policy scope_read on public.journal_entries
       for select to authenticated
       using (
           tenant_id = (select app.current_tenant_id())
           and ((select app.has_permission('VIEW_FINANCIAL_DOCUMENTS')) or (select app.has_tenant_wide_read()))
       );

   drop policy scope_read on public.journal_entry_lines;
   create policy scope_read on public.journal_entry_lines
       for select to authenticated
       using (
           tenant_id = (select app.current_tenant_id())
           and exists (select 1 from public.journal_entries je where je.id = journal_entry_lines.journal_entry_id)
       );

   -- =============================================================================================
   -- D. FINANCIAL ACCOUNTS
   -- =============================================================================================
   drop policy tenant_isolation on public.financial_accounts;

   create policy scope_read on public.financial_accounts
       for select to authenticated
       using (
           tenant_id = (select app.current_tenant_id())
           and ((select app.has_permission('VIEW_FINANCIAL_DOCUMENTS')) or (select app.has_tenant_wide_read()))
       );

   create policy scope_insert on public.financial_accounts
       for insert to authenticated
       with check (tenant_id = (select app.current_tenant_id()));

   create policy scope_update on public.financial_accounts
       for update to authenticated
       using (tenant_id = (select app.current_tenant_id()))
       with check (tenant_id = (select app.current_tenant_id()));
   ```

   The resulting file's Git blob is a49d95ddfc43b5fb8b725fd8c72bdb1a26e602fe.

2. Check whether `supabase/tests/213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` contains `-- pgTAP: approval requests, passengers with no customer, and the ledger stay inside their branch (SPEC-361, G24).`; if so record Already Applied when its Git blob is 7c223cd708047058b0860161aad7a11b4a43c028, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the test that approvals, passengers and the ledger stay inside their branch), and change nothing else:

   ```text
   -- pgTAP: approval requests, passengers with no customer, and the ledger stay inside their branch (SPEC-361, G24).
   --
   -- FOUND: on the G24 training tenant a branch member read every approval request of every branch (who asked, for which
   -- item, and why), every passenger with no customer (passport and visa data), every journal entry and line, and every
   -- financial account. The owner's order of 2026-12-08: each branch is independent, branches neither see nor control one
   -- another, and only the company manager sees both branches.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE
   -- G24: a request is read when its booking item is visible, when the reader asked for it, reads the whole tenant, or (no
   -- booking item) holds the reviewer key of its type; a request is planted only on a visible booking item; a passenger
   -- with no customer is read by the whole-tenant reader, in its owning branch, or through a visible booking item it travels
   -- on; its owning branch is derived from the creator's placement, as customers (G26) and company assets (G23) derive
   -- theirs, and only a company-wide manager moves it; the ledger and the accounts are read with VIEW_FINANCIAL_DOCUMENTS or whole-tenant
   -- read only. Finance keys read the whole tenant by the existing convention (booking_items.scope_isolation), so the
   -- finance manager is a control here, not a branch case.
   --
   -- Runs as `authenticated` wherever RLS is part of the claim. pg_temp.try_text keeps a missing column a failed check
   -- instead of an aborted run, so the red run reports every check.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(30);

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
   -- What the caller reads of the tenant: approval reasons, passengers with no customer, ledger counts.
   create function pg_temp.approvals() returns text language sql as $$
     select pg_temp.try_text($q$ select string_agg(reason, ',' order by reason) from public.approval_requests
                                 where tenant_id = 'c2130000-0000-0000-0000-000000000001' $q$) $$;
   create function pg_temp.loose_passengers() returns text language sql as $$
     select pg_temp.try_text($q$ select string_agg(first_name, ',' order by first_name) from public.passengers
                                 where tenant_id = 'c2130000-0000-0000-0000-000000000001' and customer_id is null $q$) $$;
   create function pg_temp.ledger() returns text language sql as $$
     select pg_temp.try_text($q$ select (select count(*) from public.journal_entries where tenant_id = 'c2130000-0000-0000-0000-000000000001')
                                     || '/' || (select count(*) from public.journal_entry_lines where tenant_id = 'c2130000-0000-0000-0000-000000000001')
                                     || '/' || (select count(*) from public.financial_accounts where tenant_id = 'c2130000-0000-0000-0000-000000000001') $q$) $$;

   insert into auth.users (id, email) values
     ('c2130000-0000-0000-0000-0000000000a1','owner213@example.com'),
     ('c2130000-0000-0000-0000-0000000000a2','ceo213@example.com'),
     ('c2130000-0000-0000-0000-0000000000a3','bma213@example.com'),
     ('c2130000-0000-0000-0000-0000000000a4','bmb213@example.com'),
     ('c2130000-0000-0000-0000-0000000000a5','fin213@example.com'),
     ('c2130000-0000-0000-0000-0000000000a7','empa213@example.com'),
     ('c2130000-0000-0000-0000-0000000000a8','empb213@example.com'),
     ('c2130000-0000-0000-0000-0000000000b1','rival213@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2130000-0000-0000-0000-000000000001','Branch Travel','branch-travel-213','active'),
     ('c2130000-0000-0000-0000-000000000002','Rival Travel','rival-travel-213','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-000000000001','Alexandria','alexandria-213'),
     ('c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-000000000001','Beni Suef','beni-suef-213'),
     ('c2130000-0000-0000-0000-00000000000c','c2130000-0000-0000-0000-000000000002','Siwa','siwa-213');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2130000-0000-0000-0000-0000000000c1','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000a','sales','Alexandria Sales'),
     ('c2130000-0000-0000-0000-0000000000c2','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000b','sales','Beni Suef Sales'),
     ('c2130000-0000-0000-0000-0000000000c3','c2130000-0000-0000-0000-000000000002','c2130000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2130000-0000-0000-0000-000000000011','c2130000-0000-0000-0000-000000000001','Owner','owner213@example.com',true,'c2130000-0000-0000-0000-0000000000a1'),
     ('c2130000-0000-0000-0000-000000000012','c2130000-0000-0000-0000-000000000001','Chief','ceo213@example.com',true,'c2130000-0000-0000-0000-0000000000a2'),
     ('c2130000-0000-0000-0000-000000000013','c2130000-0000-0000-0000-000000000001','Manager A','bma213@example.com',true,'c2130000-0000-0000-0000-0000000000a3'),
     ('c2130000-0000-0000-0000-000000000014','c2130000-0000-0000-0000-000000000001','Manager B','bmb213@example.com',true,'c2130000-0000-0000-0000-0000000000a4'),
     ('c2130000-0000-0000-0000-000000000015','c2130000-0000-0000-0000-000000000001','Finance','fin213@example.com',true,'c2130000-0000-0000-0000-0000000000a5'),
     ('c2130000-0000-0000-0000-000000000017','c2130000-0000-0000-0000-000000000001','Staff A','empa213@example.com',true,'c2130000-0000-0000-0000-0000000000a7'),
     ('c2130000-0000-0000-0000-000000000018','c2130000-0000-0000-0000-000000000001','Staff B','empb213@example.com',true,'c2130000-0000-0000-0000-0000000000a8'),
     ('c2130000-0000-0000-0000-000000000021','c2130000-0000-0000-0000-000000000002','Rival','rival213@example.com',true,'c2130000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000011','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1',true),
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000012','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1',true),
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000013','c2130000-0000-0000-0000-00000000000a',null,true),
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000014','c2130000-0000-0000-0000-00000000000b',null,true),
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000015','c2130000-0000-0000-0000-00000000000a',null,true),
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000017','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1',true),
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000018','c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-0000000000c2',true),
     ('c2130000-0000-0000-0000-000000000002','c2130000-0000-0000-0000-000000000021','c2130000-0000-0000-0000-00000000000c','c2130000-0000-0000-0000-0000000000c3',true);
   insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select v.id, v.tid, v.uid, r.id, v.scope, v.bid, v.did
   from (values
     ('c2130000-0000-0000-0000-000000000031'::uuid,'c2130000-0000-0000-0000-000000000001'::uuid,'c2130000-0000-0000-0000-000000000011'::uuid,'owner','tenant',null::uuid,null::uuid),
     ('c2130000-0000-0000-0000-000000000032','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000012','ceo','tenant',null,null),
     ('c2130000-0000-0000-0000-000000000033','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000013','branch_manager','branch','c2130000-0000-0000-0000-00000000000a',null),
     ('c2130000-0000-0000-0000-000000000034','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000014','branch_manager','branch','c2130000-0000-0000-0000-00000000000b',null),
     ('c2130000-0000-0000-0000-000000000035','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000015','finance_manager','tenant',null,null),
     ('c2130000-0000-0000-0000-000000000037','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000017','employee','department','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1'),
     ('c2130000-0000-0000-0000-000000000038','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-000000000018','employee','department','c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-0000000000c2'),
     ('c2130000-0000-0000-0000-000000000041','c2130000-0000-0000-0000-000000000002','c2130000-0000-0000-0000-000000000021','owner','tenant',null,null)
   ) as v(id, tid, uid, role_code, scope, bid, did)
   join public.roles r on r.code = v.role_code;

   -- Customers, bookings and items, written session-less as the seeds write them. d1/b1/e1 in A, d2/b2/e2 in B.
   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone, first_registered_branch_id) values
     ('c2130000-0000-0000-0000-0000000000d1','c2130000-0000-0000-0000-000000000001','person','Customer A','+201000021301','c2130000-0000-0000-0000-00000000000a'),
     ('c2130000-0000-0000-0000-0000000000d2','c2130000-0000-0000-0000-000000000001','person','Customer B','+201000021302','c2130000-0000-0000-0000-00000000000b');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2130000-0000-0000-0000-0000000000b1','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000a','c2130000-0000-0000-0000-0000000000c1','c2130000-0000-0000-0000-0000000000d1','draft','Trip A','BR-213-A','c2130000-0000-0000-0000-000000000017'),
     ('c2130000-0000-0000-0000-0000000000b2','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000b','c2130000-0000-0000-0000-0000000000c2','c2130000-0000-0000-0000-0000000000d2','draft','Trip B','BR-213-B','c2130000-0000-0000-0000-000000000018');
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, currency_code, base_status_code, owner_user_id,
                                     cost_amount, selling_amount, finance_approval_required) values
     ('c2130000-0000-0000-0000-0000000000e1','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000b1','hotel','EGP','draft','c2130000-0000-0000-0000-000000000017',1000,1500,true),
     ('c2130000-0000-0000-0000-0000000000e2','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000b2','hotel','EGP','draft','c2130000-0000-0000-0000-000000000018',1000,1500,true);

   -- Passengers written session-less: PL (no customer, travels on e2), PO (no customer, on nothing), PC (customer d2).
   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code) values
     ('c2130000-0000-0000-0000-0000000000f1','c2130000-0000-0000-0000-000000000001',null,'PL','X','PL X','adult'),
     ('c2130000-0000-0000-0000-0000000000f2','c2130000-0000-0000-0000-000000000001',null,'PO','X','PO X','adult'),
     ('c2130000-0000-0000-0000-0000000000f3','c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000d2','PC','X','PC X','adult');
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
     ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-0000000000e2','c2130000-0000-0000-0000-0000000000f1');
   -- R0: a finance request with no booking item (none exists today; the policy must still bound it).
   insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, reason) values
     ('c2130000-0000-0000-0000-000000000001','finance_execution_approval','pending','booking','c2130000-0000-0000-0000-0000000000b2','R0');
   insert into public.financial_accounts (id, tenant_id, financial_account_type_code, name, currency_code) values
     ('c2130000-0000-0000-0000-0000000000f9','c2130000-0000-0000-0000-000000000001','bank','Main bank','EGP');

   -- Written by the members through the functions the app calls.
   set local role authenticated;
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a7');
   select set_config('t213.a1', app.request_finance_approval('c2130000-0000-0000-0000-0000000000e1','A1')::text, true);
   select set_config('t213.pa', public.create_passenger('PA','X')::text, true);
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a8');
   select set_config('t213.b2', app.request_finance_approval('c2130000-0000-0000-0000-0000000000e2','B2')::text, true);
   select set_config('t213.pb', public.create_passenger('PB','X')::text, true);
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a5');
   select app.seed_default_chart_of_accounts();
   select app.create_journal_entry('manual_entry', '2026-10-01', 'E1',
     '[{"account_code":"1000","debit":1000,"currency":"EGP"},{"account_code":"4000","credit":1000,"currency":"EGP"}]'::jsonb);
   reset role;

   -- =============================================================================================
   -- 1-4. SHAPE: the passenger carries an owning branch of its tenant, derived on entry and guarded on change.
   -- =============================================================================================
   select has_column('public', 'passengers', 'branch_id', 'a passenger carries its owning branch');
   select has_trigger('public', 'passengers', 'passengers_derive_owning_branch', 'the owning branch of a passenger is derived on entry');
   select has_trigger('public', 'passengers', 'passengers_guard_branch_change', 'the owning branch of a passenger is guarded on change');
   select ok(exists (select 1 from pg_constraint where conname = 'passengers_branch_id_fkey'
                     and conrelid = 'public.passengers'::regclass and contype = 'f'
                     and pg_get_constraintdef(oid) = 'FOREIGN KEY (tenant_id, branch_id) REFERENCES branches(tenant_id, id) ON DELETE RESTRICT'),
             'the owning branch of a passenger is a branch of the same tenant');

   set local role authenticated;

   -- =============================================================================================
   -- 5-11. CONTROLS: the owner, the chief and the finance manager read the whole company.
   -- =============================================================================================
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a1');
   select is(pg_temp.approvals(), 'A1,B2,R0', 'CONTROL: the owner reads every approval request of every branch');
   select is(pg_temp.loose_passengers(), 'PA,PB,PL,PO', 'CONTROL: the owner reads every passenger with no customer');
   select is(pg_temp.ledger(), '1/2/1', 'CONTROL: the owner reads the ledger and the accounts');
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a2');
   select is(pg_temp.approvals(), 'A1,B2,R0', 'CONTROL: the chief reads every approval request of every branch');
   select is(pg_temp.ledger(), '1/2/1', 'CONTROL: the chief reads the ledger and the accounts');
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a5');
   select is(pg_temp.approvals(), 'A1,B2,R0', 'CONTROL: the finance manager reads every request (finance keys read the tenant)');
   select is(pg_temp.ledger(), '1/2/1', 'CONTROL: the finance manager reads the ledger and the accounts');

   -- =============================================================================================
   -- 12-16. BRANCH MANAGERS: their own branch only.
   -- =============================================================================================
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a3');
   select is(pg_temp.approvals(), 'A1', 'the manager of A reads the requests of A only, not of B nor one with no item');
   select is(pg_temp.ledger(), '0/0/0', 'the manager of A reads no ledger and no account');
   select is(pg_temp.loose_passengers(), 'PA', 'the manager of A reads the passenger a colleague of A registered, not those of B nor an orphan');
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a4');
   select is(pg_temp.approvals(), 'B2', 'the manager of B reads the requests of B only');
   select is(pg_temp.loose_passengers(), 'PB,PL', 'the manager of B reads the passenger of B and one that travels on a B item');

   -- =============================================================================================
   -- 17-22. MEMBER OF A.
   -- =============================================================================================
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a7');
   select is(pg_temp.approvals(), 'A1', 'a member of A reads its own request, not that of B nor one with no item');
   select is(pg_temp.loose_passengers(), 'PA', 'a member of A reads the passenger of A, not those of B nor an orphan');
   select is(pg_temp.ledger(), '0/0/0', 'a member of A reads no ledger and no account');
   select is(pg_temp.try_text($$ with u as (update public.passengers set family_name = 'Y'
                                            where id = current_setting('t213.pb')::uuid returning 1)
                                 select count(*)::text from u $$), '0',
             'a member of A cannot change a passenger of B');
   select matches(pg_temp.try_text($$ insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code,
                                        related_entity_type, related_entity_id, booking_item_id, reason)
                                      values ('c2130000-0000-0000-0000-000000000001','discount_approval','pending',
                                        'booking_item','c2130000-0000-0000-0000-0000000000e2','c2130000-0000-0000-0000-0000000000e2','planted')
                                      returning 'inserted' $$), '^ERROR 42501',
             'a member of A cannot plant a request in the queue of a B booking item');
   select is(pg_temp.try_text($$ select branch_id::text from public.passengers where id = current_setting('t213.pa')::uuid $$),
             'c2130000-0000-0000-0000-00000000000a', 'a passenger registered through the function belongs to the branch of its creator');

   -- =============================================================================================
   -- 23-28. MEMBER OF B: the owning branch is derived, and only a company-wide manager moves it.
   -- =============================================================================================
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a8');
   select is(pg_temp.approvals(), 'B2', 'a member of B reads its own request only');
   select is(pg_temp.loose_passengers(), 'PB,PL', 'a member of B reads its own passenger and one that travels on its item, not the orphan');
   select is(pg_temp.try_text($$ select count(*)::text from public.passengers where id = 'c2130000-0000-0000-0000-0000000000f3' $$),
             '1', 'a passenger with a customer still follows that customer');
   select is(pg_temp.try_text($$ insert into public.passengers (tenant_id, first_name, family_name, full_name, passenger_type_code)
                                 values ('c2130000-0000-0000-0000-000000000001','PF','X','PF X','adult')
                                 returning branch_id::text $$),
             'c2130000-0000-0000-0000-00000000000b', 'a passenger entered with no branch belongs to the branch of the caller');
   select matches(pg_temp.try_text($$ insert into public.passengers (tenant_id, branch_id, first_name, family_name, full_name, passenger_type_code)
                                      values ('c2130000-0000-0000-0000-000000000001','c2130000-0000-0000-0000-00000000000a','PG','X','PG X','adult')
                                      returning 'inserted' $$), '^ERROR 42501',
             'a member of B cannot register a passenger into A');
   select matches(pg_temp.try_text($$ update public.passengers set branch_id = 'c2130000-0000-0000-0000-00000000000a'
                                      where id = 'c2130000-0000-0000-0000-0000000000f1' returning 'moved' $$),
                  '^ERROR 42501: only a company-wide manager may move a passenger between branches',
             'a member of B cannot move a passenger it sees through a B item into A');

   -- =============================================================================================
   -- 29. CONTROL: the reviewer still decides.
   -- =============================================================================================
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000a5');
   select is(pg_temp.try_text($$ select 'ran' from (select app.review_finance_approval(current_setting('t213.a1')::uuid, 'approved', 'ok')) x $$)
             || '|' ||
             pg_temp.try_text($$ select approval_status_code from public.approval_requests where id = current_setting('t213.a1')::uuid $$),
             'ran|approved', 'CONTROL: the finance manager approves a request of A');

   -- =============================================================================================
   -- 30. RIVAL TENANT.
   -- =============================================================================================
   select pg_temp.as_user('c2130000-0000-0000-0000-0000000000b1');
   select is(coalesce(nullif(pg_temp.approvals(), '<null>'), '-') || '|' || coalesce(nullif(pg_temp.loose_passengers(), '<null>'), '-')
             || '|' || pg_temp.ledger(), '-|-|0/0/0', 'a rival tenant reads nothing of the tenant');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 7c223cd708047058b0860161aad7a11b4a43c028.

3. Check whether `apps/web/scripts/seed-training.mjs` contains `npm run seed:training: the G24 training company`; if so record Already Applied when its Git blob is c088b52f503f7b60731d5380491b27e1c8c46424, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the local-only seed of the fictional training company), and change nothing else:

   ```text
   // npm run seed:training: the G24 training company on the local stack only. One fictional company, Horizon Gate Travel, with
   // two independent branches (Cairo, Alexandria), one account for each of the nine roles and records in every state of every
   // module, written through the same RPCs the app calls, signed in as the staff member who would do each step. Idempotent: the
   // marker customer decides, so a rerun only resets the accounts. Never production: it refuses any API that is not local.
   //
   // It also holds three cases SPEC-356 deferred to G24: a customer that reuses another branch's phone (the duplicate-phone
   // review), passengers with no customer, and a finance approval request in the second branch (approval_requests has no
   // branch column).
   import { randomBytes } from "node:crypto";
   import { createClient } from "@supabase/supabase-js";
   import { psql, stackStatus } from "./local-stack.mjs";

   const TENANT = "fe9a0000-0000-0000-0000-000000000000";
   const unit = (u) => `fe9a0000-0000-0000-0000-0000000000${u}`;
   const CAIRO = unit("b1");
   const ALEX = unit("b2");
   /** Cairo: d1 Sales, d2 Operations, d3 Finance, d4 Management. Alexandria: d5 Sales, d6 Operations. */
   const DEPTS = [
     ["d1", CAIRO, "sales", "Sales"],
     ["d2", CAIRO, "operations", "Operations"],
     ["d3", CAIRO, "finance", "Finance"],
     ["d4", CAIRO, "management", "Management"],
     ["d5", ALEX, "sales", "Sales"],
     ["d6", ALEX, "operations", "Operations"],
   ];
   const MARKER = "laila.hamed@training.example";

   /** One account per role (two branch managers and two employees, one per branch). scope: tenant, branch or department. */
   export const TRAINING_ACCOUNTS = {
     owner: { role: "owner", name: "Karim Mansour", branch: CAIRO, dept: "d4", scope: "tenant" },
     ceo: { role: "ceo", name: "Nadia Farouk", branch: CAIRO, dept: "d4", scope: "tenant" },
     admin: { role: "system_administrator", name: "Sherif Nabil", branch: CAIRO, dept: "d4", scope: "tenant" },
     cairo_manager: { role: "branch_manager", name: "Tarek Adel", branch: CAIRO, dept: "d4", scope: "branch" },
     sales_manager: { role: "department_manager", name: "Salma Youssef", branch: CAIRO, dept: "d1", scope: "department" },
     finance: { role: "finance_manager", name: "Hany Saad", branch: CAIRO, dept: "d3", scope: "tenant" },
     senior: { role: "senior_employee", name: "Rania Lotfy", branch: CAIRO, dept: "d2", scope: "tenant" },
     employee: { role: "employee", name: "Mostafa Gamal", branch: CAIRO, dept: "d1", scope: "tenant" },
     trainee: { role: "trainee", name: "Dina Ezzat", branch: CAIRO, dept: "d1", scope: "tenant" },
     alex_manager: { role: "branch_manager", name: "Mai Ragab", branch: ALEX, dept: "d5", scope: "branch" },
     alex_employee: { role: "employee", name: "Youssef Hamdy", branch: ALEX, dept: "d5", scope: "tenant" },
   };

   const n = (who) => (Object.keys(TRAINING_ACCOUNTS).indexOf(who) + 1).toString(16).padStart(2, "0");
   const authId = (who) => `fe9e0000-0000-0000-0000-0000000000${n(who)}`;
   const staffId = (who) => `fe950000-0000-0000-0000-0000000000${n(who)}`;
   export const trainingEmail = (who) => `${who.replace("_", ".")}@training.test`;

   function worldSql() {
     const staff = Object.entries(TRAINING_ACCOUNTS);
     const scoped = ([, a]) => (a.scope === "tenant" ? "null, null" : a.scope === "branch" ? `'${a.branch}'::uuid, null` : `'${a.branch}'::uuid, '${unit(a.dept)}'::uuid`);
     return `
   insert into public.tenants (id, name, slug, status) values ('${TENANT}', 'Horizon Gate Travel', 'training-horizon', 'active')
   on conflict do nothing;
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select '${TENANT}', sp.id, 'active' from public.subscription_plans sp
   where sp.plan_code = 'enterprise' and not exists (select 1 from public.subscriptions s where s.tenant_id = '${TENANT}');
   insert into public.branches (id, tenant_id, name, slug) values
     ('${CAIRO}', '${TENANT}', 'Cairo', 'training-horizon-cairo'),
     ('${ALEX}', '${TENANT}', 'Alexandria', 'training-horizon-alexandria')
   on conflict do nothing;
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ${DEPTS.map(([d, b, type, name]) => `('${unit(d)}', '${TENANT}', '${b}', '${type}', '${name}')`).join(",\n  ")}
   on conflict do nothing;
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ${staff.map(([who, a]) => `('${staffId(who)}', '${TENANT}', '${a.name}', '${trainingEmail(who)}', true, '${authId(who)}')`).join(",\n  ")}
   on conflict do nothing;
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select '${TENANT}', v.u, v.b, v.d, true from (values
     ${staff.map(([who, a]) => `('${staffId(who)}'::uuid, '${a.branch}'::uuid, '${unit(a.dept)}'::uuid)`).join(",\n  ")}
   ) v(u, b, d)
   where not exists (select 1 from public.user_branch_assignments x where x.user_id = v.u);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select '${TENANT}', v.u, r.id, v.s, v.b, v.d from (values
     ${staff.map((e) => `('${staffId(e[0])}'::uuid, '${e[1].role}', '${e[1].scope}', ${scoped(e)})`).join(",\n  ")}
   ) v(u, rc, s, b, d)
   join public.roles r on r.code = v.rc
   where not exists (select 1 from public.user_role_assignments x where x.user_id = v.u and x.role_id = r.id);
   `;
   }

   /** Runs `body` as the staff member `who`, at aal2, the way PostgREST runs an RPC for a signed-in user. */
   const as = (who, body) => `perform set_config('request.jwt.claims', '{"sub":"${authId(who)}","role":"authenticated","aal":"aal2"}', true);\n  ${body}`;

   function crmSql() {
     const sales = unit("d1");
     const ops = unit("d2");
     const alexSales = unit("d5");
     const mostafa = staffId("employee");
     const youssef = staffId("alex_employee");
     const rania = staffId("senior");
     const hany = staffId("finance");
     const salma = staffId("sales_manager");
     const lead = (title, source, service, customer, value, priority = "normal") =>
       `public.create_lead(p_branch_id => '${CAIRO}', p_department_id => '${sales}', p_lead_source_code => '${source}', p_title => '${title}', p_priority_code => '${priority}', p_requested_service_type_code => '${service}', p_customer_id => ${customer}, p_expected_value => ${value})`;
     const quote = (customer, leadId, number) =>
       `public.create_quotation(p_customer_id => ${customer}, p_currency_code => 'EGP', p_lead_id => ${leadId}, p_valid_until => current_date + 14, p_quotation_number => '${number}')`;
     const booking = (customer, title, start, extra = "") =>
       `public.create_booking(p_customer_id => ${customer}, p_title => '${title}', p_branch_id => '${CAIRO}', p_department_id => '${ops}', p_travel_start_date => current_date + ${start}, p_travel_end_date => current_date + ${start + 7}, p_destination_country_code => 'SA', p_destination_city => 'Jeddah'${extra})`;
     const item = (b, service, cost, sell, supplier = "null", sub = "null", approval = false) =>
       `public.create_booking_item(p_booking_id => ${b}, p_service_type_code => '${service}', p_currency_code => 'EGP', p_cost_amount => ${cost}, p_selling_amount => ${sell}, p_supplier_id => ${supplier}, p_sub_status_code => ${sub}, p_finance_approval_required => ${approval})`;
     const walk = (fn, id, steps) => steps.map((s) => `perform public.${fn}(${id}, '${s}', 'Training walk-through');`).join("\n  ");
     return `
   set local role authenticated;
   do $seed$
   declare
     laila uuid; omar uuid; pharaoh uuid; heba uuid; ahmed uuid; sara uuid; nour uuid; tamer uuid; omar2 uuid;
     air uuid; hotel uuid; visa uuid; coach uuid;
     l uuid; l_won uuid; l_conv uuid; q uuid; q_acc uuid;
     b uuid; b_main uuid; b_done uuid; b_refund uuid; b_pend uuid; b_alex uuid;
     i uuid; i_umrah uuid; i_a1 uuid; i_a2 uuid; i_a3 uuid; i_alex uuid;
     p uuid; ar uuid; ar2 uuid; inv uuid; pay uuid; rf uuid; c uuid; t uuid; s uuid; m uuid;
   begin
     ${as("owner", `if exists (select 1 from public.customers where tenant_id = '${TENANT}' and primary_email = '${MARKER}') then
       return;
     end if;

     -- Customers (Cairo), their contacts, consent, credit, notes and tags.
     laila := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Laila Hamed', p_first_name => 'Laila',
       p_family_name => 'Hamed', p_primary_phone => '+201000900001', p_primary_email => '${MARKER}', p_whatsapp => '+201000900001',
       p_preferred_language_code => 'ar', p_preferred_contact_method_code => 'whatsapp', p_marketing_opt_in => true, p_branch_id => '${CAIRO}');
     omar := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Omar Fathi', p_first_name => 'Omar',
       p_family_name => 'Fathi', p_primary_phone => '+201000900002', p_primary_email => 'omar.fathi@training.example',
       p_preferred_language_code => 'en', p_preferred_contact_method_code => 'phone', p_branch_id => '${CAIRO}');
     pharaoh := public.create_customer(p_customer_type_code => 'company', p_full_name => 'Pharaoh Textiles Co.',
       p_company_name => 'Pharaoh Textiles Co.', p_primary_phone => '+20225900003', p_primary_email => 'travel@pharaoh-textiles.training.example',
       p_preferred_contact_method_code => 'email', p_branch_id => '${CAIRO}');
     heba := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Heba Samir', p_first_name => 'Heba',
       p_family_name => 'Samir', p_primary_phone => '+201000900004', p_preferred_contact_method_code => 'whatsapp', p_branch_id => '${CAIRO}');
     ahmed := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Ahmed Zaki', p_first_name => 'Ahmed',
       p_family_name => 'Zaki', p_primary_phone => '+201000900005', p_primary_email => 'ahmed.zaki@training.example', p_branch_id => '${CAIRO}');
     sara := public.create_customer(p_customer_type_code => 'person', p_full_name => 'سارة الشريف', p_first_name => 'سارة',
       p_family_name => 'الشريف', p_primary_phone => '+201000900006', p_preferred_language_code => 'ar',
       p_preferred_contact_method_code => 'whatsapp', p_branch_id => '${CAIRO}');

     perform public.add_customer_contact_method(laila, 'email', 'laila.work@training.example', false);
     perform public.add_customer_contact_method(pharaoh, 'secondary_phone', '+20225900013', false);
     perform public.record_customer_consent(laila, 'ad_user_data', 'granted', 'whatsapp', 'Agreed on WhatsApp');
     perform public.record_customer_consent(omar, 'ad_user_data', 'denied', 'phone', null);
     update public.customers set credit_limit_amount = 75000, credit_limit_currency_code = 'EGP' where id = pharaoh;
     perform public.add_customer_note(laila, 'Prefers calls after 6 pm.', true, false);
     perform public.add_customer_note(pharaoh, 'Corporate account; invoices go to the finance department.', false, true);
     perform public.add_customer_tag(laila, 'vip');
     perform public.add_customer_tag(pharaoh, 'corporate');
     perform public.add_customer_tag(heba, 'family');
     perform public.add_customer_tag(omar, 'repeat');

     -- Leads: one in every status. The owner creates and assigns; Mostafa works his own queue.
     perform ${lead("Weekend in Hurghada", "website_form", "hotel", "ahmed", 15000)};
     l := ${lead("Free iPhone offer reply", "meta_ads", "custom_service", "null", 0, "low")};
     perform public.advance_lead(l, 'spam', 'Spam reply', 'spam');
     l := ${lead("Hurghada weekend (again)", "website_form", "hotel", "ahmed", 15000)};
     perform public.advance_lead(l, 'duplicate', 'Same request as the first one', 'duplicate');
     perform public.create_lead(p_branch_id => '${CAIRO}', p_department_id => '${sales}', p_lead_source_code => 'direct_call',
       p_title => 'Cairo to Istanbul return flight', p_priority_code => 'low', p_requested_service_type_code => 'flight_ticket',
       p_customer_phone => '+201000900099', p_customer_name => 'Walk-in caller');`)}

     ${as("owner", `l := ${lead("Dahab diving trip", "google_ads_form", "tour_package", "omar", 22000)};
     perform public.assign_lead(l, '${mostafa}', 'Diving specialist');`)}

     ${as("owner", `create temporary table training_leads (k text primary key, id uuid) on commit drop;
     insert into training_leads values
       ('contacted', ${lead("Sharm family holiday", "whatsapp", "hotel", "heba", 48000)}),
       ('qualified', ${lead("Luxor and Aswan cruise", "referral", "tour_package", "sara", 64000)}),
       ('quotation_sent', ${lead("Schengen visa for two", "website_form", "visa", "omar", 9000)}),
       ('negotiation', ${lead("Staff retreat to Ain Sokhna", "referral", "tour_package", "pharaoh", 240000, "urgent")}),
       ('won', ${lead("Umrah for the Hamed family", "whatsapp", "umrah", "laila", 180000, "high")}),
       ('converted', ${lead("Hajj inquiry", "direct_call", "hajj", "null", 320000, "high")}),
       ('lost', ${lead("Paris city break", "meta_ads", "tour_package", "ahmed", 70000)});
     perform public.assign_lead(id, '${mostafa}', null) from training_leads;`)}

     ${as("employee", `perform public.record_lead_interaction(id, 'phone_call', 'Called the customer and confirmed the request.', null) from training_leads;
     perform public.advance_lead(id, 'qualified', 'Budget and dates confirmed', null) from training_leads where k not in ('contacted', 'lost');
     perform public.advance_lead(id, 'quotation_sent', 'Quotation sent', null) from training_leads where k in ('quotation_sent', 'negotiation', 'won', 'converted');
     perform public.advance_lead(id, 'negotiation', 'Customer asked for a better price', null) from training_leads where k = 'negotiation';
     perform public.advance_lead(id, 'won', 'Customer accepted', 'booked') from training_leads where k in ('won', 'converted');
     perform public.advance_lead(id, 'lost', 'Chose a cheaper offer', 'price_rejected') from training_leads where k = 'lost';
     perform public.add_lead_tag(id, 'family') from training_leads where k = 'contacted';
     update public.leads set next_follow_up_at = now() + interval '2 days' where id = (select id from training_leads where k = 'qualified');
     select id into l_won from training_leads where k = 'won';
     select id into l_conv from training_leads where k = 'converted';`)}

     ${as("owner", `nour := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Nour Hassan', p_first_name => 'Nour',
       p_family_name => 'Hassan', p_primary_phone => '+201000900007', p_branch_id => '${CAIRO}');
     perform public.convert_lead(l_conv, nour, 'Hajj registration opened');

     -- Quotations: one in every status. Mostafa prices them; the owner records the customer's answers.
     q := ${quote("omar", "null", "HG-Q-0001")};
     perform public.add_quotation_item(q, 'hotel', 12000, 1, 'Dahab, 4 nights, half board');
     q := ${quote("omar", "(select id from training_leads where k = 'quotation_sent')", "HG-Q-0002")};
     perform public.add_quotation_item(q, 'visa', 4500, 2, 'Schengen visa service');
     ${walk("advance_quotation", "q", ["sent"])}
     q_acc := ${quote("laila", "l_won", "HG-Q-0003")};
     perform public.add_quotation_item(q_acc, 'umrah', 45000, 4, 'Umrah, 10 nights, Makkah and Madinah');
     ${walk("advance_quotation", "q_acc", ["sent", "accepted"])}
     q := ${quote("pharaoh", "(select id from training_leads where k = 'negotiation')", "HG-Q-0004")};
     perform public.add_quotation_item(q, 'tour_package', 2400, 100, 'Ain Sokhna retreat per person');
     ${walk("advance_quotation", "q", ["sent", "rejected"])}
     q := ${quote("ahmed", "null", "HG-Q-0005")};
     perform public.add_quotation_item(q, 'tour_package', 35000, 2, 'Paris city break');
     ${walk("advance_quotation", "q", ["sent", "expired"])}
     q := ${quote("sara", "null", "HG-Q-0006")};
     perform public.add_quotation_item(q, 'tour_package', 32000, 2, 'Nile cruise');
     ${walk("advance_quotation", "q", ["cancelled"])}

     -- Suppliers.
     air := public.create_supplier(p_name => 'SkyNile Airways', p_supplier_type_code => 'airline', p_phone => '+20225900101',
       p_email => 'sales@skynile.training.example', p_payment_term_code => 'prepaid');
     hotel := public.create_supplier(p_name => 'Lotus Bay Hotel', p_supplier_type_code => 'hotel', p_phone => '+20225900102',
       p_payment_term_code => 'net_15');
     visa := public.create_supplier(p_name => 'Atlas Visa Services', p_supplier_type_code => 'visa_provider',
       p_payment_term_code => 'pay_on_confirmation');
     coach := public.create_supplier(p_name => 'Delta Coach Transport', p_supplier_type_code => 'general_supplier',
       p_payment_term_code => 'credit_limit', p_credit_limit_amount => 100000, p_credit_limit_currency_code => 'EGP');

     -- Bookings in every status, and booking items in every status.
     b := ${booking("omar", "Dahab diving trip", 30)};
     perform ${item("b", "hotel", 8000, 12000, "hotel")};
     b_pend := ${booking("pharaoh", "Staff retreat transport", 45)};
     perform ${item("b_pend", "transport", 20000, 28000, "coach")};
     ${walk("advance_booking", "b_pend", ["pending_approval"])}

     b_main := ${booking("laila", "Umrah for the Hamed family", 20, ", p_lead_id => l_won, p_quotation_id => q_acc")};
     ${walk("advance_booking", "b_main", ["pending_approval", "confirmed", "in_progress"])}
     i := ${item("b_main", "flight_ticket", 60000, 72000, "air")};
     perform public.advance_booking_item(i, 'pending', 'Seats held', 'reserved', null);
     perform public.advance_booking_item(i, 'confirmed', 'Tickets issued', 'ticketed', null);
     i := ${item("b_main", "hotel", 70000, 85000, "hotel")};
     perform public.advance_booking_item(i, 'pending', 'Rooms requested', 'reserved', null);
     perform public.advance_booking_item(i, 'confirmed', 'Rooms confirmed', 'confirmed', null);
     perform public.advance_booking_item(i, 'in_progress', 'Guests checked in', 'checked_in', null);
     i := ${item("b_main", "visa", 6000, 9000, "visa")};
     perform public.advance_booking_item(i, 'pending', 'Waiting for passports', 'documents_pending', null);
     i := ${item("b_main", "transport", 3000, 4500, "coach")};
     perform public.advance_booking_item(i, 'completed', 'Airport transfer done', 'completed', null);
     i := ${item("b_main", "insurance", 1200, 2000)};
     perform public.advance_booking_item(i, 'cancelled', 'Customer has own cover', null, 'customer_cancelled');
     i := ${item("b_main", "tour_package", 4000, 6000)};
     perform public.advance_booking_item(i, 'pending', 'Ziyarat tour booked', 'reserved', null);
     perform public.advance_booking_item(i, 'confirmed', 'Ziyarat tour confirmed', 'confirmed', null);
     perform public.advance_booking_item(i, 'no_show', 'Group missed the bus', null, null);
     perform ${item("b_main", "custom_service", 0, 500)};

     -- A completed family Umrah, its four passengers linked to the item.
     b_done := ${booking("heba", "Samir family Umrah", -40)};
     i_umrah := ${item("b_done", "umrah", 120000, 150000, "null", "'visa_submitted'")};
     perform public.advance_booking_item(i_umrah, 'pending', 'Visas submitted', 'visa_issued', null);
     perform public.advance_booking_item(i_umrah, 'confirmed', 'Visas issued', 'visa_issued', null);
     perform public.advance_booking_item(i_umrah, 'completed', 'Family travelled', 'travelled', null);
     p := public.create_passenger(p_first_name => 'Heba', p_family_name => 'Samir', p_full_name => 'Heba Samir', p_customer_id => heba,
       p_relationship_to_customer_code => 'self', p_date_of_birth => date '1988-03-14', p_nationality_code => 'EG');
     perform public.link_passenger_to_booking_item(i_umrah, p, null, null);
     p := public.create_passenger(p_first_name => 'Khaled', p_family_name => 'Samir', p_full_name => 'Khaled Samir', p_customer_id => heba,
       p_relationship_to_customer_code => 'spouse', p_date_of_birth => date '1985-07-02', p_nationality_code => 'EG');
     perform public.link_passenger_to_booking_item(i_umrah, p, null, null);
     p := public.create_passenger(p_first_name => 'Yara', p_family_name => 'Samir', p_full_name => 'Yara Samir', p_passenger_type_code => 'child',
       p_customer_id => heba, p_relationship_to_customer_code => 'child', p_date_of_birth => date '2016-11-20', p_nationality_code => 'EG');
     perform public.link_passenger_to_booking_item(i_umrah, p, 30000, null);
     p := public.create_passenger(p_first_name => 'Adam', p_family_name => 'Samir', p_full_name => 'Adam Samir', p_passenger_type_code => 'infant',
       p_customer_id => heba, p_relationship_to_customer_code => 'child', p_date_of_birth => date '2025-01-09', p_nationality_code => 'EG');
     perform public.link_passenger_to_booking_item(i_umrah, p, 5000, null);
     ${walk("advance_booking", "b_done", ["pending_approval", "confirmed", "in_progress", "issued", "completed"])}
     -- A passenger with no customer (SPEC-356 deferred case).
     perform public.create_passenger(p_first_name => 'Guest', p_family_name => 'Traveller', p_full_name => 'Guest Traveller', p_nationality_code => 'FR');

     b := ${booking("ahmed", "Hurghada weekend", 60)};
     perform ${item("b", "hotel", 9000, 11000, "hotel")};
     ${walk("advance_booking", "b", ["pending_approval", "cancelled"])}
     b := ${booking("sara", "Istanbul flights", 15)};
     perform ${item("b", "flight_ticket", 18000, 21000, "air")};
     ${walk("advance_booking", "b", ["pending_approval", "confirmed", "in_progress", "issued", "void"])}
     b_refund := ${booking("omar", "Jeddah business trip", 10)};
     perform ${item("b_refund", "flight_ticket", 16000, 19000, "air")};
     ${walk("advance_booking", "b_refund", ["pending_approval", "confirmed", "in_progress", "issued", "refunded"])}
     b := ${booking("sara", "Sharm El Sheikh honeymoon", 75)};
     perform ${item("b", "hotel", 14000, 17500, "hotel")};
     ${walk("advance_booking", "b", ["pending_approval", "confirmed"])}
     b := ${booking("ahmed", "Riyadh exhibition visit", 25)};
     perform ${item("b", "flight_ticket", 12000, 14500, "air")};
     ${walk("advance_booking", "b", ["pending_approval", "confirmed", "in_progress", "issued"])}
     b := ${booking("omar", "Dubai conference trip", 35)};
     perform ${item("b", "flight_ticket", 15000, 18000, "air")};
     ${walk("advance_booking", "b", ["pending_approval", "confirmed", "in_progress", "issued", "reissue"])}

     -- Items that need finance approval, on the pending booking.
     i_a1 := ${item("b_pend", "hotel", 30000, 33000, "hotel", "null", true)};
     i_a2 := ${item("b_pend", "tour_package", 50000, 52000, "null", "null", true)};
     i_a3 := ${item("b_pend", "custom_service", 9000, 9500, "null", "null", true)};
     -- Rania operates them: a finance approval request is scoped to items assigned to the requester.
     perform public.reassign_booking_item(p_booking_item_id => x, p_reason => 'Rania operates the retreat',
       p_operational_owner_user_id => '${rania}') from unnest(array[i_a1, i_a2, i_a3]) x;`)}

     ${as("senior", `ar := public.request_finance_approval(i_a1, 'Margin below 10 percent');
     ar2 := public.request_finance_approval(i_a2, 'Margin below 5 percent');
     perform public.request_finance_approval(i_a3, 'Margin below 6 percent');`)}

     ${as("finance", `perform public.review_finance_approval(ar, 'approved', 'Corporate rate agreed');
     perform public.review_finance_approval(ar2, 'rejected', 'Margin too low');

     -- Invoices in every status, a payment, a receipt.
     perform public.create_invoice(p_customer_id => omar, p_currency_code => 'EGP', p_total_amount => 12000);
     inv := public.create_invoice(p_customer_id => pharaoh, p_currency_code => 'EGP', p_total_amount => 28000, p_booking_id => b_pend,
       p_due_date => current_date + 30);
     perform public.issue_invoice(inv, 'Sent to the finance department');
     inv := public.create_invoice(p_customer_id => laila, p_currency_code => 'EGP', p_total_amount => 179000, p_booking_id => b_main,
       p_due_date => current_date + 10);
     perform public.issue_invoice(inv, 'Deposit due');
     perform public.record_payment(p_invoice_id => inv, p_amount => 60000, p_payment_method_code => 'bank_transfer', p_reference_number => 'TRN-0001');
     inv := public.create_invoice(p_customer_id => heba, p_currency_code => 'EGP', p_total_amount => 150000, p_booking_id => b_done);
     perform public.issue_invoice(inv, 'Final invoice');
     pay := public.record_payment(p_invoice_id => inv, p_amount => 150000, p_payment_method_code => 'cash', p_reference_number => 'CSH-0001');
     perform public.issue_receipt(pay);
     inv := public.create_invoice(p_customer_id => ahmed, p_currency_code => 'EGP', p_total_amount => 11000);
     perform public.issue_invoice(inv, 'Issued in error');
     perform public.void_invoice(inv, 'Booking cancelled');

     -- Refunds: requested, completed, rejected.
     perform public.record_refund(p_customer_id => omar, p_amount => 19000, p_currency_code => 'EGP',
       p_refund_reason_code => 'customer_cancelled', p_booking_id => b_refund);
     rf := public.record_refund(p_customer_id => heba, p_amount => 2000, p_currency_code => 'EGP', p_refund_reason_code => 'price_difference',
       p_booking_id => b_done, p_original_payment_id => pay);
     ${walk("advance_refund", "rf", ["approved", "processing", "completed"])}
     rf := public.record_refund(p_customer_id => laila, p_amount => 5000, p_currency_code => 'EGP', p_refund_reason_code => 'other',
       p_booking_id => b_main);
     ${walk("advance_refund", "rf", ["rejected"])}
     -- The other refund states: approved, processing, cancelled.
     rf := public.record_refund(p_customer_id => laila, p_amount => 1000, p_currency_code => 'EGP', p_refund_reason_code => 'other', p_booking_id => b_main);
     ${walk("advance_refund", "rf", ["approved"])}
     rf := public.record_refund(p_customer_id => laila, p_amount => 1200, p_currency_code => 'EGP', p_refund_reason_code => 'other', p_booking_id => b_main);
     ${walk("advance_refund", "rf", ["approved", "processing"])}
     rf := public.record_refund(p_customer_id => laila, p_amount => 800, p_currency_code => 'EGP', p_refund_reason_code => 'other', p_booking_id => b_main);
     ${walk("advance_refund", "rf", ["cancelled"])}

     -- Supplier payment, chart of accounts and two journal entries.
     perform public.record_supplier_payment(p_supplier_id => air, p_amount => 60000, p_currency_code => 'EGP',
       p_payment_method_code => 'bank_transfer', p_booking_id => b_main, p_reference_number => 'SUP-0001');
     perform public.seed_default_chart_of_accounts();
     perform public.create_journal_entry('manual_entry', current_date - 60, 'Owner capital',
       '[{"account_code":"1000","debit":500000,"currency":"EGP","description":"Capital paid in"},{"account_code":"3000","credit":500000,"currency":"EGP","description":"Owner equity"}]'::jsonb);
     perform public.create_journal_entry('manual_entry', current_date - 5, 'Office rent',
       '[{"account_code":"6000","debit":25000,"currency":"EGP","description":"Monthly rent"},{"account_code":"1000","credit":25000,"currency":"EGP","description":"Paid by bank"}]'::jsonb);`)}

     ${as("owner", `-- Service requests and complaints in every status.
     s := public.create_service_request(p_customer_id => laila, p_title => 'Wheelchair at Jeddah airport',
       p_service_request_type_code => 'special_assistance', p_service_request_severity_code => 'high', p_booking_id => b_main);
     s := public.create_service_request(p_customer_id => laila, p_title => 'Extra baggage', p_service_request_type_code => 'extra_baggage', p_booking_id => b_main);
     ${walk("advance_service_request", "s", ["in_progress"])}
     s := public.create_service_request(p_customer_id => omar, p_title => 'Seat by the window', p_service_request_type_code => 'seat_request');
     ${walk("advance_service_request", "s", ["in_progress", "awaiting_customer"])}
     s := public.create_service_request(p_customer_id => pharaoh, p_title => 'Change hotel to sea view', p_service_request_type_code => 'hotel_change');
     ${walk("advance_service_request", "s", ["in_progress", "awaiting_supplier"])}
     s := public.create_service_request(p_customer_id => heba, p_title => 'Copy of the invoice', p_service_request_type_code => 'invoice_request');
     ${walk("advance_service_request", "s", ["in_progress", "resolved"])}
     s := public.create_service_request(p_customer_id => heba, p_title => 'Visa status', p_service_request_type_code => 'visa_follow_up',
       p_service_request_severity_code => 'low');
     ${walk("advance_service_request", "s", ["in_progress", "resolved", "closed"])}

     c := public.create_complaint(p_customer_id => ahmed, p_title => 'Refund taking too long', p_complaint_category_code => 'pricing');
     c := public.create_complaint(p_customer_id => laila, p_title => 'Hotel room not as described', p_complaint_category_code => 'service_quality',
       p_complaint_severity_code => 'high', p_booking_id => b_main);
     ${walk("advance_complaint", "c", ["acknowledged"])}
     c := public.create_complaint(p_customer_id => omar, p_title => 'Ticket name misspelled', p_complaint_category_code => 'ticketing');
     ${walk("advance_complaint", "c", ["acknowledged", "in_progress"])}
     c := public.create_complaint(p_customer_id => sara, p_title => 'Missing visa documents', p_complaint_category_code => 'documentation');
     ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "awaiting_customer"])}
     c := public.create_complaint(p_customer_id => pharaoh, p_title => 'Coach arrived late', p_complaint_category_code => 'supplier_issue',
       p_complaint_severity_code => 'urgent');
     ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "awaiting_supplier"])}
     c := public.create_complaint(p_customer_id => heba, p_title => 'Lost bag in Jeddah', p_complaint_category_code => 'baggage', p_booking_id => b_done);
     ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "resolved"])}
     c := public.create_complaint(p_customer_id => heba, p_title => 'Agent did not call back', p_complaint_category_code => 'other',
       p_complaint_severity_code => 'low');
     ${walk("advance_complaint", "c", ["acknowledged", "in_progress", "resolved", "closed"])}

     -- Tasks in every status, one overdue.
     perform public.create_task(p_title => 'Call Laila about passports', p_task_type_code => 'call_customer', p_owner_user_id => '${mostafa}',
       p_due_at => now() + interval '1 day', p_related_entity_type => 'customer', p_related_entity_id => laila);
     t := public.create_task(p_title => 'Verify the Samir passports', p_task_type_code => 'verify_passport', p_owner_user_id => '${rania}',
       p_priority_code => 'high', p_due_at => now() + interval '2 days');
     ${walk("advance_task", "t", ["in_progress"])}
     t := public.create_task(p_title => 'Collect the Hamed deposit', p_task_type_code => 'collect_payment', p_owner_user_id => '${hany}');
     ${walk("advance_task", "t", ["in_progress", "completed"])}
     t := public.create_task(p_title => 'Send the Nile cruise quotation', p_task_type_code => 'send_quotation', p_owner_user_id => '${mostafa}');
     ${walk("advance_task", "t", ["cancelled"])}
     perform public.create_task(p_title => 'Follow up the Ain Sokhna retreat', p_task_type_code => 'follow_up', p_owner_user_id => '${salma}',
       p_priority_code => 'urgent', p_due_at => now() - interval '2 days');

     -- Conversations in every status, with messages.
     m := public.start_conversation(p_channel_code => 'whatsapp', p_customer_id => laila, p_booking_id => b_main);
     perform public.send_conversation_message(m, 'inbound', 'customer', 'Is the hotel near the Haram?');
     m := public.start_conversation(p_channel_code => 'phone', p_customer_id => omar);
     perform public.send_conversation_message(m, 'inbound', 'customer', 'I need to change my flight date.');
     ${walk("advance_conversation", "m", ["assigned"])}
     perform public.send_conversation_message(m, 'outbound', 'user', 'Checking the airline now.');
     m := public.start_conversation(p_channel_code => 'email', p_customer_id => pharaoh);
     perform public.send_conversation_message(m, 'outbound', 'user', 'Please send the staff list.');
     ${walk("advance_conversation", "m", ["assigned", "pending_customer"])}
     m := public.start_conversation(p_channel_code => 'whatsapp', p_customer_id => ahmed);
     perform public.send_conversation_message(m, 'inbound', 'customer', 'Where is my refund?');
     ${walk("advance_conversation", "m", ["assigned", "escalated"])}
     m := public.start_conversation(p_channel_code => 'website_form', p_customer_id => heba);
     perform public.send_conversation_message(m, 'inbound', 'customer', 'Thank you for the trip.');
     perform public.send_conversation_message(m, 'internal', 'user', 'Ask for a review.');
     ${walk("advance_conversation", "m", ["assigned", "closed"])}
     m := public.start_conversation(p_channel_code => 'phone', p_customer_id => sara);
     perform public.send_conversation_message(m, 'inbound', 'customer', 'Can I pay the rest in two parts?');
     ${walk("advance_conversation", "m", ["assigned", "pending_internal"])}

     -- Marketing campaigns in every status.
     perform public.create_marketing_campaign(p_campaign_name => 'Ramadan Umrah 2027', p_platform_code => 'meta_ads');
     m := public.create_marketing_campaign(p_campaign_name => 'Summer Sahel', p_platform_code => 'google_ads', p_started_at => now() - interval '20 days');
     ${walk("advance_marketing_campaign", "m", ["active"])}
     m := public.create_marketing_campaign(p_campaign_name => 'Winter Luxor', p_platform_code => 'meta_ads');
     ${walk("advance_marketing_campaign", "m", ["active", "paused"])}
     m := public.create_marketing_campaign(p_campaign_name => 'Hajj early booking', p_platform_code => 'website');
     ${walk("advance_marketing_campaign", "m", ["active", "ended"])}
     m := public.create_marketing_campaign(p_campaign_name => 'Eid 2026', p_platform_code => 'manual');
     ${walk("advance_marketing_campaign", "m", ["active", "ended", "archived"])}

     -- Company assets: physical and digital.
     insert into public.company_assets (tenant_id, name, asset_type, purchase_date, purchase_amount, currency_code, status, asset_kind, branch_id)
     values ('${TENANT}', 'Sales laptops (6)', 'laptop', current_date - 200, 180000, 'EGP', 'in_use', 'physical', '${CAIRO}'),
            ('${TENANT}', 'Office printer', 'printer', current_date - 400, 15000, 'EGP', 'in_repair', 'physical', '${CAIRO}');
     insert into public.company_assets (tenant_id, name, asset_type, purchase_amount, currency_code, status, asset_kind, starts_on, ends_on, branch_id)
     values ('${TENANT}', 'horizongate.training.example domain', 'domain', 25, 'USD', 'active', 'digital', current_date - 100, current_date + 265, '${CAIRO}');`)}

     ${as("alex_manager", `-- Alexandria: its own records, invisible to Cairo staff.
     omar2 := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Omar F. (Alexandria)', p_first_name => 'Omar',
       p_family_name => 'Farid', p_primary_phone => '+201000900002', p_branch_id => '${ALEX}', p_allow_duplicate => true);
     tamer := public.create_customer(p_customer_type_code => 'person', p_full_name => 'Tamer Wahba', p_first_name => 'Tamer',
       p_family_name => 'Wahba', p_primary_phone => '+201000900201', p_primary_email => 'tamer.wahba@training.example', p_branch_id => '${ALEX}');
     l := public.create_lead(p_branch_id => '${ALEX}', p_department_id => '${alexSales}', p_lead_source_code => 'direct_call',
       p_title => 'Marsa Matrouh summer house', p_priority_code => 'normal', p_requested_service_type_code => 'hotel', p_customer_id => tamer,
       p_expected_value => 30000);
     perform public.assign_lead(l, '${youssef}', null);
     perform public.create_lead(p_branch_id => '${ALEX}', p_department_id => '${alexSales}', p_lead_source_code => 'whatsapp',
       p_title => 'Umrah for two', p_priority_code => 'high', p_requested_service_type_code => 'umrah', p_customer_id => omar2, p_expected_value => 90000);
     q := public.create_quotation(p_customer_id => tamer, p_currency_code => 'EGP', p_lead_id => l, p_valid_until => current_date + 10,
       p_quotation_number => 'HG-Q-A001');
     perform public.add_quotation_item(q, 'hotel', 30000, 1, 'Marsa Matrouh, 7 nights');
     b_alex := public.create_booking(p_customer_id => tamer, p_title => 'Marsa Matrouh summer house', p_branch_id => '${ALEX}',
       p_department_id => '${unit("d6")}', p_travel_start_date => current_date + 50, p_travel_end_date => current_date + 57,
       p_destination_country_code => 'EG', p_destination_city => 'Marsa Matrouh');
     i_alex := ${item("b_alex", "hotel", 28000, 29000, "null", "null", true)};
     -- A finance approval request in Alexandria (approval_requests has no branch column).
     perform public.request_finance_approval(i_alex, 'Margin below 4 percent');
     perform public.create_service_request(p_customer_id => tamer, p_title => 'Beach umbrella', p_service_request_type_code => 'other');
     perform public.create_complaint(p_customer_id => omar2, p_title => 'Slow reply on WhatsApp', p_complaint_category_code => 'service_quality');
     m := public.start_conversation(p_channel_code => 'whatsapp', p_customer_id => tamer);
     perform public.send_conversation_message(m, 'inbound', 'customer', 'Is breakfast included?');
     perform public.create_task(p_title => 'Call Tamer about the deposit', p_task_type_code => 'call_customer', p_owner_user_id => '${youssef}',
       p_due_at => now() + interval '1 day');`)}
   end
   $seed$;
   reset role;
   `;
   }

   const { apiUrl, secretKey } = stackStatus();
   const host = new URL(apiUrl).hostname;
   if (host !== "127.0.0.1" && host !== "localhost") throw new Error(`seed:training runs on the local stack only, not ${host}.`);

   const password = process.env.TRAINING_PASSWORD || randomBytes(12).toString("base64url");
   const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
   for (const who of Object.keys(TRAINING_ACCOUNTS)) {
     const id = authId(who);
     const email = trainingEmail(who);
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
   psql(`begin;\n${worldSql()}\n${crmSql()}\ncommit;`);

   console.log("Seeded the training company Horizon Gate Travel (Cairo and Alexandria):");
   for (const [who, a] of Object.entries(TRAINING_ACCOUNTS)) console.log(`  ${trainingEmail(who)}  (${a.role}, ${a.branch === CAIRO ? "Cairo" : "Alexandria"})`);
   console.log(process.env.TRAINING_PASSWORD ? "Password: the TRAINING_PASSWORD you set." : `Password for every account: ${password}`);
   ```

   The resulting file's Git blob is c088b52f503f7b60731d5380491b27e1c8c46424.

4. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `-- SPEC-361 (G24): the accounts are read only with VIEW_FINANCIAL_DOCUMENTS`; if so record Already Applied when its Git blob is 47a5285d1243a01e3792d2e69fcacf5c406787a9, and otherwise stop and report. Otherwise make exactly this one edit (test 102 keeps its UPDATE-guard assertion through the fixture role fa102_ledger_reader), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   join public.roles r on r.code = v.rc;
   ```
   insert
   ```text
   -- SPEC-361 (G24): the accounts are read only with VIEW_FINANCIAL_DOCUMENTS or whole-tenant read, so a plain employee no
   -- longer sees the account the RENAME below aims at, and a refusal by invisibility would prove nothing about the guard.
   -- A fixture role gives the employee the read key alone: the account is in reach, CREATE_JOURNAL_ENTRY is still absent,
   -- and assertion 6 stays the UPDATE guard's refusal and nothing else.
   insert into public.roles (code, name) values ('fa102_ledger_reader', 'FA102 ledger reader');
   insert into public.role_permissions (role_id, permission_id)
   select r.id, p.id from public.roles r cross join public.permissions p
   where r.code = 'fa102_ledger_reader' and p.key = 'VIEW_FINANCIAL_DOCUMENTS';
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select 'fa000000-0000-0000-0000-000000000001', 'fa000000-0000-0000-0000-000000000012', r.id, 'tenant'
   from public.roles r where r.code = 'fa102_ledger_reader';
   ```

   The resulting file's Git blob is 47a5285d1243a01e3792d2e69fcacf5c406787a9.

5. Check whether `supabase/tests/193_structural_control_presence_test.sql` contains `762d13e83f60d25fd7c8686940102423`; if so record Already Applied when its Git blob is cb63778447c7227de81667fa38af49cdbeed21fc, and otherwise stop and report. Otherwise make exactly this one edit (test 193 pins the new journal_entries read policy), each matched once, and change nothing else:

   a) replace the line
   ```text
       ('journal_entries.scope_read PERMISSIVE authenticated SELECT e4fcf4f527f2d05d88d0bb2e75492f4f'),
   ```
   with
   ```text
       ('journal_entries.scope_read PERMISSIVE authenticated SELECT 762d13e83f60d25fd7c8686940102423'),
   ```

   The resulting file's Git blob is cb63778447c7227de81667fa38af49cdbeed21fc.

6. Check whether `apps/web/package.json` contains `"seed:training"`; if so record Already Applied when its Git blob is bcb810696b2cee0a86269ab1f83739a293653520, and otherwise stop and report. Otherwise make exactly this one edit (the seed:training script line), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       "seed:local": "node scripts/seed-local.mjs",
   ```
   insert
   ```text
       "seed:training": "node scripts/seed-training.mjs",
   ```

   The resulting file's Git blob is bcb810696b2cee0a86269ab1f83739a293653520.

7. Check whether `apps/web/src/lib/database.types.ts` contains `passengers_branch_id_fkey`; if so record Already Applied when its Git blob is 88e2d42279ec580d6ef33d9de327057bd1862351, and otherwise stop and report. Otherwise make exactly these 4 edits (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"created_at": string,"customer_id": string | null,"date_of_birth": string | null,"family_name": string,"first_name": string,"full_name": string,"id": string,"is_archived": boolean,"nationality_code": string | null,"passenger_type_code": string,"passport_expiry_date": string | null,"passport_issue_date": string | null,"passport_issuing_country_code": string | null,"passport_number": string | null,"relationship_to_customer_code": string | null,"tenant_id": string,"updated_at": string,"visa_expiry_date": string | null,"visa_issue_date": string | null,"visa_number": string | null
   ```
   with
   ```text
                       "archive_reason": string | null,"archived_at": string | null,"archived_by": string | null,"branch_id": string | null,"created_at": string,"customer_id": string | null,"date_of_birth": string | null,"family_name": string,"first_name": string,"full_name": string,"id": string,"is_archived": boolean,"nationality_code": string | null,"passenger_type_code": string,"passport_expiry_date": string | null,"passport_issue_date": string | null,"passport_issuing_country_code": string | null,"passport_number": string | null,"relationship_to_customer_code": string | null,"tenant_id": string,"updated_at": string,"visa_expiry_date": string | null,"visa_issue_date": string | null,"visa_number": string | null
   ```

   b) replace the line
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name": string,"first_name": string,"full_name": string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code": string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id": string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
   ```
   with
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name": string,"first_name": string,"full_name": string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code": string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id": string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
   ```

   c) replace the line
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name"?: string,"first_name"?: string,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code"?: string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id"?: string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
   ```
   with
   ```text
                       "archive_reason"?: string | null,"archived_at"?: string | null,"archived_by"?: string | null,"branch_id"?: string | null,"created_at"?: string,"customer_id"?: string | null,"date_of_birth"?: string | null,"family_name"?: string,"first_name"?: string,"full_name"?: string,"id"?: string,"is_archived"?: boolean,"nationality_code"?: string | null,"passenger_type_code"?: string,"passport_expiry_date"?: string | null,"passport_issue_date"?: string | null,"passport_issuing_country_code"?: string | null,"passport_number"?: string | null,"relationship_to_customer_code"?: string | null,"tenant_id"?: string,"updated_at"?: string,"visa_expiry_date"?: string | null,"visa_issue_date"?: string | null,"visa_number"?: string | null
   ```

   d) immediately after the lines
   ```text
         foreignKeyName: "passengers_archived_by_fkey"
         columns: ["tenant_id","archived_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "passengers_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
   ```

   The resulting file's Git blob is 88e2d42279ec580d6ef33d9de327057bd1862351.

8. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `| yes | conditional | scope_insert, scope_read, scope_update |` four times (three at the baseline); if so record Already Applied when its Git blob is d7a68025cece43f633b9442cfa41f09c501dbde0, and otherwise stop and report. Otherwise make exactly this one edit (the generated API contract), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `financial_accounts` | `SIU-` | yes | conditional | tenant_isolation |
   ```
   with
   ```text
   | `financial_accounts` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
   ```

   The resulting file's Git blob is d7a68025cece43f633b9442cfa41f09c501dbde0.

9. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-13 (CRM SPEC-361`; if so record Already Applied when its Git blob is 3b23679460b24dc465f0c7c5887504a1d01c017a, and otherwise stop and report. Otherwise make exactly this one edit (the plan records SPEC-361), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-13 (CRM SPEC-360, under the owner's order of 2026-12-08 (G23) and the standing Gate 2 of 2026-11-30: company assets gain a kind (digital or physical), renewal dates, branch scope and cost privacy (CA-3). Migration `20261211100000`, guard test 212.)
   ```
   with
   ```text
   Last updated: 2026-12-13 (CRM SPEC-361, under the owner's order of 2026-12-08 (G24) and the standing Gate 2 of 2026-11-30: a fictional training company (local and rehearsal only) and BRANCH-4, which closes the branch leaks it exposed in approval requests, passengers with no customer, the ledger and the accounts. Migration `20261213100000`, guard test 213.)

   Previously: 2026-12-13 (CRM SPEC-360, under the owner's order of 2026-12-08 (G23) and the standing Gate 2 of 2026-11-30: company assets gain a kind (digital or physical), renewal dates, branch scope and cost privacy (CA-3). Migration `20261211100000`, guard test 212.)
   ```

   The resulting file's Git blob is 3b23679460b24dc465f0c7c5887504a1d01c017a.

10. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `| BRANCH-4 | **Approval requests`; if so record Already Applied when its Git blob is 3c63df7ad47273a19df10e81f42ddca73419eeaf, and otherwise stop and report. Otherwise make exactly these 2 edits (BRANCH-4 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-13 (CRM SPEC-360, under the owner's order of 2026-12-08 (G23): CA-3 registers and fixes that every member of a tenant could read what a company asset cost and every branch saw every asset; migration `20261211100000`, guard test 212.)
   ```
   with
   ```text
   Last updated: 2026-12-13 (CRM SPEC-361, under the owner's order of 2026-12-08 (G24): BRANCH-4 registers and fixes that approval requests, passengers with no customer, the ledger and the financial accounts crossed branches; migration `20261213100000`, guard test 213.)

   Previously: 2026-12-13 (CRM SPEC-360, under the owner's order of 2026-12-08 (G23): CA-3 registers and fixes that every member of a tenant could read what a company asset cost and every branch saw every asset; migration `20261211100000`, guard test 212.)
   ```

   b) immediately after the line
   ```text
   | BRANCH-3 | **Customers and their child tables were tenant-wide, so a branch employee read every branch's customers** | security · tenancy | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-12 (CRM SPEC-356, `20261209100000`).** The owner's instruction of 2026-12-09: each branch is independent, and only the company manager sees both branches. `customers` gains `branch_id`, and branch-scoped RLS now covers `customers`, `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and `customer_identity_merges`; a holder of `VIEW_ALL_BRANCHES` sees all branches. A customer moves only through `reassign_customer_branch(p_customer_id, p_branch_id)`, which requires `VIEW_ALL_BRANCHES`, refuses a branch outside the tenant and records `customer_branch_reassigned`. `210_customers_stay_inside_their_branch_test.sql` (48 assertions) was red before the migration and green after; `verify_api_end_to_end.ps1` section 19c proves the move and the hidden row over HTTP. |
   ```
   insert
   ```text
   | BRANCH-4 | **Approval requests, passengers with no customer, the ledger and the accounts crossed branches** | security · tenancy | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-13 (CRM SPEC-361, `20261213100000`).** Found while seeding the G24 training company with two branches: `approval_requests.scope_read` was tenant-only, so a branch member read every branch's requests (who asked, for which booking item, and why); `passengers.tenant_isolation` let a passenger with no customer through on the tenant alone, so passport and visa data crossed branches; `journal_entries`, `journal_entry_lines` and `financial_accounts` were readable by any member. Fix: a request is read when its booking item is visible, when the reader asked for it, reads the whole tenant, or (no booking item) holds the reviewer key of its type, and is inserted only on a visible booking item; passengers gain an owning `branch_id` on the `customers` pattern of `20261209100000` (definer derive trigger, a guard refusing a move without company-wide read with `42501`, backfill from the customer or the tenant's only branch, otherwise NULL and fail closed); the ledger headers and the accounts are read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read, and the lines follow a visible header. Guard: `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` (30 assertions; TENANT, AUTH, PRIVILEGE and STATE declared), killed by seven installed mutations. Residuals recorded in DECISION-SPEC-361: finance keys read the whole tenant and the ledger has no branch dimension; a request with no booking item is seen by reviewer-key holders. |
   ```

   The resulting file's Git blob is 3c63df7ad47273a19df10e81f42ddca73419eeaf.

11. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `AR-1, AR-2, AR-3, BRANCH-4`; if so record Already Applied when its Git blob is ad53dc05303b03ad3357ce9cf224561afa0e1714, and otherwise stop and report. Otherwise make exactly these 5 edits (the five surface rows updated and audited), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-13 (CRM SPEC-360: `company_assets` stays `AUDITED` at `ADVERSARIAL` and gains CA-3, fixed: branch scope and cost privacy, proved by test 212.)
   ```
   with
   ```text
   Last updated: 2026-12-13 (CRM SPEC-361: `approval_requests`, `passengers`, `journal_entries`, `journal_entry_lines` and `financial_accounts` gain BRANCH-4, fixed: branch and finance-key read scope, proved by test 213.)

   Previously: 2026-12-13 (CRM SPEC-360: `company_assets` stays `AUDITED` at `ADVERSARIAL` and gains CA-3, fixed: branch scope and cost privacy, proved by test 212.)
   ```

   b) replace the line
   ```text
   | `approval_requests` | **AUDITED** | ADVERSARIAL | `SPEC-299-a-decided-approval-is-final` | AR-1, AR-2, AR-3 | `159_a_decided_approval_is_final_test.sql` (14 assertions, nine attack classes declared, OBSERVABILITY N/A) proves that one pending finance request per item is a unique rule refused 23505 on the table door, that a decided request cannot be re-decided or reopened (23514), that an approval cannot land on a withdrawn request, that an approval obeys the parent-state rule on the table door while a rejection stays possible, and that an edit that does not move the status is unaffected. The two-session races and mutants M1 (guard dropped) and M2 (index dropped) were each killed on the prototype; the causal negative (both removed, the `a4fc1e1` schema) brought back every measured race. **Swept and sound:** an employee's direct update touches no row (RLS); approval authority stays per request type in `scope_update`; reviewer and time are derived by `approval_requests_derive_reviewer`; an approval granted first cannot be withdrawn after (the item guard). **Recorded positions, not repaired:** a direct approval of a still-pending request leaves the item pending with no cost lock and no event; reopening trigger: a consumer that reads the request instead of the item. A `ceo` or `owner` may approve their own request; reopening trigger: an owner separation-of-duties policy. The RPC's requester-`cancelled` branch is unreachable because the item guard charges APPROVE_FINANCE; reopening trigger: a requester-cancel requirement. |
   ```
   with
   ```text
   | `approval_requests` | **AUDITED** | ADVERSARIAL | `SPEC-299-a-decided-approval-is-final` | AR-1, AR-2, AR-3, BRANCH-4 | `159_a_decided_approval_is_final_test.sql` (14 assertions, nine attack classes declared, OBSERVABILITY N/A) proves that one pending finance request per item is a unique rule refused 23505 on the table door, that a decided request cannot be re-decided or reopened (23514), that an approval cannot land on a withdrawn request, that an approval obeys the parent-state rule on the table door while a rejection stays possible, and that an edit that does not move the status is unaffected. The two-session races and mutants M1 (guard dropped) and M2 (index dropped) were each killed on the prototype; the causal negative (both removed, the `a4fc1e1` schema) brought back every measured race. **Swept and sound:** an employee's direct update touches no row (RLS); approval authority stays per request type in `scope_update`; reviewer and time are derived by `approval_requests_derive_reviewer`; an approval granted first cannot be withdrawn after (the item guard). **Recorded positions, not repaired:** a direct approval of a still-pending request leaves the item pending with no cost lock and no event; reopening trigger: a consumer that reads the request instead of the item. A `ceo` or `owner` may approve their own request; reopening trigger: an owner separation-of-duties policy. The RPC's requester-`cancelled` branch is unreachable because the item guard charges APPROVE_FINANCE; reopening trigger: a requester-cancel requirement. **2026-12-13 (CRM SPEC-361, BRANCH-4):** read scope follows the booking item's branch, the requester, company-wide read or (no booking item) the reviewer key of the type; insert only on a visible booking item; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```

   c) replace the line
   ```text
   | `financial_accounts` | **AUDITED** | ADVERSARIAL | `session-2026-09-05-batch6-adversarial-program` | FA-1, FA-2 | `113_cross_currency_payment_evidence_test.sql`: FA-2 is resolved (migration `20260909131000`). A payment into an account in another currency needs explicit conversion evidence: the rate, the account-currency amount and a server-derived evidence time. Re-dispositioned 2026-11-22 by SPEC-331; superseded Next: FA-2 is an owner question: may a bank account receive a payment in another currency? |
   ```
   with
   ```text
   | `financial_accounts` | **AUDITED** | ADVERSARIAL | `session-2026-09-05-batch6-adversarial-program` | FA-1, FA-2, BRANCH-4 | `113_cross_currency_payment_evidence_test.sql`: FA-2 is resolved (migration `20260909131000`). A payment into an account in another currency needs explicit conversion evidence: the rate, the account-currency amount and a server-derived evidence time. Re-dispositioned 2026-11-22 by SPEC-331; superseded Next: FA-2 is an owner question: may a bank account receive a payment in another currency? **2026-12-13 (CRM SPEC-361, BRANCH-4):** read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read; writes stay tenant-scoped and charged by their trigger; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```

   d) replace the lines
   ```text
   | `journal_entries` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-246-a-posted-journal-entry-is-never-rewritten` | JE-5, JE-6 | `146_a_posted_journal_entry_is_never_rewritten_test.sql` proves that a `finance_manager` holding CREATE_JOURNAL_ENTRY at aal2 is refused, by the missing grant and at the statement, backdating a posted header, re-describing it, re-sourcing it to a refund that does not exist, voiding it through the closed void columns with an employee named as voider, rewriting its `created_at`, and inserting a bare header. The same actor at aal1 is refused rewriting and inserting, an employee is refused, and another tenant reads none of the ledger and has no door to write it. The header and its lines stay what the RPC wrote, and the one `journal_entry_created` event still agrees with the header. `authenticated` holds SELECT and no table or column INSERT, UPDATE or DELETE, asserted column-aware. `verify_journey_branches.ps1` proves the PATCHes at aal2 and aal1 refused over HTTP and pins the table POST to 42501. Installed/restored mutations restoring either table grant, or a column grant on the date, the void columns, `created_at`, the description, the source columns or the header INSERT columns, reopen each attack; restoring both grants reopens the five HTTP checks. Swept and classified as non-defects: `created_by` is pinned by `app.derive_created_by`; `tenant_id` and `id` changes are refused by RLS and the lines' foreign key; a cross-tenant `voided_by` is refused by the composite foreign key; inactive and explicitly denied users update nothing; DELETE has no grant; the bare-header INSERT never committed (FIN-8) and goes as least privilege; read scope is tenant-wide, as for the lines; no signed-in operation changes a header, so no concurrency invariant applies; FIN-9's residue is the platform writer alone. **JE-6 remains OPEN** (the RPC stores any `source_entity_id`, and nothing reads it): the source-type-to-entity mapping and manual-entry semantics are undecided. JE-2 stays with `journal_entry_lines` and DC-11 |
   | `journal_entry_lines` | **AUDITED** | ADVERSARIAL | `SPEC-245-a-journal-line-is-written-only-with-its-entry` | JE-2, JE-3, JE-4 | `145_a_journal_line_is_written_only_with_its_entry_test.sql` proves that a `finance_manager` holding CREATE_JOURNAL_ENTRY at aal2 is refused, by the missing grant, rewriting a posted entry balanced in another currency and backdated, moving a posted line onto a retired account or into another entry, and appending a balanced pair to a posted entry. Every entry still says what its `journal_entry_created` event says. The same actor at aal1 can neither post through the RPC nor rewrite at the table, an employee cannot post, and another tenant reads nothing. The RPC, now the lines' one writer, is definer with an empty search_path and still charges permission and step-up. Even the platform cannot empty an entry by moving its lines, while a move that leaves both entries balanced passes. `verify_journey_branches.ps1` proves the bulk append, the upsert rewrite and the PATCH at aal2 and aal1 refused over HTTP. Installed/restored mutations restoring either grant, returning the RPC to invoker, dropping the old-parent check or dropping the lock (two sessions) reopen each attack. Swept and classified as non-defects: FIN-8's set rules, the per-row debit-xor-credit CHECK and MONEY-1's NaN rule are unchanged and pinned by `70_...`; tenant isolation (RLS and composite keys to the entry and the account) held; DELETE has no grant; the subscription gate is unchanged; read scope is tenant-wide, as for `chart_of_accounts`, and canon names no finer journal read (ADR-0021: a finance-read RLS decision); FIN-9's residue is now the platform writer alone; lines have no other producer or reader. **JE-2 remains OPEN** (a 100 USD debit still balances a 100 EGP credit, on both doors): one currency per entry or translation to a base currency is the accounting-model decision DC-11 owns. JE-5 is the `journal_entries` header's question and stays with that surface **2026-11-22 (CRM SPEC-327):** `AUDITED`, because JE-2 is contained fail-closed in the gap register: `20261122100000` and `185_a_ledger_entry_balances_in_one_currency_and_a_payment_carries_value_test.sql` (with the updated `145_...`) prove that the deferred balance trigger refuses an entry mixing USD and EGP lines with 23514 on the RPC and on the platform's direct writes, while a balanced single-currency entry still posts on both, verified on Platinum Primary. DC-11 still decides the translation model, which replaces the refusal; JE-5 stays with `journal_entries`. |
   ```
   with
   ```text
   | `journal_entries` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-246-a-posted-journal-entry-is-never-rewritten` | JE-5, JE-6, BRANCH-4 | `146_a_posted_journal_entry_is_never_rewritten_test.sql` proves that a `finance_manager` holding CREATE_JOURNAL_ENTRY at aal2 is refused, by the missing grant and at the statement, backdating a posted header, re-describing it, re-sourcing it to a refund that does not exist, voiding it through the closed void columns with an employee named as voider, rewriting its `created_at`, and inserting a bare header. The same actor at aal1 is refused rewriting and inserting, an employee is refused, and another tenant reads none of the ledger and has no door to write it. The header and its lines stay what the RPC wrote, and the one `journal_entry_created` event still agrees with the header. `authenticated` holds SELECT and no table or column INSERT, UPDATE or DELETE, asserted column-aware. `verify_journey_branches.ps1` proves the PATCHes at aal2 and aal1 refused over HTTP and pins the table POST to 42501. Installed/restored mutations restoring either table grant, or a column grant on the date, the void columns, `created_at`, the description, the source columns or the header INSERT columns, reopen each attack; restoring both grants reopens the five HTTP checks. Swept and classified as non-defects: `created_by` is pinned by `app.derive_created_by`; `tenant_id` and `id` changes are refused by RLS and the lines' foreign key; a cross-tenant `voided_by` is refused by the composite foreign key; inactive and explicitly denied users update nothing; DELETE has no grant; the bare-header INSERT never committed (FIN-8) and goes as least privilege; read scope is tenant-wide, as for the lines; no signed-in operation changes a header, so no concurrency invariant applies; FIN-9's residue is the platform writer alone. **JE-6 remains OPEN** (the RPC stores any `source_entity_id`, and nothing reads it): the source-type-to-entity mapping and manual-entry semantics are undecided. JE-2 stays with `journal_entry_lines` and DC-11 **2026-12-13 (CRM SPEC-361, BRANCH-4):** the tenant-wide read noted above is superseded: headers are read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   | `journal_entry_lines` | **AUDITED** | ADVERSARIAL | `SPEC-245-a-journal-line-is-written-only-with-its-entry` | JE-2, JE-3, JE-4, BRANCH-4 | `145_a_journal_line_is_written_only_with_its_entry_test.sql` proves that a `finance_manager` holding CREATE_JOURNAL_ENTRY at aal2 is refused, by the missing grant, rewriting a posted entry balanced in another currency and backdated, moving a posted line onto a retired account or into another entry, and appending a balanced pair to a posted entry. Every entry still says what its `journal_entry_created` event says. The same actor at aal1 can neither post through the RPC nor rewrite at the table, an employee cannot post, and another tenant reads nothing. The RPC, now the lines' one writer, is definer with an empty search_path and still charges permission and step-up. Even the platform cannot empty an entry by moving its lines, while a move that leaves both entries balanced passes. `verify_journey_branches.ps1` proves the bulk append, the upsert rewrite and the PATCH at aal2 and aal1 refused over HTTP. Installed/restored mutations restoring either grant, returning the RPC to invoker, dropping the old-parent check or dropping the lock (two sessions) reopen each attack. Swept and classified as non-defects: FIN-8's set rules, the per-row debit-xor-credit CHECK and MONEY-1's NaN rule are unchanged and pinned by `70_...`; tenant isolation (RLS and composite keys to the entry and the account) held; DELETE has no grant; the subscription gate is unchanged; read scope is tenant-wide, as for `chart_of_accounts`, and canon names no finer journal read (ADR-0021: a finance-read RLS decision); FIN-9's residue is now the platform writer alone; lines have no other producer or reader. **JE-2 remains OPEN** (a 100 USD debit still balances a 100 EGP credit, on both doors): one currency per entry or translation to a base currency is the accounting-model decision DC-11 owns. JE-5 is the `journal_entries` header's question and stays with that surface **2026-11-22 (CRM SPEC-327):** `AUDITED`, because JE-2 is contained fail-closed in the gap register: `20261122100000` and `185_a_ledger_entry_balances_in_one_currency_and_a_payment_carries_value_test.sql` (with the updated `145_...`) prove that the deferred balance trigger refuses an entry mixing USD and EGP lines with 23514 on the RPC and on the platform's direct writes, while a balanced single-currency entry still posts on both, verified on Platinum Primary. DC-11 still decides the translation model, which replaces the refusal; JE-5 stays with `journal_entries`. **2026-12-13 (CRM SPEC-361, BRANCH-4):** the tenant-wide read noted above is superseded: a line is read only with its visible header; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```

   e) replace the line
   ```text
   | `passengers` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-223-frozen-traveller-identity-snapshot` | PAX-7, PAX-8, ARCH-2, BRANCH-3 | `128_frozen_traveller_identity_snapshot_test.sql` proves a manifest entry derives its ticketed identity from the profile until the freeze and keeps it afterwards while the profile stays editable; an employee is refused rewriting, clearing, reasoned rewriting and swapping by `permission denied: CORRECT_PASSENGER_MANIFEST`; a correction holder needs a fresh reason and a kept name and is server-stamped; a finance manager can correct; swaps take the new traveller's identity; an installed/restored mutation shows the propagation trigger is load-bearing; it pins PAX-8 as still OPEN. CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify the ARCH-2 passenger member on Platinum Primary. PAX-8 remains open. |
   ```
   with
   ```text
   | `passengers` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-223-frozen-traveller-identity-snapshot` | PAX-7, PAX-8, ARCH-2, BRANCH-3, BRANCH-4 | `128_frozen_traveller_identity_snapshot_test.sql` proves a manifest entry derives its ticketed identity from the profile until the freeze and keeps it afterwards while the profile stays editable; an employee is refused rewriting, clearing, reasoned rewriting and swapping by `permission denied: CORRECT_PASSENGER_MANIFEST`; a correction holder needs a fresh reason and a kept name and is server-stamped; a finance manager can correct; swaps take the new traveller's identity; an installed/restored mutation shows the propagation trigger is load-bearing; it pins PAX-8 as still OPEN. CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify the ARCH-2 passenger member on Platinum Primary. PAX-8 remains open. **2026-12-13 (CRM SPEC-361, BRANCH-4):** a passenger has an owning `branch_id`; one with no customer is read company-wide, in its owning branch, or through a visible booking item it travels on; only company-wide read moves it (`42501`); `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```

   The resulting file's Git blob is ad53dc05303b03ad3357ce9cf224561afa0e1714.

12. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `- **Branch scope beyond customers (SPEC-361).**`; if so record Already Applied when its Git blob is 67587bc457b7a1fd7e674397369daa0113ffa53c, and otherwise stop and report. Otherwise make exactly this one edit (the branch scope of approvals, passengers and the ledger), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     the branch (`42501`).
   ```
   insert
   ```text
   - **Branch scope beyond customers (SPEC-361).** A passenger with no customer has its own owning `branch_id` (derived on insert like a customer's) and is seen company-wide, in that branch, or through a visible booking item it travels on; only a company-wide reader moves it (`42501`). An approval request is seen through its booking item's branch, by its requester, company-wide, or, with no booking item, by the reviewer key of its type. Journal entries, their lines and financial accounts are read only with `VIEW_FINANCIAL_DOCUMENTS` or company-wide read.
   ```

   The resulting file's Git blob is 67587bc457b7a1fd7e674397369daa0113ffa53c.

13. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-361 pre-deploy verification.`; if so record Already Applied when its Git blob is 26fb4dd982a37421b251189ee2ed9bf0f9f38cb4, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state and the suite count: repository and local stack at 288, Platinum Primary verified separately at 287), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 287 migrations** (latest `20261211100000`), ledger `94dee697c31fbd5b531b56e6c71a8d09`. full-function-surface hash `69dc81d7d932a81f6d5a9afb28360cc0` (420 functions), structural-surface hash `727a0950896544e88d28194b84099890` (3,631 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-13. **97 client RPCs**. Suite **212 files / 4400 assertions**.
   ```
   with
   ```text
   Live state: SPEC-361 pre-deploy verification. **Repository and local stack at 288 migrations** (latest `20261213100000`), ledger `35708ffbda1a3426141dc1c0b542333e`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 287 migrations** (latest `20261211100000`, ledger `94dee697c31fbd5b531b56e6c71a8d09`), with the SPEC-361 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **97 client RPCs**. Suite **213 files / 4430 assertions**.
   ```

   The resulting file's Git blob is 26fb4dd982a37421b251189ee2ed9bf0f9f38cb4.

14. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 87 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 288 migrations, latest `20261213100000`, fingerprint `35708ffbda1a3426141dc1c0b542333e`, 213 files and 4430 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 287, `20261211100000` and `94dee697c31fbd5b531b56e6c71a8d09`; `20261213100000`, the `passengers` column `branch_id`, `app.derive_passenger_owning_branch` and `app.guard_passenger_branch_change` absent; certified Primary parity. Preserve the scoped baseline row counts for `passengers`, `approval_requests`, `journal_entries`, `journal_entry_lines`, `financial_accounts`, `branches` and `tenants`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify the migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 13. The unchanged consistency guard reports only the missing exact Primary row under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

15. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write. Apply `20261213100000`. Afterward verify the expected ledger row; `scope_read` and `scope_insert` on `approval_requests`; the `passengers` column `branch_id`, the FK `passengers_branch_id_fkey`, the index `passengers_tenant_branch_idx`, the triggers `passengers_derive_owning_branch` and `passengers_guard_branch_change`, `app.derive_passenger_owning_branch` and `app.guard_passenger_branch_change` with execute revoked from `public`, `anon` and `authenticated`, and the branch-aware `tenant_isolation` policy; `scope_read` on `journal_entries` and `journal_entry_lines`; `scope_read`, `scope_insert` and `scope_update` on `financial_accounts` with `tenant_isolation` gone; 87 public tables, 82 catalog types and 686 values; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

16. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 13. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

17. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 15. Set `Last Completed: **SPEC-361: Approvals, passengers and the ledger keep to their branch.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] The G24 migration exists exactly. `check: blob supabase/migrations/20261213100000_branch_scope_for_approvals_passengers_and_ledger.sql a49d95ddfc43b5fb8b725fd8c72bdb1a26e602fe`
- [x] The branch scope test exists exactly. `check: blob supabase/tests/213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql 7c223cd708047058b0860161aad7a11b4a43c028`
- [x] The training seed exists exactly. `check: blob apps/web/scripts/seed-training.mjs c088b52f503f7b60731d5380491b27e1c8c46424`
- [x] Test 102 keeps its guard assertion through the fixture role. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 47a5285d1243a01e3792d2e69fcacf5c406787a9`
- [x] Test 193 pins the new ledger read policy. `check: blob supabase/tests/193_structural_control_presence_test.sql cb63778447c7227de81667fa38af49cdbeed21fc`
- [x] The web package manifest carries the seed script line. `check: blob apps/web/package.json bcb810696b2cee0a86269ab1f83739a293653520`
- [x] The generated database types match. `check: blob apps/web/src/lib/database.types.ts 88e2d42279ec580d6ef33d9de327057bd1862351`
- [x] The generated API contract matches. `check: blob reports/master/MASTER_API_CONTRACT.md d7a68025cece43f633b9442cfa41f09c501dbde0`
- [x] The plan records SPEC-361. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 3b23679460b24dc465f0c7c5887504a1d01c017a`
- [x] BRANCH-4 is registered and fixed. `check: blob reports/master/MASTER_GAP_REGISTER.md 3c63df7ad47273a19df10e81f42ddca73419eeaf`
- [x] The five disposition rows are updated. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md ad53dc05303b03ad3357ce9cf224561afa0e1714`
- [x] The permissions matrix records the branch scope. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 67587bc457b7a1fd7e674397369daa0113ffa53c`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The root package manifest is unchanged. `check: same package.json @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The root lockfile is unchanged. `check: same package-lock.json @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @51277aa78d911bf616d9b091302464ae2da3c54a`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **213 files / 4430 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; BRANCH-4 is fixed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-13 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 51277aa78d911bf616d9b091302464ae2da3c54a and every source anchor matched there; Draft allocated as 8947bec and approved as 708c2a3 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261213100000_branch_scope_for_approvals_passengers_and_ledger.sql` edited exactly as the step states; blob a49d95ddfc43b5fb8b725fd8c72bdb1a26e602fe (199 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` edited exactly as the step states; blob 7c223cd708047058b0860161aad7a11b4a43c028 (241 insertions, 0 deletions (created)).
- Step 4 Applied: `apps/web/scripts/seed-training.mjs` edited exactly as the step states; blob c088b52f503f7b60731d5380491b27e1c8c46424 (483 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob 47a5285d1243a01e3792d2e69fcacf5c406787a9 (11 insertions, 0 deletions).
- Step 6 Applied: `supabase/tests/193_structural_control_presence_test.sql` edited exactly as the step states; blob cb63778447c7227de81667fa38af49cdbeed21fc (1 insertions, 1 deletions).
- Step 7 Applied: `apps/web/package.json` edited exactly as the step states; blob bcb810696b2cee0a86269ab1f83739a293653520 (1 insertions, 0 deletions).
- Step 8 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 88e2d42279ec580d6ef33d9de327057bd1862351 (9 insertions, 3 deletions).
- Step 9 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob d7a68025cece43f633b9442cfa41f09c501dbde0 (1 insertions, 1 deletions).
- Step 10 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 3b23679460b24dc465f0c7c5887504a1d01c017a (3 insertions, 1 deletions).
- Step 11 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 3c63df7ad47273a19df10e81f42ddca73419eeaf (4 insertions, 1 deletions).
- Step 12 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob ad53dc05303b03ad3357ce9cf224561afa0e1714 (8 insertions, 6 deletions).
- Step 13 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob 67587bc457b7a1fd7e674397369daa0113ffa53c (1 insertions, 0 deletions).
- Step 14 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 13, pre-deploy Live state, blob 26fb4dd982a37421b251189ee2ed9bf0f9f38cb4); Draft Step 16 then replaced that Live state with the verified 288 state, committed blob ecec5a24663c3fa8718d209b6c4cf117dbe8cf8f (1 insertions, 1 deletions against the Approve commit).
- Draft Step 14 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 213 files / 4430 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 87 tables and 82/686 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec361/runtime/original-readiness.log, SHA-256 6d5ce7b3ce7a340ae30d4b43279d3b9ac0b28366e02ffad0bea961877950e0bf); local ledger 288 / 20261213100000 / 35708ffbda1a3426141dc1c0b542333e MATCH, migration blob a49d95ddfc43b5fb8b725fd8c72bdb1a26e602fe MATCH, generated API contract blob d7a68025cece43f633b9442cfa41f09c501dbde0 equals the tracked file and the Draft output (step14-local.log); local parity 288 recorded (original-local-parity-288.log, local-target-facts-288.json); Primary read-only preflight 287 / 20261211100000 / 94dee697c31fbd5b531b56e6c71a8d09, passengers.branch_id, its FK and index and both new app functions absent, the seven scoped tables at 0 rows, no scoped exclusive locks, no other client sessions, certified parity combined 727a0950896544e88d28194b84099890 (3631) equal to the SPEC-360 post-deploy (primary-preflight-step14.log); consistency guard reported only RECOVER-1 (original-implement-guard.log).
- Draft Step 15 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-361-DELEGATED.md, SHA-256 7D9071DD4614190CC00D971962F13A5C5549CD25D28BC425BF0233452D9C2813; not repeated), 20261213100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 c53162bc175c49b0d917bed6c37ac686, 10139 bytes, target re-read unchanged on both routes, gate2-transcription-md5.log; temporary connector version 20261213162958 renamed by the guarded block original-primary-rename.sql, guards passed); post-deploy ledger 288 / 20261213100000 / 35708ffbda1a3426141dc1c0b542333e, the target facts equal local-target-facts-288.json in every field but the row counts of Primary itself (0, equal to its pre-apply values), and all ten ACL parity surfaces plus combined e3a29a39d395369271a0d428da857c0e (3640) and functions c01118d48514150df136090b6ac91bdc (422) equal the local 288 state on both routes; no Edge Function deployed, user-security and storage-executor unchanged at v1 (original-primary-postdeploy-read.log, PRIMARY POST-DEPLOY READ PASS). Founder Secondary untouched.
- Draft Step 16 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 288-entry ledger read from Primary at 2026-12-13 16:35:01 UTC at the Approve commit (fingerprint 35708ffbda1a3426141dc1c0b542333e), function surface c01118d48514150df136090b6ac91bdc (422) and structural surface e3a29a39d395369271a0d428da857c0e (3640) with all ten section hashes, blob d22d2716ac056a7fe500967e7eb44f6bbc4ec849 (11 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 213 / 4430; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step16.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-13 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-361 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the SPEC-356 order "G24: finished before your review" (owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22) with G23 closed by SPEC-360 (CRM 51277aa), and that each branch is independent (owner-2026-12-08-branch-independence-and-key-question.txt, SHA-256 FDFD8FB4B75528E8E226F90228DE215BB1398873B5E69031D14CF56AC946D1D5), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-361.md (SHA-256 3DB1D892215D038668015304183396AB9CD2A8506FA4922A94F9CB8E3228D368). Exact Draft SHA-256 52C6AA737A9E73AEDDF817AE5DCA4F634F25690C9CEBDC74CF802C6BC71C8E98, Git blob 83fc38f986fcfe53720a24ec37bc251c02165dfd, CRM baseline 51277aa (SPEC-360 Complete). Migration 20261213100000 closes BRANCH-4: approval requests read through their booking item, requester, whole-tenant read or the reviewer key of their type, and inserted only on a visible booking item; passengers gain an owning branch_id (tenant-qualified FK, DEFINER derive, INVOKER move guard 42501); journal entries, lines and financial accounts read with VIEW_FINANCIAL_DOCUMENTS or whole-tenant read; no new RPC, no secret. A fictional local-only training company (apps/web/scripts/seed-training.mjs, npm run seed:training, local hosts only) is added for the owner test. pgTAP 213 red (20 of 30 failed) before and green 30 of 30 after, all seven mutations caught (runtime/red-green, pgtap213-red.log SHA-256 C3E08CA230EAB8D3C9459DA95C69E361280EB52B153B2873B7093454593D6037, pgtap213-green.log SHA-256 DA9826C0C10DC62CC4C5165F824DE297CE66CC0FABFC8EC15EE4883CAABBA508); fresh-reset suite 213 files 4430 assertions twice; verify_database PASS; verify_api_end_to_end 86 of 86; final-tree consistency RECOVER-1 only; native isolated Approve ecefb48, implement refused only by RECOVER-1, criterion checks 24 of 24 on the rehearsal tree (sandbox-criteria.log SHA-256 CFF10386AEF0B105BF47C1EE024856B50D6A91CF8FB55FFC4B9D7F54291928A6). Gate 1 only; Gate 2 is decided in its own record under the standing Gate 2 words (SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE) only after the Step 14 readiness passes. Immediately before allocation the hash, the Draft blob 83fc38f986fcfe53720a24ec37bc251c02165dfd, all 10 source anchors, the baseline HEAD 51277aa78d911bf616d9b091302464ae2da3c54a against refreshed origin/main 51277aa78d911bf616d9b091302464ae2da3c54a and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 8947bec. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 52C6AA737A9E73AEDDF817AE5DCA4F634F25690C9CEBDC74CF802C6BC71C8E98, allocated blob 83fc38f986fcfe53720a24ec37bc251c02165dfd, the 13 literal outputs (the branch scope migration for approvals, passengers and the ledger, the new pgTAP test 213 and the updated pgTAP tests 102 and 193, the local-only training seed and its seed:training script line, the regenerated database types and the regenerated generated API contract, the three master registers, canon 28 and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 11 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the readiness self-test, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt da8e7d0b9d01d4861e62fd8db537492ef76cb3b5418ccbff1b990eea144d9ab8, finishHead 3b5f279353a34f01e5ec6f20a7aac5f92639b178, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt da8e7d0b9d01d4861e62fd8db537492ef76cb3b5418ccbff1b990eea144d9ab8 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 51277aa78d911bf616d9b091302464ae2da3c54a (SPEC-360 Complete and released; CRM main at 51277aa).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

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

The decisions are Workbench `data/records/batch6/fe4/spec361/DECISION-SPEC-361.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec361/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `6467541b893cec9d874261ba2096a4e6a3b1423e` |
| `supabase/tests/193_structural_control_presence_test.sql` | `472b404c67b1656b5c0013bbbb86f1b7a2e33b4a` |
| `apps/web/package.json` | `79b2ce3e2a6bd2f2a5f8b034c8a60a080dfd28d1` |
| `apps/web/src/lib/database.types.ts` | `d324be4c459687978ad7fe40a629a1eb99184ac9` |
| `reports/master/MASTER_API_CONTRACT.md` | `0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `6d5e8e4e38a7b2b8889701c5616b295ac7ebc0eb` |
| `reports/master/MASTER_GAP_REGISTER.md` | `bd1923ef3d10560f108bbf48c5de5a21eb53a0da` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `6d62cd72e25ddafaa3d440e11d3abda8ad79e4dd` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `1c5dce541ef22ed8ad9822a5ed0a227e23dda889` |
| `_ORVION_CANONICAL/manifest.md` | `213d7ecfdb021dfa3818c13bc44279cce4d4f9a0` |
