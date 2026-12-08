# Change Request — SPEC-354

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Fix at their root the two read gaps the FE vision assessment found, in one forward migration, delegated under the owner's frontend delegation and the owner's instruction of 2026-12-03 to fix every backend gap found during the front-end, and applied to Platinum Primary only under the recorded Gate 2. PERF-5 (G6, Medium): a seller reads their own results (`reporting.my_sales_performance`, SPEC-159), but nobody could read the team's sales, cost, gross profit, commission and company profit per seller, because `authenticated` holds no SELECT on `booking_items.cost_amount` (SPEC-139) and the only invoker path, `app.item_financials` per row, took 3,596 ms on 20,020 items. PERF-6 (G11, Medium): the workspace paged every row of `lead_performance`, `booking_pipeline`, `sales_activity` and the caller's sold items to the client on each sign-in, four to five reads that grow with the tenant's history. `20261208100000_team_sales_and_dashboard_in_one_call.sql` adds `app.team_sales_performance(p_from, p_to, p_branch_id)`, SECURITY DEFINER with an empty search path, which asks `VIEW_FINANCIAL_DOCUMENTS` once through `app.authorize` (and so the role's MFA), keeps the caller's tenant and sums per seller and currency with the formula of `app.item_financials`; and `app.workspace_dashboard(p_sales_since, p_activity_since)`, SECURITY INVOKER, which returns the four reads' figures in one call under the same RLS. Each has one SECURITY INVOKER public wrapper, executable by `authenticated` only. pgTAP 207 and 208 are the regression tests; pgTAP 53 pins 99 public functions; the HTTP check gains section 19b. The generated database types and API contract, the master registers, canon 28 and the pre-deploy manifest are updated. `app.item_financials`, the reporting views, column privileges, RLS and every existing refusal are unchanged. Nothing is hosted, deployed or keyed, and no production integration is activated.

## Business Reason

The FE team performance page and the workspace cannot be built on a read surface that either hides the team's figures from the people entitled to them or pages every row to the browser. On the local stack, inside one rolled-back transaction with 20,020 booking items in one tenant read by a ceo holding `VIEW_FINANCIAL_DOCUMENTS`, the invoker per-row `app.item_financials` path took 3,596 ms and the one-check definer sum 20 ms, with identical per-seller counts, selling, cost and commission (Workbench `data/records/batch6/fe4/spec354/runtime/probe-item-financials-cost.log`). Granting `authenticated` SELECT on the cost columns was rejected, since it undoes SPEC-139, and so was summing in `apps/web`, which still pages every row and cannot read cost. pgTAP 207 and 208 were written first and died at the baseline on 42883 because the functions do not exist yet. The fix reuses `app.authorize`, `app.current_tenant_id`, the formula of `app.item_financials`, RLS and the public-wrapper pattern, and adds no table, grant on a cost column or dependency (DEC-30, DEC-33 rules 3, 6 and 12).

## Risks

The migration only creates four stable, read-only functions and their EXECUTE grants; it takes no table lock and rewrites no row. Primary holds zero rows in `booking_items`, `bookings`, `leads` and `users`. The definer function's one `VIEW_FINANCIAL_DOCUMENTS` check equals the `booking_items` RLS for holders of the key, which already admits any holder in the tenant; its tenant comes only from `app.current_tenant_id()`, and an equality invariant in pgTAP 207 holds its figures to `app.item_financials` item by item. Two contract changes are deliberate and pinned by tests:
- pgTAP 53 pins 99 public functions (two new endpoints);
- the client RPC count is 95.

Deferred, owner Claude: a department manager's view of their own team without `VIEW_FINANCIAL_DOCUMENTS` (trigger: an owner decision that managers see their team's margin; containment: the function refuses every caller without the key).

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none. Depends on:
- SPEC-353 (Complete and released at 779ab5352cc666cfc5d7eda11a3597e7db755eb5);
- SPEC-159 (`202607054300_employee_performance_report.sql`, `reporting.my_sales_performance`);
- SPEC-139 (employee financial privacy and the cost column privilege);
- SPEC-351 (booking item profit reads are bounded);
- the existing `app.item_financials`, `app.authorize` and `app.current_tenant_id` definitions.

Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-354-team-sales-and-dashboard-in-one-call.md`
- `supabase/migrations/20261208100000_team_sales_and_dashboard_in_one_call.sql`
- `supabase/tests/207_team_sales_performance_test.sql`
- `supabase/tests/208_workspace_dashboard_test.sql`
- `supabase/tests/53_api_surface_test.sql`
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
- `changes/SPEC-139-employee-financial-privacy.md` and `changes/SPEC-351-booking-item-profit-reads-are-bounded.md`: the cost privilege this change keeps and the bounded profit read it follows.
- `reports/master/MASTER_GAP_REGISTER.md`: PERF-3, PERF-5 and PERF-6.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `booking_items`, `bookings` and `leads` rows.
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

Pass 1 Design: Twelve literal steps, each file bound by its exact Git blob:
- the migration and its pgTAP files 207 and 208;
- the API surface test and the HTTP end-to-end check that follow the deliberate contract change;
- the regenerated database types and API contract;
- the plan, gap register and disposition records, each with its older header kept and naming SPEC-354;
- the permissions matrix canon.

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec354/PLAN-DECISION.md`. The design was built and proven in the isolated sandbox clone `proto354` at 779ab5352cc666cfc5d7eda11a3597e7db755eb5.

Pass 2 Adversarial Review: The rejected alternatives:
- SECURITY INVOKER with `app.item_financials` per row: 3,596 ms against 20 ms on 20,020 items, and the only invoker path to cost.
- Granting `authenticated` SELECT on `booking_items.cost_amount`: it undoes SPEC-139 for every caller.
- A new reporting view: an invoker view cannot read cost, and a definer view bypasses RLS without a key check.
- Guarding or summing in `apps/web`: it pages every row and a direct REST call bypasses the screen.
- A materialized summary: staleness, a refresh job and a new table for a read that is fast without one.

Other design choices:
- The one `VIEW_FINANCIAL_DOCUMENTS` check equals the RLS the key's holders already pass, and an equality invariant in pgTAP 207 holds every figure to `app.item_financials`.
- `app.workspace_dashboard` stays invoker, so RLS alone decides what each caller counts; pgTAP 208 holds each section to the four reads it replaces, read the old way as the same caller.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-08.

At the baseline, on the local stack at 283 migrations (Workbench `data/records/batch6/fe4/spec354/runtime/`):
- the probe measured 3,596 ms for the invoker per-row path and 20 ms for the definer sum on 20,020 items, with identical per-seller sums (`probe-item-financials-cost.log`);
- pgTAP 207 and 208 died on 42883 (`red-207_team_sales_performance_test.log`, `red-208_workspace_dashboard_test.log`).

On a fresh reset of `proto354` at 779ab5352cc666cfc5d7eda11a3597e7db755eb5 with the 12-path payload:
- the full pgTAP run passed 208 files and 4227 assertions (`test-db-2.log`), and the DATABASE smoke passed at 81 tables with 77 catalog types and 658 values (`verify-database-1.log`);
- the HTTP end-to-end check passed 62 of 62 (`verify-api-e2e-1.log`);
- Vitest passed 76 of 76, with typecheck, lint, Knip and the production build exit 0, and the end-to-end suite passed 122 of 122 (`fe-gates.log`);
- the stack is at 284 migrations, latest `20261208100000`, ledger fingerprint `7e0f185211ccedb54ecb6be8f767b9ed` (`proto-ledger.log`);
- the types diff against the database exits 0 (`proto-types-db-diff-final.log`);
- repository consistency reports only RECOVER-1 (`consistency-proto354-final.log`).

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-08 (`primary-preflight-read.log`):
- 283 migrations, latest `20261207100000`, ledger fingerprint `2b6b7bd7e401efbbb8a63317d393520d`, `20261208100000` absent;
- 81 public tables, `team_sales_performance` and `workspace_dashboard` absent, `VIEW_FINANCIAL_DOCUMENTS` present;
- zero rows in the four scoped tables, no scoped exclusive locks and no other client sessions.

Recheck live at the deployment boundary.

