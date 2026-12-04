# Change Request — SPEC-351

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Fix at its root a read-cost defect the FE-4 S2 gate found (PERF-3), in one forward migration, delegated under the owner's frontend delegation and the owner's instruction of 2026-12-03 to fix every backend gap found during the front-end, and applied to Platinum Primary only under the recorded Gate 2. `reporting.booking_item_profit` (and `public.booking_item_profit`, `select *` over it) was `booking_items bi cross join lateral app.booking_item_profit(null, bi.id) bip` and took `booking_id` and `booking_item_id` from the function's output; `app.booking_item_profit` is plpgsql, so a filter on those columns stayed on the Function Scan and ran after the function had run once for every booking item the caller could read. `20261203100000_booking_item_profit_reads_are_bounded.sql` recreates `reporting.booking_item_profit` with `booking_item_id` and `booking_id` taken from `public.booking_items`, so a filter reaches the table, its primary key and `booking_items_booking_id_idx` before the function runs; every other column still comes from the function, which keeps the tenant, archive and status exclusions and the margin mask (SPEC-139), and the grants on both views are re-asserted. The column names, types and order of both views, `security_invoker`, `app.booking_item_profit`, `app.item_financials`, RLS and column privileges are unchanged. pgTAP 202 is the regression test, the database types are regenerated (the two keys narrow from `string | null` to `string`, as the catalog now reports them NOT NULL), and the three master registers are dated. Nothing is hosted, deployed or keyed, and no production integration is activated.

## Business Reason

The booking page reads `booking_item_profit?booking_id=eq.<id>` and the booking lists read `booking_item_id=in.(...)`. On the local end-to-end tenant (80 booking items, a ceo, `EXPLAIN ANALYZE`) one booking's read of 2 items ran the profit function 80 times and took 603 ms, growing with every item the tenant gains, and eight Playwright tests of the FE-4 S2 gate timed out on the booking page. Raising the UI timeouts was rejected: the owner's instruction of 2026-12-03 is to fix such gaps at their root and never build on them. After the change the same read runs the function twice and took 27.9 ms on the same data. pgTAP 202 was written first and failed at the baseline: 2 of its 14 assertions, the two plan checks. The fix reuses the existing view, function and index, with no new dependency (DEC-30, DEC-33 rules 3 and 12).

## Risks

