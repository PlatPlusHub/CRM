# Change Request — SPEC-360

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Give a company asset a kind (digital or physical), renewal dates, a branch and a private cost, held at the database door, in one forward migration, delegated under the owner's frontend delegation and the SPEC-356 order of 2026-12-08 (G23).

## Business Reason

A company asset today is visible to every member of its tenant, with its purchase amount, and carries no kind, no renewal dates and no branch (CA-3). The owner's rule is that each branch is completely independent and only the company manager sees both, and no grant may expose a cost column. Subscriptions, domains and licences need renewal dates, and the G23 assets screen builds on this table.

## Risks

The migration changes a live table: it adds `asset_kind`, `starts_on`, `ends_on` and `branch_id` to `public.company_assets`, two trigger functions (`app.derive_asset_owning_branch`, DEFINER, and `app.guard_asset_branch_change`, INVOKER) with their triggers, a branch-aware `tenant_isolation` policy, column-level SELECT without `purchase_amount`, the gated reader `app.company_asset_cost(uuid)` and the INVOKER view `public.company_asset_register`. It moves pinned facts:
- a direct read of `purchase_amount` by `authenticated` is now refused (test 103 reads it through the reader instead);
- test 103 pins the functions naming the table that `authenticated` may execute to exactly `app.company_asset_cost`;
- the public table count stays 87, and the catalog stays 82 types and 686 values;
- INSERT and UPDATE stay table-level under the unchanged write key `CREATE_JOURNAL_ENTRY`, so a writer can still set the amount.

