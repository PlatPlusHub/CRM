# Change Request — SPEC-352

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Fix at its root a read-cost defect the FE-4 S7 gate found (PERF-4), in one forward migration, and carry the recorded pre-hydration submit obligation of the FE-4 UI lane, delegated under the owner's frontend delegation and the owner's instruction of 2026-12-03 to fix every backend gap found during the front-end, and applied to Platinum Primary only under the recorded Gate 2. `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` were `language sql stable security definer set search_path = ''`; such a function is never inlined and PostgreSQL plans its query again on every call, and every RLS policy, `app.*` reader and masked column calls them. `app.item_financials` asked `g.ok` in six columns, and the flattened lateral ran `app.has_permission` six times per booking item. `20261206100000_permission_checks_are_planned_once.sql` makes the four helpers `language plpgsql` with the same query as `return (...)`, so each keeps one plan per session; their names, arguments, return types, volatility, SECURITY DEFINER, empty search_path, owner, grants and comments are unchanged. `app.item_financials` stays `language sql` and gains `offset 0` in its `g` lateral, so the permission is asked once per item. RLS, the `visible_*` helpers and the database types are unchanged, and the grants are re-asserted. pgTAP 203 is the regression test. In `apps/web`, a new `useHydrated` hook keeps every `useActionState` submit (sign-in, the two TOTP forms and the 19 write forms) disabled until React has hydrated, so a click can no longer post a form natively and draw a blank page; one negative end-to-end test proves the server HTML holds the button disabled. The three master registers are dated. Nothing is hosted, deployed or keyed, and no production integration is activated.

## Business Reason

On the local Sinai Trips demo tenant (281 migrations, `track_functions = all`, impersonated `authenticated`, rolled back) the ceo's read of `public.booking_item_profit` took 12–15 s and the seller's 10.7 s, `my_sales_performance` 2.72 s, and the documents, bookings and leads lists 259, 236 and 208 ms; nine Playwright tests of the FE-4 S7 gate timed out on those reads. After the migration, on the same data and method: 0.21–0.73 s, 108 ms, 55 ms, 88, 24 and 26 ms. The full Playwright run then failed `auth.spec.ts:49` on mobile; an A/B on the function bodies proved the migration is not the cause, and the cause is the open MFA-PREHYDRATION obligation (recorded 2026-12-01, trigger "the next CRM SPEC Draft"): a click before hydration posts natively under Next 16 with Cache Components and React never draws the reply. Raising the UI timeouts was rejected: the owner's instruction of 2026-12-03 is to fix such gaps at their root and never build on them. pgTAP 203 was written first and failed at the baseline 2 of its 16 assertions, the language check and the per-item permission count. The fix reuses the existing helpers and forms, with no new dependency (DEC-30, DEC-33 rules 3 and 12).

## Risks