`CREATE OR REPLACE VIEW` takes a short lock on `reporting.booking_item_profit`; Primary holds zero rows in `booking_items`, so no business row is read or rewritten. The view returns the same rows and columns for every caller (pgTAP 202 compares it with the function as a margin holder, a member without margin and another tenant); an item the function excludes returns no row, so the cross join drops it exactly as before. `authenticated` already holds SELECT on `booking_items.id` and `booking_items.booking_id`, which the invoker view now reads directly. The narrowed client types change no runtime behaviour. An unfiltered read still runs the function once per readable item (deferred: owner Claude; trigger: an unfiltered profit list; containment: every client read is filtered by booking or by item ids). The rollback path is a separately authorized corrective migration that restores the previous view. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none. Depends on SPEC-350 (Complete and released at e6771e14e260d4fada9a91adeec0b2caa096c35a), SPEC-139 (the margin mask) and the existing `reporting.booking_item_profit`, `public.booking_item_profit`, `app.booking_item_profit` and `booking_items_booking_id_idx` definitions. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-351-booking-item-profit-reads-are-bounded.md`
- `supabase/migrations/20261203100000_booking_item_profit_reads_are_bounded.sql`
- `supabase/tests/202_booking_item_profit_reads_are_bounded_test.sql`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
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
- `changes/SPEC-139-*.md`: the margin mask the profit function keeps.
- `reports/master/MASTER_GAP_REGISTER.md`: PERF-3.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `booking_items` row.
- `apps/web/AGENTS.md` and `apps/web/README.md`.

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

Pass 1 Design: Seven literal steps, each file bound by its exact Git blob: the migration and its pgTAP file 202; the regenerated database types with the two view keys narrowed to `string`; the plan, gap register and disposition records, each with its older header kept and naming SPEC-351. The manifest carries the pre-deploy Live state until the Primary readback. The generated API contract is unchanged (its blob equals the baseline's). The design was built and proven in the isolated sandbox clone `proto351` at e6771e14e260d4fada9a91adeec0b2caa096c35a (Workbench `data/records/batch6/fe4/spec351/runtime/`).

Pass 2 Adversarial Review: Raising the Playwright timeouts was rejected: it hides a cost that grows with every booking item. Making `app.booking_item_profit` a SQL function so the planner could inline it was rejected: it is plpgsql for its exclusions and mask, and rewriting it widens the change to every caller. A materialized profit table was rejected: it adds a refresh path and a second source of truth. Filtering in `apps/web` alone was rejected: a direct REST read would still pay for the tenant. Taking the two keys from `public.booking_items`, the row the function is called for, keeps the function as the only source of every money column, and pgTAP 202 proves the same rows for every caller, the mask, the exclusions, the tenant wall, the anonymous refusal and `security_invoker`. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-03. At the baseline on the local stack at 280 migrations, pgTAP 202 failed 2 of 14, the two plan checks (Workbench `runtime/red-before-202.log`); after the migration it passed 14 of 14 (`green-after-202.log`); the measured read fell from 603 ms to 27.9 ms (`measured-before-after-local.log`). In `proto351` at e6771e14e260d4fada9a91adeec0b2caa096c35a with the 7-path payload, on the local stack: 281 migrations, latest `20261203100000`, ledger fingerprint `99acc093bd6cf5d0e0f307163ab6e217` (`proto-ledger.log`); the full pgTAP run passed 202 files and 4072 assertions (`proto-pgtap-final.log`); the DATABASE smoke passed at 79 tables; Vitest passed 76 of 76; typecheck, lint, Knip, `env:local`, the production build and the types diff against the database exit 0 (`proto-types-db-diff-final.log`); the end-to-end suite passed 120 of 120 with zero axe violations (`proto-web-e2e.log`); repository consistency reports only RECOVER-1 (`consistency-proto351-final.log`). Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-03: 280 migrations, latest `20261201100000`, ledger fingerprint `cf9420a11f521327a290015c10042c9a`, `20261203100000` absent and zero rows in `booking_items`. Recheck live at the deployment boundary.

Selected Version: SPEC-351; selected: fix at its root the read-cost defect the FE-4 S2 gate found (PERF-3: a filtered read of reporting.booking_item_profit ran the profit function for every booking item the caller could read, 603 ms for one booking on 80 items, so eight booking-page tests timed out) by taking booking_item_id and booking_id from public.booking_items so the filter reaches the table before the function runs, in one migration with its regression test, the regenerated types and master registers, proven on the local stack (27.9 ms, same rows for every caller) and applied to Platinum Primary only under the recorded Gate 2, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front-end at its root and never raise UI timeouts

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `reporting.booking_item_profit` takes `booking_item_id` and `booking_id` from `public.booking_items` | `public.booking_item_profit`, the booking page and lists, pgTAP 202 | WRITE | pgTAP 202 proves a filter on either key reaches `booking_items`, the same rows as the function for every caller, the margin mask, the exclusions, the tenant wall and `security_invoker`. |
| Column names, types and order of both views | PostgREST, `apps/web` reads, the generated API | VERIFY | Unchanged; the generated API contract keeps its baseline blob; the full pgTAP suite passes 202 files and 4072 assertions. |
| The two keys reported NOT NULL by the catalog | `apps/web/src/lib/database.types.ts` and its readers | WRITE | The types are regenerated and match the database; typecheck, lint, build and 120 of 120 end-to-end runs pass. |
| Grants on both views | `authenticated`, `anon`, `public` | VERIFY | Re-asserted unchanged; pgTAP 202 proves `anon` has no SELECT. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | PERF-3 registered and fixed, the `booking_items` disposition row updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 9 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 8 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 10 | Step 11 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 8 | Step 9 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 9 | Step 10 | Step 11 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: The database's row-level security, grants, the `security_invoker` views over `app.booking_item_profit` with its margin mask (SPEC-139), the `booking_items` primary key and `booking_items_booking_id_idx`, the pgTAP suite, and `.github/workflows/web-ci.yml`, which runs Vitest, Knip and the real-stack Playwright and axe suites.

Added Property: A read of the booking-item profit view filtered by booking or by item costs those rows, not every booking item the caller can read, with the same rows, columns and mask as before; and the suite fails any change that moves the filter back onto the function.

Causal Negative: At the baseline, pgTAP 202 fails 2 of 14, the two plan checks (Workbench `data/records/batch6/fe4/spec351/runtime/red-before-202.log`), where this change reaches `booking_items` first.

Positive Test Design: pgTAP 202 passes 14 of 14; Vitest passes 76 of 76; the Playwright suite passes 120 of 120 with zero axe violations in both locales at 390 px and on desktop.

Negative Test Design: pgTAP 202 requires the view to equal the function row for row for a margin holder and a member without margin, a cancelled, no-show or archived item absent, no row for another tenant by booking, by item or unfiltered, and no SELECT for `anon`.

Non-Empty Population Obligation: The test establishes two tenants, a margin holder, a member without margin and a rival, bookings and items in live, cancelled, no-show and archived states before testing the plan, equality and refusals.

Mutation Obligation: Restoring the previous view, where the keys come from the function, in a rolled-back transaction must turn the two pgTAP 202 plan assertions red; the baseline reproduction must differ in exactly those.

Post-Implementation Proof Obligation: A fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints; the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures; the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261203100000_booking_item_profit_reads_are_bounded.sql` contains `-- A read of one booking's (or a few items') profit costs those rows, not the whole tenant.`; if so record Already Applied when its Git blob is 25e244ac826f437d0a4587a5092fa3275aa03397, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the PERF-3 migration: reporting.booking_item_profit takes booking_item_id and booking_id from public.booking_items, grants re-asserted), and change nothing else:

   ```text
   -- A read of one booking's (or a few items') profit costs those rows, not the whole tenant.
   --
   -- FOUND / MEASURED (local stack at e6771e1, 280 migrations, the FE-4 S2 gate):
   --   * `reporting.booking_item_profit` (and `public.booking_item_profit`, `select *` over it) is
   --     `booking_items bi cross join lateral app.booking_item_profit(null, bi.id) bip` and returns every
   --     column from `bip`, including `booking_id` and `booking_item_id`. `app.booking_item_profit` is
   --     plpgsql, so the planner cannot see that those two columns equal `bi.booking_id` and `bi.id`: a
   --     filter on them stays on the Function Scan and is applied after the function has run once for
   --     every booking item the caller can read.
   --   * The booking page reads `booking_item_profit?booking_id=eq.<id>` and the booking lists read
   --     `booking_item_id=in.(...)`. On the local e2e tenant (80 booking items, a ceo, EXPLAIN ANALYZE) one
   --     booking's read of 2 items ran the function 80 times and took 603 ms, growing with every item the
   --     tenant gains; eight Playwright tests of the FE-4 S2 gate timed out on the booking page.
   --
   -- THE SHAPE. The view takes `booking_item_id` and `booking_id` from `public.booking_items`, the row the
   -- function is called for, so a filter on either reaches the table (and `booking_items_booking_id_idx` or
   -- the primary key) before the function runs. Every other column still comes from the function, which
   -- keeps the tenant, archive and status exclusions and the margin mask (SPEC-139). An item the function
   -- excludes returns no row, so the cross join drops it exactly as before.
   --
   -- DERIVED: the same rows and columns for every caller (pgTAP 202 compares the view with the function);
   -- the same filtered read runs the function twice and took 27.9 ms on the same data after the change.
   -- `authenticated` already holds SELECT on `booking_items.id` and `booking_items.booking_id`, which the
   -- invoker view now reads directly.
   --
   -- The catalog now reports `booking_item_id` and `booking_id` as NOT NULL (they come from NOT NULL table
   -- columns and were never null), so the generated client types narrow those two fields from `string | null`
   -- to `string`; `apps/web/src/lib/database.types.ts` is regenerated with this migration.
   --
   -- NOT CHANGED: `app.booking_item_profit`, `app.item_financials`, the column names, types and order of both
   -- views, `security_invoker` on both, every grant (re-asserted below), RLS and column privileges. An
   -- unfiltered read still runs the function once per readable item (deferred: owner Claude; trigger: an
   -- unfiltered profit list; containment: every client read is filtered by booking or by item ids).

   create or replace view reporting.booking_item_profit with (security_invoker = true) as
   select bi.id as booking_item_id,
          bi.booking_id,
          bip.currency_code,
          bip.selling_amount,
          bip.cost_amount,
          bip.profit,
          bip.cost_locked
   from public.booking_items bi
   cross join lateral app.booking_item_profit(null::uuid, bi.id) bip;

   revoke all on reporting.booking_item_profit from public, anon;
   grant select on reporting.booking_item_profit to authenticated;
   revoke all on public.booking_item_profit from public, anon, authenticated;
   grant select on public.booking_item_profit to authenticated;
   ```

   The resulting file's Git blob is 25e244ac826f437d0a4587a5092fa3275aa03397.