Deferred, owner Claude, with its trigger and containment in Workbench `data/records/batch6/fe4/spec360/DECISION-SPEC-360.md`: the assets screen (trigger: the sandbox UI release; containment: the register view is its only read path).

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-358 (Complete and released at 167b89e6bb7de33cedbd53b8eb3914b58529b765), SPEC-357 and migration `20261209100000` (the customers branch pattern), `app.authorize` and `app.item_financials` (the masked definer reader pattern). Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-360-company-assets-carry-kind-dates-branch-and-private-cost.md`
- `supabase/migrations/20261211100000_company_assets_kind_dates_branch_and_cost_privacy.sql`
- `supabase/tests/212_company_asset_kind_branch_and_cost_privacy_test.sql`
- `supabase/tests/103_company_asset_and_numeric_integrity_surface_test.sql`
- `scripts/verify_api_end_to_end.ps1`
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
- `apps/web/package.json`
- `apps/web/package-lock.json`

Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `changes/SPEC-358-the-typed-service-details-are-closed-and-published.md`: the pinned public surface this change extends.
- `reports/master/MASTER_GAP_REGISTER.md`: CA-3.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `company_assets` row.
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
Pass 1 Design: Eleven literal steps, each file bound by its exact Git blob, then four closing steps:
- `supabase/migrations/20261211100000_company_assets_kind_dates_branch_and_cost_privacy.sql`: the G23 migration: asset kind, renewal dates, branch scope and cost privacy (`518e315f8548005d8a8e1627bfa9d9d15e0b9d8d`).
- `supabase/tests/212_company_asset_kind_branch_and_cost_privacy_test.sql`: the test that company assets carry a kind, dates, a branch and a private cost (`80cece20e0834245bb87e3b60fb3c55a9c83e843`).
- `supabase/tests/103_company_asset_and_numeric_integrity_surface_test.sql`: test 103 reads the cost through the gated reader and pins the one allowed function (`ceb8a19bd13e6ce132a9cb80bd0a7a7df4139560`).
- `scripts/verify_api_end_to_end.ps1`: the HTTP check covers company assets (`e63d4cd5643ff236308402cdbd24975e918ba616`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`d324be4c459687978ad7fe40a629a1eb99184ac9`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-360 (`6d5e8e4e38a7b2b8889701c5616b295ac7ebc0eb`).
- `reports/master/MASTER_GAP_REGISTER.md`: CA-3 registered and fixed (`bd1923ef3d10560f108bbf48c5de5a21eb53a0da`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the company_assets row updated and audited (`6d62cd72e25ddafaa3d440e11d3abda8ad79e4dd`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: the permissions of company assets (`1c5dce541ef22ed8ad9822a5ed0a227e23dda889`).
- `_ORVION_CANONICAL/manifest.md`: the pre-deploy Live state and the suite count: repository and local stack at 287, Platinum Primary verified separately at 286 (`99a31009641bb3806fa330293d4d72e229f75024`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec360/DECISION-SPEC-360.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- a new assets table: the existing `company_assets` already holds name, type, purchase date, amount, currency and status with their checks and write key;
- revoking `purchase_amount` with no reader: finance users could no longer see the cost at all;
- a column grant that hides the cost only in `apps/web`: a client check is not a control;
- a tenant-only policy: every branch would see every other branch's assets, against the owner's rule;
- loosening test 103's privilege assertion to "any definer function": it now pins the one allowed reader exactly.

Other design choices:
- `asset_kind` defaults to `physical`, so every existing insert stays valid;
- the branch is derived from the writer's placement, else the tenant's only active branch, as for customers;
- a branch move is refused (42501) unless the writer holds `VIEW_ALL_BRANCHES`, and test 212 pins the guard's own message;
- the reader returns a never-NULL `permitted` flag and applies the same tenant and branch filter as the policy.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-13.

At the baseline, on the local stack at 286 migrations (Workbench `data/records/batch6/fe4/spec360/runtime/red-green-attempt2/`):
- test 212 fails all 26 of its assertions before the migration (`pgtap212-red.log`), and passes after it (`pgtap212-green.log`);
- with the guard trigger dropped, test 16 fails (`pgtap212-mutation-guard-dropped.log`);
- with the policy reduced to tenant-only, tests 7, 15, 19, 21 and 23 fail (`pgtap212-mutation-policy-tenant-only.log`).

On a fresh reset of `proto359` at 167b89e6bb7de33cedbd53b8eb3914b58529b765 with the 11-path payload (Workbench `data/records/batch6/fe4/spec360/runtime/run3/`):
- the reset exits 0 and both full pgTAP runs exit 0 (`db-reset-1.log`, `test-db-1.log`, `test-db-2.log`);
- the HTTP end-to-end check reports 86 passed and 0 failed (`verify-api-e2e-1.log`);
- the DATABASE smoke passes at 87 tables and 82 catalog types with 686 values (`verify-database-1.log`);
- the ledger reads 287, `20261211100000`, `94dee697c31fbd5b531b56e6c71a8d09` (`proto-ledger.log`);
- the regenerated types equal the payload (`proto-types-db-diff-final.log`);
- repository consistency reports only RECOVER-1 and the expected pointer (`consistency-proto359-final.log`);
- the suite is 212 files and 4400 assertions;
- the web checks were not run here; the native Finish runs them.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-13 at 02:15 UTC (`primary-preflight-read.log`):
- the ledger reads 286, `20261210100000`, `1e81daf88bb06caab082c5bdfec2880f`;
- 87 public tables; the four new columns, the three new functions and the view absent;
- 82 catalog types and 686 values;
- 0 rows in `company_assets`, `branches` and `tenants`.

Recheck live at the deployment boundary.

Selected Version: SPEC-360; selected: the next unreserved number after SPEC-358, Complete and released; SPEC-359 is reserved by the tracked text of `changes/SPEC-355-axe-scans-the-settled-page.md`.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `company_assets` columns, policy and triggers | Members writing and reading assets through the REST door | WRITE | Test 212 and the HTTP check prove reads, writes and refusals by tenant, branch, kind, dates and branch move. |
| `purchase_amount` column SELECT, `app.company_asset_cost` and `public.company_asset_register` | Finance readers and every other member | WRITE | Tests 103 and 212 prove the direct read refused, the cost masked without `VIEW_FINANCIAL_DOCUMENTS` and shown with it. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Public table count and catalog | Tests 10, 102, 187 and the DATABASE smoke | UNAFFECTED | 87 tables, 82 types and 686 values; those files keep their baseline blobs. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 212 files and 4400 assertions. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | CA-3 registered and fixed, the `company_assets` disposition row updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 13 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 12 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 14 | Step 15 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 12 | Step 13 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 13 | Step 14 | Step 15 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: the customers branch pattern of migration `20261209100000` (composite branch key, DEFINER derive trigger, INVOKER move guard, branch-aware policy), `app.authorize`, column privileges and the `VIEW_FINANCIAL_DOCUMENTS` gate of the masked reader `app.item_financials`.

Added Property: a company asset is visible only inside its tenant and, below company-wide authority, only inside a visible branch; it cannot move between branches without `VIEW_ALL_BRANCHES`; its cost is readable only through the gated reader; its kind and dates are checked at the door.

Causal Negative: at the baseline test 212 fails all 26 assertions (`runtime/red-green-attempt2/pgtap212-red.log`); with the migration it passes.

Positive Test Design: a member writes and reads assets in their branch; a company-wide member reads both branches; a finance member reads the cost through `app.company_asset_cost` and `public.company_asset_register`.

Negative Test Design:
- another tenant's asset is not visible;
- another branch's asset is not visible below company-wide authority;
- the cost is masked, with `permitted` false, without `VIEW_FINANCIAL_DOCUMENTS`;
- a direct read of `purchase_amount` is refused;
- an unknown kind and `ends_on` before `starts_on` are refused;
- a branch move without `VIEW_ALL_BRANCHES` is refused with the guard's own message;
- `anon` is refused.

Non-Empty Population Obligation: Before testing the refusals, the tests establish:
- two tenants, and two branches in the first;
- at least one asset in each branch and one in the other tenant.

Mutation Obligation: dropping the guard trigger fails test 16; reducing the policy to tenant-only fails tests 7, 15, 19, 21 and 23.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the ledger row, the four columns, the policy, the column grants, the triggers, the reader and the view;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps


1. Check whether `supabase/migrations/20261211100000_company_assets_kind_dates_branch_and_cost_privacy.sql` contains `-- SPEC-360 G23: company assets -- a kind, renewal dates, branch scope and cost privacy.`; if so record Already Applied when its Git blob is 518e315f8548005d8a8e1627bfa9d9d15e0b9d8d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the G23 migration: asset kind, renewal dates, branch scope and cost privacy), and change nothing else:

   ```text
   -- SPEC-360 G23: company assets -- a kind, renewal dates, branch scope and cost privacy.
   --
   -- FOUND (live schema, 202607042500 and later):
   --   * public.company_assets already holds name, asset_type, purchase_date, purchase_amount, currency_code
   --     and status, with the NaN, non-negative and amount-currency pairing checks and the write-capability
   --     trigger that charges CREATE_JOURNAL_ENTRY.
   --   * Its policy is tenant-only, so every branch of a tenant saw every asset, and authenticated held
   --     table-level SELECT, so any member of the tenant could read what an asset cost.
   --
   -- THE SHAPE:
   --   * asset_kind (digital | physical, default physical) and starts_on / ends_on, ends_on >= starts_on.
   --   * branch_id with the customers pattern of 20261209100000: a definer trigger derives it from the
   --     writer's placement (else the tenant's only active branch), an invoker trigger refuses a move unless
   --     the writer is company-wide, and the policy reads tenant AND (company-wide OR a visible branch).
   --   * purchase_amount leaves the readable columns. The cost is read through app.company_asset_cost, the
   --     masked definer reader of app.item_financials's rule (VIEW_FINANCIAL_DOCUMENTS), and the invoker
   --     view public.company_asset_register joins it for the UI. INSERT and UPDATE stay table-level, so the
   --     writer (CREATE_JOURNAL_ENTRY, unchanged) still records the amount.
   --
   -- Decided with reasons in DECISION-SPEC-360.md.

   -- =============================================================================================
   -- A. KIND AND RENEWAL DATES
   -- =============================================================================================
   alter table public.company_assets
       add column asset_kind text not null default 'physical',
       add column starts_on date,
       add column ends_on date;

   alter table public.company_assets
       add constraint company_assets_asset_kind_check check (asset_kind in ('digital', 'physical')),
       add constraint company_assets_term_order_check check (ends_on is null or starts_on is null or ends_on >= starts_on);

   -- =============================================================================================
   -- B. OWNING BRANCH
   -- =============================================================================================
   alter table public.company_assets add column branch_id uuid;

   alter table public.company_assets add constraint company_assets_branch_id_fkey
       foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict;

   -- The backfill is a data fix, not a business write: the subscription gate, updated_at and the
   -- write-capability triggers stay out of it. A tenant with one active branch has nowhere else for its
   -- assets to belong; a multi-branch tenant's existing asset stays NULL, seen only company-wide (fail closed).
   alter table public.company_assets disable trigger user;
   update public.company_assets a
      set branch_id = (select b.id from public.branches b where b.tenant_id = a.tenant_id and b.is_active)
    where a.branch_id is null
      and (select count(*) from public.branches b where b.tenant_id = a.tenant_id and b.is_active) = 1;
   alter table public.company_assets enable trigger user;

   create index company_assets_tenant_branch_idx on public.company_assets (tenant_id, branch_id);

   -- The body never names the table: test 103 pins every function that does.
   create or replace function app.derive_asset_owning_branch()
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

   create trigger company_assets_derive_owning_branch
       before insert on public.company_assets
       for each row execute function app.derive_asset_owning_branch();

   create or replace function app.guard_asset_branch_change()
   returns trigger
   language plpgsql
   set search_path to ''
   as $function$
   begin
       if new.branch_id is distinct from old.branch_id
          and (select auth.uid()) is not null
          and not app.has_tenant_wide_read() then
           raise exception 'only a company-wide manager may move an asset between branches'
               using errcode = '42501';
       end if;
       return new;
   end;
   $function$;

   create trigger company_assets_guard_branch_change
       before update on public.company_assets
       for each row execute function app.guard_asset_branch_change();

   revoke execute on function app.derive_asset_owning_branch() from public, anon, authenticated;
   revoke execute on function app.guard_asset_branch_change() from public, anon, authenticated;

   -- =============================================================================================
   -- C. BRANCH-AWARE TENANT ISOLATION
   -- =============================================================================================
   drop policy tenant_isolation on public.company_assets;

   create policy tenant_isolation on public.company_assets
       as permissive for all to authenticated
       using (
           tenant_id = (select app.current_tenant_id())
           and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids()))
       )
       with check (
           tenant_id = (select app.current_tenant_id())
           and ((select app.has_tenant_wide_read()) or branch_id in (select app.visible_branch_ids()))
       );

   -- =============================================================================================
   -- D. COST PRIVACY
   -- =============================================================================================
   revoke select on public.company_assets from authenticated;

   grant select (id, tenant_id, branch_id, name, asset_type, asset_kind, purchase_date, currency_code,
                 status, starts_on, ends_on, created_at, updated_at)
       on public.company_assets to authenticated;

   -- The definer reader applies the policy's own tenant and branch filter, because a definer bypasses RLS.
   -- permitted is never NULL: a consumer must tell "you may not see this" from "unknown".
   create or replace function app.company_asset_cost(p_asset_id uuid)
   returns table (purchase_amount numeric, permitted boolean)
   language sql
   stable
   security definer
   set search_path = ''
   as $function$
       select case when g.ok then a.purchase_amount end,
              g.ok
       from public.company_assets a
       cross join lateral (
           select coalesce(app.has_permission('VIEW_FINANCIAL_DOCUMENTS'), false) as ok
           -- offset 0 asks the permission once per row, not once per column (SPEC-352).
           offset 0
       ) g
       where a.id = p_asset_id
         and a.tenant_id = app.current_tenant_id()
         and (app.has_tenant_wide_read() or a.branch_id in (select app.visible_branch_ids()))
   $function$;

   revoke all on function app.company_asset_cost(uuid) from public, anon;
   grant execute on function app.company_asset_cost(uuid) to authenticated;

   create view public.company_asset_register
   with (security_invoker = true)
   as
   select a.id,
          a.tenant_id,
          a.branch_id,
          a.name,
          a.asset_type,
          a.asset_kind,
          a.purchase_date,
          a.currency_code,
          a.status,
          a.starts_on,
          a.ends_on,
          a.created_at,
          a.updated_at,
          c.purchase_amount,
          coalesce(c.permitted, false) as cost_permitted
   from public.company_assets a
   left join lateral app.company_asset_cost(a.id) c on true;

   revoke all on public.company_asset_register from public, anon, authenticated;
   grant select on public.company_asset_register to authenticated;
   ```

   The resulting file's Git blob is 518e315f8548005d8a8e1627bfa9d9d15e0b9d8d.

2. Check whether `supabase/tests/212_company_asset_kind_branch_and_cost_privacy_test.sql` contains `-- pgTAP: SPEC-360 G23 -- company assets carry a kind and renewal dates`; if so record Already Applied when its Git blob is 80cece20e0834245bb87e3b60fb3c55a9c83e843, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the test that company assets carry a kind, dates, a branch and a private cost), and change nothing else:

   ```text
   -- pgTAP: SPEC-360 G23 -- company assets carry a kind and renewal dates, belong to a branch, and show
   -- their cost only to a finance key.
   --
   -- ATTACK-CLASSES: AUTH TENANT DOOR INPUT BUSINESS PRIVILEGE CONCURRENCY=N/A OBSERVABILITY=N/A STATE=N/A REPLAY=N/A
   --
   -- CONCURRENCY=N/A: every rule added here is a row-level CHECK, a row-level trigger or a policy predicate;
   --   none reads another row, so two transactions cannot combine into a state either alone could not write.
   -- OBSERVABILITY=N/A: no audit or event row is added by this change; test 103 keeps the table's own.
   -- STATE=N/A and REPLAY=N/A: unchanged from test 103 (status is free text; identical assets are legitimate).

   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(26);

   -- =============================================================================================
   -- FIXTURE. Tenant A has two branches, Cairo and Alex; tenant B is the rival. Every denial below has
   -- a real row behind it, so no isolation assertion is vacuous.
   -- =============================================================================================
   insert into auth.users (id, email) values
     ('d2120000-0000-0000-0000-0000000000a1','owner@a212.test'),
     ('d2120000-0000-0000-0000-0000000000a2','fincairo@a212.test'),
     ('d2120000-0000-0000-0000-0000000000a3','finalex@a212.test'),
     ('d2120000-0000-0000-0000-0000000000a4','trainee@a212.test');
   insert into public.tenants (id, name, slug, status) values
     ('d2120000-0000-0000-0000-000000000001','Asset Agency','asset-agency-212','active'),
     ('d2120000-0000-0000-0000-000000000002','Rival Agency','rival-agency-212','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t, sp.id, 'active'
   from public.subscription_plans sp,
        unnest(array['d2120000-0000-0000-0000-000000000001'::uuid,
                     'd2120000-0000-0000-0000-000000000002'::uuid]) t
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-000000000001','Cairo','a212-cairo'),
     ('d2120000-0000-0000-0000-00000000000b','d2120000-0000-0000-0000-000000000001','Alex','a212-alex'),
     ('d2120000-0000-0000-0000-00000000000c','d2120000-0000-0000-0000-000000000002','Giza','a212-giza');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('d2120000-0000-0000-0000-0000000000c1','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000a','finance','Finance Cairo'),
     ('d2120000-0000-0000-0000-0000000000c2','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000b','finance','Finance Alex');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('d2120000-0000-0000-0000-000000000011','d2120000-0000-0000-0000-000000000001','Own','owner@a212.test',true,'d2120000-0000-0000-0000-0000000000a1'),
     ('d2120000-0000-0000-0000-000000000012','d2120000-0000-0000-0000-000000000001','FinC','fincairo@a212.test',true,'d2120000-0000-0000-0000-0000000000a2'),
     ('d2120000-0000-0000-0000-000000000013','d2120000-0000-0000-0000-000000000001','FinA','finalex@a212.test',true,'d2120000-0000-0000-0000-0000000000a3'),
     ('d2120000-0000-0000-0000-000000000014','d2120000-0000-0000-0000-000000000001','Trn','trainee@a212.test',true,'d2120000-0000-0000-0000-0000000000a4');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000011','d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-0000000000c1',true),
     ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000012','d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-0000000000c1',true),
     ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000013','d2120000-0000-0000-0000-00000000000b','d2120000-0000-0000-0000-0000000000c2',true),
     ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-000000000014','d2120000-0000-0000-0000-00000000000a','d2120000-0000-0000-0000-0000000000c1',true);
   insert into public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type)
   select v.i, 'd2120000-0000-0000-0000-000000000001', v.u, r.id, 'tenant'
   from (values ('d2120000-0000-0000-0000-0000000000e1'::uuid,'d2120000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('d2120000-0000-0000-0000-0000000000e2'::uuid,'d2120000-0000-0000-0000-000000000012'::uuid,'finance_manager'),
                ('d2120000-0000-0000-0000-0000000000e3'::uuid,'d2120000-0000-0000-0000-000000000013'::uuid,'finance_manager'),
                ('d2120000-0000-0000-0000-0000000000e4'::uuid,'d2120000-0000-0000-0000-000000000014'::uuid,'trainee')) v(i,u,rc)
   join public.roles r on r.code = v.rc;

   -- Written by the platform path. The Alex asset names its branch; the rival's is DERIVED from its
   -- tenant's only active branch, which assertion 1 proves.
   insert into public.company_assets (id, tenant_id, branch_id, name, asset_type, asset_kind, status, purchase_amount, currency_code)
   values ('d2120000-0000-0000-0000-0000000000f1','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000a',
           'Laptop','hardware','physical','active', 30000, 'EGP'),
          ('d2120000-0000-0000-0000-0000000000f2','d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000b',
           'Booking engine licence','software','digital','active', 1200, 'EGP');
   insert into public.company_assets (id, tenant_id, name, asset_type, status, purchase_amount, currency_code)
   values ('d2120000-0000-0000-0000-0000000000f3','d2120000-0000-0000-0000-000000000002',
           'Rival van','vehicle','active', 500000, 'EGP');

   select is((select branch_id from public.company_assets where id = 'd2120000-0000-0000-0000-0000000000f3'),
     'd2120000-0000-0000-0000-00000000000c'::uuid,
     'DERIVE: an asset written with no branch belongs to its tenant''s only active branch');

   -- =============================================================================================
   -- STRUCTURE. The cost column is out of the readable set; the helpers are not callable doors.
   -- =============================================================================================
   select ok(not has_column_privilege('authenticated','public.company_assets','purchase_amount','SELECT'),
     'PRIVILEGE: authenticated cannot SELECT purchase_amount');
   select ok(has_column_privilege('authenticated','public.company_assets','name','SELECT'),
     'CONTROL: ...while the other columns stay readable, so the refusal is about the cost alone');
   select ok(not has_function_privilege('authenticated','app.derive_asset_owning_branch()','EXECUTE')
             and not has_function_privilege('authenticated','app.guard_asset_branch_change()','EXECUTE'),
     'PRIVILEGE: the branch triggers are not callable by authenticated');
   select ok((select c.reloptions @> array['security_invoker=true'] from pg_class c
               where c.oid = 'public.company_asset_register'::regclass),
     'DOOR: the register view runs as its caller, so RLS applies through it');

   -- =============================================================================================
   -- FINANCE MANAGER, CAIRO.
   -- =============================================================================================
   select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a2","aal":"aal2"}', true);
   set local role authenticated;

   select ok(app.has_permission('VIEW_FINANCIAL_DOCUMENTS') and not app.has_tenant_wide_read(),
     'CONTROL: the Cairo finance manager holds the finance key and is NOT company-wide');
   select is((select count(*)::int from public.company_assets), 1,
     'TENANT/BRANCH: the Cairo finance manager sees only the Cairo asset, not Alex''s or the rival''s');
   select is((select purchase_amount from public.company_asset_register where id = 'd2120000-0000-0000-0000-0000000000f1'),
     30000::numeric,
     'COST: the finance key reads the cost through the register');
   select ok((select cost_permitted from public.company_asset_register where id = 'd2120000-0000-0000-0000-0000000000f1'),
     '...and the register says the cost is permitted');
   select is((select count(*)::int from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f2')), 0,
     'BRANCH: the cost reader returns nothing for the other branch''s asset, though the caller holds the key');
   select is((select count(*)::int from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f3')), 0,
     'TENANT: ...nor for the rival tenant''s asset');
   select throws_ok($$select purchase_amount from public.company_assets$$, '42501', null,
     'PRIVILEGE: a direct read of the cost column is refused even for a finance key');

   select lives_ok(
     $$insert into public.company_assets (id, tenant_id, name, asset_type, status)
       values ('d2120000-0000-0000-0000-0000000000f4','d2120000-0000-0000-0000-000000000001','Printer','hardware','active')$$,
     'CONTROL: the finance manager can record an asset without naming a branch or a kind');
   select is((select branch_id::text || ':' || asset_kind from public.company_assets where id = 'd2120000-0000-0000-0000-0000000000f4'),
     'd2120000-0000-0000-0000-00000000000a:physical',
     'DERIVE: it belongs to the writer''s own branch and its kind defaults to physical');
   select throws_ok(
     $$insert into public.company_assets (tenant_id, branch_id, name, asset_type, status)
       values ('d2120000-0000-0000-0000-000000000001','d2120000-0000-0000-0000-00000000000b','Planted','hardware','active')$$,
     '42501', null,
     'BRANCH: a branch writer cannot place an asset in another branch');
   select throws_ok(
     $$update public.company_assets set branch_id = 'd2120000-0000-0000-0000-00000000000b'
        where id = 'd2120000-0000-0000-0000-0000000000f4'$$,
     '42501', 'only a company-wide manager may move an asset between branches',
     'BUSINESS: a branch writer cannot move an asset to another branch: the guard, not only the policy, refuses');
   select throws_ok(
     $$insert into public.company_assets (tenant_id, name, asset_type, asset_kind, status)
       values ('d2120000-0000-0000-0000-000000000001','Cloud','software','cloud','active')$$,
     '23514', null,
     'INPUT: a kind other than digital or physical is refused');
   select throws_ok(
     $$insert into public.company_assets (tenant_id, name, asset_type, asset_kind, status, starts_on, ends_on)
       values ('d2120000-0000-0000-0000-000000000001','Backwards','software','digital','active','2026-06-01','2026-01-01')$$,
     '23514', null,
     'INPUT: a term that ends before it starts is refused');

   -- =============================================================================================
   -- FINANCE MANAGER, ALEX: the mirror image.
   -- =============================================================================================
   reset role;
   select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a3","aal":"aal2"}', true);
   set local role authenticated;

   select is((select string_agg(name, ',') from public.company_asset_register), 'Booking engine licence',
     'BRANCH: the Alex finance manager sees only the Alex asset');

   -- =============================================================================================
   -- TRAINEE, CAIRO: same branch, no finance key.
   -- =============================================================================================
   reset role;
   select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a4","aal":"aal2"}', true);
   set local role authenticated;

   select ok(not app.has_permission('VIEW_FINANCIAL_DOCUMENTS'),
     'CONTROL: the trainee does not hold the finance key');
   select is((select count(*)::int || ':' || count(purchase_amount)::int || ':' || bool_or(cost_permitted)::text
                from public.company_asset_register),
     '2:0:false',
     'COST: the trainee sees both Cairo assets in the register, with every cost masked and not permitted');
   select is((select permitted::text from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f1')), 'false',
     'COST: the reader says "not permitted", never NULL, so a refusal is distinguishable from unknown');

   -- =============================================================================================
   -- OWNER: company-wide.
   -- =============================================================================================
   reset role;
   select set_config('request.jwt.claims','{"sub":"d2120000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
   set local role authenticated;

   select is((select count(*)::int from public.company_asset_register), 3,
     'TENANT: the company-wide owner sees both branches'' assets, and still not the rival''s');
   select lives_ok(
     $$update public.company_assets set branch_id = 'd2120000-0000-0000-0000-00000000000b'
        where id = 'd2120000-0000-0000-0000-0000000000f4'$$,
     'BUSINESS: the company-wide owner may move an asset between branches');

   -- =============================================================================================
   -- ANON: nothing.
   -- =============================================================================================
   reset role;
   select set_config('request.jwt.claims', '', true);
   set local role anon;

   select throws_ok($$select count(*) from public.company_asset_register$$, '42501', null,
     'AUTH: anon cannot read the register');
   select throws_ok($$select * from app.company_asset_cost('d2120000-0000-0000-0000-0000000000f1')$$, '42501', null,
     'AUTH: anon cannot call the cost reader');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 80cece20e0834245bb87e3b60fb3c55a9c83e843.

3. Check whether `supabase/tests/103_company_asset_and_numeric_integrity_surface_test.sql` contains `-- SPEC-360: purchase_amount is no longer a readable column`; if so record Already Applied when its Git blob is ceb8a19bd13e6ce132a9cb80bd0a7a7df4139560, and otherwise stop and report. Otherwise make exactly these 4 edits (test 103 reads the cost through the gated reader and pins the one allowed function), each matched once, and change nothing else:

   a) replace the line
   ```text
   select is((select purchase_amount from public.company_assets where id='c3000000-0000-0000-0000-0000000000d1'),
   ```
   with
   ```text
   -- SPEC-360: purchase_amount is no longer a readable column; the cost is read through its masked reader.
   select is((select purchase_amount from app.company_asset_cost('c3000000-0000-0000-0000-0000000000d1')),
   ```

   b) immediately after the lines
   ```text
     'PRIVILEGE: a JWT with no sub REACHES guard_write_capability''s system branch (auth.uid() is null) -- and RLS refuses it anyway. The bypass exists and a second control closes it');

   reset role;
   select set_config('request.jwt.claims', '', true);

   ```
   insert
   ```text
   -- SPEC-360: exactly one door beside the table door, and it is named: the masked cost reader,
   -- a definer with an empty search_path. Any other function naming this table fails the pin.
   ```

   c) replace the lines
   ```text
   -- a definer with an empty search_path. Any other function naming this table fails the pin.
   select is(
     (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   ```
   with
   ```text
   -- a definer with an empty search_path. Any other function naming this table fails the pin.
   select is(
     (select coalesce(array_agg(n.nspname || '.' || p.proname || ':' || p.prosecdef::text || ':'
                                || coalesce(array_to_string(p.proconfig, ','), '') order by p.proname), '{}')
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   ```

   d) replace the lines
   ```text
     0,
     'PRIVILEGE: no function that names this table is EXECUTABLE by authenticated -- there is no definer door beside the table door');
   ```
   with
   ```text
     array['app.company_asset_cost:true:search_path=""'],
     'PRIVILEGE: the only function that names this table and is EXECUTABLE by authenticated is the masked cost reader (definer, empty search_path) -- no other door beside the table door');
   ```

   The resulting file's Git blob is ceb8a19bd13e6ce132a9cb80bd0a7a7df4139560.

4. Check whether `scripts/verify_api_end_to_end.ps1` contains `19e. COMPANY ASSETS (SPEC-360)`; if so record Already Applied when its Git blob is e63d4cd5643ff236308402cdbd24975e918ba616, and otherwise stop and report. Otherwise make exactly this one edit (the HTTP check covers company assets), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Check "...removal is a stamped flag: inactive, with when and by whom" (($r.StatusCode -lt 300) -and $stamp -eq 'false:true:true') "$($r.StatusCode) $stamp"

   ```
   insert
   ```text
   # =============================================================================================
   # 19e. COMPANY ASSETS (SPEC-360). The owner records a digital asset with its cost and renewal dates;
   #      the asset lands in the owner's branch. The cost is read only through company_asset_register by a
   #      finance key: the employee of the same branch sees the asset with its cost masked and cannot ask
   #      the table for the cost column; the rival agency sees nothing; an end before the start is refused.
   # =============================================================================================
   Write-Host "`n-- company assets --"
   $caStart = (Get-Date).ToUniversalTime().Date.ToString('yyyy-MM-dd')
   $caEnd = (Get-Date).ToUniversalTime().Date.AddDays(365).ToString('yyyy-MM-dd')
   $r = Send-Rest $jwtOwner 'POST' 'company_assets?select=id,branch_id,asset_kind' @{ tenant_id = $TA; name = 'Booking engine licence'; asset_type = 'software'; asset_kind = 'digital'; status = 'active'; purchase_amount = 12000; currency_code = 'EGP'; starts_on = $caStart; ends_on = $caEnd }
   $caRow = if ($r.StatusCode -eq 201) { @($r.Content | ConvertFrom-Json)[0] } else { $null }
   Check "the owner records a digital asset over REST and it lands in the owner's branch" (($r.StatusCode -eq 201) -and $caRow.branch_id -eq '0a710000-0000-0000-0000-00000000aa01' -and $caRow.asset_kind -eq 'digital') "$($r.StatusCode) $($r.Content)"
   $caId = if ($caRow) { $caRow.id } else { '00000000-0000-0000-0000-000000000000' }
   $r = Get-Rest $jwtOwner "company_asset_register?select=purchase_amount,cost_permitted&id=eq.$caId"
   $own = @(Val $r)
   Check "...the owner reads its cost through the register" (($own.Count -eq 1) -and [decimal]$own[0].purchase_amount -eq 12000 -and $own[0].cost_permitted -eq $true) "$($r.StatusCode) $($r.Content)"
   $r = Get-Rest $jwtEmp "company_asset_register?select=name,purchase_amount,cost_permitted&id=eq.$caId"
   $emp = @(Val $r)
   Check "...the employee of the same branch sees the asset with its cost masked" (($emp.Count -eq 1) -and $null -eq $emp[0].purchase_amount -and $emp[0].cost_permitted -eq $false) "$($r.StatusCode) $($r.Content)"
   $r = Get-Rest $jwtEmp "company_assets?select=purchase_amount&id=eq.$caId"
   Check "...and cannot ask the table for the cost column" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Get-Rest $jwtOther "company_asset_register?select=id&id=eq.$caId"
   Check "...the rival agency sees none of it" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"
   $r = Send-Rest $jwtOwner 'POST' 'company_assets?select=id' @{ tenant_id = $TA; name = 'Backwards term'; asset_type = 'software'; asset_kind = 'digital'; status = 'active'; starts_on = $caEnd; ends_on = $caStart }
   Check "...a renewal that ends before it starts is refused" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"

   ```

   The resulting file's Git blob is e63d4cd5643ff236308402cdbd24975e918ba616.

5. Check whether `apps/web/src/lib/database.types.ts` contains `company_asset_register`; if so record Already Applied when its Git blob is d324be4c459687978ad7fe40a629a1eb99184ac9, and otherwise stop and report. Otherwise make exactly these 5 edits (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "asset_type": string,"created_at": string,"currency_code": string | null,"id": string,"name": string,"purchase_amount": number | null,"purchase_date": string | null,"status": string,"tenant_id": string,"updated_at": string
   ```
   with
   ```text
                       "asset_kind": string,"asset_type": string,"branch_id": string | null,"created_at": string,"currency_code": string | null,"ends_on": string | null,"id": string,"name": string,"purchase_amount": number | null,"purchase_date": string | null,"starts_on": string | null,"status": string,"tenant_id": string,"updated_at": string
   ```

   b) replace the line
   ```text
                       "asset_type": string,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"name": string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"status": string,"tenant_id": string,"updated_at"?: string
   ```
   with
   ```text
                       "asset_kind"?: string,"asset_type": string,"branch_id"?: string | null,"created_at"?: string,"currency_code"?: string | null,"ends_on"?: string | null,"id"?: string,"name": string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"starts_on"?: string | null,"status": string,"tenant_id": string,"updated_at"?: string
   ```

   c) replace the line
   ```text
                       "asset_type"?: string,"created_at"?: string,"currency_code"?: string | null,"id"?: string,"name"?: string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"status"?: string,"tenant_id"?: string,"updated_at"?: string
   ```
   with
   ```text
                       "asset_kind"?: string,"asset_type"?: string,"branch_id"?: string | null,"created_at"?: string,"currency_code"?: string | null,"ends_on"?: string | null,"id"?: string,"name"?: string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"starts_on"?: string | null,"status"?: string,"tenant_id"?: string,"updated_at"?: string
   ```

   d) immediately after the lines
   ```text
                       "asset_kind"?: string,"asset_type"?: string,"branch_id"?: string | null,"created_at"?: string,"currency_code"?: string | null,"ends_on"?: string | null,"id"?: string,"name"?: string,"purchase_amount"?: number | null,"purchase_date"?: string | null,"starts_on"?: string | null,"status"?: string,"tenant_id"?: string,"updated_at"?: string
                     }
                     Relationships: [
                       {
   ```
   insert
   ```text
         foreignKeyName: "company_assets_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
   ```

   e) immediately after the lines
   ```text
                       "booking_count": number | null,"booking_status_code": string,"branch_id": string,"owner_user_id": string | null,"tenant_id": string
                     }
                     ComputedFields: never
                     Relationships: [
                       
   ```
   insert
   ```text
                     ]
                   },"company_asset_register": {
                     Row: {
                       "asset_kind": string,"asset_type": string,"branch_id": string | null,"cost_permitted": boolean | null,"created_at": string,"currency_code": string | null,"ends_on": string | null,"id": string,"name": string,"purchase_amount": number | null,"purchase_date": string | null,"starts_on": string | null,"status": string,"tenant_id": string,"updated_at": string
                     }
                     ComputedFields: never
                     Relationships: [
                       {
         foreignKeyName: "company_assets_branch_id_fkey"
         columns: ["tenant_id","branch_id"]
   isOneToOne: false
         referencedRelation: "branches"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "company_assets_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "company_assets_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
   ```

   The resulting file's Git blob is d324be4c459687978ad7fe40a629a1eb99184ac9.

6. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `-IU-`; if so record Already Applied when its Git blob is 0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f, and otherwise stop and report. Otherwise make exactly this one edit (the generated API contract), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `company_assets` | `SIU-` | yes | conditional | tenant_isolation |
   ```
   with
   ```text
   | `company_assets` | `-IU-` | yes | conditional | tenant_isolation |
   ```

   The resulting file's Git blob is 0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f.

7. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-13 (CRM SPEC-360`; if so record Already Applied when its Git blob is 6d5e8e4e38a7b2b8889701c5616b295ac7ebc0eb, and otherwise stop and report. Otherwise make exactly this one edit (the plan records SPEC-360), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-358, under the owner's order of 2026-12-08 (G7), the owner's live answer of 2026-12-12 and the standing Gate 2 of 2026-11-30: closes and publishes the typed service details (SVC-1) that the Cancelled SPEC-357 implemented, deployed and certified, carrying every delivered file forward unchanged; no migration is added.)
   ```
   with
   ```text
   Last updated: 2026-12-13 (CRM SPEC-360, under the owner's order of 2026-12-08 (G23) and the standing Gate 2 of 2026-11-30: company assets gain a kind (digital or physical), renewal dates, branch scope and cost privacy (CA-3). Migration `20261211100000`, guard test 212.)

   Previously: 2026-12-12 (CRM SPEC-358, under the owner's order of 2026-12-08 (G7), the owner's live answer of 2026-12-12 and the standing Gate 2 of 2026-11-30: closes and publishes the typed service details (SVC-1) that the Cancelled SPEC-357 implemented, deployed and certified, carrying every delivered file forward unchanged; no migration is added.)
   ```

   The resulting file's Git blob is 6d5e8e4e38a7b2b8889701c5616b295ac7ebc0eb.

8. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `| CA-3 | **Every member of a tenant could read`; if so record Already Applied when its Git blob is bd1923ef3d10560f108bbf48c5de5a21eb53a0da, and otherwise stop and report. Otherwise make exactly these 2 edits (CA-3 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-357, under the owner's order of 2026-12-08 (G7, operations record service details): SVC-1 registers and fixes a booking item that could not carry the facts of its service; six detail tables and five catalog families in migration `20261210100000`, guarded by test 211.)
   ```
   with
   ```text
   Last updated: 2026-12-13 (CRM SPEC-360, under the owner's order of 2026-12-08 (G23): CA-3 registers and fixes that every member of a tenant could read what a company asset cost and every branch saw every asset; migration `20261211100000`, guard test 212.)

   Previously: 2026-12-12 (CRM SPEC-357, under the owner's order of 2026-12-08 (G7, operations record service details): SVC-1 registers and fixes a booking item that could not carry the facts of its service; six detail tables and five catalog families in migration `20261210100000`, guarded by test 211.)
   ```

   b) immediately after the line
   ```text
   | CA-2 | **An asset could carry an amount with no currency, or a currency naming no amount** | data integrity / money standard | Medium | R | 6 | `202607061300` | ✅ | **✅ FIXED 2026-09-06.** `202607059900` (**SUP-4a**) established this from canon 30's money standard — *"Currency code should be stored separately"* — in its conditional form: the currency is present exactly when the amount is. **Five `public` tables have a nullable `currency_code` beside a numeric amount; three carried the pairing** (`customers`, `suppliers`, `offline_conversions`) and two did not. `company_assets` is one, and `{"purchase_amount":123456}` with no `currency_code` returned **HTTP 201**. A stored amount denominated in nothing is not an amount — the same sentence SUP-4a proved made the supplier ceiling incomparable. Written as a **biconditional**, matching `customers`/`suppliers`: a currency naming no amount is as meaningless as the reverse, and both halves are asserted. No backfill decision is taken (Primary holds zero business rows; no fixture sets an amount without a currency), so the constraint binds forward and assigns nobody's data a currency it did not state. Guard: test 103, plus a **class ceiling** asserting all five of five now carry it | — | session-2026-09-06-batch6-slice3-company-assets | 09-06 | 09-06 |
   ```
   insert
   ```text
   | CA-3 | **Every member of a tenant could read what a company asset cost, and every branch saw every asset** | authorization / branch isolation | High | R | 6 | `20261211100000` | ✅ | **✅ FIXED 2026-12-13 (CRM SPEC-360, `20261211100000`).** `public.company_assets` carried a tenant-only policy and a table-level SELECT grant, so any member of the tenant read `purchase_amount` and every branch read every other branch's assets, against the owner's rule that branches are independent and cannot see one another. Fix: `branch_id` on the `customers` pattern of `20261209100000` (a definer trigger derives it, an invoker trigger refuses a move unless the writer holds `VIEW_ALL_BRANCHES`, and the policy reads tenant AND (company-wide OR a visible branch)); `purchase_amount` leaves the readable columns and is read only through the masked definer reader `app.company_asset_cost` and the invoker view `public.company_asset_register`, which show it only to a holder of `VIEW_FINANCIAL_DOCUMENTS`. Writes stay under `CREATE_JOURNAL_ENTRY`, unchanged. The same change adds `asset_kind` (digital or physical, default physical) and `starts_on`/`ends_on` with `ends_on >= starts_on`. Guard: `212_company_asset_kind_branch_and_cost_privacy_test.sql` (26 assertions; AUTH, TENANT, DOOR, INPUT, BUSINESS and PRIVILEGE declared); test 103 now reads the cost through the reader. |
   ```

   The resulting file's Git blob is bd1923ef3d10560f108bbf48c5de5a21eb53a0da.

9. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `CA-1, CA-2, CA-3, MONEY-1`; if so record Already Applied when its Git blob is 6d62cd72e25ddafaa3d440e11d3abda8ad79e4dd, and otherwise stop and report. Otherwise make exactly these 2 edits (the company_assets row updated and audited), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-357: six new tables, `booking_item_flight_segments`, `booking_item_hotel_stays`, `booking_item_visa_applications`, `booking_item_transfer_legs`, `booking_item_insurance_policies` and `booking_item_pilgrimages`, are born `AUDITED` at `ADVERSARIAL` with SVC-1 fixed, proved by test 211.)
   ```
   with
   ```text
   Last updated: 2026-12-13 (CRM SPEC-360: `company_assets` stays `AUDITED` at `ADVERSARIAL` and gains CA-3, fixed: branch scope and cost privacy, proved by test 212.)

   Previously: 2026-12-12 (CRM SPEC-357: six new tables, `booking_item_flight_segments`, `booking_item_hotel_stays`, `booking_item_visa_applications`, `booking_item_transfer_legs`, `booking_item_insurance_policies` and `booking_item_pilgrimages`, are born `AUDITED` at `ADVERSARIAL` with SVC-1 fixed, proved by test 211.)
   ```

   b) replace the line
   ```text
   | `company_assets` | **AUDITED** | ADVERSARIAL | `session-2026-09-06-batch6-slice3-company-assets` | CA-1, CA-2, MONEY-1 | — |
   ```
   with
   ```text
   | `company_assets` | **AUDITED** | ADVERSARIAL | `session-2026-09-06-batch6-slice3-company-assets` | CA-1, CA-2, CA-3, MONEY-1 | `212_company_asset_kind_branch_and_cost_privacy_test.sql` (26 assertions) proves branch scope, the cost reader and the kind and date rules (SPEC-360) |
   ```

   The resulting file's Git blob is 6d62cd72e25ddafaa3d440e11d3abda8ad79e4dd.

10. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `- Company assets (SPEC-360) are written under`; if so record Already Applied when its Git blob is 1c5dce541ef22ed8ad9822a5ed0a227e23dda889, and otherwise stop and report. Otherwise make exactly this one edit (the permissions of company assets), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - The six service-detail tables of a booking item (flight segments, hotel stays, visa applications, transfer legs, insurance policies, pilgrimages; SPEC-357) are written under `CREATE_BOOKING_ITEM`, only while the item and its booking are open; there is no client delete, and removal is soft and server-stamped.
   ```
   insert
   ```text
   - Company assets (SPEC-360) are written under `CREATE_JOURNAL_ENTRY`, unchanged. Their cost (`purchase_amount`) is read only through `app.company_asset_cost` and the view `company_asset_register` by a holder of `VIEW_FINANCIAL_DOCUMENTS`, and is masked for everyone else; which branches' assets a member sees follows `VIEW_ALL_BRANCHES` and branch assignment.
   ```

   The resulting file's Git blob is 1c5dce541ef22ed8ad9822a5ed0a227e23dda889.

11. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-360 pre-deploy verification.`; if so record Already Applied when its Git blob is 99a31009641bb3806fa330293d4d72e229f75024, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state and the suite count: repository and local stack at 287, Platinum Primary verified separately at 286), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 286 migrations** (latest `20261210100000`), ledger `1e81daf88bb06caab082c5bdfec2880f`. full-function-surface hash `cdca3add507b165cc578303e874902a0` (417 functions), structural-surface hash `1614f96ce9e76c83cc628f7d89b9ffcd` (3,602 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-12. **97 client RPCs**. Suite **211 files / 4374 assertions**.
   ```
   with
   ```text
   Live state: SPEC-360 pre-deploy verification. **Repository and local stack at 287 migrations** (latest `20261211100000`), ledger `94dee697c31fbd5b531b56e6c71a8d09`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 286 migrations** (latest `20261210100000`, ledger `1e81daf88bb06caab082c5bdfec2880f`), with the SPEC-360 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **97 client RPCs**. Suite **212 files / 4400 assertions**.
   ```

   The resulting file's Git blob is 99a31009641bb3806fa330293d4d72e229f75024.

12. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 87 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 287 migrations, latest `20261211100000`, fingerprint `94dee697c31fbd5b531b56e6c71a8d09`, 212 files and 4400 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 286, `20261210100000` and `1e81daf88bb06caab082c5bdfec2880f`; `20261211100000`, the `company_assets` columns `asset_kind`, `starts_on`, `ends_on` and `branch_id`, `app.company_asset_cost`, `app.derive_asset_owning_branch`, `app.guard_asset_branch_change` and `public.company_asset_register` absent; certified Primary parity. Preserve the scoped baseline row counts for `company_assets`, `branches` and `tenants`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify the migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 11. The unchanged consistency guard reports only the missing exact Primary row under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

13. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write. Apply `20261211100000`. Afterward verify the expected ledger row; the branch-aware `tenant_isolation` policy on `company_assets`; column SELECT for `authenticated` without `purchase_amount`, INSERT and UPDATE kept, no DELETE, and nothing for `anon` or `public`; the triggers `company_assets_derive_owning_branch` and `company_assets_guard_branch_change`; `app.derive_asset_owning_branch` and `app.guard_asset_branch_change` with execute revoked from `public`, `anon` and `authenticated`; `app.company_asset_cost` SECURITY DEFINER with an empty search_path and execute for `authenticated` only; `public.company_asset_register` with security_invoker and SELECT for `authenticated` only; 87 public tables, 82 catalog types and 686 values; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

14. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 11. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

15. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 13. Set `Last Completed: **SPEC-360: Company assets carry a kind, dates, a branch and a private cost.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] The G23 migration exists exactly. `check: blob supabase/migrations/20261211100000_company_assets_kind_dates_branch_and_cost_privacy.sql 518e315f8548005d8a8e1627bfa9d9d15e0b9d8d`
- [x] The company asset test exists exactly. `check: blob supabase/tests/212_company_asset_kind_branch_and_cost_privacy_test.sql 80cece20e0834245bb87e3b60fb3c55a9c83e843`
- [x] Test 103 reads the cost through the gated reader. `check: blob supabase/tests/103_company_asset_and_numeric_integrity_surface_test.sql ceb8a19bd13e6ce132a9cb80bd0a7a7df4139560`
- [x] The HTTP check covers company assets. `check: blob scripts/verify_api_end_to_end.ps1 e63d4cd5643ff236308402cdbd24975e918ba616`
- [x] The generated database types match. `check: blob apps/web/src/lib/database.types.ts d324be4c459687978ad7fe40a629a1eb99184ac9`
- [x] The generated API contract matches. `check: blob reports/master/MASTER_API_CONTRACT.md 0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f`
- [x] The plan records SPEC-360. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 6d5e8e4e38a7b2b8889701c5616b295ac7ebc0eb`
- [x] CA-3 is registered and fixed. `check: blob reports/master/MASTER_GAP_REGISTER.md bd1923ef3d10560f108bbf48c5de5a21eb53a0da`
- [x] The company_assets disposition row is updated. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 6d62cd72e25ddafaa3d440e11d3abda8ad79e4dd`
- [x] The permissions matrix records company assets. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 1c5dce541ef22ed8ad9822a5ed0a227e23dda889`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The root package manifest is unchanged. `check: same package.json @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The root lockfile is unchanged. `check: same package-lock.json @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @167b89e6bb7de33cedbd53b8eb3914b58529b765`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **212 files / 4400 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; CA-3 is fixed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-13 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 167b89e6bb7de33cedbd53b8eb3914b58529b765 and every source anchor matched there; Draft allocated as 0310442 and approved as f438d2b with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261211100000_company_assets_kind_dates_branch_and_cost_privacy.sql` edited exactly as the step states; blob 518e315f8548005d8a8e1627bfa9d9d15e0b9d8d (172 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/212_company_asset_kind_branch_and_cost_privacy_test.sql` edited exactly as the step states; blob 80cece20e0834245bb87e3b60fb3c55a9c83e843 (192 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/103_company_asset_and_numeric_integrity_surface_test.sql` edited exactly as the step states; blob ceb8a19bd13e6ce132a9cb80bd0a7a7df4139560 (9 insertions, 4 deletions).
- Step 5 Applied: `scripts/verify_api_end_to_end.ps1` edited exactly as the step states; blob e63d4cd5643ff236308402cdbd24975e918ba616 (26 insertions, 0 deletions).
- Step 6 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob d324be4c459687978ad7fe40a629a1eb99184ac9 (35 insertions, 3 deletions).
- Step 7 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f (1 insertions, 1 deletions).
- Step 8 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 6d5e8e4e38a7b2b8889701c5616b295ac7ebc0eb (3 insertions, 1 deletions).
- Step 9 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob bd1923ef3d10560f108bbf48c5de5a21eb53a0da (4 insertions, 1 deletions).
- Step 10 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 6d62cd72e25ddafaa3d440e11d3abda8ad79e4dd (4 insertions, 2 deletions).
- Step 11 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob 1c5dce541ef22ed8ad9822a5ed0a227e23dda889 (1 insertions, 0 deletions).
- Step 12 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 11, pre-deploy Live state, blob 99a31009641bb3806fa330293d4d72e229f75024); Draft Step 14 then replaced that Live state with the verified 287 state, committed blob 109b09e5ab516e763c2304d8f2c7063b16c5c12d (1 insertions, 1 deletions against the Approve commit).
- Draft Step 12 Applied: native DATABASE readiness passed before owner repair A on files blob-identical to this implementation (pgTAP 212 files / 4400 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 87 tables and 82/686 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec360/runtime/original-readiness.log); local ledger 287 / 20261211100000 / 94dee697c31fbd5b531b56e6c71a8d09 MATCH, migration blob 518e315f8548005d8a8e1627bfa9d9d15e0b9d8d MATCH, generated API contract blob 0bd858ba7f0c7e8643e0d11bda1b36e694dd7b8f equals the tracked file and the Draft output (step12-local.log); local parity 287 recorded (original-local-parity-287.log, local-target-facts-287.json); Primary read-only preflight 286 / 20261210100000 / 1e81daf88bb06caab082c5bdfec2880f, the new company_assets columns, the three new app functions, the register view and the branch index absent, scoped rows 0, no scoped exclusive locks, no other client sessions, certified parity combined 1614f96ce9e76c83cc628f7d89b9ffcd (3602) equal to the SPEC-357 post-deploy (primary-preflight-step12.log); consistency guard reported only RECOVER-1 (original-implement-guard.log).
- Draft Step 13 Applied: under the recorded delegated Gate 2 on the content-identical predecessor Draft SHA-256 75CA10A90C76F7202C16A76F02A9D1B060E7D1453FF5B1756A6FCE843836F40E, which differs from this Draft only by control bytes in prose lines 21-27 (GATE2-SPEC-360-DELEGATED.md and its owner-repair-A addendum; not repeated), 20261211100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 81a306f0b6064b011b7e5da5ed24a79f, 7779 bytes, gate2-transcription-md5.log; temporary connector version 20261213064651 renamed by the guarded block original-primary-rename.sql, guards passed); post-deploy ledger 287 / 20261211100000 / 94dee697c31fbd5b531b56e6c71a8d09, the target facts equal local-target-facts-287.json in every field but the row counts of Primary itself (0, equal to its pre-apply values), and all ten ACL parity surfaces plus combined 727a0950896544e88d28194b84099890 (3631) and functions 69dc81d7d932a81f6d5a9afb28360cc0 (420) equal the local 287 state; no Edge Function deployed, user-security and storage-executor unchanged at v1 (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 14 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 287-entry ledger read from Primary at 2026-12-13 06:51:46 UTC and re-read unchanged after owner repair A at 08:15:29 UTC at the rebuilt Approve commit (fingerprint 94dee697c31fbd5b531b56e6c71a8d09), function surface 69dc81d7d932a81f6d5a9afb28360cc0 (420) and structural surface 727a0950896544e88d28194b84099890 (3631), blob e9c51bade985c9ddbc592649e7d13aeff4946502 (11 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step14.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-13 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-360 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the SPEC-356 order "G7, then G23" (owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22) with G7 closed by SPEC-358 (CRM 167b89e), and that each branch is independent (owner-2026-12-08-branch-independence-and-key-question.txt, SHA-256 FDFD8FB4B75528E8E226F90228DE215BB1398873B5E69031D14CF56AC946D1D5), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-360.md (SHA-256 254C076310570EBCD6778F45A0A31813A8CC78D732F001CCC361C26C591708C3). Exact Draft SHA-256 23EFC3A61EC1078A844B4835F1FFB9F7813DD0606B1B4BC61B870D9F5D5CF16F, Git blob 8647eec9e290f2681f0df75e93b893eef00c0ec9, CRM baseline 167b89e (SPEC-358 Complete). Amended under the owner live repair A word (owner-2026-12-13-spec360-repair-A.txt, SHA-256 923CBF7205135D5D36B061A5CF26E99F20A517F91CD97E201BA3C87DC04DBE1B): the first allocation carried terminal control bytes from the Draft generator, so the five unpublished local commits were kept on ref backup/spec360-bel-c694973 and rebuilt from 167b89e; the Draft text is unchanged except those formatting bytes on lines 21-27 (decision 10 and 11). Migration 20261211100000 is already Live on Primary exactly once under the used delegated Gate 2 (runtime/original-primary-postdeploy-read.log) and is not reapplied. Migration 20261211100000 extends public.company_assets with a kind, renewal dates and branch scope (composite FK, DEFINER derive and INVOKER move guard, RLS tenant and visible branches) and makes purchase_amount private (column-level SELECT without it, SECURITY DEFINER app.company_asset_cost gated by VIEW_FINANCIAL_DOCUMENTS, security_invoker view public.company_asset_register); no new RPC. pgTAP 212 red before and green 26 of 26 after, both mutations caught (red-green-attempt2/VERDICT.md SHA-256 137C4444A4FCE3FF2C3B1527544D34DD9037F731CE70CE240643D5B307EDDDF6); fresh-reset suite 212 files 4400 assertions twice; verify_database PASS; verify_api_end_to_end 86 of 86; final-tree consistency RECOVER-1 only; native isolated Approve f8a4d5f, implement refused only by RECOVER-1, criterion checks 23 of 23 on the rehearsal tree (sandbox-criteria.log SHA-256 DFDA30E2056F840AA7E94BCD8F8BDA50A08E0B69B5B09539ABA834FA14B758E7). Gate 1 only; Gate 2 is decided in its own record under the standing Gate 2 words (SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE) only after the Step 12 readiness passes. Immediately before allocation the hash, the Draft blob 8647eec9e290f2681f0df75e93b893eef00c0ec9, all 9 source anchors, the baseline HEAD 167b89e6bb7de33cedbd53b8eb3914b58529b765 against refreshed origin/main 167b89e6bb7de33cedbd53b8eb3914b58529b765 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 0310442. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 23EFC3A61EC1078A844B4835F1FFB9F7813DD0606B1B4BC61B870D9F5D5CF16F, allocated blob 8647eec9e290f2681f0df75e93b893eef00c0ec9, the 11 literal outputs (the company assets migration, the new pgTAP test 212 and the updated pgTAP test 103, the HTTP check, the regenerated database types and the regenerated generated API contract, the four master registers, canon 28 and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 12 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the readiness self-test, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 5fc72bee6fbc6bd92c34d2513973844da5033fbb2360bd0a98807361f32ce934, finishHead 2a65a59240a342504aa581e215b16ff4ec42545c, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 5fc72bee6fbc6bd92c34d2513973844da5033fbb2360bd0a98807361f32ce934 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 167b89e6bb7de33cedbd53b8eb3914b58529b765 (SPEC-358 Complete and released; CRM main at 167b89e).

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

The decisions are Workbench `data/records/batch6/fe4/spec360/DECISION-SPEC-360.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec360/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/103_company_asset_and_numeric_integrity_surface_test.sql` | `500e0318faf2a6eae8fcf6a61412cefd12a0332f` |
| `scripts/verify_api_end_to_end.ps1` | `faa8444a995a20baefd268fbee4186b48fc84e26` |
| `apps/web/src/lib/database.types.ts` | `71f77c2e6832debeb1035495c5636bde83a65830` |
| `reports/master/MASTER_API_CONTRACT.md` | `e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `3356e9d800ac750a39fa397209d2b0c20898ffeb` |
| `reports/master/MASTER_GAP_REGISTER.md` | `22a1856c72bd77029bbdee592c60c67db3a5e418` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `a3b41198578d966b93ca387d220c812ecbf9711e` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da` |
| `_ORVION_CANONICAL/manifest.md` | `c818bc202811b46cababbd96988766d9358f09d2` |