`CREATE OR REPLACE FUNCTION` takes a short lock on five `app` functions that every RLS policy calls; Primary holds zero rows in `booking_items`, and no business row is read or rewritten. The helpers return the same values for every caller: pgTAP 203 checks finance, the item's seller, a peer without the permission, another tenant, an active deny, the active-tenant switch and the plan ceiling, and the whole suite runs unchanged. PL/pgSQL keeps a cached plan per session; the queries are the same text with the same parameters, so a generic plan cannot change a result. The disabled-until-hydrated submits change no server behaviour; a user without JavaScript cannot submit these forms, which before drew a blank page. Deferred, owner Claude: the `events` RLS keeps timelines at 0.3–0.6 s (trigger: a timeline over 1 s; containment: detail pages only), and the document triggers keep an upload near 0.5 s (trigger: an upload over 1 s; containment: one write per request). The rollback path is a separately authorized corrective migration that restores the previous function bodies. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none. Depends on SPEC-351 (Complete and released at 922e056adf283655a4caa1eb7c2fe4f4cda6362d), SPEC-139 (the margin mask `app.item_financials` keeps) and the existing `app.current_tenant_id`, `app.current_user_id`, `app.has_permission`, `app.plan_allows` and `app.item_financials` definitions, and on the FE-4 UI lane's recorded MFA-PREHYDRATION decision of 2026-12-01. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-352-permission-checks-are-planned-once.md`
- `supabase/migrations/20261206100000_permission_checks_are_planned_once.sql`
- `supabase/tests/203_permission_checks_are_planned_once_test.sql`
- `apps/web/src/hooks/use-hydrated.ts`
- `apps/web/src/components/auth/sign-in-form.tsx`
- `apps/web/src/components/auth/totp-forms.tsx`
- `apps/web/src/components/crm/write-forms.tsx`
- `apps/web/e2e/auth.spec.ts`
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
- `changes/SPEC-139-*.md`: the margin mask `app.item_financials` keeps.
- `reports/master/MASTER_GAP_REGISTER.md`: PERF-4.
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

Pass 1 Design: Eleven literal steps, each file bound by its exact Git blob: the migration and its pgTAP file 203; the `useHydrated` hook, the three form files that use it and the negative end-to-end test; the plan, gap register and disposition records, each with its older header kept and naming SPEC-352. The manifest carries the pre-deploy Live state until the Primary readback. The generated API contract and the database types are unchanged (their blobs equal the baseline's). The design was built and proven in the isolated sandbox clone `proto352` at 922e056adf283655a4caa1eb7c2fe4f4cda6362d (Workbench `data/records/batch6/fe4/spec352/runtime/`).

Pass 2 Adversarial Review: Raising the Playwright timeouts was rejected: it hides a cost paid by every RLS read. Making the helpers plain (non-definer) SQL so the planner could inline them was rejected: it changes their security model and widens the change to every policy. Converting the `visible_*` helpers too was measured and gained nothing, so they stay. Caching permission results in `apps/web` was rejected: a direct REST read would still pay, and a second source of truth appears. For the blank page, raising budgets or retrying clicks was rejected: the recorded cause is a native pre-hydration post, and the decision of 2026-12-01 fixes it at the form. PL/pgSQL with the same query text keeps every helper's meaning, and `offset 0` keeps `app.item_financials` as the only source of its masked columns; pgTAP 203 proves the same values for finance, the seller, a peer, another tenant, an active deny, the tenant switch and the plan ceiling. Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-06. At the baseline on the local stack at 281 migrations, pgTAP 203 failed 2 of 16, the language check and the per-item permission count (Workbench `runtime/g13-pgtap203-red.log`); after the migration it passed 16 of 16 (`g13-pgtap203-green.log`); the measured reads are in the migration header (`g13-measure-before.log`, `g13-measure-after.log`). The A/B of `auth.spec.ts:49` on the old and new function bodies passed both ways (`proto-e2e-auth49-ab.log`); its cause is recorded in `auth49-analysis.md`. In `proto352` at 922e056adf283655a4caa1eb7c2fe4f4cda6362d with the 11-path payload, on the local stack: 282 migrations, latest `20261206100000`, ledger fingerprint `80c242f03128b4fcde8ed54b4180658f` (`proto-ledger.log`); the full pgTAP run passed 203 files and 4088 assertions (`proto-pgtap-final.log`); the DATABASE smoke passed at 79 tables; Vitest passed 76 of 76 (`hyd-vitest.log`); typecheck, lint, Knip, the production build and AI map exit 0 (`hyd-summary.log`), and the types diff against the database exits 0 (`proto-types-db-diff-final.log`); the end-to-end suite passed 122 of 122 with its axe checks (`proto-e2e-hyd-full.log`); repository consistency reports only RECOVER-1 (`consistency-proto352-final.log`). Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-06: 281 migrations, latest `20261203100000`, ledger fingerprint `99acc093bd6cf5d0e0f307163ab6e217`, `20261206100000` absent, zero rows in `booking_items` and the five functions `language sql` (`primary-preflight-read.log`). Recheck live at the deployment boundary.

Selected Version: SPEC-352; selected: fix at its root the read-cost defect the FE-4 S7 gate found (PERF-4: the four SECURITY DEFINER permission helpers were language sql with a SET clause, so PostgreSQL planned their query again on every call, and app.item_financials asked has_permission six times per booking item, so the ceo profit read took 12-15 s and nine gate tests timed out) by making the four helpers plpgsql with the same queries and adding offset 0 to the item_financials lateral, in one migration with its regression test, and carry the recorded pre-hydration submit obligation (one useHydrated hook guarding every useActionState submit, with one negative end-to-end test), with the master registers, proven on the local stack (0.21-0.73 s, same values for every caller, 122 of 122 end-to-end runs) and applied to Platinum Primary only under the recorded Gate 2, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front-end at its root and never raise UI timeouts

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The four permission helpers are `language plpgsql` with the same queries | Every RLS policy, every `app.*` reader and masked column, pgTAP 203 | WRITE | pgTAP 203 proves the same values for finance, the seller, a peer, another tenant, an active deny, the tenant switch and the plan ceiling; the full suite passes 203 files and 4088 assertions. |
| `app.item_financials` asks the permission once per item | `reporting.booking_item_profit`, `public.booking_item_profit`, the booking pages and sales performance | WRITE | pgTAP 203 counts one `has_permission` call per item; the mask and rows are unchanged. |
| Function names, arguments, return types, volatility, SECURITY DEFINER and search_path | PostgREST, `apps/web/src/lib/database.types.ts`, the generated API | VERIFY | Unchanged; the types and the generated API contract keep their baseline blobs; the types diff against the database exits 0. |
| Grants on the five functions | `authenticated`, `anon`, `public` | VERIFY | Re-asserted unchanged. |
| Every `useActionState` submit waits for hydration | Sign-in, TOTP enrol and code, the 19 write forms, their Playwright tests | WRITE | The negative test proves the server HTML holds sign-in disabled; Vitest 76 of 76 and 122 of 122 end-to-end runs pass. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | PERF-4 registered and fixed, the `booking_items` disposition row updated, dated headers with the older kept. |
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

Existing Mechanism: The database's row-level security, grants, the SECURITY DEFINER permission helpers with their empty search_path, `app.item_financials` with its margin mask (SPEC-139), the pgTAP suite, and `.github/workflows/web-ci.yml`, which runs Vitest, Knip and the real-stack Playwright and axe suites.

Added Property: A permission check keeps one plan per session and one booking item's financials ask it once, with the same values for every caller; every client action form is disabled until React has hydrated; and the suite fails any change that returns the helpers to SQL, flattens the lateral again or renders a submit enabled before hydration.

Causal Negative: At the baseline, pgTAP 203 fails 2 of 16, the language check and the per-item permission count (Workbench `data/records/batch6/fe4/spec352/runtime/g13-pgtap203-red.log`), where this change keeps one plan and one call.

Positive Test Design: pgTAP 203 passes 16 of 16; Vitest passes 76 of 76; the Playwright suite passes 122 of 122 with zero axe violations in both locales at 390 px and on desktop, including the negative pre-hydration test on both projects.

Negative Test Design: pgTAP 203 requires masked financials for a peer without the permission and under an active deny, no row for another tenant, the right tenant after the active-tenant switch and the plan ceiling refusing a feature; the end-to-end test requires sign-in disabled while the scripts are blocked.

Non-Empty Population Obligation: The test establishes two tenants, finance, the item's seller, a peer without the permission, an active deny and booking items with financials before testing the counts, values and refusals.

Mutation Obligation: Restoring the previous function bodies in a rolled-back transaction must turn the two pgTAP 203 assertions red; the baseline reproduction must differ in exactly those.

Post-Implementation Proof Obligation: A fresh approved Primary apply and a separate readback agree with the local ledger and structural fingerprints; the native Finish runs the repository guard, the five guard suites and the web checks through Additional Verification with zero failures; the hosted Web CI, Migration CI and Repository Consistency succeed on the release candidate before any Promote.

## Implementation Steps

1. Check whether `supabase/migrations/20261206100000_permission_checks_are_planned_once.sql` contains `-- A permission check is planned once per session, and a booking item's financials ask it once.`; if so record Already Applied when its Git blob is 962e553faa17d60a161ce6132867aea68cdd87c1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the PERF-4 migration: the four permission helpers become plpgsql with the same queries, app.item_financials gains offset 0 in its g lateral, grants re-asserted), and change nothing else:

   ```text
   -- A permission check is planned once per session, and a booking item's financials ask it once.
   --
   -- FOUND / MEASURED (local stack at 922e056, 281 migrations, the FE-4 S7 gate; Sinai Trips demo tenant):
   --   * `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` were
   --     `language sql stable security definer set search_path = ''`. A SECURITY DEFINER function with a SET
   --     clause is never inlined, and PostgreSQL's SQL-function executor plans its query again on every call:
   --     no plan survives from one call to the next. Every RLS policy, every `app.*` reader and every masked
   --     column calls these helpers, so a list paid the planner thousands of times.
   --   * `app.item_financials` asks `g.ok` in six output columns. The planner flattens the `g` lateral into
   --     each of them, so `app.has_permission('VIEW_FINANCIAL_DOCUMENTS')` and `app.current_user_id()` ran six
   --     times for every booking item (pg_stat_xact_user_functions on one item: has_permission 6 calls).
   --   * Measured (track_functions = all, impersonated `authenticated`, rolled back): the ceo's read of
   --     `public.booking_item_profit` took 12-15 s and the seller's 10.7 s; the seller's
   --     `my_sales_performance` 2.72 s; the documents list 259 ms, the bookings list 236 ms and the leads
   --     list 208 ms. Nine Playwright tests of the FE-4 S7 gate timed out on those reads.
   --
   -- THE SHAPE. The four helpers become `language plpgsql` with the same query as `return (...)`: PL/pgSQL
   -- prepares each query once per session and reuses the plan. Their names, arguments, return types,
   -- volatility, SECURITY DEFINER, the empty search_path, owner, grants and comments are unchanged, and each
   -- query is the same text, comments included. `app.item_financials` stays `language sql` and gains
   -- `offset 0` inside the `g` lateral, which keeps the subquery from being flattened: `g.ok` is computed once
   -- per item and the six columns read it.
   --
   -- DERIVED (same data, same method, after this migration): the ceo's profit read 0.21-0.73 s, the seller's
   -- 108 ms; `my_sales_performance` 55 ms; documents 88 ms, bookings 24 ms, leads 26 ms. One item's
   -- financials call has_permission once (pgTAP 203). Every caller gets the same rows and the same masking:
   -- pgTAP 203 checks finance, the item's seller, a peer without the permission, another tenant, an active
   -- deny, the active-tenant switch and the plan ceiling; the whole suite runs unchanged.
   --
   -- NOT CHANGED: the meaning of every helper; `app.visible_branch_ids` and the other `visible_*` helpers
   -- (converting them was measured and gained nothing); RLS policies; every grant (re-asserted below);
   -- `apps/web/src/lib/database.types.ts` (no signature changes). Deferred, owner Claude: the `events` RLS
   -- keeps timelines at 0.3-0.6 s (trigger: a timeline over 1 s; containment: detail pages only), and the
   -- document triggers keep an upload near 0.5 s (trigger: an upload over 1 s; containment: one write per
   -- request).

   create or replace function app.current_tenant_id()
   returns uuid
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
     return (
     select u.tenant_id
     from public.users u
     where u.auth_user_id = (select auth.uid())
       and u.is_active
       and (
         nullif(current_setting('app.active_tenant_id', true), '') is null
         or u.tenant_id = nullif(current_setting('app.active_tenant_id', true), '')::uuid
       )
     limit 1
     );
   end;
   $function$;

   create or replace function app.current_user_id()
   returns uuid
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
     return (
       select u.id
       from public.users u
       where u.auth_user_id = (select auth.uid())
         and u.is_active
         and u.tenant_id = app.current_tenant_id()
       limit 1
     );
   end;
   $function$;

   create or replace function app.plan_allows(p_feature_code text)
   returns boolean
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $function$
   begin
     return (
       select case
           when p_feature_code is null then true
           else coalesce((
               select fe.is_enabled
               from public.subscriptions s
               join public.feature_entitlements fe
                 on fe.subscription_plan_id = s.subscription_plan_id
                and fe.feature_code = p_feature_code
               where s.tenant_id = app.current_tenant_id()
               order by s.created_at desc
               limit 1
           ), true)
       end
     );
   end;
   $function$;

   create or replace function app.has_permission(p_permission_key text)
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
           select p.id, p.required_feature_code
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
           -- An active deny ends the question. Checked first and independently of every grant path.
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
                      -- AUTH-2 (202607060700): an assignment that has not started grants nothing. The
                      -- same predicate the `override` CTE eight lines above already applies to
                      -- `user_permission_grants`, and the same one `app.visible_branch_ids` and
                      -- `app.visible_department_ids` apply to THIS table.
                      and ura.starts_at <= now()
                      and (ura.ends_at is null or ura.ends_at > now())
                   join public.roles r on r.id = ura.role_id and r.is_active
                   join public.role_permissions rp on rp.role_id = ura.role_id
                   join perm on perm.id = rp.permission_id
               )
           )
           and app.plan_allows((select required_feature_code from perm))
     );
   end;
   $function$;

   create or replace function app.item_financials(p_booking_item_id uuid)
   returns table (
       cost_amount numeric,
       commission_rate numeric,
       profit numeric,
       commission_amount numeric,
       company_profit numeric,
       permitted boolean
   )
   language sql
   stable
   security definer
   set search_path = ''
   as $function$
       select case when g.ok then coalesce(bi.cost_amount, 0) end,
              case when g.ok then bi.commission_rate end,
              case when g.ok then v.gross end,
              case when g.ok then round(greatest(v.gross, 0) * coalesce(bi.commission_rate, 0), 2) end,
              case when g.ok then v.gross - round(greatest(v.gross, 0) * coalesce(bi.commission_rate, 0), 2) end,
              g.ok
       from public.booking_items bi
       cross join lateral (
           select coalesce(bi.selling_amount, 0) - coalesce(bi.cost_amount, 0) as gross
       ) v
       cross join lateral (
           -- coalesce is load-bearing, not defensive tidying. `x in (a, b, c)` returns NULL rather
           -- than false when x matches none of them and any is NULL, which is the normal case here --
           -- most items have no operational owner. The masking still worked (`case when null` yields
           -- null), but `permitted` came back NULL, so a consumer could not distinguish "you may not
           -- see this" from "unknown". A flag that is sometimes NULL is not a flag.
           select coalesce(
                      app.has_permission('VIEW_FINANCIAL_DOCUMENTS')
                      or coalesce(app.current_user_id() in
                          (bi.owner_user_id, bi.sales_owner_user_id, bi.operational_owner_user_id), false),
                      false) as ok
           -- offset 0 keeps this subquery from being flattened into the six columns above, so the
           -- permission is asked once per item rather than once per column (SPEC-352).
           offset 0
       ) g
       where bi.id = p_booking_item_id
         and bi.tenant_id = app.current_tenant_id()
   $function$;

   revoke all on function app.current_tenant_id() from public, anon;
   revoke all on function app.current_user_id() from public, anon;
   revoke all on function app.plan_allows(text) from public, anon;
   revoke all on function app.has_permission(text) from public, anon;
   revoke all on function app.item_financials(uuid) from public, anon;
   grant execute on function app.current_tenant_id() to authenticated;
   grant execute on function app.current_user_id() to authenticated;
   grant execute on function app.plan_allows(text) to authenticated;
   grant execute on function app.has_permission(text) to authenticated;
   grant execute on function app.item_financials(uuid) to authenticated;
   ```

   The resulting file's Git blob is 962e553faa17d60a161ce6132867aea68cdd87c1.