Selected Version: SPEC-354; selected: fix at their root the two read gaps the FE vision assessment found (PERF-5: nobody could read the team's sales, cost, gross profit, commission and company profit per seller, since authenticated holds no SELECT on the cost column and the invoker per-row path took 3,596 ms on 20,020 items; PERF-6: the workspace paged every row of four reads on each sign-in) by one migration that adds app.team_sales_performance, SECURITY DEFINER behind one VIEW_FINANCIAL_DOCUMENTS check in the caller's tenant with the formula of app.item_financials (20 ms on the same items), and app.workspace_dashboard, SECURITY INVOKER under the same RLS, each with one public invoker wrapper for authenticated only, with its two pgTAP tests, the updated API surface test and HTTP check, the regenerated types and API contract, the master registers and the canon, proven on the local stack (208 files and 4227 assertions, 62 of 62 HTTP checks, 122 of 122 end-to-end runs) and applied to Platinum Primary only under the recorded Gate 2, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front-end at its root

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `app.team_sales_performance` and its public wrapper | PostgREST, `apps/web/src/lib/database.types.ts`, the generated API contract, `scripts/verify_api_end_to_end.ps1` section 19b, pgTAP 207, canon 28 | WRITE | A holder of `VIEW_FINANCIAL_DOCUMENTS` with MFA reads per seller and currency; a seller without the key, the owner at aal1 and a session-less call are refused (42501); another tenant's owner sees only its own; the equality invariant with `app.item_financials` holds. |
| `app.workspace_dashboard` and its public wrapper | PostgREST, the types, the contract, section 19b, pgTAP 208, the workspace screen | WRITE | Invoker under RLS; each section equals the read it replaces for the owner and two employees in different departments; the session-less call returns nothing. |
| Two new public endpoints | pgTAP 53 and the client RPC count | WRITE | 99 pinned public functions; 95 client RPCs; types regenerated (the diff exits 0). |
| `app.item_financials`, the reporting views, the cost column privileges and RLS | `reporting.my_sales_performance`, booking item reads, SPEC-139 | UNAFFECTED | No definition, grant or policy changes; the full suite passes 208 files and 4227 assertions. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | PERF-5 and PERF-6 registered and fixed, the changed disposition rows updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 14 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 13 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 15 | Step 16 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 13 | Step 14 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 14 | Step 15 | Step 16 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: The database's row-level security, grants and column privileges, `app.authorize` with the role's MFA, `app.current_tenant_id`, `app.item_financials`, the public SECURITY INVOKER wrapper pattern, the pgTAP suite, and `.github/workflows/migration-ci.yml` and `.github/workflows/web-ci.yml`.

Added Property: A holder of `VIEW_FINANCIAL_DOCUMENTS`, with the MFA the key asks, reads the team's sales, cost, gross profit, commission and company profit per seller and currency of their own tenant in one bounded call whose figures equal `app.item_financials`; every other caller is refused. The workspace reads its figures in one call that returns exactly what the four reads it replaces return for the same caller. The suite fails any change that removes the key check, crosses a tenant or changes the formula.

Causal Negative: At the baseline pgTAP 207 and 208 die on 42883 because the functions do not exist (Workbench `data/records/batch6/fe4/spec354/runtime/red-207_team_sales_performance_test.log`, `red-208_workspace_dashboard_test.log`), and the only invoker path to the team's cost takes 3,596 ms on 20,020 items (`probe-item-financials-cost.log`). This change adds both functions.

Positive Test Design: pgTAP 207 and 208 pass their 20 and 16 assertions. The full suite passes 208 files and 4227 assertions. The HTTP check passes 62 of 62. Vitest passes 76 of 76, and the Playwright suite passes 122 of 122.

Negative Test Design:
- A seller without the key is refused, even with sales of their own.
- The owner at aal1 is refused: the key asks MFA.
- A session-less call is refused, and the workspace returns nothing without a session.
- Another tenant's owner sees none of this tenant's figures.
- An employee's workspace figures are narrowed by RLS to what the employee may read.
- Archived and cancelled items, the exclusive upper bound and an unknown branch contribute nothing.

Non-Empty Population Obligation: Before testing the refusals and sums, the tests establish:
- two tenants;
- an owner, two employees in different departments and branches, and another tenant's owner;
- customers, bookings and booking items with cost and commission in two currencies, including a loss-making, an archived, a cancelled and an older item;
- leads in several statuses and assignments.

Mutation Obligation: Removing the `app.authorize('VIEW_FINANCIAL_DOCUMENTS')` call in a rolled-back transaction must turn pgTAP 207's refusals red, and changing the commission or company-profit formula must break the equality invariant with `app.item_financials`.

Post-Implementation Proof Obligation: All of the following must hold:
- a fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints;
- the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures;
- the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261208100000_team_sales_and_dashboard_in_one_call.sql` contains `-- A finance holder reads the team's sales, cost, profit and commission per seller; the workspace reads its`; if so record Already Applied when its Git blob is 69b06e7b461ba651d8d9f4716bd8109521002485, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the G6/G11 migration: app.team_sales_performance (SECURITY DEFINER, one VIEW_FINANCIAL_DOCUMENTS check, the caller's tenant, the formula of app.item_financials) and app.workspace_dashboard (SECURITY INVOKER under RLS), each with one public invoker wrapper for authenticated only), and change nothing else:

   ```text
   -- A finance holder reads the team's sales, cost, profit and commission per seller; the workspace reads its
   -- figures in one call.
   --
   -- FOUND / MEASURED (local stack at 779ab53, 283 migrations, SPEC-354 gaps G6 and G11; pgTAP 207 and 208 red
   -- before this migration, logs in the SPEC-354 decision folder):
   --   * G6. A seller reads their own results (`reporting.my_sales_performance`, SPEC-159), but nobody could read
   --     the team's: no view or RPC summed sales, cost, gross profit, commission and company profit per seller.
   --     Built over `app.item_financials` per row, the sum ran the function once per item: 3,596 ms on 20,020
   --     items for a ceo. `authenticated` holds no SELECT on `booking_items.cost_amount` (SPEC-139), so an
   --     invoker report cannot read the columns directly.
   --   * G11. The workspace's figures were read through `lead_performance`, `booking_pipeline`, `sales_activity`
   --     and `booking_items`, every row paged to the client (`everyRow`): four to five reads that grow with the
   --     tenant's history on every sign-in.
   --
   -- THE SHAPE.
   --   * `app.team_sales_performance(p_from, p_to, p_branch_id)`: SECURITY DEFINER, asks VIEW_FINANCIAL_DOCUMENTS
   --     once through `app.authorize` (which also asks the role's MFA), keeps the caller's tenant, and sums the
   --     items sold in [p_from, p_to) (a null bound is open) per seller and currency, excluding archived,
   --     cancelled and no-show items exactly as `my_sales_performance` does. The per-item arithmetic is
   --     `app.item_financials`'s, written over the columns: cost = coalesce(cost, 0); gross = selling - cost;
   --     commission = round(greatest(gross, 0) * coalesce(rate, 0), 2); company profit = gross - commission.
   --     pgTAP 207 holds the two equal on the same items. 20 ms on the same 20,020 items.
   --   * `app.workspace_dashboard(p_sales_since, p_activity_since)`: SECURITY INVOKER, so RLS decides exactly as it
   --     does for the four reads it replaces. One row per figure: `lead` per status (count, the caller's count,
   --     expected value), `sale` per currency (the caller's items since p_sales_since, under
   --     `my_sales_performance`'s filter), `booking` per status (not archived) and `activity` per UTC day since
   --     p_activity_since (bookings created, not archived). The client keeps its own month start (business zone)
   --     and chart days, and passes them.
   --   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
   --
   -- DERIVED: pgTAP 207 and 208 green; the endpoint list (53) and the function counts move by two.
   --
   -- NOT CHANGED: `app.item_financials`, the reporting views and their grants, every column privilege
   -- (`cost_amount` and `commission_rate` stay unreadable to `authenticated`), RLS and every existing refusal.
   -- Deferred, owner Claude: a department manager's view of their own team without VIEW_FINANCIAL_DOCUMENTS
   -- (trigger: an owner decision that managers see their team's margin; containment: the RPC refuses them).

   create or replace function app.team_sales_performance(
       p_from timestamptz default null,
       p_to timestamptz default null,
       p_branch_id uuid default null)
   returns table(
       sales_owner_user_id uuid,
       seller_name text,
       currency_code text,
       item_count bigint,
       selling_total numeric,
       cost_total numeric,
       gross_profit numeric,
       commission_total numeric,
       company_profit numeric)
   language plpgsql
   stable
   security definer
   set search_path to ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = '42501';
       end if;

       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       return query
       select bi.sales_owner_user_id,
              max(u.full_name),
              bi.currency_code,
              count(*),
              sum(coalesce(bi.selling_amount, 0)),
              sum(coalesce(bi.cost_amount, 0)),
              sum(v.gross),
              sum(v.commission),
              sum(v.gross - v.commission)
       from public.booking_items bi
       cross join lateral (
           select coalesce(bi.selling_amount, 0) - coalesce(bi.cost_amount, 0) as gross
       ) g
       cross join lateral (
           select g.gross, round(greatest(g.gross, 0) * coalesce(bi.commission_rate, 0), 2) as commission
       ) v
       left join public.users u on u.id = bi.sales_owner_user_id and u.tenant_id = v_tenant
       where bi.tenant_id = v_tenant
         and bi.is_archived = false
         and bi.base_status_code <> all (array['cancelled', 'no_show'])
         and (p_from is null or bi.created_at >= p_from)
         and (p_to is null or bi.created_at < p_to)
         and (p_branch_id is null or bi.sales_owner_branch_id = p_branch_id)
       group by bi.sales_owner_user_id, bi.currency_code
       order by sum(coalesce(bi.selling_amount, 0)) desc, bi.sales_owner_user_id, bi.currency_code;
   end;
   $function$;

   revoke execute on function app.team_sales_performance(timestamptz, timestamptz, uuid) from public, anon;
   grant execute on function app.team_sales_performance(timestamptz, timestamptz, uuid) to authenticated;

   create or replace function public.team_sales_performance(
       p_from timestamptz default null,
       p_to timestamptz default null,
       p_branch_id uuid default null)
   returns table(
       sales_owner_user_id uuid,
       seller_name text,
       currency_code text,
       item_count bigint,
       selling_total numeric,
       cost_total numeric,
       gross_profit numeric,
       commission_total numeric,
       company_profit numeric)
   language sql
   set search_path to ''
   as $function$ select * from app.team_sales_performance(p_from => p_from, p_to => p_to, p_branch_id => p_branch_id); $function$;

   revoke execute on function public.team_sales_performance(timestamptz, timestamptz, uuid) from public, anon, authenticated;
   grant execute on function public.team_sales_performance(timestamptz, timestamptz, uuid) to authenticated;

   create or replace function app.workspace_dashboard(
       p_sales_since timestamptz,
       p_activity_since date)
   returns table(
       section text,
       code text,
       day date,
       item_count bigint,
       mine_count bigint,
       amount numeric)
   language sql
   stable
   set search_path to ''
   as $function$
       select 'lead', l.lead_status_code, null::date, count(*),
              count(*) filter (where l.owner_user_id = app.current_user_id()),
              coalesce(sum(l.expected_value), 0)
       from public.leads l
       group by l.lead_status_code
       union all
       select 'sale', bi.currency_code, null::date, count(*), count(*), sum(coalesce(bi.selling_amount, 0))
       from public.booking_items bi
       where bi.sales_owner_user_id = app.current_user_id()
         and bi.is_archived = false
         and bi.base_status_code <> all (array['cancelled', 'no_show'])
         and bi.created_at >= p_sales_since
       group by bi.currency_code
       union all
       select 'booking', b.booking_status_code, null::date, count(*),
              count(*) filter (where b.owner_user_id = app.current_user_id()), null::numeric
       from public.bookings b
       where not b.is_archived
       group by b.booking_status_code
       union all
       select 'activity', null::text, b.created_at::date, count(*),
              count(*) filter (where b.owner_user_id = app.current_user_id()), null::numeric
       from public.bookings b
       where not b.is_archived
         and b.created_at::date >= p_activity_since
       group by b.created_at::date
   $function$;

   revoke execute on function app.workspace_dashboard(timestamptz, date) from public, anon;
   grant execute on function app.workspace_dashboard(timestamptz, date) to authenticated;

   create or replace function public.workspace_dashboard(
       p_sales_since timestamptz,
       p_activity_since date)
   returns table(
       section text,
       code text,
       day date,
       item_count bigint,
       mine_count bigint,
       amount numeric)
   language sql
   set search_path to ''
   as $function$ select * from app.workspace_dashboard(p_sales_since => p_sales_since, p_activity_since => p_activity_since); $function$;

   revoke execute on function public.workspace_dashboard(timestamptz, date) from public, anon, authenticated;
   grant execute on function public.workspace_dashboard(timestamptz, date) to authenticated;
   ```

   The resulting file's Git blob is 69b06e7b461ba651d8d9f4716bd8109521002485.