2. Check whether `supabase/tests/202_booking_item_profit_reads_are_bounded_test.sql` contains `-- pgTAP: a filtered read of the booking-item profit view touches only the rows it asks for (SPEC-351).`; if so record Already Applied when its Git blob is 6f0ed099830dd50c801ef59adac72bf30a7a43b1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the PERF-3 regression test), and change nothing else:

   ```text
   -- pgTAP: a filtered read of the booking-item profit view touches only the rows it asks for (SPEC-351).
   --
   -- FOUND: reporting.booking_item_profit took booking_id and booking_item_id from the output of
   -- app.booking_item_profit, a plpgsql function the planner cannot see into. A filter on those columns was
   -- applied after the function had run once for every booking item the caller can read, so one booking's
   -- read cost the whole tenant (603 ms locally for one booking of 2 items among 80). The view now takes both keys from
   -- public.booking_items, where the filter reaches the table and its indexes.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
   -- PERF-3: an unbounded read reached through a filter (the plan), a rewrite that changes what is returned
   -- (equivalence with the function), a rewrite that loses the margin mask (PRIVILEGE), the cancelled, no-show and
   -- archived exclusions (STATE, BUSINESS), tenant isolation (TENANT), the anonymous role (AUTH), and the
   -- security_invoker option (PRIVILEGE).
   --
   -- Runs as `authenticated` wherever RLS or a column privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(14);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   -- The plan of a query as JSON, so a test can ask which relation a filter reached.
   create function pg_temp.plan_of(p_query text) returns jsonb language plpgsql as $$
   declare v json;
   begin
     execute 'explain (format json, costs false) ' || p_query into v;
     return v::jsonb;
   end;
   $$;

   insert into auth.users (id, email) values
     ('c2020000-0000-0000-0000-0000000000a1','seller202@example.com'),
     ('c2020000-0000-0000-0000-0000000000a2','peer202@example.com'),
     ('c2020000-0000-0000-0000-0000000000a3','money202@example.com'),
     ('c2020000-0000-0000-0000-0000000000b1','rival202@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2020000-0000-0000-0000-000000000001','Bounded Travel','bounded-travel-202','active'),
     ('c2020000-0000-0000-0000-000000000002','Rival Travel','rival-travel-202','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2020000-0000-0000-0000-00000000000a','c2020000-0000-0000-0000-000000000001','Aswan','aswan'),
     ('c2020000-0000-0000-0000-00000000000b','c2020000-0000-0000-0000-000000000002','Dahab','dahab');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2020000-0000-0000-0000-0000000000c1','c2020000-0000-0000-0000-000000000001','c2020000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2020000-0000-0000-0000-0000000000c2','c2020000-0000-0000-0000-000000000002','c2020000-0000-0000-0000-00000000000b','sales','Dahab Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2020000-0000-0000-0000-000000000011','c2020000-0000-0000-0000-000000000001','Seller','seller202@example.com',true,'c2020000-0000-0000-0000-0000000000a1'),
     ('c2020000-0000-0000-0000-000000000012','c2020000-0000-0000-0000-000000000001','Peer','peer202@example.com',true,'c2020000-0000-0000-0000-0000000000a2'),
     ('c2020000-0000-0000-0000-000000000013','c2020000-0000-0000-0000-000000000001','Finance','money202@example.com',true,'c2020000-0000-0000-0000-0000000000a3'),
     ('c2020000-0000-0000-0000-000000000021','c2020000-0000-0000-0000-000000000002','Rival','rival202@example.com',true,'c2020000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2020000-0000-0000-0000-000000000001','c2020000-0000-0000-0000-000000000011','c2020000-0000-0000-0000-00000000000a','c2020000-0000-0000-0000-0000000000c1',true),
     ('c2020000-0000-0000-0000-000000000001','c2020000-0000-0000-0000-000000000012','c2020000-0000-0000-0000-00000000000a','c2020000-0000-0000-0000-0000000000c1',true),
     ('c2020000-0000-0000-0000-000000000002','c2020000-0000-0000-0000-000000000021','c2020000-0000-0000-0000-00000000000b','c2020000-0000-0000-0000-0000000000c2',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2020000-0000-0000-0000-000000000001'::uuid,'c2020000-0000-0000-0000-000000000011'::uuid,'employee'),
                ('c2020000-0000-0000-0000-000000000001'::uuid,'c2020000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2020000-0000-0000-0000-000000000001'::uuid,'c2020000-0000-0000-0000-000000000013'::uuid,'finance_manager'),
                ('c2020000-0000-0000-0000-000000000002'::uuid,'c2020000-0000-0000-0000-000000000021'::uuid,'tenant_owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('c2020000-0000-0000-0000-0000000000d1','c2020000-0000-0000-0000-000000000001','person','Bounded Customer','+201115550202');
   -- Two bookings, so a read of one must not return the other.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id,
                                owner_branch_id, owner_department_id, booking_status_code, title, booking_reference)
   select v.id, 'c2020000-0000-0000-0000-000000000001', 'c2020000-0000-0000-0000-00000000000a', 'c2020000-0000-0000-0000-0000000000c1',
          'c2020000-0000-0000-0000-0000000000d1', 'c2020000-0000-0000-0000-000000000011',
          'c2020000-0000-0000-0000-00000000000a', 'c2020000-0000-0000-0000-0000000000c1', 'draft', v.title, v.ref
   from (values ('c2020000-0000-0000-0000-0000000000f1'::uuid,'Abu Simbel','BK-ASW-2021'),
                ('c2020000-0000-0000-0000-0000000000f9'::uuid,'Philae','BK-ASW-2029')) as v(id, title, ref);

   -- On booking f1: a live hotel (5000 / 3000), a live transport (800 / 500), a cancelled flight, a no-show tour
   -- and an archived visa. Only the first two belong in the view. Booking f9 holds one live item of its own.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, is_archived,
                                     owner_user_id, sales_owner_user_id, owner_branch_id, owner_department_id,
                                     currency_code, cost_amount, selling_amount)
   select v.id, 'c2020000-0000-0000-0000-000000000001', v.booking, v.service, v.status, v.archived,
          'c2020000-0000-0000-0000-000000000011', 'c2020000-0000-0000-0000-000000000011',
          'c2020000-0000-0000-0000-00000000000a', 'c2020000-0000-0000-0000-0000000000c1', 'EGP', v.cost, v.sell
   from (values ('c2020000-0000-0000-0000-0000000000e1'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'hotel','draft',false,3000,5000),
                ('c2020000-0000-0000-0000-0000000000e2'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'transport','draft',false,500,800),
                ('c2020000-0000-0000-0000-0000000000e3'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'flight_ticket','cancelled',false,900,1200),
                ('c2020000-0000-0000-0000-0000000000e4'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'tour_package','no_show',false,100,300),
                ('c2020000-0000-0000-0000-0000000000e5'::uuid,'c2020000-0000-0000-0000-0000000000f1'::uuid,'visa','draft',true,50,150),
                ('c2020000-0000-0000-0000-0000000000e9'::uuid,'c2020000-0000-0000-0000-0000000000f9'::uuid,'hotel','draft',false,700,1000))
     as v(id, booking, service, status, archived, cost, sell);

   -- The shape the clients read is unchanged, and both views still run with the caller's rights.
   select results_eq(
     $$select column_name::text collate "default" from information_schema.columns
        where table_schema = 'reporting' and table_name = 'booking_item_profit' order by ordinal_position$$,
     $$values ('booking_item_id'),('booking_id'),('currency_code'),('selling_amount'),('cost_amount'),('profit'),('cost_locked')$$,
     'reporting.booking_item_profit keeps its seven columns in their order');
   select ok((select bool_and('security_invoker=true' = any(c.reloptions)) from pg_class c
               where c.oid in ('reporting.booking_item_profit'::regclass, 'public.booking_item_profit'::regclass)),
     'both booking_item_profit views stay security_invoker, so RLS and column privileges are the caller''s');
   select ok(not has_table_privilege('anon', 'public.booking_item_profit', 'select')
             and has_table_privilege('authenticated', 'public.booking_item_profit', 'select'),
     'the API view stays closed to anon and open to authenticated');

   set local role authenticated;

   -- ---------------------------------------------------------------------------------------------
   -- The plan: the filter's own value must reach booking_items, and no function scan may still be waiting to
   -- apply it. (booking_items' RLS policy names booking_id too, so the column name alone proves nothing.)
   -- ---------------------------------------------------------------------------------------------
   select pg_temp.as_user('c2020000-0000-0000-0000-0000000000a3');

   create function pg_temp.bounded(p_query text, p_value text) returns boolean language sql as $$
     -- like_regex takes only a literal pattern, so the path is built around the (hex and hyphen) value.
     select jsonb_path_exists(pg_temp.plan_of(p_query),
              format('$.** ? (@."Relation Name" == "booking_items" && (@."Index Cond" like_regex "%1$s" || @."Filter" like_regex "%1$s"))', p_value)::jsonpath)
        and not jsonb_path_exists(pg_temp.plan_of(p_query),
              format('$.** ? (@."Node Type" == "Function Scan" && @."Filter" like_regex "%s")', p_value)::jsonpath);
   $$;

   select ok(pg_temp.bounded(
       $q$select * from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1'$q$,
       'c2020000-0000-0000-0000-0000000000f1'),
     'A FILTER ON booking_id REACHES booking_items -- one booking''s read no longer runs the function for every item in the tenant');
   select ok(pg_temp.bounded(
       $q$select * from public.booking_item_profit where booking_item_id in ('c2020000-0000-0000-0000-0000000000e1','c2020000-0000-0000-0000-0000000000e9')$q$,
       'c2020000-0000-0000-0000-0000000000e9'),
     'A FILTER ON booking_item_id REACHES booking_items -- the list read by item is bounded too');

   -- ---------------------------------------------------------------------------------------------
   -- What comes back is exactly what the function returns.
   -- ---------------------------------------------------------------------------------------------
   select results_eq(
     $$select booking_item_id, booking_id, currency_code, selling_amount, cost_amount, profit, cost_locked
         from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1' order by booking_item_id$$,
     $$select booking_item_id, booking_id, currency_code, selling_amount, cost_amount, profit, cost_locked
         from app.booking_item_profit('c2020000-0000-0000-0000-0000000000f1', null) order by booking_item_id$$,
     'a booking''s rows through the view equal the function''s rows for that booking, column for column');
   select results_eq(
     $$select booking_item_id, profit from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1' order by booking_item_id$$,
     $$values ('c2020000-0000-0000-0000-0000000000e1'::uuid, 2000::numeric), ('c2020000-0000-0000-0000-0000000000e2'::uuid, 300::numeric)$$,
     'finance reads the two live items with their margins: cancelled, no-show and archived items stay out');
   select results_eq(
     $$select booking_item_id from public.booking_item_profit
        where booking_item_id in ('c2020000-0000-0000-0000-0000000000e1','c2020000-0000-0000-0000-0000000000e3','c2020000-0000-0000-0000-0000000000e9')
        order by booking_item_id$$,
     $$values ('c2020000-0000-0000-0000-0000000000e1'::uuid), ('c2020000-0000-0000-0000-0000000000e9'::uuid)$$,
     'a read by item ids returns the live items of both bookings and never the cancelled one');
   select is((select count(*)::int from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f9'), 1,
     'a read of the other booking returns only its own item');
   select is((select count(*)::int from reporting.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1'), 2,
     'the reporting view answers the same as the API view');

   -- ---------------------------------------------------------------------------------------------
   -- The colleague keeps the work and loses the margin (SPEC-139), through the rewritten view.
   -- ---------------------------------------------------------------------------------------------
   select pg_temp.as_user('c2020000-0000-0000-0000-0000000000a2');
   select results_eq(
     $$select booking_item_id, selling_amount, cost_amount, profit from public.booking_item_profit
        where booking_id = 'c2020000-0000-0000-0000-0000000000f1' order by booking_item_id$$,
     $$values ('c2020000-0000-0000-0000-0000000000e1'::uuid, 5000::numeric, null::numeric, null::numeric),
              ('c2020000-0000-0000-0000-0000000000e2'::uuid, 800::numeric, null::numeric, null::numeric)$$,
     'THE COLLEAGUE STILL SEES BOTH ITEMS AND WHAT THE CUSTOMER PAYS, BUT NOT THE COST OR THE MARGIN');

   -- ---------------------------------------------------------------------------------------------
   -- Another company reads nothing of it, by booking or by item.
   -- ---------------------------------------------------------------------------------------------
   select pg_temp.as_user('c2020000-0000-0000-0000-0000000000b1');
   select is((select count(*)::int from public.booking_item_profit where booking_id = 'c2020000-0000-0000-0000-0000000000f1'), 0,
     'ANOTHER TENANT''S OWNER READS NO ROW OF THE BOOKING');
   select is((select count(*)::int from public.booking_item_profit where booking_item_id = 'c2020000-0000-0000-0000-0000000000e1'), 0,
     '...and no row by the item''s id');
   select is((select count(*)::int from public.booking_item_profit), 0,
     '...and no row at all of the first company when unfiltered');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 6f0ed099830dd50c801ef59adac72bf30a7a43b1.

3. Check whether `apps/web/src/lib/database.types.ts` contains `"booking_id": string,"booking_item_id": string,"cost_amount": number | null,"cost_locked": boolean | null`; if so record Already Applied when its Git blob is ed04817612d49e65b0160d7ff8e934c684f6404c, and otherwise stop and report. Otherwise make exactly this one edit (the regenerated database types with the two view keys narrowed to string), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "booking_id": string | null,"booking_item_id": string | null,"cost_amount": number | null,"cost_locked": boolean | null,"currency_code": string | null,"profit": number | null,"selling_amount": number | null
   ```
   with
   ```text
                       "booking_id": string,"booking_item_id": string,"cost_amount": number | null,"cost_locked": boolean | null,"currency_code": string | null,"profit": number | null,"selling_amount": number | null
   ```

   The resulting file's Git blob is ed04817612d49e65b0160d7ff8e934c684f6404c.

4. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found, under the owner`; if so record Already Applied when its Git blob is f75428798d6012f32e8cc1cc5440b96c4fba23e2, and otherwise stop and report. Otherwise make exactly this one edit (the dated SPEC-351 header with the older one kept as Previously), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded, under the owner's standing Gate 2 of 2026-11-30: a task is created into another member's hands or queue only with ASSIGN_TASK (TASK-5), `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent` take an idempotency key (DC-2), and an offline conversion is read only under a marketing charge (CONV-12). One migration, `20261201100000`, with Test 201; the app sends a fresh key on the four writes. SPEC-348's number was already taken, so SPEC-350 carries what the exception below names SPEC-348.)
   ```
   with
   ```text
   Last updated: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: `reporting.booking_item_profit` takes `booking_id` and `booking_item_id` from `public.booking_items`, so a read of one booking's or a few items' profit no longer runs the profit function for every item in the tenant (PERF-3).)

   Previously: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded, under the owner's standing Gate 2 of 2026-11-30: a task is created into another member's hands or queue only with ASSIGN_TASK (TASK-5), `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent` take an idempotency key (DC-2), and an offline conversion is read only under a marketing charge (CONV-12). One migration, `20261201100000`, with Test 201; the app sends a fresh key on the four writes. SPEC-348's number was already taken, so SPEC-350 carries what the exception below names SPEC-348.)
   ```

   The resulting file's Git blob is f75428798d6012f32e8cc1cc5440b96c4fba23e2.

5. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found: PERF-3 registers and fixes`; if so record Already Applied when its Git blob is f06d8cba90811ab6d7939455ee9b37142f8f6cf8, and otherwise stop and report. Otherwise make exactly these 2 edits (PERF-3 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded: TASK-5 registers and fixes a task created into another member's hands, or another queue, without ASSIGN_TASK; DC-2 is extended to `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent`; CONV-12 registers and fixes every tenant member reading every offline conversion and its email and phone snapshots. All three are proven on the local stack, red before the migration and green after.)
   ```
   with
   ```text
   Last updated: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found: PERF-3 registers and fixes `reporting.booking_item_profit` running the profit function for every booking item the caller can read before a booking or item filter applied, so one booking's read took 603 ms on 80 items and grew with the tenant. Proven on the local stack, red before the migration and green after.)

   Previously: 2026-12-01 (CRM SPEC-350, the three database defects SPEC-347 recorded: TASK-5 registers and fixes a task created into another member's hands, or another queue, without ASSIGN_TASK; DC-2 is extended to `create_task`, `create_customer`, `add_customer_note` and `record_customer_consent`; CONV-12 registers and fixes every tenant member reading every offline conversion and its email and phone snapshots. All three are proven on the local stack, red before the migration and green after.)
   ```

   b) immediately after the line
   ```text
   | PERF-2 | **This workstation runs the control suites 3 to 4.5 times slower than a GitHub runner** | performance / workstation | Low | O | 6 | — | 📋 | **OPEN — measured; the cause is unproven.** **MEASURED 2026-10-09:** `test_agent_continuity.ps1` takes 23.8 min here and 7.6 min on CI (3.1x); the four guard self-tests take 10.7 and 2.35 min (4.5x). One `git` call costs 59 ms and one `pwsh` start 345 ms. That is about 25 min of a 41.9-min CONTROL `-Finish`. **HYPOTHESIS, not proven:** per-process scanning (antivirus or Smart App Control) of the thousands of processes and sandbox copies the suites create. **Owner:** engineering for the measurement; any scanning exclusion is a security trade-off and the owner's decision. **TRIGGER:** a process-count profile of one suite, taken during a control-plane `-Finish` that runs anyway, that attributes most of the gap to one cause | — | review-2026-10-09 | 10-09 | 10-09 |
   ```
   insert
   ```text
   | PERF-3 | **A read of one booking's item profit ran the profit function for every booking item the caller could read** | performance / reporting views | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-03 (CRM SPEC-351, `20261203100000`).** MEASURED on the local stack at `e6771e1` (280 migrations, EXPLAIN ANALYZE as a ceo of the e2e tenant, 80 booking items): `reporting.booking_item_profit` took `booking_id` and `booking_item_id` from `app.booking_item_profit`, a plpgsql function the planner cannot see through, so `booking_id=eq.<id>` (the booking page) and `booking_item_id=in.(...)` (the booking lists) stayed on the Function Scan: one booking's read of 2 items ran the function 80 times and took 603 ms, and eight Playwright tests of the FE-4 S2 gate timed out on the booking page. Latent on Primary, which holds no booking item. Repair: the view takes both keys from `public.booking_items`, the row the function is called for, so the filter reaches `booking_items_booking_id_idx` or the primary key first; every other column still comes from the function, which keeps the tenant, archive and status exclusions and the margin mask (SEC-4). The same read ran the function twice and took 27.9 ms. Columns, order, grants and `security_invoker` are unchanged; the two keys now report NOT NULL. Deferred: an unfiltered read still runs the function once per readable item (owner Claude; trigger: an unfiltered profit list; containment: every client read is filtered by booking or item ids). Guard: `202_booking_item_profit_reads_are_bounded_test.sql` (the view equals the function row for row for each caller, a filtered read reaches the table index before the function, another tenant reads nothing) | — | SPEC-351-booking-item-profit-reads-are-bounded | 12-03 | 12-03 |
   ```

   The resulting file's Git blob is f06d8cba90811ab6d7939455ee9b37142f8f6cf8.

6. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `gains PERF-3, fixed, a read-cost defect of the profit view over this table. Coverage stays 79 of 79`; if so record Already Applied when its Git blob is 538c8eccf05e2b97fbdf9d29d6b5f63423881850, and otherwise stop and report. Otherwise make exactly these 2 edits (the dated SPEC-351 header and the booking_items row), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-01 (CRM SPEC-350: `tasks` gains TASK-5 and `offline_conversions` gains CONV-12, both fixed; `idempotency_keys` notes the four further DC-2 operations. Coverage stays 79 of 79 and no disposition changes.)
   ```
   with
   ```text
   Last updated: 2026-12-03 (CRM SPEC-351: `booking_items` gains PERF-3, fixed, a read-cost defect of the profit view over this table. Coverage stays 79 of 79 and no disposition changes.)

   Previously: 2026-12-01 (CRM SPEC-350: `tasks` gains TASK-5 and `offline_conversions` gains CONV-12, both fixed; `idempotency_keys` notes the four further DC-2 operations. Coverage stays 79 of 79 and no disposition changes.)
   ```

   b) replace the line
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN |
   ```
   with
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, PERF-3 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. The disposition stays `AUDITED-OPEN` on BOOK-13 |
   ```

   The resulting file's Git blob is 538c8eccf05e2b97fbdf9d29d6b5f63423881850.

7. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-351 pre-deploy verification.`; if so record Already Applied when its Git blob is 86dba51c75e77847ff448003bed205c60ea146b2, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 281, Platinum Primary verified separately at 280), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 280 migrations** (latest `20261201100000`), ledger `cf9420a11f521327a290015c10042c9a`. full-function-surface hash `3eb07b186ed61d85d2af37972a882205` (366 functions), structural-surface hash `3a40775ba4a659c1320acdbd3b0056cf` (3,228 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-01. **80 client RPCs**. Suite **201 files / 4058 assertions**.
   ```
   with
   ```text
   Live state: SPEC-351 pre-deploy verification. **Repository and local stack at 281 migrations** (latest `20261203100000`), ledger `99acc093bd6cf5d0e0f307163ab6e217`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 280 migrations** (latest `20261201100000`), with the SPEC-351 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **80 client RPCs**. Suite **202 files / 4072 assertions**.
   ```

   The resulting file's Git blob is 86dba51c75e77847ff448003bed205c60ea146b2.

8. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 79 public tables, API generation and Git blob comparison with the baseline contract. Verify 281 migrations, latest `20261203100000`, fingerprint `99acc093bd6cf5d0e0f307163ab6e217`, 202 files and 4072 assertions. Compare the catalog against the isolated evidence. Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 280 migrations, latest `20261201100000`, fingerprint `cf9420a11f521327a290015c10042c9a`, the target absent and certified Primary parity. Preserve the scoped baseline row count for `booking_items`, fresh lock evidence and the native exact-DDL and recovery prerequisites. Verify the migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route. While these measurements agree, the manifest keeps the pre-deploy Live state of Step 7. Require the unchanged consistency guard to report only the missing exact Primary row under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal. The real implementation commit and DONE belong after the Primary readback, parity and record updates.

9. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`. Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write. Apply `20261203100000`. Afterward verify the expected ledger row, the view definition with both keys from `public.booking_items`, `security_invoker` on both views, their grants, the catalog fingerprints and the scoped row count. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

10. **Record verified closure and resolve RECOVER-1.** From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method, replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash` carrying the matched hashes and their counts, retain the suite count and regenerate discovery. No other payload file changes after Step 7. Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

11. **Verify and release through the native lifecycle.** Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence. Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`. Make no Founder Secondary write, `supabase config push`, deployment or key change. Set `Last Completed: **SPEC-351: The booking-item profit reads are bounded.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The PERF-3 migration exists exactly. `check: blob supabase/migrations/20261203100000_booking_item_profit_reads_are_bounded.sql 25e244ac826f437d0a4587a5092fa3275aa03397`
- [x] The PERF-3 regression test exists exactly. `check: blob supabase/tests/202_booking_item_profit_reads_are_bounded_test.sql 6f0ed099830dd50c801ef59adac72bf30a7a43b1`
- [x] The database types exist exactly. `check: blob apps/web/src/lib/database.types.ts ed04817612d49e65b0160d7ff8e934c684f6404c`
- [x] The plan records the dated header. `check: blob reports/master/MASTER_EXECUTION_PLAN.md f75428798d6012f32e8cc1cc5440b96c4fba23e2`
- [x] The gap register records PERF-3. `check: blob reports/master/MASTER_GAP_REGISTER.md f06d8cba90811ab6d7939455ee9b37142f8f6cf8`
- [x] The disposition records the changed row. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 538c8eccf05e2b97fbdf9d29d6b5f63423881850`
- [x] The generated API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The root package manifest is unchanged. `check: same package.json @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The root lockfile is unchanged. `check: same package-lock.json @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @e6771e14e260d4fada9a91adeec0b2caa096c35a`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **202 files / 4072 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; PERF-3 is closed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest 76 of 76, Knip, build, 120 end-to-end runs with zero axe violations against the local stack) pass in the native Finish; nothing is deployed beyond the one approved migration.

## Execution Log

None.


### 2026-12-03 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was e6771e14e260d4fada9a91adeec0b2caa096c35a and every source anchor matched there; Draft allocated as dfd18c5 and approved as 5150f48 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261203100000_booking_item_profit_reads_are_bounded.sql` edited exactly as the step states; blob 25e244ac826f437d0a4587a5092fa3275aa03397 (49 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/202_booking_item_profit_reads_are_bounded_test.sql` edited exactly as the step states; blob 6f0ed099830dd50c801ef59adac72bf30a7a43b1 (183 insertions, 0 deletions (created)).
- Step 4 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob ed04817612d49e65b0160d7ff8e934c684f6404c (1 insertions, 1 deletions).
- Step 5 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob f75428798d6012f32e8cc1cc5440b96c4fba23e2 (3 insertions, 1 deletions).
- Step 6 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob f06d8cba90811ab6d7939455ee9b37142f8f6cf8 (4 insertions, 1 deletions).
- Step 7 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 538c8eccf05e2b97fbdf9d29d6b5f63423881850 (4 insertions, 2 deletions).
- Step 8 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 7, pre-deploy Live state, blob 86dba51c75e77847ff448003bed205c60ea146b2); Draft Step 10 then replaced that Live state with the verified 281 state, committed blob 994dc6a34cecd8db3a76a244521968f94bdf5009 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 8 Applied: native DATABASE readiness passed (pgTAP 202 files / 4072 twice, Result PASS; smoke ALL CHECKS PASSED at 79 public tables; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec351/runtime/original-step8-readiness.log); local ledger 281 / 20261203100000 / 99acc093bd6cf5d0e0f307163ab6e217 MATCH; generated API contract blob 4226167877ca8447bcddd4c80f94aa657d733c18 equals the tracked file (original-step8-local.log); Primary read-only preflight 280 / 20261201100000 / cf9420a11f521327a290015c10042c9a, target absent, booking_items 0 rows, no scoped locks, no other client sessions (primary-preflight-read.log); consistency guard reported only RECOVER-1 (original-implement-consistency.log).
- Draft Step 9 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256 210B66A35B07DC6DFC89FEF949651AC2B0E0D2996E833557AC5495D1AFAE9F89, 20261203100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 4273fb5fee63a65b2b72d12eb7b99503; connector version 20261203033136 renamed by the guarded block, rowcount 1); post-deploy ledger 281 / 20261203100000 / 99acc093bd6cf5d0e0f307163ab6e217, the reporting view ee20ffdb0987086dfac73c106386a83f with security_invoker and its grants, the scoped facts and all ten ACL parity surfaces plus combined 4502ca4236060b59ac80fd3dcec7da51 (3228) equal the local 281 state (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 10 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 281-entry ledger read from Primary at 2026-12-03 03:33:54 UTC (fingerprint 99acc093bd6cf5d0e0f307163ab6e217), function surface 3eb07b186ed61d85d2af37972a882205 (366) and structural surface 4502ca4236060b59ac80fd3dcec7da51 (3228), blob 18007888b1d88e7f1283dd5741dd368273f86559 (8 insertions, 7 deletions); the manifest Live state carries the native fields; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step10.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-03 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-351 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner instruction of 2026-12-03 to fix at its root any backend error or gap found during the front-end and never build on it while flawed (owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt, SHA-256 425d82f861908bb9c37a89443c5f406e1bf0d4c89342e9b9b12eb220848a37db), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 210B66A35B07DC6DFC89FEF949651AC2B0E0D2996E833557AC5495D1AFAE9F89, Git blob 6df7bdb980f92215db8ed1961128715a6a025f5d, CRM baseline e6771e1 (SPEC-350 Complete, bound and released). Fixes PERF-3, found by the FE-4 S2 gate, in one migration 20261203100000 with pgTAP 202: a filtered read of reporting.booking_item_profit reaches booking_items before the profit function runs (603 ms to 27.9 ms locally, same rows for every caller). Native isolated Approve cf9d5b3 (5 source anchors match), implement replayed the literal steps (files: 7, mismatches: 0), criterion checks 21 of 21 passed on the rehearsal tree, local pgTAP 202 files 4072 tests and Playwright 120 of 120 passed on the prototype, and the isolated implement commit was refused only by RECOVER-1 for the one undeployed migration (sandbox-implement-consistency.log SHA-256 12aadc8234cee089c5e164f17c21f5bd7364a259f85a84b6ec45012a226b470b; prototype final-tree log SHA-256 3c3a56c13922ab84b04f322ac5145c9475a64dae3df8bb35f81a428d68d10940). This record is Gate 1 only; Gate 2 is decided in GATE2-SPEC-351-DELEGATED.md under the standing Gate 2 words after the Step 8 readiness and a live Primary preflight. Immediately before allocation the hash, the Draft blob 6df7bdb980f92215db8ed1961128715a6a025f5d, all 5 source anchors, the baseline HEAD e6771e14e260d4fada9a91adeec0b2caa096c35a against refreshed origin/main e6771e14e260d4fada9a91adeec0b2caa096c35a and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as dfd18c5. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 210B66A35B07DC6DFC89FEF949651AC2B0E0D2996E833557AC5495D1AFAE9F89, allocated blob 6df7bdb980f92215db8ed1961128715a6a025f5d, the 7 literal outputs (the migration, its pgTAP test, the regenerated types, the three master registers and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 13 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:/Users/My Lab/Documents/GitHub/CRM, CLI 3.0.0, 10 containers). This original root owns fresh receipt 6c4ca5579083007f925ca08214744c4f257a38cc11d4681e07af889773d14856, finishHead 3d776486fff4b3ec5108b8f57bb8db94039a907f, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 6c4ca5579083007f925ca08214744c4f257a38cc11d4681e07af889773d14856 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: e6771e14e260d4fada9a91adeec0b2caa096c35a (SPEC-350 Complete and released; CRM main at e6771e1).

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

Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec351/runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/src/lib/database.types.ts` | `93ab25080524ebdc9986af31f96a04695ae56d37` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `7649e66b23a81acafa69fe44e06df2e17d9da080` |
| `reports/master/MASTER_GAP_REGISTER.md` | `95525d3e2234e2497416af510ba683e4a436bb94` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `69a85e5630707a9ee77b4a7592bfe0a9ed442581` |
| `_ORVION_CANONICAL/manifest.md` | `45c847c26daf58283c6c7185dbd1480718649888` |