2. Check whether `supabase/tests/203_permission_checks_are_planned_once_test.sql` contains `-- pgTAP: the permission helpers keep their meaning in their new language, and one item's financials ask the`; if so record Already Applied when its Git blob is 9797077417417a12d2bceeef0fdf004f8459794b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the PERF-4 regression test), and change nothing else:

   ```text
   -- pgTAP: the permission helpers keep their meaning in their new language, and one item's financials ask the
   -- permission once (SPEC-352).
   --
   -- FOUND: app.current_tenant_id, app.current_user_id, app.has_permission and app.plan_allows were SQL-language
   -- SECURITY DEFINER functions, which PostgreSQL plans again on every call; and app.item_financials flattened its
   -- permission lateral into six columns, so has_permission ran six times per booking item. The ceo's profit read
   -- took 12-15 s on the local demo tenant. The helpers are now PL/pgSQL (one plan per session) and the lateral
   -- keeps `offset 0`.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
   -- PERF-4: the per-item permission count (the regression itself), a rewrite that changes who sees money
   -- (finance, the item's seller, a peer without the permission, an active deny), tenant isolation (another
   -- tenant, the active-tenant switch), the plan ceiling's null feature, and the definer surface (SECURITY
   -- DEFINER, STABLE, the empty search_path, EXECUTE for authenticated only).
   --
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(16);

   -- Function call counts for this transaction, so a test can count how often a helper ran.
   set local track_functions = 'all';

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;

   -- How many times one read of one item's financials ran app.has_permission.
   create function pg_temp.permission_calls(p_item uuid) returns bigint language plpgsql as $$
   declare v_before bigint; v_after bigint;
   begin
     select coalesce(sum(calls), 0) into v_before from pg_stat_xact_user_functions
      where schemaname = 'app' and funcname = 'has_permission';
     perform * from app.item_financials(p_item);
     select coalesce(sum(calls), 0) into v_after from pg_stat_xact_user_functions
      where schemaname = 'app' and funcname = 'has_permission';
     return v_after - v_before;
   end;
   $$;

   insert into auth.users (id, email) values
     ('c2030000-0000-0000-0000-0000000000a1','seller203@example.com'),
     ('c2030000-0000-0000-0000-0000000000a2','peer203@example.com'),
     ('c2030000-0000-0000-0000-0000000000a3','money203@example.com'),
     ('c2030000-0000-0000-0000-0000000000b1','rival203@example.com');

   insert into public.tenants (id, name, slug, status) values
     ('c2030000-0000-0000-0000-000000000001','Planned Travel','planned-travel-203','active'),
     ('c2030000-0000-0000-0000-000000000002','Rival Travel','rival-travel-203','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-000000000001','Luxor','luxor'),
     ('c2030000-0000-0000-0000-00000000000b','c2030000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2030000-0000-0000-0000-0000000000c1','c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-00000000000a','sales','Luxor Sales'),
     ('c2030000-0000-0000-0000-0000000000c2','c2030000-0000-0000-0000-000000000002','c2030000-0000-0000-0000-00000000000b','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2030000-0000-0000-0000-000000000011','c2030000-0000-0000-0000-000000000001','Seller','seller203@example.com',true,'c2030000-0000-0000-0000-0000000000a1'),
     ('c2030000-0000-0000-0000-000000000012','c2030000-0000-0000-0000-000000000001','Peer','peer203@example.com',true,'c2030000-0000-0000-0000-0000000000a2'),
     ('c2030000-0000-0000-0000-000000000013','c2030000-0000-0000-0000-000000000001','Finance','money203@example.com',true,'c2030000-0000-0000-0000-0000000000a3'),
     ('c2030000-0000-0000-0000-000000000021','c2030000-0000-0000-0000-000000000002','Rival','rival203@example.com',true,'c2030000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-000000000011','c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1',true),
     ('c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-000000000012','c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1',true),
     ('c2030000-0000-0000-0000-000000000002','c2030000-0000-0000-0000-000000000021','c2030000-0000-0000-0000-00000000000b','c2030000-0000-0000-0000-0000000000c2',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2030000-0000-0000-0000-000000000001'::uuid,'c2030000-0000-0000-0000-000000000011'::uuid,'employee'),
                ('c2030000-0000-0000-0000-000000000001'::uuid,'c2030000-0000-0000-0000-000000000012'::uuid,'employee'),
                ('c2030000-0000-0000-0000-000000000001'::uuid,'c2030000-0000-0000-0000-000000000013'::uuid,'finance_manager'),
                ('c2030000-0000-0000-0000-000000000002'::uuid,'c2030000-0000-0000-0000-000000000021'::uuid,'tenant_owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
     ('c2030000-0000-0000-0000-0000000000d1','c2030000-0000-0000-0000-000000000001','person','Planned Customer','+201115550203');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id,
                                owner_branch_id, owner_department_id, booking_status_code, title, booking_reference)
   values ('c2030000-0000-0000-0000-0000000000f1','c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-00000000000a',
           'c2030000-0000-0000-0000-0000000000c1','c2030000-0000-0000-0000-0000000000d1','c2030000-0000-0000-0000-000000000011',
           'c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1','draft','Karnak','BK-LXR-2031');
   -- A hotel the seller sold: 5000 selling, 3000 cost, 10% commission -> profit 2000, commission 200, company 1800.
   -- No operational owner, the common case the coalesce in item_financials exists for.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, is_archived,
                                     owner_user_id, sales_owner_user_id, owner_branch_id, owner_department_id,
                                     currency_code, cost_amount, selling_amount, commission_rate)
   values ('c2030000-0000-0000-0000-0000000000e1','c2030000-0000-0000-0000-000000000001','c2030000-0000-0000-0000-0000000000f1',
           'hotel','draft',false,'c2030000-0000-0000-0000-000000000011','c2030000-0000-0000-0000-000000000011',
           'c2030000-0000-0000-0000-00000000000a','c2030000-0000-0000-0000-0000000000c1','EGP',3000,5000,0.10);

   -- ---------------------------------------------------------------------------------------------
   -- The definer surface: the language changed, nothing else did.
   -- ---------------------------------------------------------------------------------------------
   select is(
     (select string_agg(p.proname || ':' || l.lanname, ' ' order by p.proname) from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
       where n.nspname = 'app'
         and p.proname in ('current_tenant_id','current_user_id','has_permission','plan_allows','item_financials'))::text,
     'current_tenant_id:plpgsql current_user_id:plpgsql has_permission:plpgsql item_financials:sql plan_allows:plpgsql',
     'the four permission helpers are PL/pgSQL (one plan per session); item_financials stays SQL');
   select ok((select bool_and(p.prosecdef and p.provolatile = 's' and p.proconfig = array['search_path=""'])
                from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where n.nspname = 'app'
                 and p.proname in ('current_tenant_id','current_user_id','has_permission','plan_allows','item_financials')),
     'all five stay SECURITY DEFINER, STABLE and pinned to the empty search_path');
   select ok((select bool_and(has_function_privilege('authenticated', p.oid, 'execute')
                              and not has_function_privilege('anon', p.oid, 'execute'))
                from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where n.nspname = 'app'
                 and p.proname in ('current_tenant_id','current_user_id','has_permission','plan_allows','item_financials')),
     'all five stay executable by authenticated and closed to anon');

   set local role authenticated;

   -- ---------------------------------------------------------------------------------------------
   -- The regression itself: one item, one permission question.
   -- ---------------------------------------------------------------------------------------------
   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a2');
   select is(pg_temp.permission_calls('c2030000-0000-0000-0000-0000000000e1'), 1::bigint,
     'ONE ITEM''S FINANCIALS ASK has_permission ONCE -- not once per masked column (it was six)');

   -- ---------------------------------------------------------------------------------------------
   -- Who sees the money is unchanged.
   -- ---------------------------------------------------------------------------------------------
   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a3');
   select results_eq(
     $$select cost_amount, commission_rate, profit, commission_amount, company_profit, permitted
         from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
     $$values (3000::numeric, 0.10::numeric, 2000::numeric, 200.00::numeric, 1800.00::numeric, true)$$,
     'finance (VIEW_FINANCIAL_DOCUMENTS) sees the item''s cost, profit and commission');

   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a1');
   select results_eq(
     $$select cost_amount, profit, permitted from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
     $$values (3000::numeric, 2000::numeric, true)$$,
     'the item''s own seller sees its money without the permission');
   select is(app.current_user_id(), 'c2030000-0000-0000-0000-000000000011'::uuid,
     'current_user_id is the caller''s own row');
   select is(app.current_tenant_id(), 'c2030000-0000-0000-0000-000000000001'::uuid,
     'current_tenant_id is the caller''s own tenant');

   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a2');
   select results_eq(
     $$select cost_amount, commission_rate, profit, commission_amount, company_profit, permitted
         from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
     $$values (null::numeric, null::numeric, null::numeric, null::numeric, null::numeric, false)$$,
     'a peer without the permission gets every figure masked and permitted false, never NULL');
   select ok(not app.has_permission('VIEW_FINANCIAL_DOCUMENTS'),
     'an employee does not hold VIEW_FINANCIAL_DOCUMENTS');

   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000b1');
   select is((select count(*)::int from app.item_financials('c2030000-0000-0000-0000-0000000000e1')), 0,
     'TENANT: another company''s owner gets no row for this item');

   -- ---------------------------------------------------------------------------------------------
   -- The active-tenant switch and the plan ceiling keep their meaning.
   -- ---------------------------------------------------------------------------------------------
   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a1');
   select set_config('app.active_tenant_id', 'c2030000-0000-0000-0000-000000000002', true);
   select ok(app.current_tenant_id() is null and app.current_user_id() is null,
     'TENANT: an active tenant the caller is not a member of resolves to no tenant and no user');
   select set_config('app.active_tenant_id', 'c2030000-0000-0000-0000-000000000001', true);
   select is(app.current_tenant_id(), 'c2030000-0000-0000-0000-000000000001'::uuid,
     'an active tenant the caller belongs to resolves to that tenant');
   select set_config('app.active_tenant_id', '', true);
   select ok(app.plan_allows(null), 'a permission with no feature code is never held back by the plan');

   -- ---------------------------------------------------------------------------------------------
   -- An active deny still ends the question, before any role grant.
   -- ---------------------------------------------------------------------------------------------
   reset role;
   -- Seeded with no caller: the grant-authority guard asks MANAGE_PERMISSIONS of a signed-in caller only.
   select set_config('request.jwt.claims', '', true);
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select 'c2030000-0000-0000-0000-000000000001', 'c2030000-0000-0000-0000-000000000013', p.id, 'deny', 'pgTAP 203'
   from public.permissions p where p.key = 'VIEW_FINANCIAL_DOCUMENTS';
   set local role authenticated;

   select pg_temp.as_user('c2030000-0000-0000-0000-0000000000a3');
   select ok(not app.has_permission('VIEW_FINANCIAL_DOCUMENTS'),
     'AUTH: an active deny overrides finance''s role grant');
   select results_eq(
     $$select cost_amount, profit, permitted from app.item_financials('c2030000-0000-0000-0000-0000000000e1')$$,
     $$values (null::numeric, null::numeric, false)$$,
     'PRIVILEGE: denied finance, not the item''s seller, sees the item masked');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 9797077417417a12d2bceeef0fdf004f8459794b.

3. Check whether `apps/web/src/hooks/use-hydrated.ts` contains `export function useHydrated() {`; if so record Already Applied when its Git blob is a92ced4f0360b13d1c752fe4b9aa67e29cf48d48, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the useHydrated hook: false on the server and in the first client render, true once React has hydrated), and change nothing else:

   ```text
   import { useSyncExternalStore } from "react";

   const subscribe = () => () => {};

   /**
    * False on the server and in the first client render, true once React has hydrated. A form whose result is drawn by
    * React (useActionState) keeps its submit disabled until then: a submit before hydration posts without JavaScript,
    * and the reply (a QR code, an error) would never be shown (MFA-PREHYDRATION-DECISION).
    */
   export function useHydrated() {
     return useSyncExternalStore(
       subscribe,
       () => true,
       () => false,
     );
   }
   ```

   The resulting file's Git blob is a92ced4f0360b13d1c752fe4b9aa67e29cf48d48.

4. Check whether `apps/web/src/components/auth/sign-in-form.tsx` contains `import { useHydrated } from "@/hooks/use-hydrated";`; if so record Already Applied when its Git blob is df6ec66b803bfa476e40b10c2b5f65cd10f38f68, and otherwise stop and report. Otherwise make exactly these 3 edits (the sign-in submit disabled until hydration), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { useActionState } from "react";
   ```
   insert
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   ```

   b) immediately after the line
   ```text
     const [state, action, pending] = useActionState(signIn, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   c) replace the line
   ```text
           <Button type="submit" disabled={pending}>
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending}>
   ```

   The resulting file's Git blob is df6ec66b803bfa476e40b10c2b5f65cd10f38f68.

5. Check whether `apps/web/src/components/auth/totp-forms.tsx` contains `import { useHydrated } from "@/hooks/use-hydrated";`; if so record Already Applied when its Git blob is 7ca6ffb9aff3597689a6a78b693e790ede4f0372, and otherwise stop and report. Otherwise make exactly these 5 edits (the TOTP enrol and code submits disabled until hydration), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { useActionState } from "react";
   ```
   insert
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   ```

   b) immediately after the line
   ```text
     const [state, formAction, pending] = useActionState(action, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   c) replace the line
   ```text
           <Button type="submit" disabled={pending}>
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending}>
   ```

   d) immediately after the line
   ```text
     const [enrollment, start, starting] = useActionState(beginEnrollment, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   e) replace the line
   ```text
             <Button type="submit" disabled={starting}>
   ```
   with
   ```text
             <Button type="submit" disabled={!hydrated || starting}>
   ```

   The resulting file's Git blob is 7ca6ffb9aff3597689a6a78b693e790ede4f0372.