2. Check whether `supabase/tests/207_team_sales_performance_test.sql` contains `-- pgTAP: a holder of VIEW_FINANCIAL_DOCUMENTS reads the team's sales, cost, gross profit, commission and comp`; if so record Already Applied when its Git blob is ce628034301f926dcc629c6a7b73b8fd75b7aaaf, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of the team's sales: the key, MFA and session refusals, the figures per seller and currency, the window and branch filters, tenancy and the equality invariant with app.item_financials), and change nothing else:

   ```text
   -- pgTAP: a holder of VIEW_FINANCIAL_DOCUMENTS reads the team's sales, cost, gross profit, commission and company
   -- profit per seller and currency in one call, on exactly the items and the arithmetic a seller's own report uses,
   -- inside the caller's tenant only (SPEC-354, G6).
   --
   -- FOUND: no view or RPC summed the team's results; a report built over app.item_financials per row took 3,596 ms
   -- on 20,020 items, and authenticated holds no SELECT on booking_items.cost_amount.
   --
   -- ATTACK-CLASSES: TENANT AUTH STATE OBSERVABILITY
   -- The surface (definer app function, invoker wrapper, authenticated only), an employee who sells but holds no
   -- VIEW_FINANCIAL_DOCUMENTS, the owner without MFA, the session-less call, the totals and the negative-gross item,
   -- one row per currency, archived and cancelled items left out, the half-open window, the branch filter, the
   -- invariant against app.item_financials on the same items, and another tenant's owner.
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(20);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;

   insert into auth.users (id, email) values
     ('c2070000-0000-0000-0000-0000000000a1','owner207@example.com'),
     ('c2070000-0000-0000-0000-0000000000a2','empa207@example.com'),
     ('c2070000-0000-0000-0000-0000000000a3','empb207@example.com'),
     ('c2070000-0000-0000-0000-0000000000b1','rival207@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2070000-0000-0000-0000-000000000001','Team Travel','team-travel-207','active'),
     ('c2070000-0000-0000-0000-000000000002','Rival Travel','rival-travel-207','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-000000000001','Aswan','aswan'),
     ('c2070000-0000-0000-0000-00000000000b','c2070000-0000-0000-0000-000000000001','Hurghada','hurghada'),
     ('c2070000-0000-0000-0000-00000000000c','c2070000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2070000-0000-0000-0000-0000000000c1','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2070000-0000-0000-0000-0000000000c2','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-00000000000b','sales','Hurghada Sales'),
     ('c2070000-0000-0000-0000-0000000000c3','c2070000-0000-0000-0000-000000000002','c2070000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2070000-0000-0000-0000-000000000011','c2070000-0000-0000-0000-000000000001','Owner','owner207@example.com',true,'c2070000-0000-0000-0000-0000000000a1'),
     ('c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-000000000001','Emp A','empa207@example.com',true,'c2070000-0000-0000-0000-0000000000a2'),
     ('c2070000-0000-0000-0000-000000000013','c2070000-0000-0000-0000-000000000001','Emp B','empb207@example.com',true,'c2070000-0000-0000-0000-0000000000a3'),
     ('c2070000-0000-0000-0000-000000000021','c2070000-0000-0000-0000-000000000002','Rival','rival207@example.com',true,'c2070000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select v.tid, v.uid, v.bid, v.did, true
   from (values ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000011'::uuid,'c2070000-0000-0000-0000-00000000000a'::uuid,'c2070000-0000-0000-0000-0000000000c1'::uuid),
                ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000012'::uuid,'c2070000-0000-0000-0000-00000000000a'::uuid,'c2070000-0000-0000-0000-0000000000c1'::uuid),
                ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000013'::uuid,'c2070000-0000-0000-0000-00000000000b'::uuid,'c2070000-0000-0000-0000-0000000000c2'::uuid),
                ('c2070000-0000-0000-0000-000000000002'::uuid,'c2070000-0000-0000-0000-000000000021'::uuid,'c2070000-0000-0000-0000-00000000000c'::uuid,'c2070000-0000-0000-0000-0000000000c3'::uuid)) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-000000000013'::uuid,'employee'),
                ('c2070000-0000-0000-0000-000000000002'::uuid,'c2070000-0000-0000-0000-000000000021'::uuid,'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2070000-0000-0000-0000-0000000000d1','c2070000-0000-0000-0000-000000000001','person','Team Customer'),
     ('c2070000-0000-0000-0000-0000000000d2','c2070000-0000-0000-0000-000000000002','person','Rival Customer');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2070000-0000-0000-0000-0000000000f1','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-00000000000a',
      'c2070000-0000-0000-0000-0000000000c1','c2070000-0000-0000-0000-0000000000d1','confirmed','Team Booking','F207-REF-1',
      'c2070000-0000-0000-0000-000000000012'),
     ('c2070000-0000-0000-0000-0000000000f2','c2070000-0000-0000-0000-000000000002','c2070000-0000-0000-0000-00000000000c',
      'c2070000-0000-0000-0000-0000000000c3','c2070000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F207-REF-2',
      'c2070000-0000-0000-0000-000000000021');

   -- Emp A sells from Aswan, Emp B from Hurghada. The commission rate is always the tenant default (a trigger).
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
       selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
       sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
   select v.id, v.tid, v.bid, 'hotel', v.st, v.cur, v.sell, v.cost, v.uid, v.br, v.dep, v.uid, v.br, v.dep
   from (values
     ('c2070000-0000-0000-0000-000000000101'::uuid,'c2070000-0000-0000-0000-000000000001'::uuid,'c2070000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',2000::numeric,1000::numeric,'c2070000-0000-0000-0000-000000000012'::uuid,'c2070000-0000-0000-0000-00000000000a'::uuid,'c2070000-0000-0000-0000-0000000000c1'::uuid),
     ('c2070000-0000-0000-0000-000000000102','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','USD',400,250,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
     ('c2070000-0000-0000-0000-000000000103','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','cancelled','EGP',9000,1000,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
     ('c2070000-0000-0000-0000-000000000104','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','EGP',8000,1000,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
     ('c2070000-0000-0000-0000-000000000105','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','EGP',300,100,'c2070000-0000-0000-0000-000000000012','c2070000-0000-0000-0000-00000000000a','c2070000-0000-0000-0000-0000000000c1'),
     ('c2070000-0000-0000-0000-000000000106','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','pending','EGP',1700,700,'c2070000-0000-0000-0000-000000000013','c2070000-0000-0000-0000-00000000000b','c2070000-0000-0000-0000-0000000000c2'),
     ('c2070000-0000-0000-0000-000000000107','c2070000-0000-0000-0000-000000000001','c2070000-0000-0000-0000-0000000000f1','confirmed','EGP',500,800,'c2070000-0000-0000-0000-000000000013','c2070000-0000-0000-0000-00000000000b','c2070000-0000-0000-0000-0000000000c2'),
     ('c2070000-0000-0000-0000-000000000201','c2070000-0000-0000-0000-000000000002','c2070000-0000-0000-0000-0000000000f2','confirmed','EGP',600,100,'c2070000-0000-0000-0000-000000000021','c2070000-0000-0000-0000-00000000000c','c2070000-0000-0000-0000-0000000000c3')
   ) as v(id, tid, bid, st, cur, sell, cost, uid, br, dep);
   update public.booking_items set is_archived = true where id = 'c2070000-0000-0000-0000-000000000104';
   update public.booking_items set created_at = '2026-01-15 10:00:00+00' where id = 'c2070000-0000-0000-0000-000000000105';

   -- The surface.
   select ok((select p.prosecdef from pg_proc p where p.oid = 'app.team_sales_performance(timestamptz,timestamptz,uuid)'::regprocedure),
             'the app function is SECURITY DEFINER: it reads cost the caller''s grants do not');
   select ok(not (select p.prosecdef from pg_proc p where p.oid = 'public.team_sales_performance(timestamptz,timestamptz,uuid)'::regprocedure),
             'the public wrapper is SECURITY INVOKER');
   select ok(has_function_privilege('authenticated', 'public.team_sales_performance(timestamptz,timestamptz,uuid)', 'execute')
             and not has_function_privilege('anon', 'public.team_sales_performance(timestamptz,timestamptz,uuid)', 'execute')
             and not has_function_privilege('anon', 'app.team_sales_performance(timestamptz,timestamptz,uuid)', 'execute'),
             'authenticated may call it and anon may not');

   -- A seller without VIEW_FINANCIAL_DOCUMENTS.
   select pg_temp.as_user('c2070000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select * from public.team_sales_performance() $$,
                    '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'a seller reads no team results, not even with sales of their own');

   -- The owner without the second factor.
   reset role;
   select pg_temp.as_user('c2070000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select * from public.team_sales_performance() $$,
                    '42501', 'multi-factor authentication required for this role', 'the owner at aal1 is refused: the key asks MFA');

   -- No session.
   reset role;
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select * from public.team_sales_performance() $$,
                    '42501', 'no active tenant for caller', 'a call with no session is refused');

   -- The owner with MFA.
   reset role;
   select pg_temp.as_user('c2070000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select is((select count(*)::int || '|' || sum(item_count)::int from public.team_sales_performance()),
             '3|5', 'three seller-currency rows over the five live items: archived and cancelled items are left out');
   select is((select string_agg(currency_code, ',' order by currency_code) from public.team_sales_performance()
               where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000012'),
             'EGP,USD', 'each currency is its own row, never mixed');
   select is((select seller_name from public.team_sales_performance()
               where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000012' limit 1),
             'Emp A', 'the row names the seller');
   select is((select trim_scale(selling_total) || '|' || trim_scale(cost_total) || '|' || trim_scale(gross_profit) || '|' || trim_scale(commission_total) || '|' || trim_scale(company_profit)
                from public.team_sales_performance(p_from => '2026-06-01')
               where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000012' and currency_code = 'EGP'),
             '2000|1000|1000|100|900', 'Emp A''s EGP sales since June: selling, cost, gross, commission and company profit');
   select is((select trim_scale(selling_total) || '|' || trim_scale(cost_total) || '|' || trim_scale(gross_profit) || '|' || trim_scale(commission_total) || '|' || trim_scale(company_profit)
                from public.team_sales_performance()
               where sales_owner_user_id = 'c2070000-0000-0000-0000-000000000013'),
             '2200|1500|700|100|600', 'a loss-making item lowers gross profit and earns no commission');
   select is((select item_count::int || '|' || trim_scale(selling_total)
                from public.team_sales_performance(p_from => '2026-01-01', p_to => '2026-02-01')),
             '1|300', 'the window [from, to) holds only the item sold in January');
   select is((select count(*)::int from public.team_sales_performance(p_to => '2026-01-15 10:00:00+00')),
             0, 'the upper bound is exclusive');
   select is((select string_agg(sales_owner_user_id::text, ',')
                from public.team_sales_performance(p_branch_id => 'c2070000-0000-0000-0000-00000000000b')),
             'c2070000-0000-0000-0000-000000000013', 'a branch filter keeps the sellers of that branch only');
   select is((select count(*)::int from public.team_sales_performance(p_branch_id => gen_random_uuid())),
             0, 'an unknown branch returns nothing');

   -- The invariant: the same items through app.item_financials, row by row, give the same sums.
   select set_eq(
     $$ select sales_owner_user_id, currency_code, item_count, selling_total, cost_total, gross_profit, commission_total, company_profit
          from public.team_sales_performance() $$,
     $$ select bi.sales_owner_user_id, bi.currency_code, count(*) as item_count, sum(coalesce(bi.selling_amount, 0)) as selling_total,
               sum(f.cost_amount) as cost_total, sum(f.profit) as gross_profit, sum(f.commission_amount) as commission_total,
               sum(f.company_profit) as company_profit
          from public.booking_items bi
          cross join lateral app.item_financials(bi.id) f
         where not bi.is_archived and bi.base_status_code <> all (array['cancelled','no_show'])
         group by bi.sales_owner_user_id, bi.currency_code $$,
     'every figure equals the sum of app.item_financials over the same items');
   select is((select bool_and(f.permitted) from public.booking_items bi cross join lateral app.item_financials(bi.id) f),
             true, 'and the invariant was read with item_financials permitting every item');

   -- Another tenant's owner.
   reset role;
   select pg_temp.as_user('c2070000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is((select string_agg(sales_owner_user_id::text || '|' || trim_scale(selling_total), ',') from public.team_sales_performance()),
             'c2070000-0000-0000-0000-000000000021|600', 'another tenant''s owner reads only their own tenant');
   select is((select count(*)::int from public.team_sales_performance(p_branch_id => 'c2070000-0000-0000-0000-00000000000a')),
             0, 'and naming our branch reads none of ours');

   reset role;
   select is((select commission_rate from public.booking_items where id = 'c2070000-0000-0000-0000-000000000101'),
             app.commission_rate_default(), 'the fixture''s commission rate is the derived default the arithmetic uses');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is ce628034301f926dcc629c6a7b73b8fd75b7aaaf.

3. Check whether `supabase/tests/208_workspace_dashboard_test.sql` contains `-- pgTAP: the workspace reads its figures in one call that returns exactly what the four reads it replaces ret`; if so record Already Applied when its Git blob is 7707b3468befa261f892c2565b63d605725af0b9, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the pgTAP test of the workspace figures: each section equals the read it replaces for the owner and two employees under RLS, the bounds and tenancy), and change nothing else:

   ```text
   -- pgTAP: the workspace reads its figures in one call that returns exactly what the four reads it replaces return
   -- for the same caller: lead_performance, the caller's sold items, booking_pipeline and sales_activity, under the
   -- same RLS (SPEC-354, G11).
   --
   -- FOUND: the workspace paged every row of four reporting reads to the client on each sign-in (everyRow), so the
   -- dashboard grew with the tenant's history.
   --
   -- ATTACK-CLASSES: TENANT AUTH OBSERVABILITY
   -- The surface (invoker app function and wrapper, authenticated only), the session-less call, the owner, two
   -- employees in different departments (RLS narrows each), the month and day bounds, the caller's own counts, and
   -- another tenant's owner.
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(16);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   -- The same figures read the old way, as the caller: the reference every RPC row is held to.
   create function pg_temp.old_reads(p_sales_since timestamptz, p_activity_since date)
   returns table(section text, code text, day date, item_count bigint, mine_count bigint, amount numeric)
   language sql as $$
     select 'lead'::text, lp.lead_status_code, null::date, sum(lp.lead_count)::bigint,
            coalesce(sum(lp.lead_count) filter (where lp.owner_user_id = app.current_user_id()), 0)::bigint,
            sum(lp.expected_value_total)
       from public.lead_performance lp group by lp.lead_status_code
     union all
     select 'sale', bi.currency_code, null::date, count(*), count(*), sum(coalesce(bi.selling_amount, 0))
       from public.booking_items bi
      where bi.sales_owner_user_id = app.current_user_id() and not bi.is_archived
        and bi.base_status_code <> all (array['cancelled','no_show']) and bi.created_at >= p_sales_since
      group by bi.currency_code
     union all
     select 'booking', bp.booking_status_code, null::date, sum(bp.booking_count)::bigint,
            coalesce(sum(bp.booking_count) filter (where bp.owner_user_id = app.current_user_id()), 0)::bigint, null::numeric
       from public.booking_pipeline bp group by bp.booking_status_code
     union all
     select 'activity', null::text, sa.activity_date, sum(sa.bookings_created)::bigint,
            coalesce(sum(sa.bookings_created) filter (where sa.owner_user_id = app.current_user_id()), 0)::bigint, null::numeric
       from public.sales_activity sa where sa.activity_date >= p_activity_since group by sa.activity_date
   $$;

   insert into auth.users (id, email) values
     ('c2080000-0000-0000-0000-0000000000a1','owner208@example.com'),
     ('c2080000-0000-0000-0000-0000000000a2','empa208@example.com'),
     ('c2080000-0000-0000-0000-0000000000a3','empb208@example.com'),
     ('c2080000-0000-0000-0000-0000000000b1','rival208@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2080000-0000-0000-0000-000000000001','Desk Travel','desk-travel-208','active'),
     ('c2080000-0000-0000-0000-000000000002','Rival Travel','rival-travel-208','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-000000000001','Aswan','aswan'),
     ('c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-000000000001','Hurghada','hurghada'),
     ('c2080000-0000-0000-0000-00000000000c','c2080000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2080000-0000-0000-0000-0000000000c1','c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2080000-0000-0000-0000-0000000000c2','c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-00000000000b','sales','Hurghada Sales'),
     ('c2080000-0000-0000-0000-0000000000c3','c2080000-0000-0000-0000-000000000002','c2080000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2080000-0000-0000-0000-000000000011','c2080000-0000-0000-0000-000000000001','Owner','owner208@example.com',true,'c2080000-0000-0000-0000-0000000000a1'),
     ('c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-000000000001','Emp A','empa208@example.com',true,'c2080000-0000-0000-0000-0000000000a2'),
     ('c2080000-0000-0000-0000-000000000013','c2080000-0000-0000-0000-000000000001','Emp B','empb208@example.com',true,'c2080000-0000-0000-0000-0000000000a3'),
     ('c2080000-0000-0000-0000-000000000021','c2080000-0000-0000-0000-000000000002','Rival','rival208@example.com',true,'c2080000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select v.tid, v.uid, v.bid, v.did, true
   from (values ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000011'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid),
                ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000012'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid),
                ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000013'::uuid,'c2080000-0000-0000-0000-00000000000b'::uuid,'c2080000-0000-0000-0000-0000000000c2'::uuid),
                ('c2080000-0000-0000-0000-000000000002'::uuid,'c2080000-0000-0000-0000-000000000021'::uuid,'c2080000-0000-0000-0000-00000000000c'::uuid,'c2080000-0000-0000-0000-0000000000c3'::uuid)) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2080000-0000-0000-0000-000000000001'::uuid,'c2080000-0000-0000-0000-000000000013'::uuid,'employee'),
                ('c2080000-0000-0000-0000-000000000002'::uuid,'c2080000-0000-0000-0000-000000000021'::uuid,'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   -- Leads: one unassigned in Aswan, one handled by Emp A in Aswan, one by Emp B in Hurghada.
   insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title, expected_value)
   select v.id, 'c2080000-0000-0000-0000-000000000001', v.br, v.dep, 'direct_call', 'new', v.title, v.ev
   from (values ('c2080000-0000-0000-0000-0000000000e1'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid,'Open Lead',1000::numeric),
                ('c2080000-0000-0000-0000-0000000000e2','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','Emp A Lead',500),
                ('c2080000-0000-0000-0000-0000000000e3','c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-0000000000c2','Emp B Lead',200)) as v(id, br, dep, title, ev);
   insert into public.lead_assignments (tenant_id, lead_id, assigned_user_id, is_current) values
     ('c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-0000000000e2','c2080000-0000-0000-0000-000000000012',true),
     ('c2080000-0000-0000-0000-000000000001','c2080000-0000-0000-0000-0000000000e3','c2080000-0000-0000-0000-000000000013',true);
   update public.leads set assigned_user_id = 'c2080000-0000-0000-0000-000000000012', owner_user_id = 'c2080000-0000-0000-0000-000000000012', lead_status_code = 'assigned'
    where id = 'c2080000-0000-0000-0000-0000000000e2';
   update public.leads set assigned_user_id = 'c2080000-0000-0000-0000-000000000013', owner_user_id = 'c2080000-0000-0000-0000-000000000013', lead_status_code = 'assigned'
    where id = 'c2080000-0000-0000-0000-0000000000e3';

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2080000-0000-0000-0000-0000000000d1','c2080000-0000-0000-0000-000000000001','person','Desk Customer');
   -- Bookings: f1, f2 Emp A's in Aswan today; f3 Emp B's in Hurghada today; f4 Emp A's archived; f5 Emp A's, 60 days old.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id)
   select v.id, 'c2080000-0000-0000-0000-000000000001', v.br, v.dep, 'c2080000-0000-0000-0000-0000000000d1', v.st, v.ref, v.ref, v.uid
   from (values ('c2080000-0000-0000-0000-0000000000f1'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid,'confirmed','F208-1','c2080000-0000-0000-0000-000000000012'::uuid),
                ('c2080000-0000-0000-0000-0000000000f2','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','draft','F208-2','c2080000-0000-0000-0000-000000000012'),
                ('c2080000-0000-0000-0000-0000000000f3','c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-0000000000c2','confirmed','F208-3','c2080000-0000-0000-0000-000000000013'),
                ('c2080000-0000-0000-0000-0000000000f4','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','confirmed','F208-4','c2080000-0000-0000-0000-000000000012'),
                ('c2080000-0000-0000-0000-0000000000f5','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1','confirmed','F208-5','c2080000-0000-0000-0000-000000000012')) as v(id, br, dep, st, ref, uid);
   update public.bookings set is_archived = true where id = 'c2080000-0000-0000-0000-0000000000f4';
   update public.bookings set created_at = now() - interval '60 days' where id = 'c2080000-0000-0000-0000-0000000000f5';

   -- Sold items: Emp A EGP and USD this month, an EGP item 40 days old and a cancelled one; Emp B one EGP item.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
       selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
       sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
   select v.id, 'c2080000-0000-0000-0000-000000000001', v.bid, 'hotel', v.st, v.cur, v.sell, 0, v.uid, v.br, v.dep, v.uid, v.br, v.dep
   from (values
     ('c2080000-0000-0000-0000-000000000101'::uuid,'c2080000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',1000::numeric,'c2080000-0000-0000-0000-000000000012'::uuid,'c2080000-0000-0000-0000-00000000000a'::uuid,'c2080000-0000-0000-0000-0000000000c1'::uuid),
     ('c2080000-0000-0000-0000-000000000102','c2080000-0000-0000-0000-0000000000f1','confirmed','USD',50,'c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1'),
     ('c2080000-0000-0000-0000-000000000103','c2080000-0000-0000-0000-0000000000f2','confirmed','EGP',700,'c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1'),
     ('c2080000-0000-0000-0000-000000000104','c2080000-0000-0000-0000-0000000000f2','cancelled','EGP',9000,'c2080000-0000-0000-0000-000000000012','c2080000-0000-0000-0000-00000000000a','c2080000-0000-0000-0000-0000000000c1'),
     ('c2080000-0000-0000-0000-000000000105','c2080000-0000-0000-0000-0000000000f3','confirmed','EGP',300,'c2080000-0000-0000-0000-000000000013','c2080000-0000-0000-0000-00000000000b','c2080000-0000-0000-0000-0000000000c2')
   ) as v(id, bid, st, cur, sell, uid, br, dep);
   update public.booking_items set created_at = now() - interval '40 days' where id = 'c2080000-0000-0000-0000-000000000103';

   -- The surface.
   select ok(not (select p.prosecdef from pg_proc p where p.oid = 'app.workspace_dashboard(timestamptz,date)'::regprocedure)
             and not (select p.prosecdef from pg_proc p where p.oid = 'public.workspace_dashboard(timestamptz,date)'::regprocedure),
             'both functions are SECURITY INVOKER: RLS decides as it does for the reads they replace');
   select ok(has_function_privilege('authenticated', 'public.workspace_dashboard(timestamptz,date)', 'execute')
             and not has_function_privilege('anon', 'public.workspace_dashboard(timestamptz,date)', 'execute')
             and not has_function_privilege('anon', 'app.workspace_dashboard(timestamptz,date)', 'execute'),
             'authenticated may call it and anon may not');

   -- No session: nothing.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select is((select count(*)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29)),
             0, 'a call with no session reads no figure');

   -- The owner.
   reset role;
   select pg_temp.as_user('c2080000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select set_eq($$ select * from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) $$,
                 $$ select * from pg_temp.old_reads(date_trunc('month', now()), current_date - 29) $$,
                 'the owner''s figures equal the four old reads, row for row');
   select is((select string_agg(code || '|' || item_count || '|' || mine_count || '|' || trim_scale(amount), ',' order by code)
                from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'lead'),
             'assigned|2|0|700,new|1|0|1000', 'leads per status with their expected value');
   select is((select string_agg(code || '|' || item_count, ',' order by code)
                from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'booking'),
             'confirmed|3,draft|1', 'bookings per status, the archived one left out');
   select is((select string_agg(day::text || '|' || item_count, ',')
                from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'activity'),
             current_date::text || '|3', 'activity counts the days in range only, the archived and the 60-day-old booking left out');
   select is((select count(*)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
             0, 'the owner sold nothing, so no sale row');

   -- Emp A.
   reset role;
   select pg_temp.as_user('c2080000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select set_eq($$ select * from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) $$,
                 $$ select * from pg_temp.old_reads(date_trunc('month', now()), current_date - 29) $$,
                 'Emp A''s figures equal the four old reads under Emp A''s RLS');
   select is((select string_agg(code || '|' || item_count || '|' || trim_scale(amount), ',' order by code)
                from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
             'EGP|1|1000,USD|1|50', 'Emp A''s sales this month per currency: the old and the cancelled item left out');
   select ok((select coalesce(sum(item_count), 0) from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'lead')
             < 3, 'RLS narrows Emp A''s leads below the owner''s three');
   select is((select sum(mine_count)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'lead'),
             1, 'Emp A''s own lead count is one');
   select is((select sum(item_count)::int from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
             2, 'a later sales bound changes the sale rows only by the bound');

   -- Emp B, another department.
   reset role;
   select pg_temp.as_user('c2080000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select set_eq($$ select * from public.workspace_dashboard(now() - interval '90 days', current_date - 89) $$,
                 $$ select * from pg_temp.old_reads(now() - interval '90 days', current_date - 89) $$,
                 'Emp B''s figures equal the old reads, with wider bounds too');
   select is((select string_agg(code || '|' || item_count || '|' || trim_scale(amount), ',')
                from public.workspace_dashboard(date_trunc('month', now()), current_date - 29) where section = 'sale'),
             'EGP|1|300', 'Emp B reads only their own sale');

   -- Another tenant's owner.
   reset role;
   select pg_temp.as_user('c2080000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is((select count(*)::int from public.workspace_dashboard(now() - interval '365 days', current_date - 365)),
             0, 'another tenant''s owner reads none of our figures');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 7707b3468befa261f892c2565b63d605725af0b9.

4. Check whether `supabase/tests/53_api_surface_test.sql` contains `-- SPEC-354 (2026-12-08): the team's sales and commission per seller and currency (G6), behind`; if so record Already Applied when its Git blob is cc95abeb0bccb79c14c8f58cdbab9011817c93b8, and otherwise stop and report. Otherwise make exactly these 3 edits (the API surface test counting the two new endpoints (99 public functions)), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       ('update_tenant_user');
   ```
   insert
   ```text
   -- SPEC-354 (2026-12-08): the team's sales and commission per seller and currency (G6), behind
   -- VIEW_FINANCIAL_DOCUMENTS inside a SECURITY DEFINER app function, and the workspace figures in one
   -- SECURITY INVOKER call over the same RLS as the four reads it replaces (G11).
   insert into _expected_endpoints (name) values
       ('team_sales_performance'),
       ('workspace_dashboard');
   ```

   b) replace the line
   ```text
     97,
   ```
   with
   ```text
     99,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 97 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 99 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is cc95abeb0bccb79c14c8f58cdbab9011817c93b8.

5. Check whether `scripts/verify_api_end_to_end.ps1` contains `# 19b. THE TEAM'S SALES AND THE WORKSPACE FIGURES (SPEC-354). The owner reads the team's sales and`; if so record Already Applied when its Git blob is 8bd7f485e6028fbd49576712b62b68a7aabd7468, and otherwise stop and report. Otherwise make exactly this one edit (the HTTP end-to-end check of both reads with a real JWT), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Check "the owner ends that posting over HTTP" (($r.StatusCode -lt 300) -and $ended -eq 'true') "$($r.StatusCode) ended=$ended $($r.Content)"

   ```
   insert
   ```text
   # =============================================================================================
   # 19b. THE TEAM'S SALES AND THE WORKSPACE FIGURES (SPEC-354). The owner reads the team's sales and
   #      commission per seller over HTTP only with VIEW_FINANCIAL_DOCUMENTS and MFA; the employee and
   #      an owner without MFA are refused; the rival agency sees none of it. The workspace figures come
   #      back in one call, scoped by the same row-level security as the reads they replace.
   # =============================================================================================
   Write-Host "`n-- team sales and workspace figures --"
   $r = Rpc $jwtOwner 'team_sales_performance' @{}
   $team = @(Val $r)
   Check "the owner reads the team's sales and commission over HTTP" (($r.StatusCode -eq 200) -and $team.Count -eq 1) "$($r.StatusCode) rows=$($team.Count) $($r.Content)"
   if ($team.Count -eq 1) {
       $row = $team[0]
       Check "...one seller, the employee, with the same money as their own report" (($row.sales_owner_user_id -eq '0a710000-0000-0000-0000-00000000aa04') -and ([decimal]$row.selling_total -eq 36000) -and ([decimal]$row.cost_total -eq 30000) -and ([decimal]$row.gross_profit -eq 6000) -and ([decimal]$row.commission_total -eq 600) -and ([decimal]$row.company_profit -eq 5400)) "$($r.Content)"
   }
   $r = Rpc $jwtEmp 'team_sales_performance' @{}
   Check "the employee cannot read the team's sales" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $jwtOwnerNoMfa = New-UserJwt $AU_OWNER $false
   $r = Rpc $jwtOwnerNoMfa 'team_sales_performance' @{}
   Check "...nor can the owner without MFA" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Rpc $jwtOther 'team_sales_performance' @{}
   Check "the rival agency's owner sees none of this agency's sales" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"

   $since = (Get-Date).ToUniversalTime().AddDays(-1).ToString('o')
   $day0 = (Get-Date).ToUniversalTime().AddDays(-29).ToString('yyyy-MM-dd')
   $r = Rpc $jwtEmp 'workspace_dashboard' @{ p_sales_since = $since; p_activity_since = $day0 }
   $dash = @(Val $r)
   $sale = @($dash | Where-Object { $_.section -eq 'sale' -and $_.code -eq 'EGP' })
   Check "the employee's workspace figures arrive in one call" (($r.StatusCode -eq 200) -and $dash.Count -gt 0) "$($r.StatusCode) rows=$($dash.Count)"
   Check "...with their own sale of 36000 EGP" (($sale.Count -eq 1) -and ([decimal]$sale[0].amount -eq 36000) -and ([int]$sale[0].item_count -eq 1)) "$($sale | ConvertTo-Json -Compress)"
   $r = Rpc $jwtOther 'workspace_dashboard' @{ p_sales_since = $since; p_activity_since = $day0 }
   $rival = @(Val $r)
   Check "the rival agency's owner sees no sale of this agency" (($r.StatusCode -eq 200) -and @($rival | Where-Object { $_.section -eq 'sale' }).Count -eq 0) "$($r.StatusCode) $($r.Content)"

   ```

   The resulting file's Git blob is 8bd7f485e6028fbd49576712b62b68a7aabd7468.

6. Check whether `apps/web/src/lib/database.types.ts` contains `"workspace_dashboard":`; if so record Already Applied when its Git blob is 0293a7333746658cb69119c40845cc175f4d366e, and otherwise stop and report. Otherwise make exactly these 2 edits (the database types with the two new functions), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
                 "credit_limit_amount": number,"credit_limit_currency_code": string,"exposure_amount": number,"permitted": boolean,"threshold_exceeded": boolean,"unconvertible_currencies": (string)[]
               }[]
                              },
   ```
   insert
   ```text
   "team_sales_performance":
   { Args: { "p_branch_id"?: string,"p_from"?: string,"p_to"?: string }; Returns: {
                 "commission_total": number,"company_profit": number,"cost_total": number,"currency_code": string,"gross_profit": number,"item_count": number,"sales_owner_user_id": string,"seller_name": string,"selling_total": number
               }[]
                              },
   ```

   b) immediately after the line
   ```text
   { Args: { "p_booking_item_id": string,"p_reason": string }; Returns: undefined
   ```
   insert
   ```text
                              },
   "workspace_dashboard":
   { Args: { "p_activity_since": string,"p_sales_since": string }; Returns: {
                 "amount": number,"code": string,"day": string,"item_count": number,"mine_count": number,"section": string
               }[]
   ```

   The resulting file's Git blob is 0293a7333746658cb69119c40845cc175f4d366e.

7. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_sales_since timestamp with time zone, p_activity_since date`; if so record Already Applied when its Git blob is cec392e57d0e1a4e8ce1273fd1dbf97645012273, and otherwise stop and report. Otherwise make exactly these 3 edits (the generated API contract with the two new endpoints), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `supplier_credit` | p_supplier_id uuid | `TABLE(credit_limit_amount numeric, credit_limit_currency_code text, permitted boolean, exposure_amount numeric, threshold_exceeded boolean, unconvertible_currencies text[])` | invoker | inline has_permission check | - | - | 2 | yes |
   ```
   insert
   ```text
   | `team_sales_performance` | p_from timestamp with time zone, p_to timestamp with time zone, p_branch_id uuid | `TABLE(sales_owner_user_id uuid, seller_name text, currency_code text, item_count bigint, selling_total numeric, cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | yes |
   ```

   b) immediately after the line
   ```text
   | `withdraw_finance_approval` | p_booking_item_id uuid, p_reason text | `void` | invoker | - | - | approval_requests, booking_items | 4 | yes |
   ```
   insert
   ```text
   | `workspace_dashboard` | p_sales_since timestamp with time zone, p_activity_since date | `TABLE(section text, code text, day date, item_count bigint, mine_count bigint, amount numeric)` | invoker | - | - | - | 0 | yes |
   ```

   c) replace the line
   ```text
   **93 RPC endpoints executable by `authenticated`; 93 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **95 RPC endpoints executable by `authenticated`; 95 exercised over HTTP by a suite.**
   ```

   The resulting file's Git blob is cec392e57d0e1a4e8ce1273fd1dbf97645012273.

8. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-08 (CRM SPEC-354`; if so record Already Applied when its Git blob is 47518768faeadb8ae2ccf02154366f80bfb15ae3, and otherwise stop and report. Otherwise make exactly this one edit (the dated SPEC-354 header with the older one kept as Previously), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: an administrator acts only within its own authority, an owner is touched only by an owner, the last owner cannot be ended and a department binds only inside its branch, with nine bounded admin RPCs and a record of every branch edit (ADMIN-4); customers and leads carry catalog tags (TAG-1); the six missing department types (CAT-10) and the five missing sub-status families (CAT-11) are added.)
   ```
   with
   ```text
   Last updated: 2026-12-08 (CRM SPEC-354, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: a holder of `VIEW_FINANCIAL_DOCUMENTS` reads the team's sales, cost, profit and commission per seller in one call (PERF-5); the workspace reads its figures in one invoker call instead of paging four reports (PERF-6).)

   Previously: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: an administrator acts only within its own authority, an owner is touched only by an owner, the last owner cannot be ended and a department binds only inside its branch, with nine bounded admin RPCs and a record of every branch edit (ADMIN-4); customers and leads carry catalog tags (TAG-1); the six missing department types (CAT-10) and the five missing sub-status families (CAT-11) are added.)
   ```

   The resulting file's Git blob is 47518768faeadb8ae2ccf02154366f80bfb15ae3.

9. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-08 (CRM SPEC-354`; if so record Already Applied when its Git blob is 6ca2c378a93127a697b1e0aa83345159b1dca33d, and otherwise stop and report. Otherwise make exactly these 2 edits (PERF-5 and PERF-6 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: ADMIN-4 registers and fixes an administrator escalating past its own authority, touching an owner or ending the last owner, and a department bound under another branch; TAG-1 adds customer and lead tags; CAT-10 adds the six missing department types; CAT-11 adds the five missing sub-status families. ADMIN-2 is now enforced explicitly. Proven on the local stack, red before the migration and green after.)
   ```
   with
   ```text
   Last updated: 2026-12-08 (CRM SPEC-354, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: PERF-5 registers and fixes the missing team sales results, read in one finance-gated call instead of a per-item sum that took seconds; PERF-6 registers and fixes the workspace paging every row of four reports to the browser, now one invoker call. Proven on the local stack, red before the migration and green after.)

   Previously: 2026-12-07 (CRM SPEC-353, gaps the FE vision assessment found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root: ADMIN-4 registers and fixes an administrator escalating past its own authority, touching an owner or ending the last owner, and a department bound under another branch; TAG-1 adds customer and lead tags; CAT-10 adds the six missing department types; CAT-11 adds the five missing sub-status families. ADMIN-2 is now enforced explicitly. Proven on the local stack, red before the migration and green after.)
   ```

   b) immediately after the line
   ```text
   | PERF-4 | **A permission check was planned again on every call, and one booking item's financials asked it six times** | performance / authorization helpers | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-06 (CRM SPEC-352, `20261206100000`).** MEASURED on the local stack at `922e056` (281 migrations, the Sinai Trips demo tenant, `track_functions = all`, impersonated `authenticated`, rolled back): `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` were `language sql stable security definer set search_path = '`; a SECURITY DEFINER function with a SET clause is never inlined and the SQL-function executor plans its query again on every call, and every RLS policy, `app.*` reader and masked column calls them. `app.item_financials` reads `g.ok` in six columns and the planner flattened the `g` lateral into each, so `has_permission` ran six times per item. The ceo's read of `public.booking_item_profit` took 12-15 s and the seller's 10.7 s, `my_sales_performance` 2.72 s, the documents list 259 ms, bookings 236 ms and leads 208 ms; nine Playwright tests of the FE-4 S7 gate timed out. Repair: the four helpers become `language plpgsql` returning the same query, so PL/pgSQL keeps each plan for the session; names, arguments, return types, volatility, SECURITY DEFINER, the empty search_path, owner, grants and comments are unchanged; `app.item_financials` gains `offset 0` in the `g` lateral, so the permission is asked once per item. After: ceo 0.21-0.73 s, seller 108 ms, `my_sales_performance` 55 ms, documents 88 ms, bookings 24 ms, leads 26 ms. Converting the `visible_*` helpers was measured and gained nothing, so they are unchanged. Deferred, owner Claude: the `events` RLS keeps a timeline at 0.3-0.6 s (trigger: a timeline over 1 s; containment: detail pages only); the document triggers keep an upload near 0.5 s (trigger: an upload over 1 s; containment: one write per request). Guard: `203_permission_checks_are_planned_once_test.sql` (the helpers' language, security, volatility, search_path and grants; one permission call per item; the same masking for finance, the item's seller, a peer, another tenant, an active deny, the active-tenant switch and the plan ceiling) | — | SPEC-352-permission-checks-are-planned-once | 12-06 | 12-06 |
   ```
   insert
   ```text
   | PERF-5 | **Nobody could read the team's sales results, and a sum over the per-item financials took seconds** | performance / reporting | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-08 (CRM SPEC-354, `20261208100000`).** MEASURED on the local stack at `779ab53` (283 migrations, 20,020 booking items in one tenant inside a rolled-back transaction, a ceo holding `VIEW_FINANCIAL_DOCUMENTS`): a seller reads their own results through `reporting.my_sales_performance`, but no view or RPC summed sales, cost, gross profit, commission and company profit per seller. Built as an invoker sum over `app.item_financials` it ran the function once per item, 3,596 ms, and `authenticated` holds no SELECT on `booking_items.cost_amount`, so an invoker report cannot read the columns directly. Repair: `public.team_sales_performance(p_from, p_to, p_branch_id)` over `app.team_sales_performance`, SECURITY DEFINER with the empty search_path, asks `VIEW_FINANCIAL_DOCUMENTS` once through `app.authorize` (with the role's MFA), keeps the caller's tenant, and sums per seller and currency the items sold in [p_from, p_to) with `my_sales_performance`'s exclusions; the per-item arithmetic is `app.item_financials`'s written over the columns. 20 ms on the same items, per-seller sums identical. No column privilege changes. Deferred, owner Claude: a department manager's view of their own team without `VIEW_FINANCIAL_DOCUMENTS` (trigger: an owner decision that managers see their team's margin; containment: the RPC refuses them). Guard: `207_team_sales_performance_test.sql` (the surface and grants; a seller without the key, the owner at aal1 and a session-less call refused; the totals, a loss-making item, one row per currency, archived and cancelled items left out, the half-open window, the branch filter; equality with `app.item_financials` on the same items; another tenant's owner) | — | SPEC-354-team-sales-and-dashboard-in-one-call | 12-08 | 12-08 |
   | PERF-6 | **The workspace read its figures by paging every row of four reports to the browser** | performance / reporting | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-08 (CRM SPEC-354, `20261208100000`).** FOUND by the FE-4 vision assessment at `779ab53`: the workspace's figures came from `lead_performance`, `booking_pipeline`, `sales_activity` and `booking_items`, every row paged to the client, four to five reads that grow with the tenant's history on every sign-in. Repair: `public.workspace_dashboard(p_sales_since, p_activity_since)` over `app.workspace_dashboard`, SECURITY INVOKER so RLS decides exactly as for the reads it replaces, returns one row per figure: leads per status (count, the caller's count, expected value), the caller's sales per currency since the bound under `my_sales_performance`'s filter, bookings per status and bookings created per UTC day. The client keeps its business-zone month start and chart days and passes them. Guard: `208_workspace_dashboard_test.sql` (invoker security and grants; a session-less call reads nothing; for an owner, a seller and a manager the figures equal the old reads row for row, with wider bounds too; archived, cancelled and out-of-range rows left out; the caller's own counts) | — | SPEC-354-team-sales-and-dashboard-in-one-call | 12-08 | 12-08 |
   ```

   The resulting file's Git blob is 6ca2c378a93127a697b1e0aa83345159b1dca33d.

10. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `2026-12-08 (CRM SPEC-354`; if so record Already Applied when its Git blob is d1e1bb3fe067a9d2d2680a22de23d4495cbc0452, and otherwise stop and report. Otherwise make exactly these 3 edits (the dated SPEC-354 header and the changed rows), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-07 (CRM SPEC-353: `customer_tags` and `lead_tags` are recorded as AUDITED, born with their contract (TAG-1), so coverage is 81 of 81. `user_role_assignments`, `user_permission_grants`, `users` and `branches` gain ADMIN-4 and `catalog_values` gains CAT-10 and CAT-11, all fixed; no other disposition changes.)
   ```
   with
   ```text
   Last updated: 2026-12-08 (CRM SPEC-354: `booking_items` gains PERF-5 and `leads`, `bookings` and `booking_items` gain PERF-6, both fixed, two read functions over existing tables. No table is added, so coverage stays 81 of 81; no disposition changes.)

   Previously: 2026-12-07 (CRM SPEC-353: `customer_tags` and `lead_tags` are recorded as AUDITED, born with their contract (TAG-1), so coverage is 81 of 81. `user_role_assignments`, `user_permission_grants`, `users` and `branches` gain ADMIN-4 and `catalog_values` gains CAT-10 and CAT-11, all fixed; no other disposition changes.)
   ```

   b) replace the lines
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, PERF-3, PERF-4 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13 |
   | `bookings` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-239-issuance-holds-on-every-door` | PAX-9, BOOK-10, BOOK-11, BOOK-12, BOOK-13, ARCH-2 | `129_manifest_freeze_cannot_be_left_test.sql` proves that once a booking's status freezes its passenger manifest, an employee is refused carrying its item out, moving entries off or on, inserting a traveller and bringing a traveller-carrying item in, each by its own message; correction holders (including a finance manager) need a fresh reason and are server-stamped, with the linked/replaced event carrying it; correction evidence cannot be forged at birth; the platform path gets no exemption; an installed/restored mutation of `app.manifest_is_frozen` reopens every operation. Capability with step-up, the per-transition status permission, archive authority and scope-aware RLS were already held by existing controls. **2026-09-29 (SPEC-239):** `141_issuance_holds_on_every_door_test.sql` closes **BOOK-10** for issuance — the override, the risk flag and one `booking_issued` on the RPC, table and platform doors, the archived rule on every transition, and `draft` at birth — with an in-file mutation. **BOOK-11 and BOOK-12 remain OPEN.** CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify the ARCH-2 booking member on Platinum Primary. BOOK-11 and BOOK-12 remain open. **2026-11-23 (CRM SPEC-335):** **BOOK-13**, a member backdates their own booking and `reporting.sales_activity` reports it on that date; Test 194 pins it OPEN. |
   ```
   with
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, PERF-3, PERF-4, PERF-5, PERF-6 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13 |
   | `bookings` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-239-issuance-holds-on-every-door` | PAX-9, BOOK-10, BOOK-11, BOOK-12, BOOK-13, ARCH-2, PERF-6 | `129_manifest_freeze_cannot_be_left_test.sql` proves that once a booking's status freezes its passenger manifest, an employee is refused carrying its item out, moving entries off or on, inserting a traveller and bringing a traveller-carrying item in, each by its own message; correction holders (including a finance manager) need a fresh reason and are server-stamped, with the linked/replaced event carrying it; correction evidence cannot be forged at birth; the platform path gets no exemption; an installed/restored mutation of `app.manifest_is_frozen` reopens every operation. Capability with step-up, the per-transition status permission, archive authority and scope-aware RLS were already held by existing controls. **2026-09-29 (SPEC-239):** `141_issuance_holds_on_every_door_test.sql` closes **BOOK-10** for issuance — the override, the risk flag and one `booking_issued` on the RPC, table and platform doors, the archived rule on every transition, and `draft` at birth — with an in-file mutation. **BOOK-11 and BOOK-12 remain OPEN.** CRM SPEC-319 and `182_archive_authority_applies_at_entry_test.sql` verify the ARCH-2 booking member on Platinum Primary. BOOK-11 and BOOK-12 remain open. **2026-11-23 (CRM SPEC-335):** **BOOK-13**, a member backdates their own booking and `reporting.sales_activity` reports it on that date; Test 194 pins it OPEN. |
   ```

   c) replace the line
   ```text
   | `leads` | **AUDITED** | ADVERSARIAL | `session-2026-09-08-batch6-slice9-leads` | LEAD-1, LEAD-2, LEAD-3, LEAD-4, LEAD-7 | `109_lead_authority_and_lifecycle_test.sql` — 20 assertions, eight attack classes, two declared `N/A` with reasons. `202607061900` closed **LEAD-1** (High — BOOK-5's shape a third time, and the widest: `guard_write_capability` decided a FULL bypass from `new.assigned_user_id`, a column the attacker supplies), **LEAD-2** (a lead could be born `won`), **LEAD-3** (`converted` with no customer) and **LEAD-4** (`assigned → contacted` by hand, which removes the lead from `process_lead_sla`'s working set). `AUDITED` rather than `AUDITED-OPEN`: nothing on this surface is left open. The slice's own headline is a method finding — **two INCIDENTAL DEFENCES had been standing in for the authorization model**, and assertions 15-18 remove both before asking whether the guard holds. **2026-11-21 (CRM SPEC-324):** `20261121100000` attaches archive authority at INSERT; `183_entry_and_step_up_hold_at_the_table_door_test.sql` proves an archive holder may create an archived lead with a reason and the archiver and time come from the server (ARCH-2) CRM SPEC-346 (2026-11-30) closes LEAD-7: an unassigned lead has no handler, so only an ASSIGN_LEAD holder acts on it through the RPCs and the status guard; `200_an_unassigned_lead_has_no_handler_test.sql` pins it. |
   ```
   with
   ```text
   | `leads` | **AUDITED** | ADVERSARIAL | `session-2026-09-08-batch6-slice9-leads` | LEAD-1, LEAD-2, LEAD-3, LEAD-4, LEAD-7, PERF-6 | `109_lead_authority_and_lifecycle_test.sql` — 20 assertions, eight attack classes, two declared `N/A` with reasons. `202607061900` closed **LEAD-1** (High — BOOK-5's shape a third time, and the widest: `guard_write_capability` decided a FULL bypass from `new.assigned_user_id`, a column the attacker supplies), **LEAD-2** (a lead could be born `won`), **LEAD-3** (`converted` with no customer) and **LEAD-4** (`assigned → contacted` by hand, which removes the lead from `process_lead_sla`'s working set). `AUDITED` rather than `AUDITED-OPEN`: nothing on this surface is left open. The slice's own headline is a method finding — **two INCIDENTAL DEFENCES had been standing in for the authorization model**, and assertions 15-18 remove both before asking whether the guard holds. **2026-11-21 (CRM SPEC-324):** `20261121100000` attaches archive authority at INSERT; `183_entry_and_step_up_hold_at_the_table_door_test.sql` proves an archive holder may create an archived lead with a reason and the archiver and time come from the server (ARCH-2) CRM SPEC-346 (2026-11-30) closes LEAD-7: an unassigned lead has no handler, so only an ASSIGN_LEAD holder acts on it through the RPCs and the status guard; `200_an_unassigned_lead_has_no_handler_test.sql` pins it. |
   ```

   The resulting file's Git blob is d1e1bb3fe067a9d2d2680a22de23d4495cbc0452.

11. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `# Team Sales Results`; if so record Already Applied when its Git blob is 6a4fb8ad4023f2afbb680c0d66c91de53952a99c, and otherwise stop and report. Otherwise make exactly this one edit (the team sales results section: who reads the team's figures and why), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Every door is SECURITY INVOKER: RLS and the triggers decide; the RPC adds the tenant and name checks.

   ---

   ```
   insert
   ```text
   # Team Sales Results

   Implemented by SPEC-354 (`20261208100000`, gap G6, register PERF-5). `public.team_sales_performance(p_from, p_to,
   p_branch_id)` returns each seller's item count, selling, cost, gross profit, commission and company profit per
   currency. It reads the cost columns `authenticated` cannot select, so it is SECURITY DEFINER and asks
   `VIEW_FINANCIAL_DOCUMENTS` once through `app.authorize` (which also asks the role's MFA), then keeps the caller's
   tenant. The key already admits its holder to every booking item in the tenant, so the one check grants nothing
   RLS would not. A seller still reads only their own results (`reporting.my_sales_performance`); a department
   manager without the key is refused. `public.workspace_dashboard` is SECURITY INVOKER: RLS decides each figure.

   ---

   ```

   The resulting file's Git blob is 6a4fb8ad4023f2afbb680c0d66c91de53952a99c.

12. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-354 pre-deploy verification.`; if so record Already Applied when its Git blob is 2281154e8b01fa96f9e9ae4858a8fcf274ccd27d, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 284, Platinum Primary verified separately at 283), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 283 migrations** (latest `20261207100000`), ledger `2b6b7bd7e401efbbb8a63317d393520d`. full-function-surface hash `b54cb05d811c7fce033c16165fd6ad49` (399 functions), structural-surface hash `ee9526415d298753eee8daf317c45903` (3,317 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-07. **93 client RPCs**. Suite **206 files / 4191 assertions**.
   ```
   with
   ```text
   Live state: SPEC-354 pre-deploy verification. **Repository and local stack at 284 migrations** (latest `20261208100000`), ledger `7e0f185211ccedb54ecb6be8f767b9ed`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 283 migrations** (latest `20261207100000`, ledger `2b6b7bd7e401efbbb8a63317d393520d`), with the SPEC-354 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **95 client RPCs**. Suite **208 files / 4227 assertions**.
   ```

   The resulting file's Git blob is 2281154e8b01fa96f9e9ae4858a8fcf274ccd27d.

13. **Establish readiness and the exact Primary preflight.**
    - Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 81 public tables, API generation and Git blob comparison with the baseline contract.
    - Verify 284 migrations, latest `20261208100000`, fingerprint `7e0f185211ccedb54ecb6be8f767b9ed`, 208 files and 4227 assertions.
    - Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 283 migrations, latest `20261207100000`, fingerprint `2b6b7bd7e401efbbb8a63317d393520d`, the target and both function names absent, `VIEW_FINANCIAL_DOCUMENTS` present and certified Primary parity.
    - Preserve the scoped baseline row counts for `booking_items`, `bookings`, `leads` and `users`, fresh lock evidence and the native exact-DDL and recovery prerequisites.
    - Verify the migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route.
    - While these measurements agree, the manifest keeps the pre-deploy Live state of Step 12.
    - Require the unchanged consistency guard to report only the missing exact Primary row under RECOVER-1.
    - In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal.
    - The real implementation commit and DONE belong after the Primary readback, parity and record updates.

14. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.**
    - Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`.
    - Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write.
    - Apply `20261208100000`.
    - Afterward verify:
      - the expected ledger row;
      - `app.team_sales_performance` SECURITY DEFINER with an empty search path, and `app.workspace_dashboard` and both public wrappers SECURITY INVOKER (4 signatures);
      - EXECUTE on all four for `authenticated` only, never `anon` or `public`;
      - no column privilege change on `booking_items` and no policy change;
      - 81 public tables, 77 catalog types and 658 values;
      - the scoped row counts.
    - If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven.
    - On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry.
    - A reversal requires a separately authorized corrective migration.

15. **Record verified closure and resolve RECOVER-1.**
    - From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method.
    - Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, carrying the matched hashes and their counts.
    - Retain the suite count and regenerate discovery.
    - No other payload file changes after Step 12.
    - Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

16. **Verify and release through the native lifecycle.**
    - Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence.
    - Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`.
    - Make no Founder Secondary write, `supabase config push`, deployment or key change.
    - Set `Last Completed: **SPEC-354: Team sales and dashboard in one call.**`, clear the active pointer, regenerate discovery and bind the exact candidate.
    - Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The G6/G11 migration exists exactly. `check: blob supabase/migrations/20261208100000_team_sales_and_dashboard_in_one_call.sql 69b06e7b461ba651d8d9f4716bd8109521002485`
- [x] The team sales test exists exactly. `check: blob supabase/tests/207_team_sales_performance_test.sql ce628034301f926dcc629c6a7b73b8fd75b7aaaf`
- [x] The workspace figures test exists exactly. `check: blob supabase/tests/208_workspace_dashboard_test.sql 7707b3468befa261f892c2565b63d605725af0b9`
- [x] The API surface test counts the new endpoints. `check: blob supabase/tests/53_api_surface_test.sql cc95abeb0bccb79c14c8f58cdbab9011817c93b8`
- [x] The HTTP end-to-end check covers the new reads. `check: blob scripts/verify_api_end_to_end.ps1 8bd7f485e6028fbd49576712b62b68a7aabd7468`
- [x] The database types are regenerated. `check: blob apps/web/src/lib/database.types.ts 0293a7333746658cb69119c40845cc175f4d366e`
- [x] The generated API contract is regenerated. `check: blob reports/master/MASTER_API_CONTRACT.md cec392e57d0e1a4e8ce1273fd1dbf97645012273`
- [x] The plan records the dated header. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 47518768faeadb8ae2ccf02154366f80bfb15ae3`
- [x] The gap register records PERF-5 and PERF-6. `check: blob reports/master/MASTER_GAP_REGISTER.md 6ca2c378a93127a697b1e0aa83345159b1dca33d`
- [x] The disposition records the changed rows. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md d1e1bb3fe067a9d2d2680a22de23d4495cbc0452`
- [x] The permissions matrix canon names the team sales results. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 6a4fb8ad4023f2afbb680c0d66c91de53952a99c`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The root package manifest is unchanged. `check: same package.json @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The root lockfile is unchanged. `check: same package-lock.json @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @779ab5352cc666cfc5d7eda11a3597e7db755eb5`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **208 files / 4227 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; PERF-5 and PERF-6 are closed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest 76 of 76, Knip, build, 122 end-to-end runs with zero axe violations against the local stack, and 62 HTTP checks) pass in the native Finish; nothing is deployed beyond the one approved migration.

## Execution Log

None.


### 2026-12-08 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 779ab5352cc666cfc5d7eda11a3597e7db755eb5 and every source anchor matched there; Draft allocated as b8ac031 and approved as 535061a with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261208100000_team_sales_and_dashboard_in_one_call.sql` edited exactly as the step states; blob 69b06e7b461ba651d8d9f4716bd8109521002485 (179 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/207_team_sales_performance_test.sql` edited exactly as the step states; blob ce628034301f926dcc629c6a7b73b8fd75b7aaaf (185 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/208_workspace_dashboard_test.sql` edited exactly as the step states; blob 7707b3468befa261f892c2565b63d605725af0b9 (199 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob cc95abeb0bccb79c14c8f58cdbab9011817c93b8 (8 insertions, 2 deletions).
- Step 6 Applied: `scripts/verify_api_end_to_end.ps1` edited exactly as the step states; blob 8bd7f485e6028fbd49576712b62b68a7aabd7468 (33 insertions, 0 deletions).
- Step 7 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 0293a7333746658cb69119c40845cc175f4d366e (10 insertions, 0 deletions).
- Step 8 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob cec392e57d0e1a4e8ce1273fd1dbf97645012273 (3 insertions, 1 deletions).
- Step 9 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 47518768faeadb8ae2ccf02154366f80bfb15ae3 (3 insertions, 1 deletions).
- Step 10 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 6ca2c378a93127a697b1e0aa83345159b1dca33d (5 insertions, 1 deletions).
- Step 11 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob d1e1bb3fe067a9d2d2680a22de23d4495cbc0452 (6 insertions, 4 deletions).
- Step 12 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob 6a4fb8ad4023f2afbb680c0d66c91de53952a99c (12 insertions, 0 deletions).
- Step 13 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 12, pre-deploy Live state, blob 2281154e8b01fa96f9e9ae4858a8fcf274ccd27d); Draft Step 15 then replaced that Live state with the verified 284 state, committed blob 4bfe107436ba5d52aa98352a4430acdd3fee7a5b (1 insertions, 1 deletions against the Approve commit).
- Draft Step 13 Applied: native DATABASE readiness passed (pgTAP 208 files / 4227 twice, Result PASS; smoke ALL CHECKS PASSED at 81 public tables and 77/658 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec354/runtime/original-step13-readiness.log); local ledger 284 / 20261208100000 / 7e0f185211ccedb54ecb6be8f767b9ed MATCH; generated API contract blob cec392e57d0e1a4e8ce1273fd1dbf97645012273 equals the tracked file and the Draft output (original-step13-local.log); Primary read-only preflight 283 / 20261207100000 / 2b6b7bd7e401efbbb8a63317d393520d, target and both function names absent, scoped rows 0, no scoped exclusive locks, no other client sessions, certified parity combined ee9526415d298753eee8daf317c45903 (3317) equal to the SPEC-353 post-deploy (primary-preflight-read.log, primary-preflight-step13.log); consistency guard reported only RECOVER-1 (original-implement-consistency.log).
- Draft Step 14 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256 8639ED079DEE78750E506DB68C29956C4CC81658987014ED394FEAE536D185D3, 20261208100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 f81c084e66a8b3c1838926adc03e6b2f, gate2-transcription-md5.log; connector version 20261208022125 renamed by the guarded block original-primary-rename.sql, row count 1); post-deploy ledger 284 / 20261208100000 / 7e0f185211ccedb54ecb6be8f767b9ed, the target facts equal local-target-facts-284.json in every field but the row counts of Primary itself (0, equal to its pre-apply values), the four functions keep their declared security, empty search_path and authenticated-only EXECUTE, the booking_items ACL is unchanged, and all ten ACL parity surfaces plus combined 834a928068db70d9d45f7263a4d75626 (3321) equal the local 284 state (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 15 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 284-entry ledger read from Primary at 2026-12-08 02:24:36 UTC (fingerprint 7e0f185211ccedb54ecb6be8f767b9ed), function surface 1d984e2b823502fd6519164276dc72d1 (403) and structural surface 834a928068db70d9d45f7263a4d75626 (3321), blob 5f7fa328b9905b04537e4e603e6c8b796eaef10f (11 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step15.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-08 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-354 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner instruction of 2026-12-03 to fix at its root any backend error or gap found during the front-end and never build on it while flawed (owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt, SHA-256 425d82f861908bb9c37a89443c5f406e1bf0d4c89342e9b9b12eb220848a37db), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the owner words of 2026-12-07 to continue the current tasks (SHA-256 6832ADFF04EBF6213C10018D7F71F405A36066F7012CF979E995D02DE1D982A3), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 8639ED079DEE78750E506DB68C29956C4CC81658987014ED394FEAE536D185D3, Git blob 843f8869771862bd9cf2245dcd04fe8cf8928a32, CRM baseline 779ab53 (SPEC-353 Complete, bound and released). Fixes PERF-5 and PERF-6, found by the FE-4 vision assessment, in one migration 20261208100000 with pgTAP 207-208: team_sales_performance (SECURITY DEFINER, one VIEW_FINANCIAL_DOCUMENTS check, 20 ms against 3,596 ms for the invoker per-item path, equality with app.item_financials pinned) and workspace_dashboard (SECURITY INVOKER, one call replacing four paged reads); no column privilege changes. Native isolated Approve 9c39d8c, implement replayed the literal steps (files: 12, mismatches: 0), criterion checks 25 of 25 passed on the rehearsal tree, local pgTAP 208 files 4227 tests, HTTP 62 of 62 and Playwright 122 of 122 passed on the prototype, and the isolated implement commit was refused only by RECOVER-1 for the one undeployed migration (sandbox-implement-consistency.log SHA-256 0D529F41AEEF54C88AEDEEA736D33DBD32666815EDD41314F7816AE891F133EC; prototype final-tree log SHA-256 0B597B2847D11AE75B3ECE2050E9809AB5242A1676B933638E7963A31DC63399). This record is Gate 1 only; Gate 2 is decided in GATE2-SPEC-354-DELEGATED.md under the standing Gate 2 words after the Step 13 readiness and a live Primary preflight. Immediately before allocation the hash, the Draft blob 843f8869771862bd9cf2245dcd04fe8cf8928a32, all 9 source anchors, the baseline HEAD 779ab5352cc666cfc5d7eda11a3597e7db755eb5 against refreshed origin/main 779ab5352cc666cfc5d7eda11a3597e7db755eb5 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as b8ac031. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 8639ED079DEE78750E506DB68C29956C4CC81658987014ED394FEAE536D185D3, allocated blob 843f8869771862bd9cf2245dcd04fe8cf8928a32, the 12 literal outputs (the migration, its two pgTAP tests, the API surface test and HTTP check, the regenerated database types and API contract, the three master registers, the permissions canon and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 13 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt b19bca5bf2b7f7f8df5459b1abffb72b8b58c275f08bcf743e3812658badb8ec, finishHead ffa325ab89813820d1249fa4f6ae0f40ec5e1676, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt b19bca5bf2b7f7f8df5459b1abffb72b8b58c275f08bcf743e3812658badb8ec and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 779ab5352cc666cfc5d7eda11a3597e7db755eb5 (SPEC-353 Complete and released; CRM main at 779ab53).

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

The decisions are Workbench `data/records/batch6/fe4/spec354/PLAN-DECISION.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec354/runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/53_api_surface_test.sql` | `a86bd0c94b782e474a7a4a5b75c12a8673ea744f` |
| `scripts/verify_api_end_to_end.ps1` | `91124b4069eb25560d4480ffe55cfdb4a3a75a91` |
| `apps/web/src/lib/database.types.ts` | `ba2775847b337f79c11583b9607cf52593501955` |
| `reports/master/MASTER_API_CONTRACT.md` | `67bcc65124cedde4288b3d5b3b5c22c6b432cfb8` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `c547a974a8da269bebce5c4a74cc872f8fccf683` |
| `reports/master/MASTER_GAP_REGISTER.md` | `99d2cb5fbeb9f381cf424407d3534a82ca286116` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `269918bbffd64377718a9dbf6b044a193ef4174d` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `f6f99196e36c125d258dfa6aa93002f60b2a7393` |
| `_ORVION_CANONICAL/manifest.md` | `825c58db6e4fac010e63d17265d6515046c51e16` |