6. Check whether `apps/web/src/components/crm/write-forms.tsx` contains `import { useHydrated } from "@/hooks/use-hydrated";`; if so record Already Applied when its Git blob is 56139d9c5a797901a60eeccf35191caf6633465e, and otherwise stop and report. Otherwise make exactly these 24 edits (the 19 write-form submits disabled until hydration), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   import { useActionState } from "react";
   ```
   insert
   ```text
   import { useHydrated } from "@/hooks/use-hydrated";
   ```

   b) immediately after the line
   ```text
     const [state, action, pending] = useActionState(createLead, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   c) replace the lines
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.createLead")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordInteraction, undefined);
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.createLead")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordInteraction, undefined);
     const hydrated = useHydrated();
   ```

   d) replace the lines
   ```text
             <Textarea id="summary" name="summary" maxLength={2000} rows={3} defaultValue={v?.summary} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
   ```
   with
   ```text
             <Textarea id="summary" name="summary" maxLength={2000} rows={3} defaultValue={v?.summary} />
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
   ```

   e) replace the lines
   ```text
     const label = t("work.moveTo", { status: codeLabel(t, "leadStatus", to) ?? to });
     return (
       <form action={action} aria-label={label} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="to" value={to} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="outline" disabled={pending} className="w-fit">
           {pending ? t("write.pending") : label}
         </Button>
       </form>
     );
   }

   export function CloseForm({ leadId, from, targets, reasons }: { leadId: string; from: string; targets: readonly string[]; reasons: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveLead, undefined);
   ```
   with
   ```text
     const hydrated = useHydrated();
     const label = t("work.moveTo", { status: codeLabel(t, "leadStatus", to) ?? to });
     return (
       <form action={action} aria-label={label} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="to" value={to} />
         <WriteAlert error={state?.error} />
         <Button type="submit" variant="outline" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : label}
         </Button>
       </form>
     );
   }

   export function CloseForm({ leadId, from, targets, reasons }: { leadId: string; from: string; targets: readonly string[]; reasons: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(moveLead, undefined);
     const hydrated = useHydrated();
   ```

   f) replace the lines
   ```text
           <Button type="submit" variant="destructive" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("work.close")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ConvertForm({ leadId, customer }: { leadId: string; customer: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(convertLead, undefined);
     return (
       <form action={action} aria-label={t("work.convert")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("work.convertHint", { name: customer })}</p>
         <Button type="submit" disabled={pending} className="w-fit">
           {pending ? t("write.pending") : t("work.convert")}
         </Button>
       </form>
     );
   }

   type Assignee = { id: string; full_name: string; email: string | null };

   export function AssignForm({ leadId, current, assignees }: { leadId: string; current: string | null; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(assignLead, undefined);
   ```
   with
   ```text
           <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("work.close")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ConvertForm({ leadId, customer }: { leadId: string; customer: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(convertLead, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("work.convert")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="leadId" value={leadId} />
         <WriteAlert error={state?.error} />
         <p className="text-sm text-muted-foreground">{t("work.convertHint", { name: customer })}</p>
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
           {pending ? t("write.pending") : t("work.convert")}
         </Button>
       </form>
     );
   }

   type Assignee = { id: string; full_name: string; email: string | null };

   export function AssignForm({ leadId, current, assignees }: { leadId: string; current: string | null; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(assignLead, undefined);
     const hydrated = useHydrated();
   ```

   g) replace the lines
   ```text
             <Textarea id="assignNote" name="reason" maxLength={500} rows={2} required={!!current} defaultValue={v?.reason} />
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
   ```
   with
   ```text
             <Textarea id="assignNote" name="reason" maxLength={500} rows={2} required={!!current} defaultValue={v?.reason} />
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
   ```

   h) immediately after the line
   ```text
     const [state, action, pending] = useActionState(distributeLeads, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   i) replace the lines
   ```text
           </fieldset>
           <Button type="submit" disabled={pending} className="w-fit">
   ```
   with
   ```text
           </fieldset>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
   ```

   j) immediately after the line
   ```text
     const [state, action, pending] = useActionState(mergeCustomer, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   k) replace the line
   ```text
           <Button type="submit" variant="destructive" disabled={pending} className="w-fit">
   ```
   with
   ```text
           <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
   ```

   l) immediately after the line
   ```text
     const [state, action, pending] = useActionState(createCustomer, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   m) replace the lines
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.createCustomer")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addContactMethod, undefined);
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.createCustomer")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addContactMethod, undefined);
     const hydrated = useHydrated();
   ```

   n) replace the lines
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addContact")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addCustomerNote, undefined);
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addContact")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(addCustomerNote, undefined);
     const hydrated = useHydrated();
   ```

   o) replace the lines
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addNote")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** The one purpose the database takes today is advertising data use (ad_user_data); it refuses any other. */
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordConsent, undefined);
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.addNote")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** The one purpose the database takes today is advertising data use (ad_user_data); it refuses any other. */
   export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(recordConsent, undefined);
     const hydrated = useHydrated();
   ```

   p) replace the lines
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? t("write.pending") : t("write.recordConsent")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ClaimForm() {
     const t = useTranslations("App");
     const locale = useLocale();
     const [state, action, pending] = useActionState(claimMembership, undefined);
     return (
       <form action={action} aria-label={t("claim")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <p className="text-sm text-muted-foreground">{t("claimHint")}</p>
         {state?.error ? (
           <Alert variant="destructive">
             <AlertDescription data-error={state.error}>{t(state.error === "none" ? "claimNone" : "claimFailed")}</AlertDescription>
           </Alert>
         ) : null}
         <Button type="submit" disabled={pending} className="w-fit">
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? t("write.pending") : t("write.recordConsent")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   export function ClaimForm() {
     const t = useTranslations("App");
     const locale = useLocale();
     const [state, action, pending] = useActionState(claimMembership, undefined);
     const hydrated = useHydrated();
     return (
       <form action={action} aria-label={t("claim")} className="flex flex-col gap-3">
         <input type="hidden" name="locale" value={locale} />
         <p className="text-sm text-muted-foreground">{t("claimHint")}</p>
         {state?.error ? (
           <Alert variant="destructive">
             <AlertDescription data-error={state.error}>{t(state.error === "none" ? "claimNone" : "claimFailed")}</AlertDescription>
           </Alert>
         ) : null}
         <Button type="submit" disabled={!hydrated || pending} className="w-fit">
   ```

   q) immediately after the line
   ```text
     const [state, action, pending] = useActionState(createTask, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   r) replace the lines
   ```text
           </Field>
           <Button type="submit" disabled={pending} className="w-fit">
   ```
   with
   ```text
           </Field>
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
   ```

   s) replace the lines
   ```text
     const moves = TASK_MOVES[from] ?? [];
     if (!moves.length) return null;
     return (
       <form action={action} aria-label={t("tasks.moves")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="taskId" value={taskId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="back" value={back} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "completed" ? "default" : to === "cancelled" ? "ghost" : "outline"} disabled={pending}>
               {t(`tasks.move.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   /** Hand an open task to someone else (assign_task); it carries the owner the page showed, as the lead assignment does. */
   export function TaskHandOver({ taskId, current, back, assignees }: { taskId: string; current: string; back: string; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(assignTask, undefined);
   ```
   with
   ```text
     const hydrated = useHydrated();
     const moves = TASK_MOVES[from] ?? [];
     if (!moves.length) return null;
     return (
       <form action={action} aria-label={t("tasks.moves")} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="taskId" value={taskId} />
         <input type="hidden" name="from" value={from} />
         <input type="hidden" name="back" value={back} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "completed" ? "default" : to === "cancelled" ? "ghost" : "outline"} disabled={!hydrated || pending}>
               {t(`tasks.move.${to}`)}
             </Button>
           ))}
         </div>
       </form>
     );
   }

   /** Hand an open task to someone else (assign_task); it carries the owner the page showed, as the lead assignment does. */
   export function TaskHandOver({ taskId, current, back, assignees }: { taskId: string; current: string; back: string; assignees: Assignee[] }) {
     const t = useTranslations("Crm");
     const locale = useLocale();
     const [state, action, pending] = useActionState(assignTask, undefined);
     const hydrated = useHydrated();
   ```

   t) replace the line
   ```text
           <Button type="submit" size="sm" variant="outline" disabled={pending} className="w-fit">
   ```
   with
   ```text
           <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit">
   ```

   u) immediately after the line
   ```text
     const [state, action, pending] = useActionState(createCampaign, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   v) replace the lines
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** A campaign's moves (advance_marketing_campaign), one button each; it carries the status the page showed. */
   export function CampaignMoves({ campaignId, from, name }: { campaignId: string; from: string; name: string }) {
     const t = useTranslations("Marketing");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceCampaign, undefined);
     const moves = CAMPAIGN_MOVES[from] ?? [];
     if (!moves.length) return null;
     return (
       <form action={action} aria-label={`${t("moves")}: ${name}`} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="campaignId" value={campaignId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "active" ? "default" : to === "archived" ? "ghost" : "outline"} disabled={pending}>
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
             {pending ? c("pending") : t("create")}
           </Button>
         </FieldGroup>
       </form>
     );
   }

   /** A campaign's moves (advance_marketing_campaign), one button each; it carries the status the page showed. */
   export function CampaignMoves({ campaignId, from, name }: { campaignId: string; from: string; name: string }) {
     const t = useTranslations("Marketing");
     const locale = useLocale();
     const [state, action, pending] = useActionState(advanceCampaign, undefined);
     const hydrated = useHydrated();
     const moves = CAMPAIGN_MOVES[from] ?? [];
     if (!moves.length) return null;
     return (
       <form action={action} aria-label={`${t("moves")}: ${name}`} className="flex flex-col gap-2">
         <input type="hidden" name="locale" value={locale} />
         <input type="hidden" name="campaignId" value={campaignId} />
         <input type="hidden" name="from" value={from} />
         <WriteAlert error={state?.error} />
         <div className="flex flex-wrap gap-2">
           {moves.map((to) => (
             <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "active" ? "default" : to === "archived" ? "ghost" : "outline"} disabled={!hydrated || pending}>
   ```

   w) immediately after the line
   ```text
     const [state, action, pending] = useActionState(recordConversion, undefined);
   ```
   insert
   ```text
     const hydrated = useHydrated();
   ```

   x) replace the line
   ```text
           <Button type="submit" disabled={pending} className="w-fit">
   ```
   with
   ```text
           <Button type="submit" disabled={!hydrated || pending} className="w-fit">
   ```

   The resulting file's Git blob is 56139d9c5a797901a60eeccf35191caf6633465e.

7. Check whether `apps/web/e2e/auth.spec.ts` contains `before React hydrates, sign-in cannot be submitted, so no click posts a form whose answer React draws`; if so record Already Applied when its Git blob is 83c92e91e2af253ac25254cd1301252d7f7270a5, and otherwise stop and report. Otherwise make exactly this one edit (the negative pre-hydration end-to-end test), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   }

   ```
   insert
   ```text
   test("before React hydrates, sign-in cannot be submitted, so no click posts a form whose answer React draws", async ({ page }) => {
     // With the scripts blocked the page never hydrates: the server HTML alone must hold the button disabled
     // (MFA-PREHYDRATION-DECISION). The fixture's goto waits for hydration, so the page is opened from the address bar.
     await page.route("**/_next/static/chunks/**", (route) => route.abort());
     await page.goto("about:blank");
     const address = new URL("/en/sign-in", test.info().project.use.baseURL).href;
     await page.evaluate((url) => window.location.assign(url), address);
     await page.waitForURL(/\/en\/sign-in$/);
     await expect(page.getByRole("button", { name: labels("en").submit })).toBeDisabled();
     await page.unroute("**/_next/static/chunks/**");
     await page.goto("/en/sign-in");
     await expect(page.getByRole("button", { name: labels("en").submit })).toBeEnabled();
   });

   ```

   The resulting file's Git blob is 83c92e91e2af253ac25254cd1301252d7f7270a5.

8. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found, under the owner`; if so record Already Applied when its Git blob is 2361232bbd63b210dd8cf4b4417d90e5796b4d53, and otherwise stop and report. Otherwise make exactly this one edit (the dated SPEC-352 header with the older one kept as Previously), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: `reporting.booking_item_profit` takes `booking_id` and `booking_item_id` from `public.booking_items`, so a read of one booking's or a few items' profit no longer runs the profit function for every item in the tenant (PERF-3).)
   ```
   with
   ```text
   Last updated: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` become `language plpgsql` with the same queries, so each keeps its plan for the session instead of being planned again on every call, and `app.item_financials` asks the financial permission once per booking item instead of six times, so the profit, sales-performance and list reads that timed out the gate return in milliseconds (PERF-4); and every client action form stays disabled until React has hydrated, so a click can no longer post a form natively and draw a blank page (the pre-hydration submit defect recorded in the FE-4 UI lane on 2026-12-01).)

   Previously: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found, under the owner's instruction of 2026-12-03 to fix a backend gap found during the front end at its root and the standing Gate 2 of 2026-11-30: `reporting.booking_item_profit` takes `booking_id` and `booking_item_id` from `public.booking_items`, so a read of one booking's or a few items' profit no longer runs the profit function for every item in the tenant (PERF-3).)
   ```

   The resulting file's Git blob is 2361232bbd63b210dd8cf4b4417d90e5796b4d53.

9. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found: PERF-4 registers and fixes`; if so record Already Applied when its Git blob is fdb43bbd45a8cf53445cb77c2c74f6375f44f55f, and otherwise stop and report. Otherwise make exactly these 2 edits (PERF-4 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found: PERF-3 registers and fixes `reporting.booking_item_profit` running the profit function for every booking item the caller can read before a booking or item filter applied, so one booking's read took 603 ms on 80 items and grew with the tenant. Proven on the local stack, red before the migration and green after.)
   ```
   with
   ```text
   Last updated: 2026-12-06 (CRM SPEC-352, a defect the FE-4 S7 gate found: PERF-4 registers and fixes the permission helpers being planned again on every call and `app.item_financials` asking the permission six times per booking item, so the ceo's booking profit read took 12-15 s and nine gate tests timed out. Proven on the local stack, red before the migration and green after.)

   Previously: 2026-12-03 (CRM SPEC-351, a defect the FE-4 S2 gate found: PERF-3 registers and fixes `reporting.booking_item_profit` running the profit function for every booking item the caller can read before a booking or item filter applied, so one booking's read took 603 ms on 80 items and grew with the tenant. Proven on the local stack, red before the migration and green after.)
   ```

   b) immediately after the line
   ```text
   | PERF-3 | **A read of one booking's item profit ran the profit function for every booking item the caller could read** | performance / reporting views | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-03 (CRM SPEC-351, `20261203100000`).** MEASURED on the local stack at `e6771e1` (280 migrations, EXPLAIN ANALYZE as a ceo of the e2e tenant, 80 booking items): `reporting.booking_item_profit` took `booking_id` and `booking_item_id` from `app.booking_item_profit`, a plpgsql function the planner cannot see through, so `booking_id=eq.<id>` (the booking page) and `booking_item_id=in.(...)` (the booking lists) stayed on the Function Scan: one booking's read of 2 items ran the function 80 times and took 603 ms, and eight Playwright tests of the FE-4 S2 gate timed out on the booking page. Latent on Primary, which holds no booking item. Repair: the view takes both keys from `public.booking_items`, the row the function is called for, so the filter reaches `booking_items_booking_id_idx` or the primary key first; every other column still comes from the function, which keeps the tenant, archive and status exclusions and the margin mask (SEC-4). The same read ran the function twice and took 27.9 ms. Columns, order, grants and `security_invoker` are unchanged; the two keys now report NOT NULL. Deferred: an unfiltered read still runs the function once per readable item (owner Claude; trigger: an unfiltered profit list; containment: every client read is filtered by booking or item ids). Guard: `202_booking_item_profit_reads_are_bounded_test.sql` (the view equals the function row for row for each caller, a filtered read reaches the table index before the function, another tenant reads nothing) | — | SPEC-351-booking-item-profit-reads-are-bounded | 12-03 | 12-03 |
   ```
   insert
   ```text
   | PERF-4 | **A permission check was planned again on every call, and one booking item's financials asked it six times** | performance / authorization helpers | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-06 (CRM SPEC-352, `20261206100000`).** MEASURED on the local stack at `922e056` (281 migrations, the Sinai Trips demo tenant, `track_functions = all`, impersonated `authenticated`, rolled back): `app.current_tenant_id`, `app.current_user_id`, `app.has_permission` and `app.plan_allows` were `language sql stable security definer set search_path = '`; a SECURITY DEFINER function with a SET clause is never inlined and the SQL-function executor plans its query again on every call, and every RLS policy, `app.*` reader and masked column calls them. `app.item_financials` reads `g.ok` in six columns and the planner flattened the `g` lateral into each, so `has_permission` ran six times per item. The ceo's read of `public.booking_item_profit` took 12-15 s and the seller's 10.7 s, `my_sales_performance` 2.72 s, the documents list 259 ms, bookings 236 ms and leads 208 ms; nine Playwright tests of the FE-4 S7 gate timed out. Repair: the four helpers become `language plpgsql` returning the same query, so PL/pgSQL keeps each plan for the session; names, arguments, return types, volatility, SECURITY DEFINER, the empty search_path, owner, grants and comments are unchanged; `app.item_financials` gains `offset 0` in the `g` lateral, so the permission is asked once per item. After: ceo 0.21-0.73 s, seller 108 ms, `my_sales_performance` 55 ms, documents 88 ms, bookings 24 ms, leads 26 ms. Converting the `visible_*` helpers was measured and gained nothing, so they are unchanged. Deferred, owner Claude: the `events` RLS keeps a timeline at 0.3-0.6 s (trigger: a timeline over 1 s; containment: detail pages only); the document triggers keep an upload near 0.5 s (trigger: an upload over 1 s; containment: one write per request). Guard: `203_permission_checks_are_planned_once_test.sql` (the helpers' language, security, volatility, search_path and grants; one permission call per item; the same masking for finance, the item's seller, a peer, another tenant, an active deny, the active-tenant switch and the plan ceiling) | — | SPEC-352-permission-checks-are-planned-once | 12-06 | 12-06 |
   ```

   The resulting file's Git blob is fdb43bbd45a8cf53445cb77c2c74f6375f44f55f.

10. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `gains PERF-4, fixed, a read-cost defect of the permission helpers and`; if so record Already Applied when its Git blob is 587c0a2ac5eaa0b2b07a98ab10bc39cb7738031f, and otherwise stop and report. Otherwise make exactly these 2 edits (the dated SPEC-352 header and the booking_items row), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-03 (CRM SPEC-351: `booking_items` gains PERF-3, fixed, a read-cost defect of the profit view over this table. Coverage stays 79 of 79 and no disposition changes.)
   ```
   with
   ```text
   Last updated: 2026-12-06 (CRM SPEC-352: `booking_items` gains PERF-4, fixed, a read-cost defect of the permission helpers and `app.item_financials` over this table. Coverage stays 79 of 79 and no disposition changes.)

   Previously: 2026-12-03 (CRM SPEC-351: `booking_items` gains PERF-3, fixed, a read-cost defect of the profit view over this table. Coverage stays 79 of 79 and no disposition changes.)
   ```

   b) replace the line
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, PERF-3 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. The disposition stays `AUDITED-OPEN` on BOOK-13 |
   ```
   with
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, PERF-3, PERF-4 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13 |
   ```

   The resulting file's Git blob is 587c0a2ac5eaa0b2b07a98ab10bc39cb7738031f.

11. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-352 pre-deploy verification.`; if so record Already Applied when its Git blob is 2b5f3a74d7b191d2f90b8a0757203b447936ca3b, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 282, Platinum Primary verified separately at 281), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 281 migrations** (latest `20261203100000`), ledger `99acc093bd6cf5d0e0f307163ab6e217`. full-function-surface hash `3eb07b186ed61d85d2af37972a882205` (366 functions), structural-surface hash `4502ca4236060b59ac80fd3dcec7da51` (3,228 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-03. **80 client RPCs**. Suite **202 files / 4072 assertions**.
   ```
   with
   ```text
   Live state: SPEC-352 pre-deploy verification. **Repository and local stack at 282 migrations** (latest `20261206100000`), ledger `80c242f03128b4fcde8ed54b4180658f`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 281 migrations** (latest `20261203100000`), with the SPEC-352 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **80 client RPCs**. Suite **203 files / 4088 assertions**.
   ```

   The resulting file's Git blob is 2b5f3a74d7b191d2f90b8a0757203b447936ca3b.

12. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness, including the full SQL tests, HTTP and the smoke at 79 public tables, API generation and Git blob comparison with the baseline contract. Verify 282 migrations, latest `20261206100000`, fingerprint `80c242f03128b4fcde8ed54b4180658f`, 203 files and 4088 assertions. Compare the catalog against the isolated evidence. Read live Primary project `vrvtsxexkiiiivlkdxzp`: require 281 migrations, latest `20261203100000`, fingerprint `99acc093bd6cf5d0e0f307163ab6e217`, the target absent and certified Primary parity. Preserve the scoped baseline row count for `booking_items`, fresh lock evidence and the native exact-DDL and recovery prerequisites. Verify the migration file's tracked Git blob, SHA-256 and the MD5 received by the intended connected Primary route. While these measurements agree, the manifest keeps the pre-deploy Live state of Step 11. Require the unchanged consistency guard to report only the missing exact Primary row under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay and check only this expected refusal. The real implementation commit and DONE belong after the Primary readback, parity and record updates.

13. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path for `vrvtsxexkiiiivlkdxzp`. Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write. Apply `20261206100000`. Afterward verify the expected ledger row, the four helpers `language plpgsql` with SECURITY DEFINER and the empty search_path, `offset 0` in `app.item_financials`, the grants on the five functions, the catalog fingerprints and the scoped row count. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

14. **Record verified closure and resolve RECOVER-1.** From the actual live Primary and local evidence, record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method, replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash` carrying the matched hashes and their counts, retain the suite count and regenerate discovery. No other payload file changes after Step 11. Require repository consistency and parity evidence PASS before Runtime Checkpoint DONE and the implementation commit.

15. **Verify and release through the native lifecycle.** Run the native repository guard and every command in Additional Verification in a timed and watched Finish, then Review, Complete and bind with exact evidence. Confirm that the forbidden files equal the baseline's, the exact scope and `git diff --check`. Make no Founder Secondary write, `supabase config push`, deployment or key change. Set `Last Completed: **SPEC-352: The permission checks are planned once.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria

- [x] The PERF-4 migration exists exactly. `check: blob supabase/migrations/20261206100000_permission_checks_are_planned_once.sql 962e553faa17d60a161ce6132867aea68cdd87c1`
- [x] The PERF-4 regression test exists exactly. `check: blob supabase/tests/203_permission_checks_are_planned_once_test.sql 9797077417417a12d2bceeef0fdf004f8459794b`
- [x] The hydration hook exists exactly. `check: blob apps/web/src/hooks/use-hydrated.ts a92ced4f0360b13d1c752fe4b9aa67e29cf48d48`
- [x] The sign-in form waits for hydration. `check: blob apps/web/src/components/auth/sign-in-form.tsx df6ec66b803bfa476e40b10c2b5f65cd10f38f68`
- [x] The TOTP forms wait for hydration. `check: blob apps/web/src/components/auth/totp-forms.tsx 7ca6ffb9aff3597689a6a78b693e790ede4f0372`
- [x] The write forms wait for hydration. `check: blob apps/web/src/components/crm/write-forms.tsx 56139d9c5a797901a60eeccf35191caf6633465e`
- [x] The negative pre-hydration test exists exactly. `check: blob apps/web/e2e/auth.spec.ts 83c92e91e2af253ac25254cd1301252d7f7270a5`
- [x] The plan records the dated header. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 2361232bbd63b210dd8cf4b4417d90e5796b4d53`
- [x] The gap register records PERF-4. `check: blob reports/master/MASTER_GAP_REGISTER.md fdb43bbd45a8cf53445cb77c2c74f6375f44f55f`
- [x] The disposition records the changed row. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 587c0a2ac5eaa0b2b07a98ab10bc39cb7738031f`
- [x] The database types are unchanged. `check: same apps/web/src/lib/database.types.ts @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The generated API contract is unchanged. `check: same reports/master/MASTER_API_CONTRACT.md @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The local stack configuration is unchanged. `check: same supabase/config.toml @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The root package manifest is unchanged. `check: same package.json @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The root lockfile is unchanged. `check: same package-lock.json @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The web package manifest is unchanged. `check: same apps/web/package.json @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @922e056adf283655a4caa1eb7c2fe4f4cda6362d`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **203 files / 4088 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; PERF-4 and the pre-hydration submit obligation are closed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks (install, lint, type check, Vitest 76 of 76, Knip, build, 122 end-to-end runs with zero axe violations against the local stack) pass in the native Finish; nothing is deployed beyond the one approved migration.

## Execution Log

None.


### 2026-12-06 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 922e056adf283655a4caa1eb7c2fe4f4cda6362d and every source anchor matched there; Draft allocated as 33ebc01 and approved as 1641fac with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261206100000_permission_checks_are_planned_once.sql` edited exactly as the step states; blob 962e553faa17d60a161ce6132867aea68cdd87c1 (214 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/203_permission_checks_are_planned_once_test.sql` edited exactly as the step states; blob 9797077417417a12d2bceeef0fdf004f8459794b (192 insertions, 0 deletions (created)).
- Step 4 Applied: `apps/web/src/hooks/use-hydrated.ts` edited exactly as the step states; blob a92ced4f0360b13d1c752fe4b9aa67e29cf48d48 (16 insertions, 0 deletions (created)).
- Step 5 Applied: `apps/web/src/components/auth/sign-in-form.tsx` edited exactly as the step states; blob df6ec66b803bfa476e40b10c2b5f65cd10f38f68 (3 insertions, 1 deletions).
- Step 6 Applied: `apps/web/src/components/auth/totp-forms.tsx` edited exactly as the step states; blob 7ca6ffb9aff3597689a6a78b693e790ede4f0372 (5 insertions, 2 deletions).
- Step 7 Applied: `apps/web/src/components/crm/write-forms.tsx` edited exactly as the step states; blob 56139d9c5a797901a60eeccf35191caf6633465e (39 insertions, 19 deletions).
- Step 8 Applied: `apps/web/e2e/auth.spec.ts` edited exactly as the step states; blob 83c92e91e2af253ac25254cd1301252d7f7270a5 (14 insertions, 0 deletions).
- Step 9 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 2361232bbd63b210dd8cf4b4417d90e5796b4d53 (3 insertions, 1 deletions).
- Step 10 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob fdb43bbd45a8cf53445cb77c2c74f6375f44f55f (4 insertions, 1 deletions).
- Step 11 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 587c0a2ac5eaa0b2b07a98ab10bc39cb7738031f (4 insertions, 2 deletions).
- Step 12 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 11, pre-deploy Live state, blob 2b5f3a74d7b191d2f90b8a0757203b447936ca3b); Draft Step 14 then replaced that Live state with the verified 282 state, committed blob 405c8809a7250154ce50cbf2182a5b6d58006821 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 12 Applied: native DATABASE readiness passed (pgTAP 203 files / 4088 twice, Result PASS; smoke ALL CHECKS PASSED at 79 public tables; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec352/runtime/original-step12-readiness.log); local ledger 282 / 20261206100000 / 80c242f03128b4fcde8ed54b4180658f MATCH; generated API contract blob 4226167877ca8447bcddd4c80f94aa657d733c18 equals the tracked file (original-step12-local.log); Primary read-only preflight 281 / 20261203100000 / 99acc093bd6cf5d0e0f307163ab6e217, target absent, booking_items 0 rows, no scoped locks, no other client sessions (primary-preflight-read.log); consistency guard reported only RECOVER-1 (original-implement-consistency.log).
- Draft Step 13 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256 CD163C18F1C91E505B28D859E92012039646B18DAE5D63CF531CDCBB692512C6, 20261206100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 b7bc66551aaa134525c38f318d30f9e0; connector version 20261206142327 renamed by the guarded block, row_count 1); post-deploy ledger 282 / 20261206100000 / 80c242f03128b4fcde8ed54b4180658f, the four helpers plpgsql and item_financials with offset 0, every other attribute and grant unchanged, the scoped facts and all ten ACL parity surfaces plus combined 4db53b5e228511fc8c527680a8823140 (3228) equal the local 282 state (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 14 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 282-entry ledger read from Primary at 2026-12-06 14:26:12 UTC (fingerprint 80c242f03128b4fcde8ed54b4180658f), function surface 945f710201e55b0a485a2eff54e43084 (366) and structural surface 4db53b5e228511fc8c527680a8823140 (3228), blob 01fb285a7a434b34bae9b88a65b0a9c30c42ed79 (9 insertions, 8 deletions); the manifest Live state carries the native fields and the suite count; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step14.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-06 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-352 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner instruction of 2026-12-03 to fix at its root any backend error or gap found during the front-end and never build on it while flawed (owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt, SHA-256 425d82f861908bb9c37a89443c5f406e1bf0d4c89342e9b9b12eb220848a37db), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 CD163C18F1C91E505B28D859E92012039646B18DAE5D63CF531CDCBB692512C6, Git blob 5053939720f6aa3cf304093b22819c4a74fdeb0e, CRM baseline 922e056 (SPEC-351 Complete, bound and released). Fixes PERF-4, found by the FE-4 S7 gate (nine Playwright tests timed out), in one migration 20261206100000 with pgTAP 203: the four permission helpers become plpgsql with the same queries so each is planned once per session, and app.item_financials asks has_permission once per item instead of six times (ceo profit read 12-15 s to 0.21-0.73 s locally, same rows and masking for every caller), and carries the recorded MFA-PREHYDRATION obligation (one useHydrated hook on every useActionState submit, one negative end-to-end test). Native isolated Approve 16fa362 (8 source anchors match), implement replayed the literal steps (files: 11, mismatches: 0), criterion checks 26 of 26 passed on the rehearsal tree, local pgTAP 203 files 4088 tests and Playwright 122 of 122 passed on the prototype, and the isolated implement commit was refused only by RECOVER-1 for the one undeployed migration (sandbox-implement-consistency.log SHA-256 6C8D3D04AF18ED8227EB2DA4C19007B848EC87573A27C736D62AD0604D833F88; prototype final-tree log SHA-256 39536DCD115A017292072381A27731E88C6ECA43A01D213F3A11881BD04D2297). This record is Gate 1 only; Gate 2 is decided in GATE2-SPEC-352-DELEGATED.md under the standing Gate 2 words after the Step 12 readiness and a live Primary preflight. Immediately before allocation the hash, the Draft blob 5053939720f6aa3cf304093b22819c4a74fdeb0e, all 8 source anchors, the baseline HEAD 922e056adf283655a4caa1eb7c2fe4f4cda6362d against refreshed origin/main 922e056adf283655a4caa1eb7c2fe4f4cda6362d and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 33ebc01. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft CD163C18F1C91E505B28D859E92012039646B18DAE5D63CF531CDCBB692512C6, allocated blob 5053939720f6aa3cf304093b22819c4a74fdeb0e, the 11 literal outputs (the migration, its pgTAP test, the useHydrated hook, the three guarded form files, the negative end-to-end test, the three master registers and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the unchanged database types and API contract, the 13 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 45fb20da17640d1f8d6a6b65aa9c3de762db2f6678b1bc7a1ce4e478c62038ec, finishHead 30b967c8b1cbe3ccac22be83b27c12dad6b48209, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 45fb20da17640d1f8d6a6b65aa9c3de762db2f6678b1bc7a1ce4e478c62038ec and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 922e056adf283655a4caa1eb7c2fe4f4cda6362d (SPEC-351 Complete and released; CRM main at 922e056).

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

The pre-hydration cause and fix are the FE-4 UI lane's decision of 2026-12-01, Workbench `data/records/batch6/fe4/ui-learn/MFA-PREHYDRATION-DECISION.md`, whose trigger names the next CRM SPEC Draft. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec352/runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/src/components/auth/sign-in-form.tsx` | `45c575cbc4f994634fafb0253d8a48bcd1fd863c` |
| `apps/web/src/components/auth/totp-forms.tsx` | `bffe740599334f55d82fc354ef905827359094cb` |
| `apps/web/src/components/crm/write-forms.tsx` | `a51a563d5dfde436a3f080ef345837fc6a7aea2a` |
| `apps/web/e2e/auth.spec.ts` | `7513adb6ed91ff4842e0ab24e349d7ef7ee7cc49` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `f75428798d6012f32e8cc1cc5440b96c4fba23e2` |
| `reports/master/MASTER_GAP_REGISTER.md` | `f06d8cba90811ab6d7939455ee9b37142f8f6cf8` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `538c8eccf05e2b97fbdf9d29d6b5f63423881850` |
| `_ORVION_CANONICAL/manifest.md` | `a3b50309ff1c2523955ee6e8b5459dcad26cb282` |
