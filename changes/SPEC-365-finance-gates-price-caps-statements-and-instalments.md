# Change Request — SPEC-365

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Add the first group of the owner's pre-launch features at the database door, in seven forward migrations: the finance gate on every door into execution and the required tenant currency (BOOK-14, TENANT-2); the ministry price cap when a Hajj or Umrah line is quoted; one account statement per customer or supplier; a read-only daily cash summary per branch; monthly sales targets and the margin report; booking instalment plans; and cancellation with a supplier penalty.

## Business Reason

The owner asked on 2026-12-19 for these features before the hosted launch, worth it, earned and simplified, and set aside anything heavy at 11:33 the same day. A booking item could reach execution without its finance approval through a door other than the approval screen, and a tenant could be created without a currency; both are closed here. The rest gives the agency's finance and management the daily statements, cash view, targets, instalments and cancellations they otherwise keep outside the CRM.

## Risks

The seven migrations change live objects:
- `20261219100000`: the trigger `booking_items_finance_gate` (`app.guard_booking_item_finance_gate`) holds the finance gate on every door into execution, and `app.provision_tenant` requires `p_default_currency_code`;
- `20261219110000`: the new table `public.pilgrimage_price_caps` (`scope_read`, `scope_insert` and `scope_update`, two indexes, four triggers and `app.guard_pilgrimage_price_cap_change`), the column `quotation_items.program_category_code`, the trigger `quotation_items_guard_price_cap` (`app.guard_quotation_item_price_cap`), the recreated `quotation_items_enforce_catalog_codes` and `add_quotation_item` replaced;
- `20261220090000`: `account_statement`;
- `20261220100000`: `daily_cash_summary`, read only;
- `20261220110000`: the new table `public.sales_targets` (`scope_read` only; written through `set_sales_target`), `sales_target_progress` and `margin_report`;
- `20261220120000`: `create_instalment_plan` and `booking_payment_schedule`, and `app.record_payment` replaced so a payment carries its invoice's booking;
- `20261220130000`: `cancel_with_supplier_penalty` and `cancellation_settlement`.

It moves pinned facts:
- the public table count goes from 87 to 89 (`scripts/verify_database.sql` and test 102); the catalog stays 82 types and 686 values;
- the member INSERT ceiling goes from 60 to 61 and MEAS-2 from twenty-five to twenty-six with `pilgrimage_price_caps` (tests 10 and 187);
- test 195 grows from plan 74 to 83 with nine no-tenant refusals; test 53 lists nine new endpoints and its positive control goes from 101 to 110;
- test 35 provisions its tenant with EGP, and the `paybk` fixture of test 137 follows `record_payment` carrying the booking;
- tests 88 and 89 record `cancel_with_supplier_penalty` writing `refunds` as a verified non-defect.

Money is `numeric(19,4)`. No backfill of `payments.booking_id`: Primary holds 0 payments (preflight read).

Deferred, owner and trigger in Workbench `data/records/batch6/fe4/spec365/DECISION-SPEC-365.md` item 6: the supplier balance, the account statement, the supplier exposure and the supplier payment ignore a cancelled item's supplier penalty (owner Claude; trigger F2 or the first owner report; containment: `cancellation_settlement` reports it). Set aside under the owner's 11:33 words, item 3: group bookings, the Hajj season board beyond the price cap, a posting cash close and new permission keys.

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-364 and SPEC-363 (Complete and released at 4adba84ae72f759416635827f4970fd3e7e8ecce), `app.record_payment`, `app.provision_tenant`, `add_quotation_item` and `app.authorize`. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-365-finance-gates-price-caps-statements-and-instalments.md`
- `supabase/migrations/20261219100000_finance_gate_on_every_door_and_tenant_currency_required.sql`
- `supabase/migrations/20261219110000_pilgrimage_price_cap_at_quotation.sql`
- `supabase/migrations/20261220090000_account_statement_for_customer_and_supplier.sql`
- `supabase/migrations/20261220100000_daily_cash_summary_per_branch.sql`
- `supabase/migrations/20261220110000_sales_targets_and_margin_report.sql`
- `supabase/migrations/20261220120000_booking_instalment_plans.sql`
- `supabase/migrations/20261220130000_cancellation_with_supplier_penalty.sql`
- `supabase/tests/214_finance_gate_on_every_door_and_tenant_currency_required_test.sql`
- `supabase/tests/215_pilgrimage_price_cap_at_quotation_test.sql`
- `supabase/tests/216_account_statement_test.sql`
- `supabase/tests/217_daily_cash_summary_test.sql`
- `supabase/tests/218_sales_targets_and_margin_report_test.sql`
- `supabase/tests/219_booking_instalment_plans_test.sql`
- `supabase/tests/220_cancellation_with_supplier_penalty_test.sql`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `scripts/verify_database.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/10_grant_model_test.sql`
- `supabase/tests/137_conversion_sources_reach_the_pipeline_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`
- `supabase/tests/35_subscription_write_gate_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/88_parent_state_on_every_door_test.sql`
- `supabase/tests/89_finance_periphery_parent_state_test.sql`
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
- `reports/master/MASTER_GAP_REGISTER.md`: BOOK-14 and TENANT-2.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `quotation_items`, `payments`, `booking_items`, `refunds`, `invoices`, `pilgrimage_price_caps` and `sales_targets` rows.
- `reports/master/MASTER_API_CONTRACT.md`.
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
Pass 1 Design: Thirty literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261219100000_finance_gate_on_every_door_and_tenant_currency_required.sql`: the finance gate on every door into execution and the required tenant currency (BOOK-14, TENANT-2) (`a400a872236dc741664b58314baf9829cad2b640`).
- `supabase/migrations/20261219110000_pilgrimage_price_cap_at_quotation.sql`: the ministry price-cap table and the Hajj and Umrah quotation-line check (`d132db3ea7723f2a2687c2ce75d35b807fcfbda7`).
- `supabase/migrations/20261220090000_account_statement_for_customer_and_supplier.sql`: one account statement per customer or supplier (`86d7d9870802d09d4fb562002f8e2866b9fbd77b`).
- `supabase/migrations/20261220100000_daily_cash_summary_per_branch.sql`: the read-only daily cash summary per branch (`3617b27cab469ee9f28306b1562985228c0f106d`).
- `supabase/migrations/20261220110000_sales_targets_and_margin_report.sql`: monthly sales targets per employee and the margin report (`97ea5852ea2cb33d43c51d3649a599a67328682c`).
- `supabase/migrations/20261220120000_booking_instalment_plans.sql`: booking instalment plans, and a payment that carries its invoice's booking (`dacb60be5e0c677c60b0e46b348eaa5f432c04a6`).
- `supabase/migrations/20261220130000_cancellation_with_supplier_penalty.sql`: cancellation with a supplier penalty and its settlement read (`717270f38c6e70255079591741e3538a68ddbdf4`).
- `supabase/tests/214_finance_gate_on_every_door_and_tenant_currency_required_test.sql`: test 214: the finance gate on every door and the required tenant currency (`44d021f03d78992f1167b55e3fbf79e33c877267`).
- `supabase/tests/215_pilgrimage_price_cap_at_quotation_test.sql`: test 215: the price cap at quoting (`92d2f2d3f09e31ad3331a458c64bef1c82049f63`).
- `supabase/tests/216_account_statement_test.sql`: test 216: the account statement (`4770db768d42b96f45100ba43ca55e84596784f2`).
- `supabase/tests/217_daily_cash_summary_test.sql`: test 217: the daily cash summary (`feac68d7d7914e8323d3d1cecbc38057a2de6f3c`).
- `supabase/tests/218_sales_targets_and_margin_report_test.sql`: test 218: sales targets and the margin report (`6c00e25e1bcfd931f7e1bb103846af8c932fb375`).
- `supabase/tests/219_booking_instalment_plans_test.sql`: test 219: instalment plans (`90957393793d8e33407af7fd574c18d6ab500279`).
- `supabase/tests/220_cancellation_with_supplier_penalty_test.sql`: test 220: cancellation with a supplier penalty (`b8c5f73346d529cc0106c1a2173b4f04372881a6`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`952c9e2dbef9bbe8fd77c0efd02b1554318ef0f1`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`ebc0c9d1d6804add75a53e668d86714354bef8ea`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-365 (`962c88cb1b5da40fc516fe2f638676041fe20561`).
- `reports/master/MASTER_GAP_REGISTER.md`: BOOK-14 and TENANT-2 fixed (`47d126c8fe68790e0b119e3c68d2de41a747bc7e`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: 89 of 89 surfaces recorded, the two new tables and the changed rows (`7025157ac8543b03887ea29e69572fa183b8218d`).
- `scripts/verify_database.sql`: the DATABASE smoke expects 89 public tables (`75f98ff2ab27fb6d5e46ac66f08b40ea6cbdb3b6`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: test 102 counts 89 tables with RLS (`a719a5f00d574f13a77bb75f3cc1e524ed9dc7e8`).
- `supabase/tests/10_grant_model_test.sql`: test 10: the member INSERT ceiling 61 and MEAS-2 twenty-six, adding pilgrimage_price_caps (`b4ea847325ffc0dac92a1eb07750bbf68f36898b`).
- `supabase/tests/137_conversion_sources_reach_the_pipeline_test.sql`: test 137: the paybk fixture follows record_payment carrying the booking (`f606b069b793add17a225913fd583e51dca9868e`).
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`: test 187: EC-7 names 61 member-insertable tables (`387710db4af13236411550402e8bfb932922655a`).
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`: test 195: nine new no-tenant refusals, plan 83 (`b6faa7ecc714413ca10e5d86b3df10b3ac645531`).
- `supabase/tests/35_subscription_write_gate_test.sql`: test 35 provisions its tenant with EGP (`e1104c4d8756d8bcbee249a42a19e86690f73226`).
- `supabase/tests/53_api_surface_test.sql`: test 53: nine new endpoints, positive control 110 (`93fc2a8cf919e3d6aca0f300b2f9b715d47d5cbd`).
- `supabase/tests/88_parent_state_on_every_door_test.sql`: test 88 records cancel_with_supplier_penalty to refunds as a verified non-defect (`eccc1db18e618ecbc4ece8bd0a608fca480a2d1b`).
- `supabase/tests/89_finance_periphery_parent_state_test.sql`: test 89 records the same door in the finance periphery (`a3318015fcfd24a21b276116d0d348574054e671`).
- `_ORVION_CANONICAL/manifest.md`: the pre-deploy Live state and the suite count: repository and local stack at 295, Platinum Primary verified separately at 288 (`3484df93ac020012950108d7eeb37d64be6ddb09`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec365/DECISION-SPEC-365.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- one SPEC per feature: seven Primary applies and seven hosted releases for one feature group (decision items 1 and 2);
- the full Hajj season board and group bookings: set aside by the owner's 11:33 words, keeping only the price cap (item 3);
- a cash close that posts to the ledger: a read-only summary gives the same daily view with no new write path (item 3);
- new permission keys: the existing finance and management keys already separate these readers (item 3);
- a backfill of `payments.booking_id`: Primary holds 0 payments (item 5).

Other design choices:
- `record_payment` sets `payments.booking_id` from its invoice (item 4);
- money is `numeric(19,4)`; test 218 assertion 3 caught `numeric(14,2)` (item 7);
- the supplier-penalty gap in the supplier balances is deferred with an owner, a trigger and a containment (item 6).

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-20.

Mutation evidence per item, on the local stack, recorded in Workbench `data/records/batch6/fe4/spec365/DECISION-SPEC-365.md` item 8:
- finance gate and tenant currency: mutants fail test 214 assertions 4–8, 10–11 and 21–22;
- price cap: mutants fail 12 of the 36 assertions of test 215;
- account statement: 7 of 24; daily cash summary: 4 of 4 mutants killed; targets and margin: six mutants killed;
- instalment plans: mutants M1–M9 killed; cancellation: 16 killed, M16 equivalent.

On the local stack at `proto365` `6e1d167` (the same payload, committed on branch `spec365`), 2026-12-20 04:40–04:42 Cairo, item 8:
- the reset exits 0 and the full pgTAP suite passes 220 files and 4635 assertions;
- the DATABASE smoke passes at 89 tables with 82 catalog types and 686 values;
- the HTTP end-to-end check reports 86 passed and 0 failed;
- repository consistency reports only RECOVER-1 before the Primary row exists;
- the web checks were not run here; the native Finish runs them.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-20 at 13:52 UTC (`primary-preflight-read.log`):
- the ledger reads 288, `20261213100000`, `35708ffbda1a3426141dc1c0b542333e`;
- 87 public tables; no migration at or after `20261219000000`; `pilgrimage_price_caps`, `sales_targets` and the F1 functions absent;
- 82 catalog types and 686 values;
- 0 rows in `payments`, `tenants`, `bookings`, `booking_items`, `quotation_items` and `branches`.

Recheck live at the deployment boundary.

Selected Version: SPEC-365; selected: the next unreserved number after SPEC-364, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `booking_items` finance gate and `provision_tenant` currency | Every door into execution; tenant provisioning | WRITE | Test 214 proves both; test 35 provisions with a currency. |
| `pilgrimage_price_caps` and the quotation-line check | Members quoting Hajj and Umrah lines | WRITE | Test 215 proves the cap, its refusals and its tenancy. |
| Statement, cash summary, targets and margin reads | Finance holders and managers | WRITE | Tests 216, 217 and 218 prove the reads and their refusals. |
| `record_payment` and instalment plans | Finance holders; the conversion pipeline | WRITE | Test 219 proves the plans; test 137 follows the payment's booking. |
| Cancellation with a supplier penalty | Finance holders; parent-state doors | WRITE | Test 220 proves it; tests 88 and 89 record the refunds door. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Public table count, INSERT ceiling and catalog | Tests 10, 102, 187 and the DATABASE smoke | WRITE | 89 tables, ceiling 61; the catalog stays 82 types and 686 values. |
| No-tenant refusals and the API surface | Tests 195 and 53 | WRITE | Nine new refusals and nine new endpoints. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 220 files and 4635 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | BOOK-14 and TENANT-2 fixed, 89 of 89 disposition rows, a dated plan entry. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 32 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 31 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 33 | Step 34 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 31 | Step 32 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 32 | Step 33 | Step 34 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.authorize` and the finance-key read convention of payments, the subscription write gate, the catalog-code triggers, `created_by` derivation and the parent-state guards on every door.

Added Property: a booking item reaches execution only through its finance gate on every door; a tenant exists only with its currency; a Hajj or Umrah quotation line cannot exceed the active ministry cap; statements, the cash summary, the margin report, instalments and cancellations are read or written only by their key holders inside their tenant.

Causal Negative: each mutation of item 8 above fails its own test; with the migrations the seven new tests pass.

Positive Test Design: a finance holder reads a statement and the day's cash, sets an instalment plan and cancels an item with a penalty; a manager sets a target and reads target against actual; a quoting member adds a line at or under the cap.

Negative Test Design:
- a line above the active cap is refused;
- a caller with no active tenant is refused on every new function (test 195);
- a member without the finance or management key is refused;
- another tenant's rows are not visible;
- `anon` is refused.

Non-Empty Population Obligation: Before testing the refusals, each new test creates the tenant, members, bookings, invoices, payments, caps and targets its refusals touch, and a second tenant where it tests tenancy.

Mutation Obligation: as item 8 above; every new refusal has a mutant that its test kills, except the recorded equivalent M16.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the seven ledger rows, the two tables with their policies, indexes and triggers, the column and every new function;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261219100000_finance_gate_on_every_door_and_tenant_currency_required.sql` contains `-- Migration: finance_gate_on_every_door_and_tenant_currency_required (SPEC-365, Batch 6 F1: G29 and G30)`; if so record Already Applied when its Git blob is a400a872236dc741664b58314baf9829cad2b640, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the finance gate on every door into execution and the required tenant currency (BOOK-14, TENANT-2)), and change nothing else:

   ```text
   -- Migration: finance_gate_on_every_door_and_tenant_currency_required (SPEC-365, Batch 6 F1: G29 and G30)
   --
   -- G29: a booking item that waits for finance approval could reach completed without it. app.advance_booking_item
   --   checked finance only on confirmed -> in_progress, so draft -> completed and confirmed -> completed skipped it, and a
   --   direct UPDATE skipped it on every step (app.enforce_status_transition checks the registry and the permission, not
   --   finance). One BEFORE UPDATE trigger now refuses every move INTO in_progress or completed while
   --   finance_approval_required is true and finance_approval_status_code is not 'approved', whatever the door. The
   --   RPC's own earlier check is left as it is and raises the same message. Session-less writers (seeds, platform paths,
   --   pgTAP fixtures) stay exempt by auth.uid() is null, exactly as app.enforce_status_transition and ENTRY-1.
   --   A new row cannot start past draft for a session caller (ENTRY-1), so UPDATE is the only door to cover.
   --
   -- G30: a tenant could be provisioned with no currency, and every quotation of that tenant was then refused.
   --   app.provision_tenant, the only creator of tenants, now refuses a missing currency. An unknown code is already
   --   refused by the foreign key and a deactivated one by the reference-code trigger (SPEC-315). Signature, grants and
   --   check order are unchanged: the new check runs after the role and plan checks.

   create or replace function app.guard_booking_item_finance_gate()
   returns trigger
   language plpgsql
   set search_path = ''
   as $fn$
   begin
       if auth.uid() is null then
           return new;
       end if;
       if new.base_status_code in ('in_progress', 'completed')
          and new.base_status_code is distinct from old.base_status_code
          and new.finance_approval_required
          and coalesce(new.finance_approval_status_code, '') <> 'approved' then
           raise exception 'execution blocked: finance approval is required and not approved for this booking item';
       end if;
       return new;
   end;
   $fn$;

   revoke execute on function app.guard_booking_item_finance_gate() from public;

   create trigger booking_items_finance_gate
       before update on public.booking_items
       for each row execute function app.guard_booking_item_finance_gate();

   create or replace function app.provision_tenant(
       p_tenant_name text,
       p_tenant_slug text,
       p_owner_email text,
       p_owner_full_name text,
       p_owner_auth_user_id uuid default null,
       p_default_currency_code text default null,
       p_tenant_status text default 'active'
   )
   returns table(tenant_id uuid, owner_user_id uuid)
   language plpgsql
   security definer
   set search_path = ''
   as $fn$
   declare
       v_tenant_id  uuid;
       v_user_id    uuid;
       v_owner_role_id uuid;
       v_plan_id    uuid;
       v_trial_ends timestamptz := now() + make_interval(days => app.trial_period_days());
   begin
       select id into v_owner_role_id from public.roles where code = 'owner' and is_active;
       if v_owner_role_id is null then
           raise exception 'owner role is not seeded; cannot provision tenant';
       end if;

       -- Resolved before the tenant is written, so a misconfigured catalog fails the whole
       -- provisioning rather than leaving a tenant that can never write (which was the B1 defect).
       select id into v_plan_id from public.subscription_plans where plan_code = 'enterprise' and is_active;
       if v_plan_id is null then
           raise exception 'enterprise plan is not seeded; cannot start a full-feature trial';
       end if;

       -- G30 (SPEC-365): every tenant is created with its currency named; quotations need it.
       if p_default_currency_code is null or btrim(p_default_currency_code) = '' then
           raise exception 'a default currency is required to provision a tenant';
       end if;

       insert into public.tenants (name, slug, primary_email, default_currency_code, status,
                                   trial_started_at, trial_ends_at)
       values (p_tenant_name, p_tenant_slug, p_owner_email, p_default_currency_code, p_tenant_status,
               now(), v_trial_ends)
       returning id into v_tenant_id;

       -- The subscription row is what makes the tenant able to work. Same transaction as the tenant,
       -- so the two can never disagree.
       insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code,
                                         starts_at, ends_at)
       values (v_tenant_id, v_plan_id, 'trial', now(), v_trial_ends);

       insert into public.users (tenant_id, auth_user_id, full_name, email, is_active)
       values (v_tenant_id, p_owner_auth_user_id, p_owner_full_name, p_owner_email, true)
       returning id into v_user_id;

       -- Owner authority is tenant-scoped (scope_type='tenant'); assigned_by is null (platform action,
       -- no tenant-user assigner).
       insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, is_active)
       values (v_tenant_id, v_user_id, v_owner_role_id, 'tenant', true);

       -- Session-less caller (service_role, no auth.uid()): WP-00 requires actor NULL on that path.
       perform app.record_event(
           v_tenant_id, 'subscription_created', 'subscription', v_tenant_id, null,
           null, 'trial', 'tenant provisioned with a full-feature trial',
           jsonb_build_object('plan_code', 'enterprise',
                              'trial_days', app.trial_period_days(),
                              'trial_ends_at', v_trial_ends)
       );

       return query select v_tenant_id, v_user_id;
   end;
   $fn$;

   -- Unchanged and deliberate: the platform surface, never the tenant.
   revoke execute on function app.provision_tenant(text, text, text, text, uuid, text, text) from public;
   revoke execute on function app.provision_tenant(text, text, text, text, uuid, text, text) from authenticated;
   grant  execute on function app.provision_tenant(text, text, text, text, uuid, text, text) to service_role;
   ```

   The resulting file's Git blob is a400a872236dc741664b58314baf9829cad2b640.

2. Check whether `supabase/migrations/20261219110000_pilgrimage_price_cap_at_quotation.sql` contains `-- F1 item 2 (PLAN pre-launch list, trimmed 2026-12-19 11:48 Cairo to the price cap only): the ministry price cap for`; if so record Already Applied when its Git blob is d132db3ea7723f2a2687c2ce75d35b807fcfbda7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the ministry price-cap table and the Hajj and Umrah quotation-line check), and change nothing else:

   ```text
   -- F1 item 2 (PLAN pre-launch list, trimmed 2026-12-19 11:48 Cairo to the price cap only): the ministry price cap for
   -- a Hajj or Umrah programme, checked by the database when a quotation line is priced.
   --
   -- FOUND (local stack at 20261219100000): a pilgrimage category exists (catalog pilgrimage_category, SPEC-357) but only
   -- on a booking item's programme detail; a quotation line carried a service type and a price with no category, and
   -- nothing stopped a Hajj line priced above the regulated cap for its category and season.
   --
   -- THE SHAPE:
   --   * public.pilgrimage_price_caps: per tenant, a cap per service (hajj or umrah), category, currency and sales window
   --     (valid_from to valid_to), with the ministry source it came from. Every member reads it; a holder of
   --     MANAGE_TENANT_SETTINGS (with MFA when the role needs it) writes it. No delete: a wrong cap is deactivated.
   --   * public.quotation_items gains program_category_code (nullable, the same catalog).
   --   * One guard, app.guard_quotation_item_price_cap(), for every writer and every door (RPC and direct UPDATE). When
   --     the tenant has an active cap for the line's service in today's window (Cairo date), the line must name a
   --     category that has a cap in the line's currency, and its unit price must not exceed the lowest such cap. A
   --     tenant with no cap for the service is not checked (nothing configured yet). Only a change to the price,
   --     service, category or currency re-checks a line, so editing a description of an old line never fails.
   --   * app.add_quotation_item and its public wrapper gain p_program_category_code (default null); existing callers
   --     are unchanged.
   -- Set aside with reason (decisions-inbox 2026-12-19, the 10-hour test): seasons, quota per category and the board
   -- (F3); no events on cap changes until the F4 Activity log reads them.

   -- ---------------------------------------------------------------------------------------------------
   -- A. The cap table
   -- ---------------------------------------------------------------------------------------------------
   create table public.pilgrimage_price_caps (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       service_type_code text not null check (service_type_code in ('hajj', 'umrah')),
       program_category_code text not null,
       currency_code text not null references public.currencies (code) on delete restrict,
       season_label text not null check (length(btrim(season_label)) between 1 and 60),
       valid_from date not null,
       valid_to date not null,
       cap_amount numeric(19, 4) not null check (cap_amount > 0),
       constraint pilgrimage_price_caps_no_nan_check check (cap_amount is distinct from 'NaN'::numeric),
       source_reference text not null check (length(btrim(source_reference)) between 1 and 300),
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint pilgrimage_price_caps_window_check check (valid_to >= valid_from),
       constraint pilgrimage_price_caps_tenant_id_id_key unique (tenant_id, id),
       constraint pilgrimage_price_caps_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.pilgrimage_price_caps is
       'F1 item 2: the ministry price cap per service, pilgrimage category, currency and sales window; checked on every quotation line.';
   create index pilgrimage_price_caps_lookup_idx
       on public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code)
       where is_active;
   create index pilgrimage_price_caps_created_by_idx on public.pilgrimage_price_caps (tenant_id, created_by);

   -- Integrity for every writer; then a session writer must hold MANAGE_TENANT_SETTINGS (MFA where the role needs it).
   create or replace function app.guard_pilgrimage_price_cap_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if tg_op = 'UPDATE' and (new.tenant_id is distinct from old.tenant_id
                                or new.created_by is distinct from old.created_by
                                or new.created_at is distinct from old.created_at) then
           raise exception 'a price cap keeps its tenant, author and creation time' using errcode = '23514';
       end if;
       if tg_op = 'UPDATE' then
           new.updated_at := now();
       end if;
       if (select auth.uid()) is not null then
           perform app.authorize('MANAGE_TENANT_SETTINGS');
       end if;
       return new;
   end;
   $$;
   revoke execute on function app.guard_pilgrimage_price_cap_change() from public;

   create trigger pilgrimage_price_caps_derive_created_by
       before insert on public.pilgrimage_price_caps
       for each row execute function app.derive_created_by();
   create trigger pilgrimage_price_caps_enforce_catalog_codes
       before insert or update on public.pilgrimage_price_caps
       for each row execute function app.enforce_catalog_codes('program_category_code', 'pilgrimage_category');
   create trigger pilgrimage_price_caps_enforce_subscription_write_gate
       before insert or update or delete on public.pilgrimage_price_caps
       for each row execute function app.enforce_subscription_write_gate();
   create trigger pilgrimage_price_caps_guard_change
       before insert or update on public.pilgrimage_price_caps
       for each row execute function app.guard_pilgrimage_price_cap_change();

   alter table public.pilgrimage_price_caps enable row level security;
   create policy scope_read on public.pilgrimage_price_caps for select to authenticated
       using (tenant_id = (select app.current_tenant_id()));
   create policy scope_insert on public.pilgrimage_price_caps for insert to authenticated
       with check (tenant_id = (select app.current_tenant_id())
                   and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
   create policy scope_update on public.pilgrimage_price_caps for update to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and (select app.has_permission('MANAGE_TENANT_SETTINGS')))
       with check (tenant_id = (select app.current_tenant_id())
                   and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
   revoke all on table public.pilgrimage_price_caps from anon, authenticated;
   grant select, insert, update on table public.pilgrimage_price_caps to authenticated;

   -- ---------------------------------------------------------------------------------------------------
   -- B. The category on a quotation line, and the cap guard
   -- ---------------------------------------------------------------------------------------------------
   alter table public.quotation_items add column program_category_code text;
   comment on column public.quotation_items.program_category_code is
       'F1 item 2: the pilgrimage category of a hajj or umrah line; required once the tenant has a cap for that service.';

   drop trigger quotation_items_enforce_catalog_codes on public.quotation_items;
   create trigger quotation_items_enforce_catalog_codes
       before insert or update on public.quotation_items
       for each row execute function app.enforce_catalog_codes(
           'service_type_code', 'service_type', 'program_category_code', 'pilgrimage_category');

   create or replace function app.guard_quotation_item_price_cap()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_today date := (now() at time zone 'Africa/Cairo')::date;
       v_cap public.pilgrimage_price_caps.cap_amount%type;
   begin
       if new.service_type_code not in ('hajj', 'umrah') then
           return new;
       end if;
       if tg_op = 'UPDATE'
          and new.unit_price is not distinct from old.unit_price
          and new.service_type_code is not distinct from old.service_type_code
          and new.program_category_code is not distinct from old.program_category_code
          and new.currency_code is not distinct from old.currency_code then
           return new;
       end if;

       if not exists (
           select 1 from public.pilgrimage_price_caps c
           where c.tenant_id = new.tenant_id and c.service_type_code = new.service_type_code
             and c.is_active and v_today between c.valid_from and c.valid_to
       ) then
           return new;   -- no cap configured for this service in this window
       end if;

       if new.program_category_code is null then
           raise exception 'a % line needs a pilgrimage category: a price cap is set for this season', new.service_type_code
               using errcode = '23514';
       end if;

       select min(c.cap_amount) into v_cap
       from public.pilgrimage_price_caps c
       where c.tenant_id = new.tenant_id and c.service_type_code = new.service_type_code
         and c.program_category_code = new.program_category_code and c.currency_code = new.currency_code
         and c.is_active and v_today between c.valid_from and c.valid_to;

       if v_cap is null then
           raise exception 'no % price cap for category % in % this season', new.service_type_code,
               new.program_category_code, new.currency_code
               using errcode = '23514';
       end if;
       if new.unit_price > v_cap then
           raise exception 'price above the % cap for category %: % %, cap % %', new.service_type_code,
               new.program_category_code, new.unit_price, new.currency_code, v_cap, new.currency_code
               using errcode = '23514';
       end if;
       return new;
   end;
   $$;
   revoke execute on function app.guard_quotation_item_price_cap() from public;

   create trigger quotation_items_guard_price_cap
       before insert or update on public.quotation_items
       for each row execute function app.guard_quotation_item_price_cap();

   -- ---------------------------------------------------------------------------------------------------
   -- C. The RPC and its public wrapper carry the category
   -- ---------------------------------------------------------------------------------------------------
   drop function public.add_quotation_item(uuid, text, numeric, numeric, text);
   drop function app.add_quotation_item(uuid, text, numeric, numeric, text);

   create function app.add_quotation_item(
       p_quotation_id uuid,
       p_service_type_code text,
       p_unit_price numeric,
       p_quantity numeric default 1,
       p_description text default null,
       p_program_category_code text default null
   )
   returns uuid
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_q record;
       v_item uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       perform app.authorize('CREATE_QUOTATION');

       select * into v_q from public.quotations
       where id = p_quotation_id and tenant_id = v_tenant
       for update;
       if not found then
           raise exception 'quotation is not in your tenant';
       end if;
       if v_q.quotation_status_code <> 'draft' then
           raise exception 'items can only be added to a draft quotation (status: %)', v_q.quotation_status_code;
       end if;
       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'service_type' and code = p_service_type_code
       ) then
           raise exception 'unknown service_type_code: %', p_service_type_code;
       end if;
       if p_unit_price < 0 or p_quantity <= 0 then
           raise exception 'unit_price must be >= 0 and quantity > 0';
       end if;

       insert into public.quotation_items (
           tenant_id, quotation_id, service_type_code, description,
           quantity, unit_price, total_amount, currency_code, program_category_code
       ) values (
           v_tenant, p_quotation_id, p_service_type_code, p_description,
           p_quantity, p_unit_price, p_quantity * p_unit_price, v_q.currency_code, p_program_category_code
       )
       returning id into v_item;

       -- MONEY-2: the header total is NOT recomputed here. `quotation_items_recompute_total` has
       -- already done it from the same source, and one arithmetic authority is the decision.

       return v_item;
   end;
   $$;

   create function public.add_quotation_item(
       p_quotation_id uuid,
       p_service_type_code text,
       p_unit_price numeric,
       p_quantity numeric default 1,
       p_description text default null,
       p_program_category_code text default null
   )
   returns uuid
   language sql
   set search_path = ''
   as $$ select app.add_quotation_item(p_quotation_id => p_quotation_id, p_service_type_code => p_service_type_code,
       p_unit_price => p_unit_price, p_quantity => p_quantity, p_description => p_description,
       p_program_category_code => p_program_category_code); $$;

   revoke execute on function app.add_quotation_item(uuid, text, numeric, numeric, text, text) from public, anon;
   revoke execute on function public.add_quotation_item(uuid, text, numeric, numeric, text, text) from public, anon;
   grant execute on function app.add_quotation_item(uuid, text, numeric, numeric, text, text) to authenticated;
   grant execute on function public.add_quotation_item(uuid, text, numeric, numeric, text, text) to authenticated;
   ```

   The resulting file's Git blob is d132db3ea7723f2a2687c2ce75d35b807fcfbda7.

3. Check whether `supabase/migrations/20261220090000_account_statement_for_customer_and_supplier.sql` contains `-- A finance holder reads one account statement for a customer or a supplier: the opening balance, every entry in`; if so record Already Applied when its Git blob is 86d7d9870802d09d4fb562002f8e2866b9fbd77b, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (one account statement per customer or supplier), and change nothing else:

   ```text
   -- A finance holder reads one account statement for a customer or a supplier: the opening balance, every entry in
   -- the period and the closing balance, in one currency.
   --
   -- FOUND (local stack at b9e5af1, F1 items 4 and 8 in the Batch 6 plan): a balance existed per party
   -- (`app.customer_balance`, `app.supplier_balance`, the two outstanding views), but no statement: nobody could show a
   -- customer or an airline what moved in a month, from which opening balance, to which closing balance.
   --
   -- THE SHAPE.
   --   * `app.account_statement(p_party, p_party_id, p_currency_code, p_from, p_to)`: SECURITY DEFINER, asks
   --     VIEW_FINANCIAL_DOCUMENTS once through `app.authorize` (which also asks the role's MFA), keeps the caller's
   --     tenant. One function serves both parties ('customer' | 'supplier'); one currency per statement, the tenant's
   --     default currency when none is given. The window is business dates in Africa/Cairo, as the price cap uses:
   --     p_to defaults to today, p_from to the first day of p_to's month.
   --   * The entries are exactly the balance functions' rows, so a statement closing today equals the balance:
   --       customer: issued, partially paid, paid or overdue invoices not voided or archived (debit, on invoice_date);
   --                 customer payments (credit, on the Cairo date of paid_at); completed customer refunds (debit, on
   --                 the Cairo date of completed_at, else requested_at).
   --       supplier: locked costs of items not archived, cancelled or no-show (debit, on the Cairo date of
   --                 cost_locked_at, the booking reference as the reference); supplier payments (credit).
   --     A debit raises what the party owes (customer) or is owed (supplier); a credit lowers it. The opening balance
   --     is the sum of the entries before p_from; each line carries the running balance.
   --   * One public wrapper, SECURITY INVOKER, `authenticated` only.
   --
   -- NOT CHANGED: the balance functions, the outstanding views, every grant, RLS and every existing refusal.

   create or replace function app.account_statement(
       p_party text,
       p_party_id uuid,
       p_currency_code text default null,
       p_from date default null,
       p_to date default null)
   returns table(
       line_no integer,
       entry_date date,
       entry_type text,
       reference text,
       source_id uuid,
       debit numeric,
       credit numeric,
       balance numeric)
   language plpgsql
   stable
   security definer
   set search_path to ''
   as $function$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_to date;
       v_from date;
       v_currency text;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       if p_party is null or p_party not in ('customer', 'supplier') then
           raise exception 'party must be customer or supplier' using errcode = '22023';
       end if;

       if p_party = 'customer' then
           perform 1 from public.customers c where c.id = p_party_id and c.tenant_id = v_tenant;
           if not found then
               raise exception 'customer is not in your tenant';
           end if;
       else
           perform 1 from public.suppliers s where s.id = p_party_id and s.tenant_id = v_tenant;
           if not found then
               raise exception 'supplier is not in your tenant';
           end if;
       end if;

       v_to := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
       v_from := coalesce(p_from, date_trunc('month', v_to)::date);
       if v_from > v_to then
           raise exception 'statement start is after its end' using errcode = '22023';
       end if;

       v_currency := coalesce(p_currency_code,
           (select t.default_currency_code from public.tenants t where t.id = v_tenant));
       if v_currency is null then
           raise exception 'a statement needs a currency' using errcode = '22023';
       end if;

       return query
       with e as (
           select i.invoice_date as d, 1 as rk, i.created_at as ts, 'invoice'::text as t, i.invoice_number as ref,
                  i.id as sid, i.total_amount as dr, 0::numeric as cr
           from public.invoices i
           where p_party = 'customer'
             and i.tenant_id = v_tenant and i.customer_id = p_party_id and i.currency_code = v_currency
             and i.status_code in ('issued', 'partially_paid', 'paid', 'overdue')
             and i.voided_at is null and i.is_archived = false
           union all
           select (p.paid_at at time zone 'Africa/Cairo')::date, 2, p.paid_at, 'payment', p.reference_number,
                  p.id, 0::numeric, p.amount
           from public.payments p
           where p_party = 'customer'
             and p.tenant_id = v_tenant and p.customer_id = p_party_id and p.currency_code = v_currency
             and p.payment_direction_code = 'customer_payment'
           union all
           select (coalesce(r.completed_at, r.requested_at) at time zone 'Africa/Cairo')::date, 3,
                  coalesce(r.completed_at, r.requested_at), 'refund', null::text, r.id, r.amount, 0::numeric
           from public.refunds r
           where p_party = 'customer'
             and r.tenant_id = v_tenant and r.customer_id = p_party_id and r.currency_code = v_currency
             and r.payment_direction_code = 'customer_refund' and r.refund_status_code = 'completed'
           union all
           select (bi.cost_locked_at at time zone 'Africa/Cairo')::date, 1, bi.cost_locked_at, 'cost',
                  b.booking_reference, bi.id, bi.cost_amount, 0::numeric
           from public.booking_items bi
           join public.bookings b on b.id = bi.booking_id
           where p_party = 'supplier'
             and bi.tenant_id = v_tenant and bi.supplier_id = p_party_id and bi.currency_code = v_currency
             and bi.cost_locked_at is not null and bi.is_archived = false
             and bi.base_status_code not in ('cancelled', 'no_show') and bi.cost_amount is not null
           union all
           select (p.paid_at at time zone 'Africa/Cairo')::date, 2, p.paid_at, 'supplier_payment', p.reference_number,
                  p.id, 0::numeric, p.amount
           from public.payments p
           where p_party = 'supplier'
             and p.tenant_id = v_tenant and p.supplier_id = p_party_id and p.currency_code = v_currency
             and p.payment_direction_code = 'supplier_payment'
       ),
       o as (
           select coalesce(sum(e.dr - e.cr), 0) as amt from e where e.d < v_from
       ),
       w as (
           select e.* from e where e.d between v_from and v_to
       ),
       l as (
           select 0 as grp, v_from as d, 0 as rk, null::timestamptz as ts, 'opening'::text as t, null::text as ref,
                  null::uuid as sid, null::numeric as dr, null::numeric as cr, (select o.amt from o) as bal
           union all
           select 1, w.d, w.rk, w.ts, w.t, w.ref, w.sid, w.dr, w.cr,
                  (select o.amt from o) + sum(w.dr - w.cr) over (
                      order by w.d, w.rk, w.ts, w.sid rows between unbounded preceding and current row)
           from w
           union all
           select 2, v_to, 0, null, 'closing', null, null, null, null,
                  (select o.amt from o) + coalesce((select sum(w.dr - w.cr) from w), 0)
       )
       select (row_number() over (order by l.grp, l.d, l.rk, l.ts, l.sid))::integer,
              l.d, l.t, l.ref, l.sid, l.dr, l.cr, l.bal
       from l
       order by 1;
   end;
   $function$;

   revoke execute on function app.account_statement(text, uuid, text, date, date) from public, anon;
   grant execute on function app.account_statement(text, uuid, text, date, date) to authenticated;

   create or replace function public.account_statement(
       p_party text,
       p_party_id uuid,
       p_currency_code text default null,
       p_from date default null,
       p_to date default null)
   returns table(
       line_no integer,
       entry_date date,
       entry_type text,
       reference text,
       source_id uuid,
       debit numeric,
       credit numeric,
       balance numeric)
   language sql
   set search_path to ''
   as $function$ select * from app.account_statement(p_party => p_party, p_party_id => p_party_id,
       p_currency_code => p_currency_code, p_from => p_from, p_to => p_to); $function$;

   revoke execute on function public.account_statement(text, uuid, text, date, date) from public, anon, authenticated;
   grant execute on function public.account_statement(text, uuid, text, date, date) to authenticated;
   ```

   The resulting file's Git blob is 86d7d9870802d09d4fb562002f8e2866b9fbd77b.

4. Check whether `supabase/migrations/20261220100000_daily_cash_summary_per_branch.sql` contains `-- A finance holder reads one day's money movement per branch and currency: what came in, what went out, the net.`; if so record Already Applied when its Git blob is 3617b27cab469ee9f28306b1562985228c0f106d, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the read-only daily cash summary per branch), and change nothing else:

   ```text
   -- A finance holder reads one day's money movement per branch and currency: what came in, what went out, the net.
   --
   -- FOUND (local stack at 4a90ff0, F1 item 5 in the Batch 6 plan): payments and refunds carry no branch and no
   -- day-level summary existed, so a branch could not see what it should hold at the end of a day. The plan item was
   -- trimmed on 2026-12-19 (owner: keep it simple) from a counted, locked cash close to this read-only summary.
   --
   -- THE SHAPE.
   --   * `app.daily_cash_summary(p_date)`: SECURITY DEFINER, asks VIEW_FINANCIAL_DOCUMENTS once through
   --     `app.authorize` (which also asks the role's MFA), keeps the caller's tenant. p_date is a business date in
   --     Africa/Cairo, as the statement and the price cap use; it defaults to today.
   --   * The rows are the money the balance functions already count, on that Cairo day:
   --       customer payments (in), supplier payments (out) on the Cairo date of paid_at;
   --       completed customer refunds (out) and completed supplier refunds (in) on the Cairo date of completed_at,
   --       else requested_at.
   --   * The branch of an entry is its booking's branch; without a booking, the branch the recording user
   --     (received_by, else created_by) was primarily assigned to at that moment; else no branch (null). Nothing is
   --     stored, so the rule can change without a data repair.
   --   * One row per branch and currency: the four sums, net = in - out, and the number of entries.
   --   * One public wrapper, SECURITY INVOKER, `authenticated` only.
   --
   -- NOT CHANGED: payments, refunds, the balance functions, every grant, RLS and every existing refusal.

   create or replace function app.daily_cash_summary(p_date date default null)
   returns table(
       branch_id uuid,
       branch_name text,
       currency_code text,
       customer_received numeric,
       supplier_paid numeric,
       customer_refunded numeric,
       supplier_refunded numeric,
       net numeric,
       entry_count integer)
   language plpgsql
   stable
   security definer
   set search_path to ''
   as $function$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_date date;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

       v_date := coalesce(p_date, (now() at time zone 'Africa/Cairo')::date);

       return query
       with m as (
           select p.booking_id, coalesce(p.received_by, p.created_by) as uid, p.paid_at as at, p.currency_code as cur,
                  case when p.payment_direction_code = 'customer_payment' then p.amount else 0 end as c_in,
                  case when p.payment_direction_code = 'supplier_payment' then p.amount else 0 end as s_out,
                  0::numeric as c_out, 0::numeric as s_in
           from public.payments p
           where p.tenant_id = v_tenant
             and p.payment_direction_code in ('customer_payment', 'supplier_payment')
             and (p.paid_at at time zone 'Africa/Cairo')::date = v_date
           union all
           select r.booking_id, r.created_by, coalesce(r.completed_at, r.requested_at), r.currency_code,
                  0, 0,
                  case when r.payment_direction_code = 'customer_refund' then r.amount else 0 end,
                  case when r.payment_direction_code = 'supplier_refund' then r.amount else 0 end
           from public.refunds r
           where r.tenant_id = v_tenant
             and r.refund_status_code = 'completed'
             and r.payment_direction_code in ('customer_refund', 'supplier_refund')
             and (coalesce(r.completed_at, r.requested_at) at time zone 'Africa/Cairo')::date = v_date
       ),
       mb as (
           select coalesce(
                      (select b.branch_id from public.bookings b where b.id = m.booking_id and b.tenant_id = v_tenant),
                      (select a.branch_id from public.user_branch_assignments a
                        where a.tenant_id = v_tenant and a.user_id = m.uid and a.is_primary
                          and a.starts_at <= m.at and (a.ends_at is null or a.ends_at > m.at)
                        order by a.starts_at desc limit 1)) as bid,
                  m.*
           from m
       )
       select mb.bid, br.name, mb.cur,
              sum(mb.c_in), sum(mb.s_out), sum(mb.c_out), sum(mb.s_in),
              sum(mb.c_in + mb.s_in - mb.s_out - mb.c_out),
              count(*)::integer
       from mb
       left join public.branches br on br.id = mb.bid and br.tenant_id = v_tenant
       group by mb.bid, br.name, mb.cur
       order by br.name nulls last, mb.cur;
   end;
   $function$;

   revoke execute on function app.daily_cash_summary(date) from public, anon;
   grant execute on function app.daily_cash_summary(date) to authenticated;

   create or replace function public.daily_cash_summary(p_date date default null)
   returns table(
       branch_id uuid,
       branch_name text,
       currency_code text,
       customer_received numeric,
       supplier_paid numeric,
       customer_refunded numeric,
       supplier_refunded numeric,
       net numeric,
       entry_count integer)
   language sql
   set search_path to ''
   as $function$ select * from app.daily_cash_summary(p_date => p_date); $function$;

   revoke execute on function public.daily_cash_summary(date) from public, anon, authenticated;
   grant execute on function public.daily_cash_summary(date) to authenticated;
   ```

   The resulting file's Git blob is 3617b27cab469ee9f28306b1562985228c0f106d.

5. Check whether `supabase/migrations/20261220110000_sales_targets_and_margin_report.sql` contains `-- A manager sets a monthly sales target per employee; everyone reads target against actual; a finance holder reads`; if so record Already Applied when its Git blob is 97ea5852ea2cb33d43c51d3649a599a67328682c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (monthly sales targets per employee and the margin report), and change nothing else:

   ```text
   -- A manager sets a monthly sales target per employee; everyone reads target against actual; a finance holder reads
   -- margin and commission per booking, supplier, seller or month.
   --
   -- FOUND (local stack at 5a3f551, F1 items 11 and 16 in the Batch 6 plan): no target existed anywhere, and margin
   -- and commission could be read only per seller (`app.team_sales_performance`). The plan keeps one report family
   -- for both items, so both reuse that function's filters and arithmetic rather than a second definition.
   --
   -- THE SHAPE.
   --   * `public.sales_targets`: one target per tenant, employee, month (the first day) and currency. Members read
   --     their own row; a holder of MANAGE_USERS or VIEW_FINANCIAL_DOCUMENTS reads the tenant's rows. No member
   --     writes the table directly: there is no INSERT, UPDATE or DELETE grant.
   --   * `app.set_sales_target(p_user_id, p_month, p_currency_code, p_amount)`: SECURITY DEFINER, asks MANAGE_USERS
   --     through `app.authorize` and that the caller can reach the employee (`app.can_reach_user`, which also
   --     refuses the caller's own row); upserts, and a null amount removes the target.
   --   * `app.sales_target_progress(p_month)`: SECURITY DEFINER, the visible targets of that month with the actual
   --     selling total of the employee's items created in that Africa/Cairo month (same item filters as
   --     `team_sales_performance`). Selling only: no cost, margin or commission leaves this function.
   --   * `app.margin_report(p_by, p_from, p_to, p_branch_id)`: SECURITY DEFINER, asks VIEW_FINANCIAL_DOCUMENTS
   --     (and its MFA) once; groups by 'booking', 'supplier', 'seller' or 'month' (Africa/Cairo, YYYY-MM) and
   --     currency, with the arithmetic of `team_sales_performance`.
   --   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
   --
   -- NOT CHANGED: booking_items, its column grants, the commission rule, team_sales_performance and every refusal.

   -- ---------------------------------------------------------------------------------------------------
   -- A. The target table
   -- ---------------------------------------------------------------------------------------------------
   create table public.sales_targets (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       user_id uuid not null,
       target_month date not null check (target_month = date_trunc('month', target_month)::date),
       currency_code text not null references public.currencies (code) on delete restrict,
       target_amount numeric(19, 4) not null check (target_amount > 0),
       constraint sales_targets_no_nan_check check (target_amount is distinct from 'NaN'::numeric),
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint sales_targets_tenant_id_id_key unique (tenant_id, id),
       constraint sales_targets_one_per_month_key unique (tenant_id, user_id, target_month, currency_code),
       constraint sales_targets_user_fkey foreign key (tenant_id, user_id)
           references public.users (tenant_id, id) on delete restrict,
       constraint sales_targets_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.sales_targets is
       'F1 item 11: a monthly sales target per employee and currency, set by a manager through app.set_sales_target.';
   create index sales_targets_month_idx on public.sales_targets (tenant_id, target_month);
   create index sales_targets_created_by_idx on public.sales_targets (tenant_id, created_by);

   create or replace function app.guard_sales_target_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if tg_op = 'UPDATE' then
           if new.tenant_id is distinct from old.tenant_id
              or new.user_id is distinct from old.user_id
              or new.target_month is distinct from old.target_month
              or new.currency_code is distinct from old.currency_code
              or new.created_at is distinct from old.created_at then
               raise exception 'a sales target keeps its tenant, employee, month, currency and creation time'
                   using errcode = '23514';
           end if;
           new.updated_at := now();
       end if;
       return new;
   end;
   $$;
   revoke execute on function app.guard_sales_target_change() from public;

   create trigger sales_targets_derive_created_by
       before insert or update on public.sales_targets
       for each row execute function app.derive_created_by();
   create trigger sales_targets_enforce_subscription_write_gate
       before insert or update or delete on public.sales_targets
       for each row execute function app.enforce_subscription_write_gate();
   create trigger sales_targets_guard_change
       before update on public.sales_targets
       for each row execute function app.guard_sales_target_change();

   alter table public.sales_targets enable row level security;
   create policy scope_read on public.sales_targets for select to authenticated
       using (tenant_id = (select app.current_tenant_id())
              and (user_id = (select app.current_user_id())
                   or (select app.has_permission('MANAGE_USERS'))
                   or (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))));
   revoke all on table public.sales_targets from anon, authenticated;
   grant select on table public.sales_targets to authenticated;

   -- ---------------------------------------------------------------------------------------------------
   -- B. Setting a target
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.set_sales_target(
       p_user_id uuid,
       p_month date,
       p_currency_code text,
       p_amount numeric)
   returns uuid
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_month date;
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_USERS');
       if p_user_id is null or p_month is null or p_currency_code is null then
           raise exception 'employee, month and currency are required' using errcode = '22023';
       end if;
       if not app.can_reach_user(p_user_id) then
           raise exception 'you cannot set a target for this employee' using errcode = '42501';
       end if;
       v_month := date_trunc('month', p_month)::date;

       if p_amount is null then
           delete from public.sales_targets t
            where t.tenant_id = v_tenant and t.user_id = p_user_id
              and t.target_month = v_month and t.currency_code = p_currency_code
           returning t.id into v_id;
           return v_id;
       end if;

       insert into public.sales_targets as t (tenant_id, user_id, target_month, currency_code, target_amount)
       values (v_tenant, p_user_id, v_month, p_currency_code, p_amount)
       on conflict on constraint sales_targets_one_per_month_key
       do update set target_amount = excluded.target_amount
       returning t.id into v_id;
       return v_id;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- C. Target against actual
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.sales_target_progress(p_month date default null)
   returns table(
       user_id uuid,
       employee_name text,
       target_month date,
       currency_code text,
       target_amount numeric,
       actual_amount numeric,
       item_count bigint)
   language plpgsql
   stable
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_me uuid := app.current_user_id();
       v_all boolean;
       v_month date;
       v_from timestamptz;
       v_to timestamptz;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       v_all := app.has_permission('MANAGE_USERS') or app.has_permission('VIEW_FINANCIAL_DOCUMENTS');
       v_month := date_trunc('month', coalesce(p_month, (now() at time zone 'Africa/Cairo')::date))::date;
       v_from := v_month::timestamp at time zone 'Africa/Cairo';
       v_to := (v_month + interval '1 month')::timestamp at time zone 'Africa/Cairo';

       return query
       select t.user_id, u.full_name, t.target_month, t.currency_code, t.target_amount,
              coalesce(a.actual, 0), coalesce(a.items, 0)
       from public.sales_targets t
       join public.users u on u.tenant_id = t.tenant_id and u.id = t.user_id
       left join lateral (
           select sum(coalesce(bi.selling_amount, 0)) as actual, count(*) as items
           from public.booking_items bi
           where bi.tenant_id = v_tenant
             and bi.sales_owner_user_id = t.user_id
             and bi.currency_code = t.currency_code
             and bi.is_archived = false
             and bi.base_status_code <> all (array['cancelled', 'no_show'])
             and bi.created_at >= v_from and bi.created_at < v_to
       ) a on true
       where t.tenant_id = v_tenant
         and t.target_month = v_month
         and (v_all or t.user_id = v_me)
       order by u.full_name, t.user_id, t.currency_code;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- D. Margin and commission by booking, supplier, seller or month
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.margin_report(
       p_by text,
       p_from timestamptz default null,
       p_to timestamptz default null,
       p_branch_id uuid default null)
   returns table(
       group_key text,
       group_label text,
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
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
       if p_by is null or p_by <> all (array['booking', 'supplier', 'seller', 'month']) then
           raise exception 'p_by must be booking, supplier, seller or month' using errcode = '22023';
       end if;

       return query
       select k.gkey,
              max(k.glabel),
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
       left join public.bookings b on b.tenant_id = v_tenant and b.id = bi.booking_id
       left join public.suppliers s on s.tenant_id = v_tenant and s.id = bi.supplier_id
       left join public.users u on u.tenant_id = v_tenant and u.id = bi.sales_owner_user_id
       cross join lateral (
           select case p_by
                      when 'booking' then bi.booking_id::text
                      when 'supplier' then bi.supplier_id::text
                      when 'seller' then bi.sales_owner_user_id::text
                      else to_char(bi.created_at at time zone 'Africa/Cairo', 'YYYY-MM')
                  end as gkey,
                  case p_by
                      when 'booking' then b.booking_reference
                      when 'supplier' then s.name
                      when 'seller' then u.full_name
                      else to_char(bi.created_at at time zone 'Africa/Cairo', 'YYYY-MM')
                  end as glabel
       ) k
       where bi.tenant_id = v_tenant
         and bi.is_archived = false
         and bi.base_status_code <> all (array['cancelled', 'no_show'])
         and (p_from is null or bi.created_at >= p_from)
         and (p_to is null or bi.created_at < p_to)
         and (p_branch_id is null or bi.sales_owner_branch_id = p_branch_id)
       group by k.gkey, bi.currency_code
       order by k.gkey, bi.currency_code;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- E. Public wrappers and grants
   -- ---------------------------------------------------------------------------------------------------
   create or replace function public.set_sales_target(
       p_user_id uuid, p_month date, p_currency_code text, p_amount numeric)
   returns uuid
   language sql
   set search_path = ''
   as $$ select app.set_sales_target(p_user_id => p_user_id, p_month => p_month,
                                     p_currency_code => p_currency_code, p_amount => p_amount); $$;

   create or replace function public.sales_target_progress(p_month date default null)
   returns table(user_id uuid, employee_name text, target_month date, currency_code text,
                 target_amount numeric, actual_amount numeric, item_count bigint)
   language sql
   set search_path = ''
   as $$ select * from app.sales_target_progress(p_month => p_month); $$;

   create or replace function public.margin_report(
       p_by text, p_from timestamptz default null, p_to timestamptz default null, p_branch_id uuid default null)
   returns table(group_key text, group_label text, currency_code text, item_count bigint, selling_total numeric,
                 cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)
   language sql
   set search_path = ''
   as $$ select * from app.margin_report(p_by => p_by, p_from => p_from, p_to => p_to, p_branch_id => p_branch_id); $$;

   revoke execute on function app.set_sales_target(uuid, date, text, numeric) from public, anon;
   revoke execute on function app.sales_target_progress(date) from public, anon;
   revoke execute on function app.margin_report(text, timestamptz, timestamptz, uuid) from public, anon;
   revoke execute on function public.set_sales_target(uuid, date, text, numeric) from public, anon, authenticated;
   revoke execute on function public.sales_target_progress(date) from public, anon, authenticated;
   revoke execute on function public.margin_report(text, timestamptz, timestamptz, uuid) from public, anon, authenticated;
   grant execute on function app.set_sales_target(uuid, date, text, numeric) to authenticated;
   grant execute on function app.sales_target_progress(date) to authenticated;
   grant execute on function app.margin_report(text, timestamptz, timestamptz, uuid) to authenticated;
   grant execute on function public.set_sales_target(uuid, date, text, numeric) to authenticated;
   grant execute on function public.sales_target_progress(date) to authenticated;
   grant execute on function public.margin_report(text, timestamptz, timestamptz, uuid) to authenticated;
   ```

   The resulting file's Git blob is 97ea5852ea2cb33d43c51d3649a599a67328682c.

6. Check whether `supabase/migrations/20261220120000_booking_instalment_plans.sql` contains `-- A finance holder splits a booking's price into dated instalments in one action; anyone who can see the booking`; if so record Already Applied when its Git blob is dacb60be5e0c677c60b0e46b348eaa5f432c04a6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (booking instalment plans, and a payment that carries its invoice's booking), and change nothing else:

   ```text
   -- A finance holder splits a booking's price into dated instalments in one action; anyone who can see the booking
   -- reads its payment schedule with what is paid, what is outstanding and what is overdue.
   --
   -- FOUND (local stack at 353a850, F1 item 18 in the Batch 6 plan): invoices already carry `due_date`, settle to
   -- `partially_paid` / `paid` from their allocations (`app.derive_invoice_payment_status`) and feed
   -- `app.customer_balance`. An instalment is therefore one invoice with a due date: no new table, no second
   -- payment path, no second balance. What was missing is the one action that writes the whole schedule against
   -- the booking price, and one read that shows it with an overdue flag (the F2 payment-due reminders read it).
   --
   -- THE SHAPE.
   --   * `app.create_instalment_plan(p_booking_id, p_currency_code, p_instalments)`: SECURITY INVOKER, so RLS and
   --     the invoice key decide exactly as they do for one invoice. `p_instalments` is a JSON array of
   --     `{"due_date": "YYYY-MM-DD", "amount": n}` (1 to 60 entries, distinct dates, amounts above zero with at
   --     most two decimals, the invoice column's scale). Their sum must equal the booking price in that currency:
   --     the selling total of its items that are not archived, cancelled or no-show. A booking that already has
   --     a live invoice in that currency is refused, so the schedule never double-bills. Each instalment is
   --     written by `app.create_invoice` and issued by `app.issue_invoice` (CREATE_INVOICE and its MFA), in due
   --     date order; it returns the number of instalments.
   --   * `app.booking_payment_schedule(p_booking_id)`: SECURITY INVOKER, the booking's live invoices in due date
   --     order with paid and outstanding amounts; `is_overdue` is true when the due date is before today in
   --     Africa/Cairo and an issued or partly paid invoice still has an outstanding amount.
   --   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
   --
   -- NOT CHANGED: invoices, payments, allocations, their triggers, keys and every refusal.

   -- ---------------------------------------------------------------------------------------------------
   -- A. Write the schedule
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.create_instalment_plan(
       p_booking_id uuid,
       p_currency_code text,
       p_instalments jsonb
   )
   returns integer
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_customer uuid;
       v_price numeric;
       v_sum numeric;
       v_count integer;
       v_row record;
       v_invoice uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('CREATE_INVOICE');

       if p_instalments is null or jsonb_typeof(p_instalments) <> 'array' then
           raise exception 'instalments must be a JSON array' using errcode = '22023';
       end if;
       v_count := jsonb_array_length(p_instalments);
       if v_count < 1 or v_count > 60 then
           raise exception 'an instalment plan has 1 to 60 instalments (got %)', v_count using errcode = '22023';
       end if;

       -- The booking as the caller sees it (RLS), live, with its customer.
       select b.customer_id into v_customer
       from public.bookings b
       where b.id = p_booking_id and b.tenant_id = v_tenant
         and b.is_archived = false and b.cancelled_at is null;
       if not found then
           raise exception 'booking is not in your tenant or is cancelled' using errcode = 'P0001';
       end if;
       if v_customer is null then
           raise exception 'booking has no customer to invoice' using errcode = 'P0001';
       end if;

       -- One plan per booking and currency at a time.
       perform pg_advisory_xact_lock(hashtextextended('instalments:' || p_booking_id::text, 0));
       perform 1 from public.invoices i
       where i.tenant_id = v_tenant and i.booking_id = p_booking_id and i.currency_code = p_currency_code
         and i.voided_at is null and i.is_archived = false;
       if found then
           raise exception 'booking already has an invoice in %; void it before writing a plan', p_currency_code
               using errcode = 'P0001';
       end if;

       -- Each entry: a date and an amount the invoice column holds exactly.
       if exists (
           select 1 from jsonb_array_elements(p_instalments) e
           where jsonb_typeof(e) <> 'object'
              or jsonb_typeof(e -> 'due_date') is distinct from 'string'
              or jsonb_typeof(e -> 'amount') is distinct from 'number'
       ) then
           raise exception 'each instalment needs a due_date string and an amount number' using errcode = '22023';
       end if;
       if exists (
           select 1 from jsonb_array_elements(p_instalments) e
           where (e ->> 'amount')::numeric <= 0
              or (e ->> 'amount')::numeric <> round((e ->> 'amount')::numeric, 2)
       ) then
           raise exception 'each instalment amount must be above zero with at most two decimals' using errcode = '22023';
       end if;
       if (select count(distinct (e ->> 'due_date')::date) from jsonb_array_elements(p_instalments) e) <> v_count then
           raise exception 'instalment due dates must be distinct' using errcode = '22023';
       end if;

       select coalesce(sum(bi.selling_amount), 0) into v_price
       from public.booking_items bi
       where bi.tenant_id = v_tenant and bi.booking_id = p_booking_id and bi.currency_code = p_currency_code
         and bi.is_archived = false and bi.base_status_code <> all (array['cancelled', 'no_show']);
       select sum((e ->> 'amount')::numeric) into v_sum from jsonb_array_elements(p_instalments) e;
       if v_price <= 0 then
           raise exception 'booking has no price in %', p_currency_code using errcode = 'P0001';
       end if;
       if v_sum <> v_price then
           raise exception 'instalments total % but the booking price in % is %', trim_scale(v_sum), p_currency_code, trim_scale(v_price)
               using errcode = 'P0001';
       end if;

       for v_row in
           select (e ->> 'due_date')::date as due_date, (e ->> 'amount')::numeric as amount
           from jsonb_array_elements(p_instalments) e
           order by 1
       loop
           v_invoice := app.create_invoice(
               p_customer_id => v_customer, p_currency_code => p_currency_code, p_total_amount => v_row.amount,
               p_booking_id => p_booking_id, p_due_date => v_row.due_date);
           perform app.issue_invoice(v_invoice, 'instalment plan');
       end loop;

       return v_count;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- B. Read the schedule
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.booking_payment_schedule(p_booking_id uuid)
   returns table(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric,
                 paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)
   language plpgsql
   stable
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform 1 from public.bookings b where b.id = p_booking_id and b.tenant_id = v_tenant;
       if not found then
           raise exception 'booking is not in your tenant' using errcode = 'P0001';
       end if;

       return query
       select i.id, i.invoice_number, i.due_date, i.currency_code, i.total_amount::numeric,
              coalesce(pa.paid, 0)::numeric,
              greatest(i.total_amount - coalesce(pa.paid, 0), 0)::numeric,
              i.status_code,
              (i.due_date < (now() at time zone 'Africa/Cairo')::date
               and i.status_code in ('issued', 'partially_paid', 'overdue'))
       from public.invoices i
       left join lateral (
           select sum(coalesce(a.allocated_amount_invoice_currency, a.allocated_amount)) as paid
           from public.payment_allocations a
           where a.tenant_id = v_tenant and a.invoice_id = i.id
       ) pa on true
       where i.tenant_id = v_tenant and i.booking_id = p_booking_id
         and i.voided_at is null and i.is_archived = false
       order by i.due_date nulls last, i.invoice_number;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- C. Public wrappers and grants
   -- ---------------------------------------------------------------------------------------------------
   create or replace function public.create_instalment_plan(
       p_booking_id uuid, p_currency_code text, p_instalments jsonb)
   returns integer
   language sql
   set search_path = ''
   as $$ select app.create_instalment_plan(p_booking_id => p_booking_id, p_currency_code => p_currency_code,
                                           p_instalments => p_instalments); $$;

   create or replace function public.booking_payment_schedule(p_booking_id uuid)
   returns table(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric,
                 paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.booking_payment_schedule(p_booking_id => p_booking_id); $$;

   revoke execute on function app.create_instalment_plan(uuid, text, jsonb) from public, anon;
   revoke execute on function app.booking_payment_schedule(uuid) from public, anon;
   revoke execute on function public.create_instalment_plan(uuid, text, jsonb) from public, anon, authenticated;
   revoke execute on function public.booking_payment_schedule(uuid) from public, anon, authenticated;
   grant execute on function app.create_instalment_plan(uuid, text, jsonb) to authenticated;
   grant execute on function app.booking_payment_schedule(uuid) to authenticated;
   grant execute on function public.create_instalment_plan(uuid, text, jsonb) to authenticated;
   grant execute on function public.booking_payment_schedule(uuid) to authenticated;

   -- A payment on an invoice now carries the invoice's booking and booking item. FOUND (local stack at 353a850):
   -- app.record_payment wrote payments without booking_id, so app.customer_balance(customer, booking) never
   -- subtracted an invoice payment, an instalment paid in full still showed as owed on its booking, and the
   -- issuance negative-balance flag read the booking as unpaid. Only the select list and the insert change.
   create or replace function app.record_payment(
       p_invoice_id uuid,
       p_amount numeric,
       p_payment_method_code text,
       p_paid_at timestamptz default now(),
       p_reference_number text default null
   )
   returns uuid
   language plpgsql
   security invoker
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_inv record;
       v_already numeric;
       v_remaining numeric;
       v_payment_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;
       if p_amount is null or p_amount <= 0 then
           raise exception 'payment amount must be greater than zero';
       end if;
       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'payment_method' and code = p_payment_method_code
       ) then
           raise exception 'unknown payment_method: %', p_payment_method_code;
       end if;

       select id, customer_id, booking_id, booking_item_id, currency_code, total_amount, status_code, voided_at, is_archived
         into v_inv
       from public.invoices
       where id = p_invoice_id and tenant_id = v_tenant;
       if not found then
           raise exception 'invoice is not in your tenant';
       end if;
       if v_inv.is_archived or v_inv.voided_at is not null then
           raise exception 'invoice is archived or voided';
       end if;
       if v_inv.status_code not in ('issued', 'partially_paid', 'overdue') then
           raise exception 'only an issued/partially_paid/overdue invoice can be paid (is %)', v_inv.status_code;
       end if;

       perform app.authorize('RECORD_PAYMENT');

       -- Serialise allocation for this invoice so concurrent payments cannot over-allocate.
       perform pg_advisory_xact_lock(hashtextextended(p_invoice_id::text, 0));

       select coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) into v_already
       from public.payment_allocations pa
       where pa.invoice_id = p_invoice_id and pa.tenant_id = v_tenant;

       v_remaining := v_inv.total_amount - v_already;
       if p_amount > v_remaining then
           raise exception 'payment % exceeds invoice outstanding % (total %, already allocated %)',
               p_amount, v_remaining, v_inv.total_amount, v_already;
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       insert into public.payments (
           tenant_id, payment_direction_code, customer_id, booking_id, booking_item_id, currency_code,
           payment_method_code, reference_number, amount, paid_at, received_by, created_by
       ) values (
           v_tenant, 'customer_payment', v_inv.customer_id, v_inv.booking_id, v_inv.booking_item_id, v_inv.currency_code,
           p_payment_method_code, p_reference_number, p_amount, p_paid_at, v_actor, v_actor
       ) returning id into v_payment_id;

       -- PAY-5 / FIN-11: `payment_allocations_settle_invoice` moves the invoice to partially_paid / paid
       -- and records invoice_partially_paid / invoice_paid on every door.
       insert into public.payment_allocations (
           tenant_id, payment_id, invoice_id, allocated_amount, currency_code, created_by
       ) values (
           v_tenant, v_payment_id, p_invoice_id, p_amount, v_inv.currency_code, v_actor
       );

       -- PAY-3: `payment_recorded` is produced at commit by `payments_emit_recorded` on every door,
       -- from this payment and the allocation above.

       return v_payment_id;
   end;
   $$;
   ```

   The resulting file's Git blob is dacb60be5e0c677c60b0e46b348eaa5f432c04a6.

7. Check whether `supabase/migrations/20261220130000_cancellation_with_supplier_penalty.sql` contains `-- A finance holder cancels a booking item and records, in one action, what the customer gets back and what the`; if so record Already Applied when its Git blob is 717270f38c6e70255079591741e3538a68ddbdf4, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (cancellation with a supplier penalty and its settlement read), and change nothing else:

   ```text
   -- A finance holder cancels a booking item and records, in one action, what the customer gets back and what the
   -- supplier gives back; anyone who can see the booking reads the settlement, so the agency's fee or loss is visible.
   --
   -- FOUND (local stack at 58a54f4, F1 item 19 in the Batch 6 plan): refunds already carry both directions
   -- (`customer_refund`, `supplier_refund`), a booking item link and their own lifecycle (`app.advance_refund`), and
   -- `app.advance_booking_item` already cancels an item with its reason. But only `app.record_refund` writes refunds,
   -- and only customer refunds without the item: no action wrote a supplier refund at all, nothing tied the two sides
   -- of one cancellation together, and no read showed the supplier penalty or what the agency kept or lost.
   --
   -- THE SHAPE.
   --   * `app.cancel_with_supplier_penalty(p_booking_item_id, p_customer_refund, p_supplier_refund,
   --     p_cancellation_reason_code, p_refund_reason_code, p_reason)`: SECURITY INVOKER, so RLS and the keys decide
   --     as they do for each part. It asks RECORD_REFUND (and its MFA) first. The item must be live and visible.
   --     The amounts are zero or more; the customer refund is at most the item's selling price, the supplier refund
   --     at most its cost (read through `app.item_financials`, so a caller who may not see the cost cannot record a
   --     supplier refund), and a supplier refund needs the item's supplier. An item already settled (a refund linked
   --     to it that is not rejected or cancelled) is refused. An item that is not yet cancelled or no-show is
   --     cancelled through `app.advance_booking_item`, which keeps its own key (UPDATE_BOOKING_ITEM_STATUS), its
   --     transitions and its reason catalog: the owner or CEO does it all in one step; a finance manager, who does
   --     not change item status, settles an item operations already cancelled. Each amount above zero becomes one
   --     `requested` refund in the item's currency, linked to the booking and the item, which then follows the
   --     normal refund lifecycle. It returns the number of refunds written (0 to 2).
   --   * The supplier penalty is derived, never stored: cost minus the supplier refund.
   --   * `app.cancellation_settlement(p_booking_id)`: SECURITY INVOKER, one row per cancelled or no-show item that is
   --     not archived: selling, cost, customer refund, supplier refund (refunds not rejected or cancelled), supplier
   --     penalty and agency result = (selling - customer refund) - (cost - supplier refund); above zero is a fee
   --     kept, below zero a loss. Cost, penalty and result are null for a caller who may not see the cost.
   --   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
   --
   -- NOT CHANGED: refunds, booking items, their triggers, keys and every refusal; the balance functions and the
   -- account statement (a gap recorded in the decisions inbox on 2026-12-20: they still treat a cancelled item's
   -- cost as nothing owed, so the agreed penalty shows only in this settlement).

   -- ---------------------------------------------------------------------------------------------------
   -- A. Cancel and settle
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.cancel_with_supplier_penalty(
       p_booking_item_id uuid,
       p_customer_refund numeric,
       p_supplier_refund numeric,
       p_cancellation_reason_code text default null,
       p_refund_reason_code text default 'customer_cancelled',
       p_reason text default null
   )
   returns integer
   language plpgsql
   security invoker
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_item record;
       v_cost numeric;
       v_cost_ok boolean;
       v_written integer := 0;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('RECORD_REFUND');

       if p_customer_refund is null or p_supplier_refund is null
          or p_customer_refund < 0 or p_supplier_refund < 0
          or p_customer_refund = 'NaN'::numeric or p_supplier_refund = 'NaN'::numeric then
           raise exception 'refund amounts must be zero or more' using errcode = '22023';
       end if;
       if not exists (
           select 1 from public.catalog_values
           where catalog_type_code = 'refund_reason_code' and code = p_refund_reason_code
       ) then
           raise exception 'unknown refund_reason: %', p_refund_reason_code using errcode = '22023';
       end if;

       -- The item as the caller sees it (RLS), live, with its booking's customer.
       select bi.id, bi.booking_id, bi.supplier_id, bi.currency_code, bi.selling_amount, bi.base_status_code,
              b.customer_id
         into v_item
       from public.booking_items bi
       join public.bookings b on b.id = bi.booking_id
       where bi.id = p_booking_item_id and bi.tenant_id = v_tenant and bi.is_archived = false;
       if not found then
           raise exception 'booking item is not in your tenant or is archived' using errcode = 'P0001';
       end if;

       select f.cost_amount, f.permitted into v_cost, v_cost_ok
       from app.item_financials(p_booking_item_id) f;

       if p_customer_refund > coalesce(v_item.selling_amount, 0) then
           raise exception 'customer refund % is more than the selling price %', p_customer_refund,
               coalesce(v_item.selling_amount, 0) using errcode = '22023';
       end if;
       if p_supplier_refund > 0 then
           if v_item.supplier_id is null then
               raise exception 'a supplier refund needs the item''s supplier' using errcode = '22023';
           end if;
           if not coalesce(v_cost_ok, false) then
               raise exception 'a supplier refund needs a caller who may see the item cost' using errcode = '42501';
           end if;
           if p_supplier_refund > v_cost then
               raise exception 'supplier refund % is more than the cost %', p_supplier_refund, v_cost
                   using errcode = '22023';
           end if;
       end if;

       -- One settlement per item.
       perform pg_advisory_xact_lock(hashtextextended('settlement:' || p_booking_item_id::text, 0));
       perform 1 from public.refunds r
       where r.tenant_id = v_tenant and r.booking_item_id = p_booking_item_id
         and r.refund_status_code not in ('rejected', 'cancelled');
       if found then
           raise exception 'booking item is already settled; reject or cancel its refunds first' using errcode = 'P0001';
       end if;

       if v_item.base_status_code not in ('cancelled', 'no_show') then
           perform app.advance_booking_item(p_booking_item_id, 'cancelled', p_reason, null, p_cancellation_reason_code);
       end if;

       select u.id into v_actor
       from public.users u
       where u.auth_user_id = (select auth.uid()) and u.tenant_id = v_tenant;

       if p_customer_refund > 0 then
           insert into public.refunds (
               tenant_id, payment_direction_code, customer_id, booking_id, booking_item_id,
               refund_reason_code, currency_code, amount, refund_status_code, requested_at, created_by
           ) values (
               v_tenant, 'customer_refund', v_item.customer_id, v_item.booking_id, p_booking_item_id,
               p_refund_reason_code, v_item.currency_code, p_customer_refund, 'requested', now(), v_actor
           );
           v_written := v_written + 1;
       end if;
       if p_supplier_refund > 0 then
           insert into public.refunds (
               tenant_id, payment_direction_code, supplier_id, booking_id, booking_item_id,
               refund_reason_code, currency_code, amount, refund_status_code, requested_at, created_by
           ) values (
               v_tenant, 'supplier_refund', v_item.supplier_id, v_item.booking_id, p_booking_item_id,
               p_refund_reason_code, v_item.currency_code, p_supplier_refund, 'requested', now(), v_actor
           );
           v_written := v_written + 1;
       end if;

       return v_written;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- B. Read the settlement
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.cancellation_settlement(p_booking_id uuid)
   returns table(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric,
                 cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric,
                 agency_result numeric)
   language plpgsql
   stable
   security invoker
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;

       return query
       select bi.id, bi.base_status_code, bi.currency_code, coalesce(bi.selling_amount, 0), f.cost_amount,
              r.cust, r.supp,
              f.cost_amount - r.supp,
              (coalesce(bi.selling_amount, 0) - r.cust) - (f.cost_amount - r.supp)
       from public.booking_items bi
       cross join lateral (
           select x.cost_amount from app.item_financials(bi.id) x
       ) f
       cross join lateral (
           select coalesce(sum(rf.amount) filter (where rf.payment_direction_code = 'customer_refund'), 0) as cust,
                  coalesce(sum(rf.amount) filter (where rf.payment_direction_code = 'supplier_refund'), 0) as supp
           from public.refunds rf
           where rf.tenant_id = v_tenant and rf.booking_item_id = bi.id
             and rf.refund_status_code not in ('rejected', 'cancelled')
       ) r
       where bi.tenant_id = v_tenant and bi.booking_id = p_booking_id
         and bi.is_archived = false and bi.base_status_code in ('cancelled', 'no_show')
       order by bi.created_at, bi.id;
   end;
   $$;

   -- ---------------------------------------------------------------------------------------------------
   -- C. Public wrappers and grants
   -- ---------------------------------------------------------------------------------------------------
   create or replace function public.cancel_with_supplier_penalty(
       p_booking_item_id uuid,
       p_customer_refund numeric,
       p_supplier_refund numeric,
       p_cancellation_reason_code text default null,
       p_refund_reason_code text default 'customer_cancelled',
       p_reason text default null
   )
   returns integer
   language sql
   set search_path = ''
   as $$ select app.cancel_with_supplier_penalty(p_booking_item_id => p_booking_item_id,
       p_customer_refund => p_customer_refund, p_supplier_refund => p_supplier_refund,
       p_cancellation_reason_code => p_cancellation_reason_code, p_refund_reason_code => p_refund_reason_code,
       p_reason => p_reason); $$;

   create or replace function public.cancellation_settlement(p_booking_id uuid)
   returns table(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric,
                 cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric,
                 agency_result numeric)
   language sql
   stable
   set search_path = ''
   as $$ select * from app.cancellation_settlement(p_booking_id => p_booking_id); $$;

   revoke execute on function app.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) from public, anon;
   revoke execute on function app.cancellation_settlement(uuid) from public, anon;
   revoke execute on function public.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) from public, anon, authenticated;
   revoke execute on function public.cancellation_settlement(uuid) from public, anon, authenticated;
   grant execute on function app.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) to authenticated;
   grant execute on function app.cancellation_settlement(uuid) to authenticated;
   grant execute on function public.cancel_with_supplier_penalty(uuid, numeric, numeric, text, text, text) to authenticated;
   grant execute on function public.cancellation_settlement(uuid) to authenticated;
   ```

   The resulting file's Git blob is 717270f38c6e70255079591741e3538a68ddbdf4.

8. Check whether `supabase/tests/214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` contains `-- pgTAP: SPEC-365 -- the finance gate holds on every door into execution, and every tenant is created with its currency.`; if so record Already Applied when its Git blob is 44d021f03d78992f1167b55e3fbf79e33c877267, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 214: the finance gate on every door and the required tenant currency), and change nothing else:

   ```text
   -- pgTAP: SPEC-365 -- the finance gate holds on every door into execution, and every tenant is created with its currency.
   -- ATTACK-CLASSES: AUTH STATE BUSINESS PRIVILEGE
   -- G29: app.advance_booking_item checked finance approval only on confirmed -> in_progress. A finance-gated item could
   --   still reach completed straight from draft or confirmed, through the RPC and through a direct UPDATE, because the
   --   status-transition trigger does not look at approval. The trigger booking_items_finance_gate now refuses every
   --   entry into in_progress or completed while approval is required and not approved; session-less writers stay exempt.
   -- G30: app.provision_tenant accepted a tenant with no default currency, which quotations need. It now refuses one.
   -- Each RAISE has an assertion here that fails when the RAISE is removed.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(24);
   -- t365 runs a prepared state and a call in one subtransaction that is always undone and returns the call's
   -- sqlstate|message|refusing function (the innermost context frame), or OK365|SUCCESS|.
   create function pg_temp.t365(p_prep text, p_call text) returns text language plpgsql as $t$
   declare v text; c text;
   begin
     begin
       execute p_prep; execute p_call;
       raise exception using errcode = 'OK365', message = 'SUCCESS';
     exception when others then
       get stacked diagnostics c = pg_exception_context;
       v := sqlstate || '|' || sqlerrm || '|' || coalesce(substring(split_part(c, E'\n', 1) from 'function ([a-z_]+[.][a-z_]+)[(]'), '');
     end;
     return v;
   end $t$;
   -- stage puts the item into a state session-less (claims cleared, role reset) and restores the caller afterwards.
   create function pg_temp.stage(p_status text, p_required boolean, p_approval text) returns void language plpgsql as $t$
   begin
     perform set_config('l.cl', coalesce(current_setting('request.jwt.claims', true), ''), true);
     perform set_config('request.jwt.claims', '', true);
     reset role;
     update public.booking_items
        set base_status_code = p_status, finance_approval_required = p_required, finance_approval_status_code = p_approval
      where id = current_setting('l.i')::uuid;
     perform set_config('request.jwt.claims', current_setting('l.cl'), true);
     set local role authenticated;
   end $t$;
   insert into auth.users (id, email, email_confirmed_at) values
     ('c3650000-0000-0000-0000-0000000000b1','owner@spec365.test',now());
   insert into public.tenants (id, name, slug, status) values ('c3650000-0000-0000-0000-000000000002','Spec365 Live','spec365-live','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select 'c3650000-0000-0000-0000-000000000002', sp.id, 'active' from public.subscription_plans sp where sp.plan_code='enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('c3650000-0000-0000-0000-0000000000e1','c3650000-0000-0000-0000-000000000002','HQ','spec365-hq');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c3650000-0000-0000-0000-0000000000f1','c3650000-0000-0000-0000-000000000002','c3650000-0000-0000-0000-0000000000e1','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c3650000-0000-0000-0000-000000000021','c3650000-0000-0000-0000-000000000002','Owner','owner@spec365.test',true,'c3650000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c3650000-0000-0000-0000-000000000002','c3650000-0000-0000-0000-000000000021','c3650000-0000-0000-0000-0000000000e1','c3650000-0000-0000-0000-0000000000f1',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select 'c3650000-0000-0000-0000-000000000002', 'c3650000-0000-0000-0000-000000000021', r.id, 'tenant' from public.roles r where r.code='owner';
   select set_config('request.jwt.claims','{"sub":"c3650000-0000-0000-0000-0000000000b1","aal":"aal2"}',true);
   set local role authenticated;
   select set_config('l.c', app.create_customer('person','Spec365 Customer', p_primary_phone=>'+20100000365')::text, true);
   select set_config('l.b', app.create_booking(p_customer_id=>current_setting('l.c')::uuid, p_title=>'Spec365 trip', p_branch_id=>'c3650000-0000-0000-0000-0000000000e1', p_department_id=>'c3650000-0000-0000-0000-0000000000f1')::text, true);
   select set_config('l.i', app.create_booking_item(current_setting('l.b')::uuid,'umrah','EGP',100,200)::text, true);
   -- END FIXTURE

   -- 1-3. Structure: one BEFORE UPDATE row trigger, a pinned search_path, no SECURITY DEFINER, not executable by public.
   select is(
     (select count(*)::int from pg_trigger t
       where t.tgrelid = 'public.booking_items'::regclass and t.tgname = 'booking_items_finance_gate' and not t.tgisinternal
         and (t.tgtype & 1) <> 0 and (t.tgtype & 2) <> 0 and (t.tgtype & 16) <> 0 and (t.tgtype & 4) = 0),
     1, 'booking_items_finance_gate is a BEFORE UPDATE row trigger');
   select is(
     (select array_to_string(p.proconfig, ',') || '|' || p.prosecdef::text from pg_proc p
       where p.oid = 'app.guard_booking_item_finance_gate()'::regprocedure),
     'search_path=""|false', 'the gate function pins search_path and runs as the caller');
   select ok(not has_function_privilege('public', 'app.guard_booking_item_finance_gate()', 'execute'),
     'the gate function is not executable by public');

   -- 4-13. G29 refusals as a signed-in owner, on both doors, from every state into in_progress or completed.
   select is(pg_temp.t365($p$select pg_temp.stage('draft', true, null);$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'RPC draft -> completed is refused by the gate while approval is required');
   select is(pg_temp.t365($p$select pg_temp.stage('draft', true, null);$p$,
     $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'direct UPDATE draft -> completed is refused by the gate');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'pending');$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'RPC confirmed -> completed is refused while approval is pending');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'pending');$p$,
     $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'direct UPDATE confirmed -> completed is refused while approval is pending');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'rejected');$p$,
     $q$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.i')::uuid$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'direct UPDATE confirmed -> in_progress is refused when approval was rejected');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null);$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'in_progress')$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.advance_booking_item$m$,
     'RPC confirmed -> in_progress keeps its own earlier refusal, same message');
   select is(pg_temp.t365($p$select pg_temp.stage('in_progress', true, null);$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'RPC in_progress -> completed is refused when the requirement was set after execution began');
   select is(pg_temp.t365($p$select pg_temp.stage('in_progress', true, 'pending');$p$,
     $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
     $m$P0001|execution blocked: finance approval is required and not approved for this booking item|app.guard_booking_item_finance_gate$m$,
     'direct UPDATE in_progress -> completed is refused');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null);$p$,
     $q$update public.booking_items set base_status_code = 'completed', finance_approval_status_code = 'approved' where id = current_setting('l.i')::uuid$q$),
     'OK365|SUCCESS|',
     'a holder of APPROVE_FINANCE may approve and execute in one UPDATE: the gate reads NEW, guard_financials governs who approves');
   select is(
     (select base_status_code from public.booking_items where id = current_setting('l.i')::uuid),
     'draft', 'every refused attempt left the item in draft');

   -- 14-20. What still works.
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'approved');$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
     'OK365|SUCCESS|', 'RPC confirmed -> completed passes once approval is approved');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, 'approved');$p$,
     $q$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.i')::uuid$q$),
     'OK365|SUCCESS|', 'direct UPDATE confirmed -> in_progress passes once approval is approved');
   select is(pg_temp.t365($p$select pg_temp.stage('draft', false, null);$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'completed')$q$),
     'OK365|SUCCESS|', 'an item that needs no approval completes from draft as before');
   select is(pg_temp.t365($p$select pg_temp.stage('in_progress', true, null);$p$,
     $q$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.i')::uuid$q$),
     'OK365|SUCCESS|', 'an UPDATE that does not change the status is not refused');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null);$p$,
     $q$select app.advance_booking_item(current_setting('l.i')::uuid, 'cancelled', p_cancellation_reason_code => (select code from public.catalog_values where catalog_type_code = 'booking_cancellation_reason_code' limit 1))$q$),
     'OK365|SUCCESS|', 'a gated item can still be cancelled');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null); select set_config('request.jwt.claims', '', true); reset role;$p$,
     $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid$q$),
     'OK365|SUCCESS|', 'a session-less writer is exempt, as for the status-transition trigger');
   select is(pg_temp.t365($p$select pg_temp.stage('confirmed', true, null); select set_config('request.jwt.claims','{"sub":"c3650000-0000-0000-0000-00000000dead","aal":"aal2"}',true);$p$,
     $q$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.i')::uuid returning 1$q$),
     'OK365|SUCCESS|', 'a stranger session reaches no row to complete (RLS), so no gated item moves');

   -- 21-24. G30: a tenant is provisioned only with its currency named.
   reset role;
   select set_config('request.jwt.claims', '', true);
   select is(pg_temp.t365('select 1',
     $q$select * from app.provision_tenant('Spec365 NoCur', 'spec365-nocur', 'nocur@spec365.test', 'No Cur')$q$),
     $m$P0001|a default currency is required to provision a tenant|app.provision_tenant$m$,
     'provisioning without a currency is refused');
   select is(pg_temp.t365('select 1',
     $q$select * from app.provision_tenant('Spec365 Blank', 'spec365-blank', 'blank@spec365.test', 'Blank', p_default_currency_code => '  ')$q$),
     $m$P0001|a default currency is required to provision a tenant|app.provision_tenant$m$,
     'provisioning with a blank currency is refused');
   select lives_ok(
     $q$select * from app.provision_tenant('Spec365 Egp', 'spec365-egp', 'egp@spec365.test', 'Egp Owner', p_default_currency_code => 'EGP')$q$,
     'provisioning with a currency succeeds');
   select is((select default_currency_code from public.tenants where slug = 'spec365-egp'), 'EGP',
     'the provisioned tenant carries the named currency');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 44d021f03d78992f1167b55e3fbf79e33c877267.

9. Check whether `supabase/tests/215_pilgrimage_price_cap_at_quotation_test.sql` contains `-- pgTAP: F1 item 2 -- the ministry price cap for a Hajj or Umrah quotation line, checked by the database.`; if so record Already Applied when its Git blob is 92d2f2d3f09e31ad3331a458c64bef1c82049f63, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 215: the price cap at quoting), and change nothing else:

   ```text
   -- pgTAP: F1 item 2 -- the ministry price cap for a Hajj or Umrah quotation line, checked by the database.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
   -- A tenant sets caps per service, pilgrimage category, currency and sales window (MANAGE_TENANT_SETTINGS, MFA where
   -- the role needs it). Once a service has an active cap today, every hajj/umrah line of that service needs a category
   -- with a cap in its currency and a unit price at or under the lowest such cap, on every door (RPC, direct write,
   -- session-less write). Each RAISE added by 20261219110000 has an assertion here that fails when it is removed.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(37);
   -- t365 runs a prepared state and a call in one subtransaction that is always undone and returns the call's
   -- sqlstate|message|refusing function (the innermost context frame), or OK365|SUCCESS|.
   create function pg_temp.t365(p_prep text, p_call text) returns text language plpgsql as $t$
   declare v text; c text;
   begin
     begin
       execute p_prep; execute p_call;
       raise exception using errcode = 'OK365', message = 'SUCCESS';
     exception when others then
       get stacked diagnostics c = pg_exception_context;
       v := sqlstate || '|' || sqlerrm || '|' || coalesce(substring(split_part(c, E'\n', 1) from 'function ([a-z_]+[.][a-z_]+)[(]'), '');
     end;
     return v;
   end $t$;
   create function pg_temp.as_user(p_sub text, p_aal text) returns void language plpgsql as $t$
   begin
     reset role;
     perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', p_aal)::text, true);
     set local role authenticated;
   end $t$;

   insert into auth.users (id, email, email_confirmed_at) values
     ('c3660000-0000-0000-0000-0000000000b1','owner@price-cap.test',now()),
     ('c3660000-0000-0000-0000-0000000000b2','employee@price-cap.test',now()),
     ('c3660000-0000-0000-0000-0000000000b3','other@price-cap.test',now());
   insert into public.tenants (id, name, slug, status) values
     ('c3660000-0000-0000-0000-000000000002','Price Cap Agency','price-cap-agency','active'),
     ('c3660000-0000-0000-0000-000000000003','Other Agency','price-cap-other','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.subscription_plans sp,
     (values ('c3660000-0000-0000-0000-000000000002'::uuid), ('c3660000-0000-0000-0000-000000000003'::uuid)) t(id)
   where sp.plan_code = 'enterprise';
   insert into public.branches (id, tenant_id, name, slug) values
     ('c3660000-0000-0000-0000-0000000000e1','c3660000-0000-0000-0000-000000000002','HQ','price-cap-hq'),
     ('c3660000-0000-0000-0000-0000000000e2','c3660000-0000-0000-0000-000000000003','HQ','price-cap-other-hq');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c3660000-0000-0000-0000-0000000000f1','c3660000-0000-0000-0000-000000000002','c3660000-0000-0000-0000-0000000000e1','sales','Sales'),
     ('c3660000-0000-0000-0000-0000000000f2','c3660000-0000-0000-0000-000000000003','c3660000-0000-0000-0000-0000000000e2','sales','Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c3660000-0000-0000-0000-000000000021','c3660000-0000-0000-0000-000000000002','Owner','owner@price-cap.test',true,'c3660000-0000-0000-0000-0000000000b1'),
     ('c3660000-0000-0000-0000-000000000022','c3660000-0000-0000-0000-000000000002','Employee','employee@price-cap.test',true,'c3660000-0000-0000-0000-0000000000b2'),
     ('c3660000-0000-0000-0000-000000000023','c3660000-0000-0000-0000-000000000003','Other Owner','other@price-cap.test',true,'c3660000-0000-0000-0000-0000000000b3');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c3660000-0000-0000-0000-000000000002','c3660000-0000-0000-0000-000000000021','c3660000-0000-0000-0000-0000000000e1','c3660000-0000-0000-0000-0000000000f1',true),
     ('c3660000-0000-0000-0000-000000000002','c3660000-0000-0000-0000-000000000022','c3660000-0000-0000-0000-0000000000e1','c3660000-0000-0000-0000-0000000000f1',true),
     ('c3660000-0000-0000-0000-000000000003','c3660000-0000-0000-0000-000000000023','c3660000-0000-0000-0000-0000000000e2','c3660000-0000-0000-0000-0000000000f2',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select x.t, x.u, r.id, 'tenant' from public.roles r join (values
     ('c3660000-0000-0000-0000-000000000002'::uuid,'c3660000-0000-0000-0000-000000000021'::uuid,'owner'),
     ('c3660000-0000-0000-0000-000000000002'::uuid,'c3660000-0000-0000-0000-000000000022'::uuid,'employee'),
     ('c3660000-0000-0000-0000-000000000003'::uuid,'c3660000-0000-0000-0000-000000000023'::uuid,'owner')) x(t, u, code)
     on r.code = x.code;

   select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b1', 'aal2');
   select set_config('l.c', app.create_customer('person','Price Cap Customer', p_primary_phone=>'+20100000366')::text, true);
   select set_config('l.q', app.create_quotation(current_setting('l.c')::uuid,'EGP',null,null,'Q366-EGP')::text, true);
   select set_config('l.u', app.create_quotation(current_setting('l.c')::uuid,'USD',null,null,'Q366-USD')::text, true);
   -- A hajj line priced before any cap existed; a later edit of its description must still work.
   select set_config('l.old', public.add_quotation_item(current_setting('l.q')::uuid,'hajj',999999,1,'priced before caps')::text, true);
   select set_config('l.today', ((now() at time zone 'Africa/Cairo')::date)::text, true);
   -- END FIXTURE

   -- 1-6. Structure.
   select ok((select relrowsecurity from pg_class where oid = 'public.pilgrimage_price_caps'::regclass),
     'pilgrimage_price_caps has row level security');
   select is(
     (select string_agg(array_to_string(p.proconfig, ',') || '|' || p.prosecdef::text, ';' order by p.proname) from pg_proc p
       where p.oid in ('app.guard_quotation_item_price_cap()'::regprocedure, 'app.guard_pilgrimage_price_cap_change()'::regprocedure)),
     'search_path=""|false;search_path=""|false', 'both guards pin search_path and run as the caller');
   select ok(not has_function_privilege('public', 'app.guard_quotation_item_price_cap()', 'execute')
         and not has_function_privilege('public', 'app.guard_pilgrimage_price_cap_change()', 'execute'),
     'neither guard is executable by public');
   select ok(not has_table_privilege('authenticated', 'public.pilgrimage_price_caps', 'delete')
         and not has_table_privilege('anon', 'public.pilgrimage_price_caps', 'select'),
     'no delete for members and nothing for anon: a wrong cap is deactivated');
   select is(
     (select count(*)::int from pg_trigger t
       where t.tgrelid = 'public.quotation_items'::regclass and t.tgname = 'quotation_items_guard_price_cap' and not t.tgisinternal
         and (t.tgtype & 1) <> 0 and (t.tgtype & 2) <> 0 and (t.tgtype & 4) <> 0 and (t.tgtype & 16) <> 0),
     1, 'quotation_items_guard_price_cap is a BEFORE INSERT OR UPDATE row trigger');
   select ok(to_regprocedure('public.add_quotation_item(uuid,text,numeric,numeric,text)') is null
         and has_function_privilege('authenticated', 'public.add_quotation_item(uuid,text,numeric,numeric,text,text)', 'execute')
         and not has_function_privilege('anon', 'public.add_quotation_item(uuid,text,numeric,numeric,text,text)', 'execute'),
     'add_quotation_item has one signature, with the category, for members only');

   -- 7. With no cap configured, nothing is checked.
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',500000)$q$),
     'OK365|SUCCESS|', 'no cap configured: a hajj line at any price and no category is accepted');

   -- 8-15. Who may write a cap.
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
     $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
        values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$),
     '42501|permission denied: MANAGE_TENANT_SETTINGS|app.authorize',
     'an employee without MANAGE_TENANT_SETTINGS cannot set a cap (the guard refuses before RLS checks the row)');
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b1','aal1');$p$,
     $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
        values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$),
     '42501|multi-factor authentication required for this role|app.authorize',
     'the owner without MFA cannot set a cap: the guard calls authorize');
   select is(pg_temp.t365('select 1',
     $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
        values ('c3660000-0000-0000-0000-000000000002','transport','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$),
     '23514|new row for relation "pilgrimage_price_caps" violates check constraint "pilgrimage_price_caps_service_type_code_check"|',
     'a cap is only for hajj or umrah');
   select is(pg_temp.t365('select 1',
     $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
        values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date - 1,1,'decree')$q$),
     '23514|new row for relation "pilgrimage_price_caps" violates check constraint "pilgrimage_price_caps_window_check"|',
     'a window cannot end before it starts');
   select ok(pg_temp.t365('select 1',
     $q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
        values ('c3660000-0000-0000-0000-000000000002','hajj','gold','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$) ~ '^23514\|.*\|app[.]enforce_catalog_codes$',
     'a cap names a category from the pilgrimage_category catalog');

   -- The caps used below, written by the owner with MFA:
   --   hajj economy EGP 100000 (current), hajj economy EGP 120000 (current, the lower one wins),
   --   hajj vip EGP 50000 (deactivated), hajj premium EGP 70000 (window in the past). No umrah cap.
   select lives_ok($q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference, is_active) values
     ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_setting('l.today')::date - 30,current_setting('l.today')::date + 30,100000,'Ministry decree 1/1448',true),
     ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448 (old list)',current_setting('l.today')::date - 30,current_setting('l.today')::date + 30,120000,'Ministry decree 0/1448',true),
     ('c3660000-0000-0000-0000-000000000002','hajj','vip','EGP','Hajj 1448',current_setting('l.today')::date - 30,current_setting('l.today')::date + 30,50000,'Ministry decree 1/1448',false),
     ('c3660000-0000-0000-0000-000000000002','hajj','premium','EGP','Hajj 1447',current_setting('l.today')::date - 400,current_setting('l.today')::date - 31,70000,'Ministry decree 1/1447',true)$q$,
     'the owner with MFA sets caps');
   select is(pg_temp.t365('select 1',
     $q$update public.pilgrimage_price_caps set created_by = 'c3660000-0000-0000-0000-000000000022' where program_category_code = 'vip'$q$),
     '23514|a price cap keeps its tenant, author and creation time|app.guard_pilgrimage_price_cap_change',
     'a cap keeps its author');
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
     $q$do $d$ begin update public.pilgrimage_price_caps set cap_amount = 1;
        if found then raise exception 'an employee changed a cap'; end if; end $d$$q$),
     'OK365|SUCCESS|', 'an employee reaches no cap to change');

   -- 16-18. Tenancy.
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b3','aal2');$p$,
     $q$do $d$ begin if exists (select 1 from public.pilgrimage_price_caps) then raise exception 'another tenant sees caps'; end if; end $d$$q$),
     'OK365|SUCCESS|', 'another tenant sees none of these caps');
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
     $q$do $d$ begin if (select count(*) from public.pilgrimage_price_caps) <> 4 then raise exception 'members do not read the caps'; end if; end $d$$q$),
     'OK365|SUCCESS|', 'every member of the tenant reads its caps');
   select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b3','aal2');
   select throws_ok($q$insert into public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code, season_label, valid_from, valid_to, cap_amount, source_reference)
     values ('c3660000-0000-0000-0000-000000000002','hajj','economy','EGP','Hajj 1448',current_date,current_date,1,'decree')$q$,
     '42501', 'new row violates row-level security policy for table "pilgrimage_price_caps"',
     'the owner of another tenant, with MFA, cannot write a cap into this tenant');
   select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b1','aal2');

   -- 19-28. Refusals at quotation time.
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100000.01,1,null,'economy')$q$),
     '23514|price above the hajj cap for category economy: 100000.0100 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
     'a hajj line one piastre above the lowest current cap is refused');
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal2');$p$,
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',110000,1,null,'economy')$q$),
     '23514|price above the hajj cap for category economy: 110000.0000 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
     'the lower of two current caps wins, for an employee as for the owner');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',50000)$q$),
     '23514|a hajj line needs a pilgrimage category: a price cap is set for this season|app.guard_quotation_item_price_cap',
     'a hajj line without a category is refused once a cap exists');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.u')::uuid,'hajj',100,1,null,'economy')$q$),
     '23514|no hajj price cap for category economy in USD this season|app.guard_quotation_item_price_cap',
     'a line in a currency with no cap is refused, never converted');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100,1,null,'vip')$q$),
     '23514|no hajj price cap for category vip in EGP this season|app.guard_quotation_item_price_cap',
     'a deactivated cap does not count');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100,1,null,'premium')$q$),
     '23514|no hajj price cap for category premium in EGP this season|app.guard_quotation_item_price_cap',
     'a cap whose window has passed does not count');
   select ok(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100,1,null,'gold')$q$) ~ '^23514\|.*\|app[.]enforce_catalog_codes$',
     'a line names a category from the pilgrimage_category catalog');
   select is(pg_temp.t365('select 1',
     $q$update public.quotation_items set unit_price = 150000, total_amount = 150000 where id = current_setting('l.old')::uuid$q$),
     '23514|a hajj line needs a pilgrimage category: a price cap is set for this season|app.guard_quotation_item_price_cap',
     'repricing an old uncategorised line by direct UPDATE is checked');
   select is(pg_temp.t365('select 1',
     $q$update public.quotation_items set unit_price = 150000, total_amount = 150000, program_category_code = 'economy' where id = current_setting('l.old')::uuid$q$),
     '23514|price above the hajj cap for category economy: 150000.0000 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
     'a direct UPDATE above the cap is refused');
   select is(pg_temp.t365($p$select set_config('request.jwt.claims', '', true); reset role;$p$,
     $q$insert into public.quotation_items (tenant_id, quotation_id, service_type_code, quantity, unit_price, total_amount, currency_code, program_category_code)
        values ('c3660000-0000-0000-0000-000000000002', current_setting('l.q')::uuid, 'hajj', 1, 200000, 200000, 'EGP', 'economy')$q$),
     '23514|price above the hajj cap for category economy: 200000.0000 EGP, cap 100000.0000 EGP|app.guard_quotation_item_price_cap',
     'a session-less writer is checked too: the cap binds every door');

   -- 29-35. What still works.
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',100000,2,null,'economy')$q$),
     'OK365|SUCCESS|', 'a hajj line exactly at the cap is accepted (the cap is per person, quantity is not capped)');
   select is(pg_temp.t365($p$select pg_temp.as_user('c3660000-0000-0000-0000-0000000000b2','aal1');$p$,
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',85000,1,'room of four','economy')$q$),
     'OK365|SUCCESS|', 'an employee prices a line under the cap');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'umrah',999999)$q$),
     'OK365|SUCCESS|', 'umrah has no cap, so an umrah line is not checked');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hotel',999999)$q$),
     'OK365|SUCCESS|', 'a non-pilgrimage line is not checked');
   select is(pg_temp.t365('select 1',
     $q$update public.quotation_items set description = 'kept as quoted' where id = current_setting('l.old')::uuid$q$),
     'OK365|SUCCESS|', 'editing the description of a line priced before the cap is not refused');
   select is(pg_temp.t365('select 1',
     $q$select public.add_quotation_item(p_quotation_id => current_setting('l.q')::uuid, p_service_type_code => 'visa', p_quantity => 1, p_unit_price => 10, p_description => 'named call as the web sends it')$q$),
     'OK365|SUCCESS|', 'the web call without the category still works');
   select is(pg_temp.t365($p$update public.pilgrimage_price_caps set is_active = false where service_type_code = 'hajj';$p$,
     $q$select public.add_quotation_item(current_setting('l.q')::uuid,'hajj',999999)$q$),
     'OK365|SUCCESS|', 'when every hajj cap is deactivated, hajj lines are no longer checked');

   -- 36-37. The stored category and the totals.
   select set_config('l.new', public.add_quotation_item(current_setting('l.q')::uuid,'hajj',90000,1,null,'economy')::text, true);
   select is(
     (select program_category_code from public.quotation_items where id = current_setting('l.new')::uuid),
     'economy', 'the RPC stores the category on the line');
   select is(
     (select total_amount from public.quotations where id = current_setting('l.q')::uuid),
     (select sum(total_amount) from public.quotation_items where quotation_id = current_setting('l.q')::uuid),
     'the quotation total still follows its lines');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 92d2f2d3f09e31ad3331a458c64bef1c82049f63.

10. Check whether `supabase/tests/216_account_statement_test.sql` contains `-- F1 items 4 and 8: one account statement per customer or supplier: opening balance, the entries of a period with a`; if so record Already Applied when its Git blob is 4770db768d42b96f45100ba43ca55e84596784f2, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 216: the account statement), and change nothing else:

   ```text
   -- F1 items 4 and 8: one account statement per customer or supplier: opening balance, the entries of a period with a
   -- running balance, closing balance, in one currency; the closing balance today equals the balance functions.
   -- FOUND (local stack at b9e5af1): a balance per party existed, a statement did not.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(24);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- Noon in Cairo, n days before the Cairo today.
   create function pg_temp.cairo_noon(n int) returns timestamptz language sql as $$
     select (((now() at time zone 'Africa/Cairo')::date - n)::timestamp + interval '12 hours') at time zone 'Africa/Cairo';
   $$;
   create function pg_temp.d(n int) returns date language sql as $$
     select (now() at time zone 'Africa/Cairo')::date - n;
   $$;

   insert into auth.users (id, email) values
     ('c2160000-0000-0000-0000-0000000000a1','owner216@example.com'),
     ('c2160000-0000-0000-0000-0000000000a2','emp216@example.com'),
     ('c2160000-0000-0000-0000-0000000000a3','fin216@example.com'),
     ('c2160000-0000-0000-0000-0000000000b1','rival216@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2160000-0000-0000-0000-000000000001','Statement Travel','statement-travel-216','active','EGP'),
     ('c2160000-0000-0000-0000-000000000002','Rival Travel','rival-travel-216','active',null);
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2160000-0000-0000-0000-00000000000a','c2160000-0000-0000-0000-000000000001','Cairo','cairo'),
     ('c2160000-0000-0000-0000-00000000000c','c2160000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2160000-0000-0000-0000-0000000000c1','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
     ('c2160000-0000-0000-0000-0000000000c3','c2160000-0000-0000-0000-000000000002','c2160000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2160000-0000-0000-0000-000000000011','c2160000-0000-0000-0000-000000000001','Owner','owner216@example.com',true,'c2160000-0000-0000-0000-0000000000a1'),
     ('c2160000-0000-0000-0000-000000000012','c2160000-0000-0000-0000-000000000001','Emp','emp216@example.com',true,'c2160000-0000-0000-0000-0000000000a2'),
     ('c2160000-0000-0000-0000-000000000013','c2160000-0000-0000-0000-000000000001','Fin','fin216@example.com',true,'c2160000-0000-0000-0000-0000000000a3'),
     ('c2160000-0000-0000-0000-000000000021','c2160000-0000-0000-0000-000000000002','Rival','rival216@example.com',true,'c2160000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select v.tid, v.uid, v.bid, v.did, true
   from (values ('c2160000-0000-0000-0000-000000000001'::uuid,'c2160000-0000-0000-0000-000000000011'::uuid,'c2160000-0000-0000-0000-00000000000a'::uuid,'c2160000-0000-0000-0000-0000000000c1'::uuid),
                ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000012','c2160000-0000-0000-0000-00000000000a','c2160000-0000-0000-0000-0000000000c1'),
                ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000013','c2160000-0000-0000-0000-00000000000a','c2160000-0000-0000-0000-0000000000c1'),
                ('c2160000-0000-0000-0000-000000000002','c2160000-0000-0000-0000-000000000021','c2160000-0000-0000-0000-00000000000c','c2160000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2160000-0000-0000-0000-000000000001'::uuid,'c2160000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000012','employee'),
                ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-000000000013','finance_manager'),
                ('c2160000-0000-0000-0000-000000000002','c2160000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-000000000001','person','Statement Customer'),
     ('c2160000-0000-0000-0000-0000000000d2','c2160000-0000-0000-0000-000000000002','person','Rival Customer');
   insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
     ('c2160000-0000-0000-0000-0000000000e1','c2160000-0000-0000-0000-000000000001','airline','Statement Air'),
     ('c2160000-0000-0000-0000-0000000000e2','c2160000-0000-0000-0000-000000000002','airline','Rival Air');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2160000-0000-0000-0000-0000000000f1','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-00000000000a',
      'c2160000-0000-0000-0000-0000000000c1','c2160000-0000-0000-0000-0000000000d1','confirmed','Statement Booking','S216-REF-1',
      'c2160000-0000-0000-0000-000000000012');

   -- Customer, EGP. Before the window (40 days ago): invoice 100, payment 30, so the opening is 70.
   -- In the window: invoice 200 (5 days ago), payment 50 (3), completed refund 10 (2); closing 230.
   -- Left out: a voided invoice, a draft invoice, a requested refund; a USD invoice of 500 is another currency.
   insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, currency_code, total_amount, status_code) values
     ('c2160000-0000-0000-0000-000000000301','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-1',pg_temp.d(40),'EGP',100,'issued'),
     ('c2160000-0000-0000-0000-000000000302','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-2',pg_temp.d(5),'EGP',200,'partially_paid'),
     ('c2160000-0000-0000-0000-000000000303','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-3',pg_temp.d(4),'EGP',999,'issued'),
     ('c2160000-0000-0000-0000-000000000304','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-4',pg_temp.d(4),'EGP',888,'draft'),
     ('c2160000-0000-0000-0000-000000000305','c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','S216-INV-5',pg_temp.d(4),'USD',500,'issued');
   update public.invoices set voided_at = now() where id = 'c2160000-0000-0000-0000-000000000303';
   insert into public.payments (tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
     ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',30,pg_temp.cairo_noon(40)),
     ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',50,pg_temp.cairo_noon(3));
   insert into public.refunds (tenant_id, customer_id, booking_id, payment_direction_code, currency_code, amount, refund_status_code, requested_at, completed_at) values
     ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_refund','EGP',10,'completed',pg_temp.cairo_noon(3),pg_temp.cairo_noon(2)),
     ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000d1','c2160000-0000-0000-0000-0000000000f1','customer_refund','EGP',77,'requested',pg_temp.cairo_noon(2),null);

   -- Supplier, EGP. Before the window (30 days ago): locked cost 400, payment 100, so the opening is 300.
   -- In the window: locked cost 250 (6 days ago), payment 200 (1); closing 350.
   -- Left out: a cancelled item, an archived item, an unlocked cost; a USD cost of 123 is another currency.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
       supplier_id, cost_amount, cost_locked_at, owner_user_id, owner_branch_id, owner_department_id)
   select v.id, 'c2160000-0000-0000-0000-000000000001', 'c2160000-0000-0000-0000-0000000000f1', 'flight_ticket', v.st, v.cur,
          'c2160000-0000-0000-0000-0000000000e1', v.cost, v.locked,
          'c2160000-0000-0000-0000-000000000012', 'c2160000-0000-0000-0000-00000000000a', 'c2160000-0000-0000-0000-0000000000c1'
   from (values
     ('c2160000-0000-0000-0000-000000000401'::uuid,'confirmed','EGP',400::numeric,pg_temp.cairo_noon(30)),
     ('c2160000-0000-0000-0000-000000000402','confirmed','EGP',250,pg_temp.cairo_noon(6)),
     ('c2160000-0000-0000-0000-000000000403','cancelled','EGP',999,pg_temp.cairo_noon(6)),
     ('c2160000-0000-0000-0000-000000000404','confirmed','EGP',888,pg_temp.cairo_noon(6)),
     ('c2160000-0000-0000-0000-000000000405','confirmed','EGP',777,null),
     ('c2160000-0000-0000-0000-000000000406','confirmed','USD',123,pg_temp.cairo_noon(6))
   ) as v(id, st, cur, cost, locked);
   update public.booking_items set is_archived = true where id = 'c2160000-0000-0000-0000-000000000404';
   insert into public.payments (tenant_id, supplier_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
     ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000e1','supplier_payment','bank_transfer','EGP',100,pg_temp.cairo_noon(30)),
     ('c2160000-0000-0000-0000-000000000001','c2160000-0000-0000-0000-0000000000e1','supplier_payment','bank_transfer','EGP',200,pg_temp.cairo_noon(1));

   -- The surface.
   select ok((select p.prosecdef from pg_proc p where p.oid = 'app.account_statement(text,uuid,text,date,date)'::regprocedure),
             'the app function is SECURITY DEFINER: a statement reads costs the caller''s grants do not');
   select ok(not (select p.prosecdef from pg_proc p where p.oid = 'public.account_statement(text,uuid,text,date,date)'::regprocedure),
             'the public wrapper is SECURITY INVOKER');
   select ok(has_function_privilege('authenticated', 'public.account_statement(text,uuid,text,date,date)', 'execute')
             and not has_function_privilege('anon', 'public.account_statement(text,uuid,text,date,date)', 'execute')
             and not has_function_privilege('anon', 'app.account_statement(text,uuid,text,date,date)', 'execute'),
             'authenticated may call it and anon may not');

   -- An employee without VIEW_FINANCIAL_DOCUMENTS.
   select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') $$,
                    '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'an employee reads no statement');

   -- The owner without the second factor.
   reset role;
   select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') $$,
                    '42501', 'multi-factor authentication required for this role', 'the owner at aal1 is refused: the key asks MFA');

   -- No session.
   reset role;
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') $$,
                    'P0001', 'no active tenant for caller', 'a call with no session is refused');

   -- The owner with MFA.
   reset role;
   select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select throws_ok($$ select * from public.account_statement('employee', 'c2160000-0000-0000-0000-0000000000d1') $$,
                    '22023', 'party must be customer or supplier', 'a party other than customer or supplier is refused');
   select throws_ok($$ select * from public.account_statement(null, 'c2160000-0000-0000-0000-0000000000d1') $$,
                    '22023', 'party must be customer or supplier', 'a missing party is refused');
   select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d2') $$,
                    'P0001', 'customer is not in your tenant', 'another tenant''s customer is refused');
   select throws_ok($$ select * from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e2') $$,
                    'P0001', 'supplier is not in your tenant', 'another tenant''s supplier is refused');
   select throws_ok($$ select * from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000d1') $$,
                    'P0001', 'supplier is not in your tenant', 'a customer id asked as a supplier is refused');
   select throws_ok(format($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', %L, %L) $$,
                           pg_temp.d(1), pg_temp.d(2)),
                    '22023', 'statement start is after its end', 'a window that starts after it ends is refused');

   -- The customer statement, ten days to today.
   select is((select string_agg(entry_type || ':' || coalesce(reference, '-') || ':' || trim_scale(coalesce(debit, 0)) || ':' || trim_scale(coalesce(credit, 0)) || ':' || trim_scale(balance), ' | ' order by line_no)
              from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(0))),
             'opening:-:0:0:70 | invoice:S216-INV-2:200:0:270 | payment:-:0:50:220 | refund:-:10:0:230 | closing:-:0:0:230',
             'customer: opening 70, each entry with its running balance, closing 230; voided, draft, requested and USD rows left out');
   select is((select array_agg(entry_date order by line_no) from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(0))),
             array[pg_temp.d(10), pg_temp.d(5), pg_temp.d(3), pg_temp.d(2), pg_temp.d(0)],
             'the lines carry the window start, the entry dates in Cairo and the window end');
   select is((select balance from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(0)) where entry_type = 'closing'),
             (select b.outstanding_balance from app.customer_balance('c2160000-0000-0000-0000-0000000000d1') b where b.currency_code = 'EGP'),
             'the customer closing balance today equals the customer balance');
   select is((select string_agg(entry_type || ':' || trim_scale(balance), ' | ' order by line_no)
              from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', pg_temp.d(10), pg_temp.d(4))),
             'opening:70 | invoice:270 | closing:270',
             'entries after the window end are left out of the period and of the closing balance');
   select is((select string_agg(entry_type || ':' || trim_scale(balance), ' | ' order by line_no)
              from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'USD', pg_temp.d(10), pg_temp.d(0))),
             'opening:0 | invoice:500 | closing:500',
             'one currency per statement: USD shows only the USD invoice');
   select is((select string_agg(entry_type || ':' || entry_date || ':' || trim_scale(balance), ' | ' order by line_no)
              from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1') where entry_type in ('opening', 'closing')),
             'opening:' || date_trunc('month', pg_temp.d(0))::date || ':' ||
               (select trim_scale(s.balance) from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP', date_trunc('month', pg_temp.d(0))::date, pg_temp.d(0)) s where s.entry_type = 'opening')
               || ' | closing:' || pg_temp.d(0) || ':230',
             'with no window and no currency: this month to today in the tenant''s default currency');

   -- The supplier statement, ten days to today.
   select is((select string_agg(entry_type || ':' || coalesce(reference, '-') || ':' || trim_scale(coalesce(debit, 0)) || ':' || trim_scale(coalesce(credit, 0)) || ':' || trim_scale(balance), ' | ' order by line_no)
              from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e1', 'EGP', pg_temp.d(10), pg_temp.d(0))),
             'opening:-:0:0:300 | cost:S216-REF-1:250:0:550 | supplier_payment:-:0:200:350 | closing:-:0:0:350',
             'supplier: opening 300, the locked cost and the payment, closing 350; cancelled, archived, unlocked and USD costs left out');
   select is((select balance from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e1', 'EGP', pg_temp.d(10), pg_temp.d(0)) where entry_type = 'closing'),
             (select b.outstanding_payable from app.supplier_balance('c2160000-0000-0000-0000-0000000000e1') b where b.currency_code = 'EGP'),
             'the supplier closing balance today equals the supplier balance');

   -- A finance manager holds the key too.
   reset role;
   select pg_temp.as_user('c2160000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select is((select balance from public.account_statement('supplier', 'c2160000-0000-0000-0000-0000000000e1', 'EGP', pg_temp.d(10), pg_temp.d(0)) where entry_type = 'closing'),
             350::numeric, 'a finance manager reads the supplier statement');

   -- The rival owner: own customer, no default currency.
   reset role;
   select pg_temp.as_user('c2160000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d2') $$,
                    '22023', 'a statement needs a currency', 'a tenant without a default currency must name one');
   select is((select count(*)::int from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d2', 'EGP')),
             2, 'a customer with no entries gets an opening and a closing line');
   select throws_ok($$ select * from public.account_statement('customer', 'c2160000-0000-0000-0000-0000000000d1', 'EGP') $$,
                    'P0001', 'customer is not in your tenant', 'the rival owner cannot read the first tenant''s customer');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 4770db768d42b96f45100ba43ca55e84596784f2.

11. Check whether `supabase/tests/217_daily_cash_summary_test.sql` contains `-- F1 item 5, trimmed to a read-only summary (2026-12-19): the money that moved on one Cairo day, per branch and`; if so record Already Applied when its Git blob is feac68d7d7914e8323d3d1cecbc38057a2de6f3c, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 217: the daily cash summary), and change nothing else:

   ```text
   -- F1 item 5, trimmed to a read-only summary (2026-12-19): the money that moved on one Cairo day, per branch and
   -- currency: customer payments in, supplier payments out, completed customer refunds out, completed supplier refunds in.
   -- FOUND (local stack at 4a90ff0): no per-branch daily view of payments and refunds existed.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(13);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.cairo_noon(n int) returns timestamptz language sql as $$
     select (((now() at time zone 'Africa/Cairo')::date - n)::timestamp + interval '12 hours') at time zone 'Africa/Cairo';
   $$;
   create function pg_temp.d(n int) returns date language sql as $$
     select (now() at time zone 'Africa/Cairo')::date - n;
   $$;
   -- One line per row: branch:currency:in:supplier_out:refund_out:refund_in:net:count.
   create function pg_temp.summary(p date) returns text language sql as $$
     select string_agg(coalesce(s.branch_name, '-') || ':' || s.currency_code || ':' || trim_scale(s.customer_received) || ':'
                       || trim_scale(s.supplier_paid) || ':' || trim_scale(s.customer_refunded) || ':'
                       || trim_scale(s.supplier_refunded) || ':' || trim_scale(s.net) || ':' || s.entry_count,
                       ' | ' order by s.branch_name nulls last, s.currency_code)
     from public.daily_cash_summary(p) s;
   $$;
   grant execute on function pg_temp.summary(date) to authenticated;

   insert into auth.users (id, email) values
     ('c2170000-0000-0000-0000-0000000000a1','owner217@example.com'),
     ('c2170000-0000-0000-0000-0000000000a2','emp217@example.com'),
     ('c2170000-0000-0000-0000-0000000000a3','fin217@example.com'),
     ('c2170000-0000-0000-0000-0000000000a4','clerk217@example.com'),
     ('c2170000-0000-0000-0000-0000000000b1','rival217@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2170000-0000-0000-0000-000000000001','Cash Travel','cash-travel-217','active','EGP'),
     ('c2170000-0000-0000-0000-000000000002','Rival Travel','rival-travel-217','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-000000000001','Cairo','cairo'),
     ('c2170000-0000-0000-0000-00000000000b','c2170000-0000-0000-0000-000000000001','Alex','alex'),
     ('c2170000-0000-0000-0000-00000000000c','c2170000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2170000-0000-0000-0000-0000000000c1','c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
     ('c2170000-0000-0000-0000-0000000000c2','c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-00000000000b','sales','Alex Sales'),
     ('c2170000-0000-0000-0000-0000000000c3','c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2170000-0000-0000-0000-000000000011','c2170000-0000-0000-0000-000000000001','Owner','owner217@example.com',true,'c2170000-0000-0000-0000-0000000000a1'),
     ('c2170000-0000-0000-0000-000000000012','c2170000-0000-0000-0000-000000000001','Emp','emp217@example.com',true,'c2170000-0000-0000-0000-0000000000a2'),
     ('c2170000-0000-0000-0000-000000000013','c2170000-0000-0000-0000-000000000001','Fin','fin217@example.com',true,'c2170000-0000-0000-0000-0000000000a3'),
     ('c2170000-0000-0000-0000-000000000014','c2170000-0000-0000-0000-000000000001','Clerk','clerk217@example.com',true,'c2170000-0000-0000-0000-0000000000a4'),
     ('c2170000-0000-0000-0000-000000000021','c2170000-0000-0000-0000-000000000002','Rival','rival217@example.com',true,'c2170000-0000-0000-0000-0000000000b1');
   -- The clerk worked in Cairo until ten days ago and in Alex since.
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
   select v.tid, v.uid, v.bid, v.did, true, v.st, v.en
   from (values ('c2170000-0000-0000-0000-000000000001'::uuid,'c2170000-0000-0000-0000-000000000011'::uuid,'c2170000-0000-0000-0000-00000000000a'::uuid,'c2170000-0000-0000-0000-0000000000c1'::uuid,now() - interval '90 days',null::timestamptz),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000012','c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-0000000000c1',now() - interval '90 days',null),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000013','c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-0000000000c1',now() - interval '90 days',null),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000014','c2170000-0000-0000-0000-00000000000a','c2170000-0000-0000-0000-0000000000c1',now() - interval '90 days',now() - interval '10 days'),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000014','c2170000-0000-0000-0000-00000000000b','c2170000-0000-0000-0000-0000000000c2',now() - interval '10 days',null),
                ('c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-000000000021','c2170000-0000-0000-0000-00000000000c','c2170000-0000-0000-0000-0000000000c3',now() - interval '90 days',null)) as v(tid, uid, bid, did, st, en);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2170000-0000-0000-0000-000000000001'::uuid,'c2170000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000012','employee'),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000013','finance_manager'),
                ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-000000000014','employee'),
                ('c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2170000-0000-0000-0000-0000000000d1','c2170000-0000-0000-0000-000000000001','person','Cash Customer'),
     ('c2170000-0000-0000-0000-0000000000d2','c2170000-0000-0000-0000-000000000002','person','Rival Customer');
   insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
     ('c2170000-0000-0000-0000-0000000000e1','c2170000-0000-0000-0000-000000000001','airline','Cash Air');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2170000-0000-0000-0000-0000000000f1','c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-00000000000a',
      'c2170000-0000-0000-0000-0000000000c1','c2170000-0000-0000-0000-0000000000d1','confirmed','Cash Booking','S217-REF-1',
      'c2170000-0000-0000-0000-000000000012');

   -- Yesterday. Cairo by the booking: customer 1000 in, supplier 300 out, a refund of 100 completed yesterday (asked
   -- three days ago), USD 70 in. Alex by the clerk's branch now: customer 200 in, supplier refund 50 in. No booking
   -- and no user: 40 in, branch unknown. Left out: a requested refund of 999, 5000 two days ago, the rival tenant's 777.
   insert into public.payments (tenant_id, customer_id, supplier_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at, received_by) values
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',1000,pg_temp.cairo_noon(1),null),
     ('c2170000-0000-0000-0000-000000000001',null,'c2170000-0000-0000-0000-0000000000e1','c2170000-0000-0000-0000-0000000000f1','supplier_payment','bank_transfer','EGP',300,pg_temp.cairo_noon(1),null),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','USD',70,pg_temp.cairo_noon(1),null),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,null,'customer_payment','cash','EGP',200,pg_temp.cairo_noon(1),'c2170000-0000-0000-0000-000000000014'),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,null,'customer_payment','cash','EGP',40,pg_temp.cairo_noon(1),null),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',5000,pg_temp.cairo_noon(2),null),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,null,'customer_payment','cash','EGP',15,pg_temp.cairo_noon(20),'c2170000-0000-0000-0000-000000000014'),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_payment','cash','EGP',11,now(),null),
     ('c2170000-0000-0000-0000-000000000002','c2170000-0000-0000-0000-0000000000d2',null,null,'customer_payment','cash','EGP',777,pg_temp.cairo_noon(1),'c2170000-0000-0000-0000-000000000021');
   insert into public.refunds (tenant_id, customer_id, supplier_id, booking_id, payment_direction_code, currency_code, amount, refund_status_code, requested_at, completed_at, created_by) values
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_refund','EGP',100,'completed',pg_temp.cairo_noon(3),pg_temp.cairo_noon(1),null),
     ('c2170000-0000-0000-0000-000000000001',null,'c2170000-0000-0000-0000-0000000000e1',null,'supplier_refund','EGP',50,'completed',pg_temp.cairo_noon(1),pg_temp.cairo_noon(1),'c2170000-0000-0000-0000-000000000014'),
     ('c2170000-0000-0000-0000-000000000001','c2170000-0000-0000-0000-0000000000d1',null,'c2170000-0000-0000-0000-0000000000f1','customer_refund','EGP',999,'requested',pg_temp.cairo_noon(1),null,null);

   -- The surface.
   select ok((select p.prosecdef from pg_proc p where p.oid = 'app.daily_cash_summary(date)'::regprocedure),
             'the app function is SECURITY DEFINER: the summary reads payments across the caller''s scope');
   select ok(not (select p.prosecdef from pg_proc p where p.oid = 'public.daily_cash_summary(date)'::regprocedure),
             'the public wrapper is SECURITY INVOKER');
   select ok(has_function_privilege('authenticated', 'public.daily_cash_summary(date)', 'execute')
             and not has_function_privilege('anon', 'public.daily_cash_summary(date)', 'execute')
             and not has_function_privilege('anon', 'app.daily_cash_summary(date)', 'execute'),
             'authenticated may call it and anon may not');

   -- An employee without VIEW_FINANCIAL_DOCUMENTS.
   select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select * from public.daily_cash_summary() $$,
                    '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'an employee reads no cash summary');

   -- The owner without the second factor.
   reset role;
   select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select * from public.daily_cash_summary() $$,
                    '42501', 'multi-factor authentication required for this role', 'the owner at aal1 is refused: the key asks MFA');

   -- No session.
   reset role;
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select * from public.daily_cash_summary() $$,
                    'P0001', 'no active tenant for caller', 'a call with no session is refused');

   -- The owner with MFA.
   reset role;
   select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select is(pg_temp.summary(pg_temp.d(1)),
             'Alex:EGP:200:0:0:50:250:2 | Cairo:EGP:1000:300:100:0:600:3 | Cairo:USD:70:0:0:0:70:1 | -:EGP:40:0:0:0:40:1',
             'yesterday per branch and currency; a requested refund, another day and another tenant are left out');
   select is(pg_temp.summary(pg_temp.d(2)), 'Cairo:EGP:5000:0:0:0:5000:1', 'another day shows only its own money');
   select is(pg_temp.summary(pg_temp.d(3)), null, 'a refund counts on the day it completed, not the day it was asked');
   select is(pg_temp.summary(pg_temp.d(20)), 'Cairo:EGP:15:0:0:0:15:1',
             'without a booking the branch is the recorder''s primary branch at that moment, not today''s');
   select is((select string_agg(coalesce(s.branch_name, '-') || ':' || s.currency_code || ':' || trim_scale(s.net), ' | ')
              from public.daily_cash_summary() s),
             'Cairo:EGP:11', 'with no date: today in Cairo');

   -- A finance manager holds the key too.
   reset role;
   select pg_temp.as_user('c2170000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select is((select count(*)::int from public.daily_cash_summary(pg_temp.d(1))), 4, 'a finance manager reads the summary');

   -- The rival owner sees only the rival tenant.
   reset role;
   select pg_temp.as_user('c2170000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is(pg_temp.summary(pg_temp.d(1)), 'Siwa:EGP:777:0:0:0:777:1', 'the rival owner sees only the rival tenant''s money');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is feac68d7d7914e8323d3d1cecbc38057a2de6f3c.

12. Check whether `supabase/tests/218_sales_targets_and_margin_report_test.sql` contains `-- F1 items 11 and 16 (2026-12-20): monthly sales targets per employee with actual against target, and one`; if so record Already Applied when its Git blob is 6c00e25e1bcfd931f7e1bb103846af8c932fb375, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 218: sales targets and the margin report), and change nothing else:

   ```text
   -- F1 items 11 and 16 (2026-12-20): monthly sales targets per employee with actual against target, and one
   -- margin and commission report by booking, supplier, seller or month (finance key only).
   -- FOUND (local stack at 5a3f551): no target table existed; team_sales_performance gave totals per seller only.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(32);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.month0() returns date language sql as $$
     select date_trunc('month', (now() at time zone 'Africa/Cairo')::date)::date;
   $$;
   create function pg_temp.month1() returns date language sql as $$
     select (pg_temp.month0() - interval '1 month')::date;
   $$;
   -- One line per row: employee:currency:target:actual:count.
   create function pg_temp.progress(p date default null) returns text language sql as $$
     select string_agg(s.employee_name || ':' || s.currency_code || ':' || trim_scale(s.target_amount) || ':'
                       || trim_scale(s.actual_amount) || ':' || s.item_count, ' | ')
     from public.sales_target_progress(p) s;
   $$;
   -- One line per row: label:currency:count:selling:cost:gross:commission:company.
   create function pg_temp.margin(p_by text, p_from timestamptz default null, p_branch uuid default null) returns text language sql as $$
     select string_agg(coalesce(m.group_label, '-') || ':' || m.currency_code || ':' || m.item_count || ':'
                       || trim_scale(m.selling_total) || ':' || trim_scale(m.cost_total) || ':' || trim_scale(m.gross_profit) || ':'
                       || trim_scale(m.commission_total) || ':' || trim_scale(m.company_profit), ' | ' order by m.group_key, m.currency_code)
     from public.margin_report(p_by, p_from, null, p_branch) m;
   $$;
   grant execute on function pg_temp.month0() to authenticated;
   grant execute on function pg_temp.month1() to authenticated;
   grant execute on function pg_temp.progress(date) to authenticated;
   grant execute on function pg_temp.margin(text, timestamptz, uuid) to authenticated;

   insert into auth.users (id, email) values
     ('c2180000-0000-0000-0000-0000000000a1','owner218@example.com'),
     ('c2180000-0000-0000-0000-0000000000a2','empa218@example.com'),
     ('c2180000-0000-0000-0000-0000000000a3','empb218@example.com'),
     ('c2180000-0000-0000-0000-0000000000a4','fin218@example.com'),
     ('c2180000-0000-0000-0000-0000000000b1','rival218@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2180000-0000-0000-0000-000000000001','Target Travel','target-travel-218','active','EGP'),
     ('c2180000-0000-0000-0000-000000000002','Rival Travel','rival-travel-218','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-000000000001','Cairo','cairo'),
     ('c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-000000000001','Alex','alex'),
     ('c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2180000-0000-0000-0000-0000000000c1','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
     ('c2180000-0000-0000-0000-0000000000c2','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000b','sales','Alex Sales'),
     ('c2180000-0000-0000-0000-0000000000c3','c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2180000-0000-0000-0000-000000000011','c2180000-0000-0000-0000-000000000001','Owner','owner218@example.com',true,'c2180000-0000-0000-0000-0000000000a1'),
     ('c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-000000000001','Emp A','empa218@example.com',true,'c2180000-0000-0000-0000-0000000000a2'),
     ('c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-000000000001','Emp B','empb218@example.com',true,'c2180000-0000-0000-0000-0000000000a3'),
     ('c2180000-0000-0000-0000-000000000014','c2180000-0000-0000-0000-000000000001','Fin','fin218@example.com',true,'c2180000-0000-0000-0000-0000000000a4'),
     ('c2180000-0000-0000-0000-000000000021','c2180000-0000-0000-0000-000000000002','Rival','rival218@example.com',true,'c2180000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
   select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
   from (values ('c2180000-0000-0000-0000-000000000001'::uuid,'c2180000-0000-0000-0000-000000000011'::uuid,'c2180000-0000-0000-0000-00000000000a'::uuid,'c2180000-0000-0000-0000-0000000000c1'::uuid),
                ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
                ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
                ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000014','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
                ('c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-000000000021','c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2180000-0000-0000-0000-000000000001'::uuid,'c2180000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000012','employee'),
                ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000013','employee'),
                ('c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-000000000014','finance_manager'),
                ('c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2180000-0000-0000-0000-0000000000d1','c2180000-0000-0000-0000-000000000001','person','Target Customer'),
     ('c2180000-0000-0000-0000-0000000000d2','c2180000-0000-0000-0000-000000000002','person','Rival Customer');
   insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
     ('c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000001','airline','Air One'),
     ('c2180000-0000-0000-0000-0000000000e2','c2180000-0000-0000-0000-000000000001','airline','Hotel Two');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2180000-0000-0000-0000-0000000000f1','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1','c2180000-0000-0000-0000-0000000000d1','confirmed','Booking One','F218-1','c2180000-0000-0000-0000-000000000012'),
     ('c2180000-0000-0000-0000-0000000000f2','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2','c2180000-0000-0000-0000-0000000000d1','confirmed','Booking Two','F218-2','c2180000-0000-0000-0000-000000000013'),
     ('c2180000-0000-0000-0000-0000000000f3','c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-0000000000c3','c2180000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F218-3','c2180000-0000-0000-0000-000000000021');

   -- The commission rate is the tenant default (a trigger, 10 percent).
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
       selling_amount, cost_amount, supplier_id, owner_user_id, owner_branch_id, owner_department_id,
       sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
   select v.id, v.tid, v.bid, 'hotel', v.st, v.cur, v.sell, v.cost, v.sup, v.uid, v.br, v.dep, v.uid, v.br, v.dep
   from (values
     ('c2180000-0000-0000-0000-000000000101'::uuid,'c2180000-0000-0000-0000-000000000001'::uuid,'c2180000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',2000::numeric,1000::numeric,'c2180000-0000-0000-0000-0000000000e1'::uuid,'c2180000-0000-0000-0000-000000000012'::uuid,'c2180000-0000-0000-0000-00000000000a'::uuid,'c2180000-0000-0000-0000-0000000000c1'::uuid),
     ('c2180000-0000-0000-0000-000000000102','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f1','confirmed','EGP',500,200,'c2180000-0000-0000-0000-0000000000e2','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
     ('c2180000-0000-0000-0000-000000000103','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f2','confirmed','EGP',1000,1200,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
     ('c2180000-0000-0000-0000-000000000104','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f1','cancelled','EGP',9000,1000,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
     ('c2180000-0000-0000-0000-000000000105','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f1','confirmed','EGP',8000,1000,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000012','c2180000-0000-0000-0000-00000000000a','c2180000-0000-0000-0000-0000000000c1'),
     ('c2180000-0000-0000-0000-000000000106','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f2','confirmed','USD',400,100,'c2180000-0000-0000-0000-0000000000e2','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
     ('c2180000-0000-0000-0000-000000000108','c2180000-0000-0000-0000-000000000001','c2180000-0000-0000-0000-0000000000f2','confirmed','EGP',700,500,'c2180000-0000-0000-0000-0000000000e1','c2180000-0000-0000-0000-000000000013','c2180000-0000-0000-0000-00000000000b','c2180000-0000-0000-0000-0000000000c2'),
     ('c2180000-0000-0000-0000-000000000201','c2180000-0000-0000-0000-000000000002','c2180000-0000-0000-0000-0000000000f3','confirmed','EGP',600,100,null,'c2180000-0000-0000-0000-000000000021','c2180000-0000-0000-0000-00000000000c','c2180000-0000-0000-0000-0000000000c3')
   ) as v(id, tid, bid, st, cur, sell, cost, sup, uid, br, dep);
   update public.booking_items set is_archived = true where id = 'c2180000-0000-0000-0000-000000000105';
   -- I103 at the first second of this Cairo month (counts), I108 one second before it (last month), I106 mid last month.
   update public.booking_items set created_at = pg_temp.month0()::timestamp at time zone 'Africa/Cairo' where id = 'c2180000-0000-0000-0000-000000000103';
   update public.booking_items set created_at = (pg_temp.month0()::timestamp at time zone 'Africa/Cairo') - interval '1 second' where id = 'c2180000-0000-0000-0000-000000000108';
   update public.booking_items set created_at = (pg_temp.month1() + 14)::timestamp at time zone 'Africa/Cairo' where id = 'c2180000-0000-0000-0000-000000000106';

   -- The surface.
   select ok((select bool_and(p.prosecdef) from pg_proc p
              where p.oid in ('app.set_sales_target(uuid,date,text,numeric)'::regprocedure,
                              'app.sales_target_progress(date)'::regprocedure,
                              'app.margin_report(text,timestamptz,timestamptz,uuid)'::regprocedure))
             and not (select bool_or(p.prosecdef) from pg_proc p
              where p.oid in ('public.set_sales_target(uuid,date,text,numeric)'::regprocedure,
                              'public.sales_target_progress(date)'::regprocedure,
                              'public.margin_report(text,timestamptz,timestamptz,uuid)'::regprocedure)),
             'the three app functions are SECURITY DEFINER and their public wrappers SECURITY INVOKER');
   select ok(has_function_privilege('authenticated', 'public.set_sales_target(uuid,date,text,numeric)', 'execute')
             and has_function_privilege('authenticated', 'public.sales_target_progress(date)', 'execute')
             and has_function_privilege('authenticated', 'public.margin_report(text,timestamptz,timestamptz,uuid)', 'execute')
             and not has_function_privilege('anon', 'public.set_sales_target(uuid,date,text,numeric)', 'execute')
             and not has_function_privilege('anon', 'public.sales_target_progress(date)', 'execute')
             and not has_function_privilege('anon', 'public.margin_report(text,timestamptz,timestamptz,uuid)', 'execute')
             and not has_function_privilege('anon', 'app.set_sales_target(uuid,date,text,numeric)', 'execute')
             and not has_function_privilege('anon', 'app.sales_target_progress(date)', 'execute')
             and not has_function_privilege('anon', 'app.margin_report(text,timestamptz,timestamptz,uuid)', 'execute'),
             'authenticated may call all three and anon none');
   select ok((select c.relrowsecurity from pg_class c where c.oid = 'public.sales_targets'::regclass)
             and has_table_privilege('authenticated', 'public.sales_targets', 'select')
             and not has_table_privilege('authenticated', 'public.sales_targets', 'insert')
             and not has_table_privilege('authenticated', 'public.sales_targets', 'update')
             and not has_table_privilege('authenticated', 'public.sales_targets', 'delete')
             and not has_table_privilege('anon', 'public.sales_targets', 'select'),
             'sales_targets has RLS, authenticated reads only, anon nothing: every write goes through the RPC');

   -- No session.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, 'EGP', 100) $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody sets a target');
   reset role;

   -- An employee holds neither key.
   select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, 'EGP', 100) $$,
                    '42501', 'permission denied: MANAGE_USERS', 'an employee cannot set a target, not even their own');
   select throws_ok($$ select * from public.margin_report('seller') $$,
                    '42501', 'permission denied: VIEW_FINANCIAL_DOCUMENTS', 'an employee reads no margin');
   select throws_ok($$ insert into public.sales_targets (tenant_id, user_id, target_month, currency_code, target_amount)
                       values ('c2180000-0000-0000-0000-000000000001', 'c2180000-0000-0000-0000-000000000012', date_trunc('month', current_date)::date, 'EGP', 1) $$,
                    '42501', 'permission denied for table sales_targets', 'no direct write to the table');
   reset role;

   -- The owner without the second factor.
   select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select * from public.margin_report('seller') $$,
                    '42501', 'multi-factor authentication required for this role', 'the margin needs the second factor');
   reset role;

   -- The owner with it.
   select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000011', current_date, 'EGP', 100) $$,
                    '42501', 'you cannot set a target for this employee', 'nobody sets their own target');
   select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000021', current_date, 'EGP', 100) $$,
                    '42501', 'you cannot set a target for this employee', 'nobody sets a target for another tenant''s employee');
   select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, null, 100) $$,
                    '22023', 'employee, month and currency are required', 'the currency is required');
   select throws_ok($$ select public.set_sales_target('c2180000-0000-0000-0000-000000000012', current_date, 'EGP', 0) $$,
                    '23514', null, 'a target is above zero');
   select throws_ok($$ select * from public.margin_report('branch') $$,
                    '22023', 'p_by must be booking, supplier, seller or month', 'an unknown grouping is refused');
   select public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0() + 9, 'EGP', 5000);
   select is((select t.target_month::text || ':' || trim_scale(t.target_amount) from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'EGP'),
             pg_temp.month0()::text || ':5000', 'a mid-month date is stored as its month');
   select is(public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0(), 'EGP', 6000),
             (select t.id from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'EGP'),
             'setting it again changes the same target');
   select public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0(), 'USD', 100);
   select public.set_sales_target('c2180000-0000-0000-0000-000000000013', pg_temp.month0(), 'EGP', 1000);
   select public.set_sales_target('c2180000-0000-0000-0000-000000000013', pg_temp.month1(), 'USD', 500);
   select is(pg_temp.progress(),
             'Emp A:EGP:6000:2500:2 | Emp A:USD:100:0:0 | Emp B:EGP:1000:1000:1',
             'this month: cancelled, archived and last month''s last second are left out; the first second counts');
   select is(pg_temp.progress(pg_temp.month1()), 'Emp B:USD:500:400:1', 'last month on its own');
   select is(pg_temp.margin('seller'),
             'Emp A:EGP:2:2500:1200:1300:130:1170 | Emp B:EGP:2:1700:1700:0:20:-20 | Emp B:USD:1:400:100:300:30:270',
             'by seller: a loss earns no commission and lowers the company share');
   select is(pg_temp.margin('supplier'),
             'Air One:EGP:3:3700:2700:1000:120:880 | Hotel Two:EGP:1:500:200:300:30:270 | Hotel Two:USD:1:400:100:300:30:270',
             'by supplier');
   select is(pg_temp.margin('booking'),
             'F218-1:EGP:2:2500:1200:1300:130:1170 | F218-2:EGP:2:1700:1700:0:20:-20 | F218-2:USD:1:400:100:300:30:270',
             'by booking');
   select is(pg_temp.margin('month'),
             to_char(pg_temp.month1(), 'YYYY-MM') || ':EGP:1:700:500:200:20:180 | ' || to_char(pg_temp.month1(), 'YYYY-MM') || ':USD:1:400:100:300:30:270 | '
             || to_char(pg_temp.month0(), 'YYYY-MM') || ':EGP:3:3500:2400:1100:130:970',
             'by Cairo month');
   select is(pg_temp.margin('seller', pg_temp.month0()::timestamp at time zone 'Africa/Cairo', 'c2180000-0000-0000-0000-00000000000b'),
             'Emp B:EGP:1:1000:1200:-200:0:-200', 'the period and branch filters');
   select is(public.set_sales_target('c2180000-0000-0000-0000-000000000012', pg_temp.month0(), 'USD', null),
             (select t.id from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'USD'),
             'an empty amount clears the target and names it');
   select is((select count(*) from public.sales_targets t where t.user_id = 'c2180000-0000-0000-0000-000000000012' and t.currency_code = 'USD'), 0::bigint,
             'the cleared target is gone');
   reset role;

   -- An employee sees their own target only.
   select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(pg_temp.progress(), 'Emp A:EGP:6000:2500:2', 'an employee sees their own progress only');
   select is((select string_agg(t.user_id::text, ',') from public.sales_targets t), 'c2180000-0000-0000-0000-000000000012', 'and reads only their own target row');
   reset role;

   -- The finance manager reads every target and the margin.
   select pg_temp.as_user('c2180000-0000-0000-0000-0000000000a4');
   set local role authenticated;
   select is(pg_temp.progress(), 'Emp A:EGP:6000:2500:2 | Emp B:EGP:1000:1000:1', 'the finance key sees every employee');
   reset role;

   -- The rival tenant.
   select pg_temp.as_user('c2180000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is(pg_temp.margin('seller'), 'Rival:EGP:1:600:100:500:50:450', 'another tenant sees only its own margin');
   select is((select count(*) from public.sales_targets), 0::bigint, 'and none of these targets');
   select is(pg_temp.progress(), null, 'and no progress rows');
   reset role;

   -- The table keeps its identity.
   select throws_ok($$ update public.sales_targets set user_id = 'c2180000-0000-0000-0000-000000000013' where user_id = 'c2180000-0000-0000-0000-000000000012' $$,
                    '23514', 'a sales target keeps its tenant, employee, month, currency and creation time', 'a target never moves to another employee');
   select throws_ok($$ insert into public.sales_targets (tenant_id, user_id, target_month, currency_code, target_amount)
                       values ('c2180000-0000-0000-0000-000000000001', 'c2180000-0000-0000-0000-000000000014', pg_temp.month0() + 1, 'EGP', 1) $$,
                    '23514', null, 'a target month is the first day of a month');

   reset role;
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 6c00e25e1bcfd931f7e1bb103846af8c932fb375.

13. Check whether `supabase/tests/219_booking_instalment_plans_test.sql` contains `-- F1 item 18 (2026-12-20): an instalment plan per booking (one issued invoice per due date, total equal to the`; if so record Already Applied when its Git blob is 90957393793d8e33407af7fd574c18d6ab500279, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 219: instalment plans), and change nothing else:

   ```text
   -- F1 item 18 (2026-12-20): an instalment plan per booking (one issued invoice per due date, total equal to the
   -- booking price) and the booking's payment schedule with paid, outstanding and overdue.
   -- FOUND (local stack at 353a850): invoices carried due_date and settled from allocations; no action wrote a
   -- dated schedule against the booking price and no read flagged an overdue instalment.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(31);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.today() returns date language sql as $$
     select (now() at time zone 'Africa/Cairo')::date;
   $$;
   create function pg_temp.plan3() returns jsonb language sql as $$
     -- Out of date order on purpose: the plan issues in due date order.
     select jsonb_build_array(
       jsonb_build_object('due_date', pg_temp.today() + 40, 'amount', 1000),
       jsonb_build_object('due_date', pg_temp.today() - 5, 'amount', 1500),
       jsonb_build_object('due_date', pg_temp.today(), 'amount', 500));
   $$;
   -- One line per row: currency:total:paid:outstanding:status:overdue, in schedule order.
   create function pg_temp.schedule(p uuid) returns text language sql as $$
     select string_agg(s.currency_code || ':' || trim_scale(s.total_amount) || ':' || trim_scale(s.paid_amount) || ':'
                       || trim_scale(s.outstanding_amount) || ':' || s.status_code || ':' || s.is_overdue, ' | ')
     from public.booking_payment_schedule(p) s;
   $$;
   create function pg_temp.nth(p uuid, n int) returns uuid language sql as $$
     select s.invoice_id from public.booking_payment_schedule(p) s offset n - 1 limit 1;
   $$;
   grant execute on function pg_temp.today() to authenticated;
   grant execute on function pg_temp.plan3() to authenticated;
   grant execute on function pg_temp.schedule(uuid) to authenticated;
   grant execute on function pg_temp.nth(uuid, int) to authenticated;

   insert into auth.users (id, email) values
     ('c2190000-0000-0000-0000-0000000000a1','owner219@example.com'),
     ('c2190000-0000-0000-0000-0000000000a2','emp219@example.com'),
     ('c2190000-0000-0000-0000-0000000000b1','rival219@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2190000-0000-0000-0000-000000000001','Plan Travel','plan-travel-219','active','EGP'),
     ('c2190000-0000-0000-0000-000000000002','Rival Travel','rival-travel-219','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-000000000001','Cairo','cairo'),
     ('c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2190000-0000-0000-0000-0000000000c1','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
     ('c2190000-0000-0000-0000-0000000000c3','c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2190000-0000-0000-0000-000000000011','c2190000-0000-0000-0000-000000000001','Owner','owner219@example.com',true,'c2190000-0000-0000-0000-0000000000a1'),
     ('c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-000000000001','Emp','emp219@example.com',true,'c2190000-0000-0000-0000-0000000000a2'),
     ('c2190000-0000-0000-0000-000000000021','c2190000-0000-0000-0000-000000000002','Rival','rival219@example.com',true,'c2190000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
   select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
   from (values ('c2190000-0000-0000-0000-000000000001'::uuid,'c2190000-0000-0000-0000-000000000011'::uuid,'c2190000-0000-0000-0000-00000000000a'::uuid,'c2190000-0000-0000-0000-0000000000c1'::uuid),
                ('c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
                ('c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-000000000021','c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2190000-0000-0000-0000-000000000001'::uuid,'c2190000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-000000000012','employee'),
                ('c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2190000-0000-0000-0000-0000000000d1','c2190000-0000-0000-0000-000000000001','person','Plan Customer'),
     ('c2190000-0000-0000-0000-0000000000d2','c2190000-0000-0000-0000-000000000002','person','Rival Customer');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2190000-0000-0000-0000-0000000000f1','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1','c2190000-0000-0000-0000-0000000000d1','confirmed','Umrah group','F219-1','c2190000-0000-0000-0000-000000000012'),
     ('c2190000-0000-0000-0000-0000000000f2','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1','c2190000-0000-0000-0000-0000000000d1','confirmed','Dropped trip','F219-2','c2190000-0000-0000-0000-000000000012'),
     ('c2190000-0000-0000-0000-0000000000f3','c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-0000000000c3','c2190000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F219-3','c2190000-0000-0000-0000-000000000021');

   -- Booking F1 is worth EGP 3000 (2000 + 1000; the cancelled 500 and the archived 700 do not count) and USD 400.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
       selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
       sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
   select v.id, v.tid, v.bid, 'umrah', v.st, v.cur, v.sell, 0, v.uid, v.br, v.dep, v.uid, v.br, v.dep
   from (values
     ('c2190000-0000-0000-0000-000000000101'::uuid,'c2190000-0000-0000-0000-000000000001'::uuid,'c2190000-0000-0000-0000-0000000000f1'::uuid,'confirmed','EGP',2000::numeric,'c2190000-0000-0000-0000-000000000012'::uuid,'c2190000-0000-0000-0000-00000000000a'::uuid,'c2190000-0000-0000-0000-0000000000c1'::uuid),
     ('c2190000-0000-0000-0000-000000000102','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','confirmed','EGP',1000,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
     ('c2190000-0000-0000-0000-000000000103','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','cancelled','EGP',500,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
     ('c2190000-0000-0000-0000-000000000104','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','confirmed','EGP',700,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
     ('c2190000-0000-0000-0000-000000000105','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f1','confirmed','USD',400,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
     ('c2190000-0000-0000-0000-000000000106','c2190000-0000-0000-0000-000000000001','c2190000-0000-0000-0000-0000000000f2','confirmed','EGP',100,'c2190000-0000-0000-0000-000000000012','c2190000-0000-0000-0000-00000000000a','c2190000-0000-0000-0000-0000000000c1'),
     ('c2190000-0000-0000-0000-000000000201','c2190000-0000-0000-0000-000000000002','c2190000-0000-0000-0000-0000000000f3','confirmed','EGP',600,'c2190000-0000-0000-0000-000000000021','c2190000-0000-0000-0000-00000000000c','c2190000-0000-0000-0000-0000000000c3')
   ) as v(id, tid, bid, st, cur, sell, uid, br, dep);
   update public.booking_items set is_archived = true where id = 'c2190000-0000-0000-0000-000000000104';
   update public.bookings set cancelled_at = now() where id = 'c2190000-0000-0000-0000-0000000000f2';

   -- The surface.
   select ok(not (select bool_or(p.prosecdef) from pg_proc p
              where p.oid in ('app.create_instalment_plan(uuid,text,jsonb)'::regprocedure,
                              'app.booking_payment_schedule(uuid)'::regprocedure,
                              'public.create_instalment_plan(uuid,text,jsonb)'::regprocedure,
                              'public.booking_payment_schedule(uuid)'::regprocedure)),
             'all four functions are SECURITY INVOKER: RLS and the invoice key decide as for one invoice');
   select ok(has_function_privilege('authenticated', 'public.create_instalment_plan(uuid,text,jsonb)', 'execute')
             and has_function_privilege('authenticated', 'public.booking_payment_schedule(uuid)', 'execute')
             and not has_function_privilege('anon', 'public.create_instalment_plan(uuid,text,jsonb)', 'execute')
             and not has_function_privilege('anon', 'public.booking_payment_schedule(uuid)', 'execute')
             and not has_function_privilege('anon', 'app.create_instalment_plan(uuid,text,jsonb)', 'execute')
             and not has_function_privilege('anon', 'app.booking_payment_schedule(uuid)', 'execute'),
             'authenticated may call both and anon neither');

   -- No session.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody writes a plan');
   select throws_ok($$ select * from public.booking_payment_schedule('c2190000-0000-0000-0000-0000000000f1') $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody reads a schedule');
   reset role;

   -- An employee does not hold the invoice key.
   select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                    '42501', 'permission denied: CREATE_INVOICE', 'an employee cannot write a plan, even on their own booking');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[]') $$,
                    '42501', 'permission denied: CREATE_INVOICE', 'the key is checked before the plan is read');
   reset role;

   -- The owner without the second factor.
   select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                    '42501', 'multi-factor authentication required for this role', 'a plan needs the second factor');
   reset role;

   -- The owner with it: every bad input is refused and writes nothing.
   select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '{"due_date":"2026-01-01"}') $$,
                    '22023', 'instalments must be a JSON array', 'an object is not a plan');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[]') $$,
                    '22023', 'an instalment plan has 1 to 60 instalments (got 0)', 'an empty plan is refused');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP',
                         (select jsonb_agg(jsonb_build_object('due_date', current_date + g, 'amount', 50)) from generate_series(1, 61) g)) $$,
                    '22023', 'an instalment plan has 1 to 60 instalments (got 61)', 'more than 60 instalments is refused');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":"3000"}]') $$,
                    '22023', 'each instalment needs a due_date string and an amount number', 'an amount must be a number');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":2999.995},{"due_date":"2026-02-01","amount":0.005}]') $$,
                    '22023', 'each instalment amount must be above zero with at most two decimals', 'three decimals are refused, not rounded');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":3100},{"due_date":"2026-02-01","amount":-100}]') $$,
                    '22023', 'each instalment amount must be above zero with at most two decimals', 'a negative instalment is refused');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":1500},{"due_date":"2026-01-01","amount":1500}]') $$,
                    '22023', 'instalment due dates must be distinct', 'two instalments on one date are refused');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', '[{"due_date":"2026-01-01","amount":1500},{"due_date":"2026-02-01","amount":1000}]') $$,
                    'P0001', 'instalments total 2500 but the booking price in EGP is 3000', 'the plan must equal the price, cancelled and archived items excluded');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'GBP', '[{"due_date":"2026-01-01","amount":100}]') $$,
                    'P0001', 'booking has no price in GBP', 'no plan in a currency the booking is not priced in');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f2', 'EGP', '[{"due_date":"2026-01-01","amount":100}]') $$,
                    'P0001', 'booking is not in your tenant or is cancelled', 'no plan on a cancelled booking');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f3', 'EGP', '[{"due_date":"2026-01-01","amount":600}]') $$,
                    'P0001', 'booking is not in your tenant or is cancelled', 'no plan on another tenant''s booking');
   select is((select count(*)::int from public.invoices where booking_id = 'c2190000-0000-0000-0000-0000000000f1'), 0,
             'the refusals wrote no invoice');

   -- The plan.
   select is(public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()), 3,
             'a three-instalment plan equal to the EGP price is written');
   select is((select string_agg(i.status_code || ':' || (i.due_date - pg_temp.today()) || ':' || trim_scale(i.total_amount), ' | ' order by i.invoice_number)
              from public.invoices i where i.booking_id = 'c2190000-0000-0000-0000-0000000000f1'),
             'issued:-5:1500 | issued:0:500 | issued:40:1000',
             'one issued invoice per instalment, numbered in due date order, each with its own due date');
   select is(pg_temp.schedule('c2190000-0000-0000-0000-0000000000f1'),
             'EGP:1500:0:1500:issued:true | EGP:500:0:500:issued:false | EGP:1000:0:1000:issued:false',
             'the schedule: only the instalment due before today is overdue; one due today is not');
   select throws_ok($$ select public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'EGP', pg_temp.plan3()) $$,
                    'P0001', 'booking already has an invoice in EGP; void it before writing a plan', 'a second plan never double-bills');
   select is(public.create_instalment_plan('c2190000-0000-0000-0000-0000000000f1', 'USD', jsonb_build_array(jsonb_build_object('due_date', pg_temp.today() + 60, 'amount', 400))), 1,
             'the USD price takes its own plan');

   -- Payments settle instalments through the existing path.
   select lives_ok($$ select app.record_payment(pg_temp.nth('c2190000-0000-0000-0000-0000000000f1', 1), 600, 'cash') $$,
                   'a part payment on the overdue instalment');
   select is(pg_temp.schedule('c2190000-0000-0000-0000-0000000000f1'),
             'EGP:1500:600:900:partially_paid:true | EGP:500:0:500:issued:false | EGP:1000:0:1000:issued:false | USD:400:0:400:issued:false',
             'a part-paid instalment past its date stays overdue with its outstanding amount');
   select lives_ok($$ select app.record_payment(pg_temp.nth('c2190000-0000-0000-0000-0000000000f1', 1), 900, 'cash') $$,
                   'the rest of it');
   select is(pg_temp.schedule('c2190000-0000-0000-0000-0000000000f1'),
             'EGP:1500:1500:0:paid:false | EGP:500:0:500:issued:false | EGP:1000:0:1000:issued:false | USD:400:0:400:issued:false',
             'a paid instalment is not overdue');
   select is((select string_agg(b.currency_code || ':' || trim_scale(b.outstanding_balance), ' | ')
              from app.customer_balance('c2190000-0000-0000-0000-0000000000d1', 'c2190000-0000-0000-0000-0000000000f1') b),
             'EGP:1500 | USD:400', 'the customer balance reads the plan with no second balance');
   reset role;

   -- The employee who owns the booking reads its schedule; the rival reads nothing of it.
   select pg_temp.as_user('c2190000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is((select count(*)::int from public.booking_payment_schedule('c2190000-0000-0000-0000-0000000000f1')), 4,
             'the booking owner reads the whole schedule');
   reset role;
   select pg_temp.as_user('c2190000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select throws_ok($$ select * from public.booking_payment_schedule('c2190000-0000-0000-0000-0000000000f1') $$,
                    'P0001', 'booking is not in your tenant', 'another tenant reads no schedule');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 90957393793d8e33407af7fd574c18d6ab500279.

14. Check whether `supabase/tests/220_cancellation_with_supplier_penalty_test.sql` contains `-- F1 item 19 (2026-12-20): one cancellation action that cancels a booking item and records the customer refund and`; if so record Already Applied when its Git blob is b8c5f73346d529cc0106c1a2173b4f04372881a6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 220: cancellation with a supplier penalty), and change nothing else:

   ```text
   -- F1 item 19 (2026-12-20): one cancellation action that cancels a booking item and records the customer refund and
   -- the supplier refund together, and a settlement read that shows the supplier penalty and the agency's result.
   -- FOUND (local stack at 58a54f4): a cancellation and its refunds were separate actions with no link between the
   -- supplier's refund and the item's cost, so the penalty and the agency's loss or fee were not visible anywhere.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(35);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- One line per refund of an item: direction:has customer:has supplier:booking linked:amount:status.
   create function pg_temp.refunds(p uuid) returns text language sql as $$
     select string_agg(r.payment_direction_code || ':' || (r.customer_id is not null) || ':' || (r.supplier_id is not null)
                       || ':' || (r.booking_id = 'c2200000-0000-0000-0000-0000000000f1') || ':' || trim_scale(r.amount)
                       || ':' || r.refund_status_code, ' | ' order by r.refund_status_code, r.payment_direction_code)
     from public.refunds r where r.booking_item_id = p;
   $$;
   -- One line per settlement row: item suffix:status:selling:cost:customer:supplier:penalty:result.
   create function pg_temp.settlement(p uuid) returns text language sql as $$
     select string_agg(right(s.booking_item_id::text, 3) || ':' || s.base_status_code || ':' || trim_scale(s.selling_amount)
                       || ':' || coalesce(trim_scale(s.cost_amount)::text, '-') || ':' || trim_scale(s.customer_refund)
                       || ':' || trim_scale(s.supplier_refund) || ':' || coalesce(trim_scale(s.supplier_penalty)::text, '-')
                       || ':' || coalesce(trim_scale(s.agency_result)::text, '-'), ' | ')
     from public.cancellation_settlement(p) s;
   $$;
   grant execute on function pg_temp.settlement(uuid) to authenticated;

   insert into auth.users (id, email) values
     ('c2200000-0000-0000-0000-0000000000a1','owner220@example.com'),
     ('c2200000-0000-0000-0000-0000000000a2','emp220@example.com'),
     ('c2200000-0000-0000-0000-0000000000a3','fin220@example.com'),
     ('c2200000-0000-0000-0000-0000000000b1','rival220@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2200000-0000-0000-0000-000000000001','Cancel Travel','cancel-travel-220','active','EGP'),
     ('c2200000-0000-0000-0000-000000000002','Rival Travel','rival-travel-220','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-000000000001','Cairo','cairo'),
     ('c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2200000-0000-0000-0000-0000000000c1','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
     ('c2200000-0000-0000-0000-0000000000c3','c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-000000000001','Owner','owner220@example.com',true,'c2200000-0000-0000-0000-0000000000a1'),
     ('c2200000-0000-0000-0000-000000000012','c2200000-0000-0000-0000-000000000001','Emp','emp220@example.com',true,'c2200000-0000-0000-0000-0000000000a2'),
     ('c2200000-0000-0000-0000-000000000013','c2200000-0000-0000-0000-000000000001','Fin','fin220@example.com',true,'c2200000-0000-0000-0000-0000000000a3'),
     ('c2200000-0000-0000-0000-000000000021','c2200000-0000-0000-0000-000000000002','Rival','rival220@example.com',true,'c2200000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
   select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
   from (values ('c2200000-0000-0000-0000-000000000001'::uuid,'c2200000-0000-0000-0000-000000000011'::uuid,'c2200000-0000-0000-0000-00000000000a'::uuid,'c2200000-0000-0000-0000-0000000000c1'::uuid),
                ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000012','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
                ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000013','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
                ('c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-000000000021','c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2200000-0000-0000-0000-000000000001'::uuid,'c2200000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000012','employee'),
                ('c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-000000000013','finance_manager'),
                ('c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, customer_type_code, full_name) values
     ('c2200000-0000-0000-0000-0000000000d1','c2200000-0000-0000-0000-000000000001','person','Cancel Customer'),
     ('c2200000-0000-0000-0000-0000000000d2','c2200000-0000-0000-0000-000000000002','person','Rival Customer');
   insert into public.suppliers (id, tenant_id, supplier_type_code, name) values
     ('c2200000-0000-0000-0000-0000000000e1','c2200000-0000-0000-0000-000000000001','airline','Cancel Air'),
     ('c2200000-0000-0000-0000-0000000000e2','c2200000-0000-0000-0000-000000000002','airline','Rival Air');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id) values
     ('c2200000-0000-0000-0000-0000000000f1','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1','c2200000-0000-0000-0000-0000000000d1','confirmed','Umrah group','F220-1','c2200000-0000-0000-0000-000000000012'),
     ('c2200000-0000-0000-0000-0000000000f2','c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-0000000000c3','c2200000-0000-0000-0000-0000000000d2','confirmed','Rival Booking','F220-2','c2200000-0000-0000-0000-000000000021');

   -- 101 the main case; 102 no supplier; 103 and 104 already cancelled; 105 completed; 106 archived; 107 no-show;
   -- 108 stays live; 201 the rival's.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code,
       supplier_id, selling_amount, cost_amount, owner_user_id, owner_branch_id, owner_department_id,
       sales_owner_user_id, sales_owner_branch_id, sales_owner_department_id)
   select v.id, v.tid, v.bid, 'umrah', v.st, 'EGP', v.sup, v.sell, v.cost, v.uid, v.br, v.dep, v.uid, v.br, v.dep
   from (values
     ('c2200000-0000-0000-0000-000000000101'::uuid,'c2200000-0000-0000-0000-000000000001'::uuid,'c2200000-0000-0000-0000-0000000000f1'::uuid,'confirmed','c2200000-0000-0000-0000-0000000000e1'::uuid,1000::numeric,800::numeric,'c2200000-0000-0000-0000-000000000011'::uuid,'c2200000-0000-0000-0000-00000000000a'::uuid,'c2200000-0000-0000-0000-0000000000c1'::uuid),
     ('c2200000-0000-0000-0000-000000000102','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','confirmed',null,500,400,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000103','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','cancelled','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000104','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','cancelled','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000105','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','completed','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000106','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','confirmed','c2200000-0000-0000-0000-0000000000e1',300,200,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000107','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','no_show','c2200000-0000-0000-0000-0000000000e1',200,150,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000108','c2200000-0000-0000-0000-000000000001','c2200000-0000-0000-0000-0000000000f1','confirmed','c2200000-0000-0000-0000-0000000000e1',400,300,'c2200000-0000-0000-0000-000000000011','c2200000-0000-0000-0000-00000000000a','c2200000-0000-0000-0000-0000000000c1'),
     ('c2200000-0000-0000-0000-000000000201','c2200000-0000-0000-0000-000000000002','c2200000-0000-0000-0000-0000000000f2','confirmed','c2200000-0000-0000-0000-0000000000e2',600,500,'c2200000-0000-0000-0000-000000000021','c2200000-0000-0000-0000-00000000000c','c2200000-0000-0000-0000-0000000000c3')
   ) as v(id, tid, bid, st, sup, sell, cost, uid, br, dep);
   update public.booking_items set is_archived = true where id = 'c2200000-0000-0000-0000-000000000106';

   -- The surface.
   select ok(not (select bool_or(p.prosecdef) from pg_proc p
              where p.oid in ('app.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)'::regprocedure,
                              'app.cancellation_settlement(uuid)'::regprocedure,
                              'public.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)'::regprocedure,
                              'public.cancellation_settlement(uuid)'::regprocedure)),
             'all four functions are SECURITY INVOKER: RLS and the keys decide as for one refund and one cancellation');
   select ok(has_function_privilege('authenticated', 'public.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)', 'execute')
             and has_function_privilege('authenticated', 'public.cancellation_settlement(uuid)', 'execute')
             and not has_function_privilege('anon', 'public.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)', 'execute')
             and not has_function_privilege('anon', 'public.cancellation_settlement(uuid)', 'execute')
             and not has_function_privilege('anon', 'app.cancel_with_supplier_penalty(uuid,numeric,numeric,text,text,text)', 'execute')
             and not has_function_privilege('anon', 'app.cancellation_settlement(uuid)', 'execute'),
             'authenticated may call both and anon neither');

   -- No session.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled') $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody cancels');
   select throws_ok($$ select * from public.cancellation_settlement('c2200000-0000-0000-0000-0000000000f1') $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody reads a settlement');
   reset role;

   -- An employee does not hold the refund key, even on their own booking.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled') $$,
                    '42501', 'permission denied: RECORD_REFUND', 'an employee cannot settle a cancellation');
   reset role;

   -- The owner without the second factor.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled') $$,
                    '42501', 'multi-factor authentication required for this role', 'a settlement needs the second factor');
   reset role;

   -- The owner with it: every bad input is refused and writes nothing.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', -1, 0, 'customer_cancelled') $$,
                    '22023', 'refund amounts must be zero or more', 'a negative refund is refused');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 0, null, 'customer_cancelled') $$,
                    '22023', 'refund amounts must be zero or more', 'a missing amount is refused');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 'NaN', 0, 'customer_cancelled') $$,
                    '22023', 'refund amounts must be zero or more', 'NaN is refused');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 10, 0, 'customer_cancelled', 'nope') $$,
                    '22023', 'unknown refund_reason: nope', 'a refund reason outside the catalog is refused');
   select throws_like($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 401, 0, 'customer_cancelled') $$,
                      'customer refund 401 is more than the selling price %', 'the customer gets back no more than the price');
   select throws_like($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 0, 301, 'customer_cancelled') $$,
                      'supplier refund 301 is more than the cost %', 'the supplier returns no more than the cost');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000102', 0, 10, 'customer_cancelled') $$,
                    '22023', 'a supplier refund needs the item''s supplier', 'no supplier refund on an item without a supplier');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000201', 0, 0, 'customer_cancelled') $$,
                    'P0001', 'booking item is not in your tenant or is archived', 'the rival tenant''s item is out of reach');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000106', 0, 0, 'customer_cancelled') $$,
                    'P0001', 'booking item is not in your tenant or is archived', 'an archived item is not settled');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000105', 10, 0, 'customer_cancelled') $$,
                    'P0001', 'transition not allowed: completed -> cancelled', 'a completed item cannot be cancelled');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 10, 0) $$,
                    'P0001', 'cancellation requires a cancellation_reason_code', 'a cancellation needs its reason');
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 10, 0, 'nope') $$,
                    'P0001', 'unknown booking_cancellation_reason_code: nope', 'a cancellation reason outside the catalog is refused');
   reset role;
   select is((select base_status_code || ':' || (select count(*) from public.refunds where booking_item_id in
                 ('c2200000-0000-0000-0000-000000000105','c2200000-0000-0000-0000-000000000108'))
              from public.booking_items where id = 'c2200000-0000-0000-0000-000000000108'),
             'confirmed:0', 'the refused calls cancelled nothing and wrote no refund');

   -- The owner settles a confirmed item: it is cancelled and both refunds are written, requested, and linked.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled',
                                                 'customer_cancelled', 'customer changed plans'),
             2, 'one call writes both refunds');
   reset role;
   select is((select base_status_code || ':' || cancellation_reason_code || ':' || (cancelled_at is not null)
              from public.booking_items where id = 'c2200000-0000-0000-0000-000000000101'),
             'cancelled:customer_cancelled:true', 'the item is cancelled with its reason');
   select is(pg_temp.refunds('c2200000-0000-0000-0000-000000000101'),
             'customer_refund:true:false:true:600:requested | supplier_refund:false:true:true:500:requested',
             'the customer refund names the customer, the supplier refund the supplier, both the booking and item');

   -- A second settlement while those refunds live is refused; once both are rejected it is allowed again.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 1, 1, 'customer_cancelled') $$,
                    'P0001', 'booking item is already settled; reject or cancel its refunds first', 'an item is settled once');
   select app.advance_refund(r.id, 'rejected', 'entered twice') from public.refunds r
   where r.booking_item_id = 'c2200000-0000-0000-0000-000000000101';
   select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000101', 600, 500, 'customer_cancelled'),
             2, 'after its refunds are rejected the cancelled item is settled again without a second cancellation');
   reset role;
   select is(pg_temp.refunds('c2200000-0000-0000-0000-000000000101'),
             'customer_refund:true:false:true:600:rejected | supplier_refund:false:true:true:500:rejected | '
             || 'customer_refund:true:false:true:600:requested | supplier_refund:false:true:true:500:requested',
             'the rejected pair stays as history next to the live pair');

   -- Finance holds the refund key but not the status key: it settles cancelled items only.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000102', 100, 0, 'customer_cancelled') $$,
                    '42501', 'permission denied: UPDATE_BOOKING_ITEM_STATUS', 'finance cannot cancel a live item');
   select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000103', 100, 200), 2,
             'finance settles an item already cancelled, with no cancellation reason needed, the supplier refund up to the full cost');
   reset role;
   select is((select base_status_code from public.booking_items where id = 'c2200000-0000-0000-0000-000000000102')
             || ':' || coalesce(pg_temp.refunds('c2200000-0000-0000-0000-000000000102'), 'none'),
             'confirmed:none', 'the refused finance call left the live item untouched');

   -- Zero refunds on a cancelled item: nothing written, the full cost is the penalty.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000104', 0, 0), 0,
             'no refund on either side writes nothing');
   -- A customer refund equal to the price is allowed; a no-show item is settled without a transition.
   select is(public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000107', 200, 0), 1,
             'a full customer refund on a no-show item writes one refund');

   -- The settlement: cancelled and no-show items only, live refunds only, the penalty and the result derived.
   select is(pg_temp.settlement('c2200000-0000-0000-0000-0000000000f1'),
             '101:cancelled:1000:800:600:500:300:100 | 103:cancelled:300:200:100:200:0:200 | '
             || '104:cancelled:300:200:0:0:200:100 | 107:no_show:200:150:200:0:150:-150',
             'penalty = cost - supplier refund; result = (price - customer refund) - penalty');
   select is((select count(*) from public.cancellation_settlement('c2200000-0000-0000-0000-0000000000f2')), 0::bigint,
             'the rival tenant''s booking shows nothing');
   reset role;

   -- The employee who owns the booking but none of its items sees the refunds but not the cost, the penalty or the result.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(pg_temp.settlement('c2200000-0000-0000-0000-0000000000f1'),
             '101:cancelled:1000:-:600:500:-:- | 103:cancelled:300:-:100:200:-:- | '
             || '104:cancelled:300:-:0:0:-:- | 107:no_show:200:-:200:0:-:-',
             'the cost and what follows from it stay masked for a caller who may not see cost');
   reset role;

   -- The rival owner cannot settle this tenant's item either.
   select pg_temp.as_user('c2200000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select throws_ok($$ select public.cancel_with_supplier_penalty('c2200000-0000-0000-0000-000000000108', 0, 0, 'customer_cancelled') $$,
                    'P0001', 'booking item is not in your tenant or is archived', 'another tenant''s owner is refused');
   reset role;
   select is((select base_status_code from public.booking_items where id = 'c2200000-0000-0000-0000-000000000108'),
             'confirmed', 'the live item stays live after every refused call');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is b8c5f73346d529cc0106c1a2173b4f04372881a6.

15. Check whether `apps/web/src/lib/database.types.ts` contains `foreignKeyName: "pilgrimage_price_caps_currency_code_fkey"`; if so record Already Applied when its Git blob is 952c9e2dbef9bbe8fd77c0efd02b1554318ef0f1, and otherwise stop and report. Otherwise make exactly these 13 edits (the generated database types), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
                       "action_kind"?: string,"capability_group"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"key"?: string,"name"?: string,"required_feature_code"?: string | null
                     }
                     Relationships: [
                       
   ```
   insert
   ```text
                     ]
                   },"pilgrimage_price_caps": {
                     Row: {
                       "cap_amount": number,"created_at": string,"created_by": string | null,"currency_code": string,"id": string,"is_active": boolean,"program_category_code": string,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at": string | null,"valid_from": string,"valid_to": string
                     }
                     ComputedFields: never
                     Insert: {
                       "cap_amount": number,"created_at"?: string,"created_by"?: string | null,"currency_code": string,"id"?: string,"is_active"?: boolean,"program_category_code": string,"season_label": string,"service_type_code": string,"source_reference": string,"tenant_id": string,"updated_at"?: string | null,"valid_from": string,"valid_to": string
                     }
                     Update: {
                       "cap_amount"?: number,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"id"?: string,"is_active"?: boolean,"program_category_code"?: string,"season_label"?: string,"service_type_code"?: string,"source_reference"?: string,"tenant_id"?: string,"updated_at"?: string | null,"valid_from"?: string,"valid_to"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "pilgrimage_price_caps_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "pilgrimage_price_caps_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "pilgrimage_price_caps_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
   ```

   b) replace the line
   ```text
                       "created_at": string,"currency_code": string,"description": string | null,"id": string,"quantity": number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount": number,"unit_price": number
   ```
   with
   ```text
                       "created_at": string,"currency_code": string,"description": string | null,"id": string,"program_category_code": string | null,"quantity": number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount": number,"unit_price": number
   ```

   c) replace the line
   ```text
                       "created_at"?: string,"currency_code": string,"description"?: string | null,"id"?: string,"quantity"?: number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount"?: number,"unit_price"?: number
   ```
   with
   ```text
                       "created_at"?: string,"currency_code": string,"description"?: string | null,"id"?: string,"program_category_code"?: string | null,"quantity"?: number,"quotation_id": string,"service_type_code": string,"tenant_id": string,"total_amount"?: number,"unit_price"?: number
   ```

   d) replace the line
   ```text
                       "created_at"?: string,"currency_code"?: string,"description"?: string | null,"id"?: string,"quantity"?: number,"quotation_id"?: string,"service_type_code"?: string,"tenant_id"?: string,"total_amount"?: number,"unit_price"?: number
   ```
   with
   ```text
                       "created_at"?: string,"currency_code"?: string,"description"?: string | null,"id"?: string,"program_category_code"?: string | null,"quantity"?: number,"quotation_id"?: string,"service_type_code"?: string,"tenant_id"?: string,"total_amount"?: number,"unit_price"?: number
   ```

   e) immediately after the lines
   ```text
                       "code"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"is_system"?: boolean,"name"?: string
                     }
                     Relationships: [
                       
   ```
   insert
   ```text
                     ]
                   },"sales_targets": {
                     Row: {
                       "created_at": string,"created_by": string | null,"currency_code": string,"id": string,"target_amount": number,"target_month": string,"tenant_id": string,"updated_at": string | null,"user_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"currency_code": string,"id"?: string,"target_amount": number,"target_month": string,"tenant_id": string,"updated_at"?: string | null,"user_id": string
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"id"?: string,"target_amount"?: number,"target_month"?: string,"tenant_id"?: string,"updated_at"?: string | null,"user_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "sales_targets_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "sales_targets_currency_code_fkey"
         columns: ["currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "sales_targets_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "sales_targets_user_fkey"
         columns: ["tenant_id","user_id"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
   ```

   f) replace the line
   ```text
               "activate_membership":
   ```
   with
   ```text
               "account_statement":
   { Args: { "p_currency_code"?: string,"p_from"?: string,"p_party": string,"p_party_id": string,"p_to"?: string }; Returns: {
                 "balance": number,"credit": number,"debit": number,"entry_date": string,"entry_type": string,"line_no": number,"reference": string,"source_id": string
               }[]
                              },
   "activate_membership":
   ```

   g) replace the line
   ```text
   { Args: { "p_description"?: string,"p_quantity"?: number,"p_quotation_id": string,"p_service_type_code": string,"p_unit_price": number }; Returns: string
   ```
   with
   ```text
   { Args: { "p_description"?: string,"p_program_category_code"?: string,"p_quantity"?: number,"p_quotation_id": string,"p_service_type_code": string,"p_unit_price": number }; Returns: string
   ```

   h) immediately after the lines
   ```text
   { Args: { "p_branch_id"?: string,"p_department_id"?: string,"p_role_code": string,"p_scope_type"?: string,"p_user_id": string }; Returns: string
                              },
   ```
   insert
   ```text
   "booking_payment_schedule":
   { Args: { "p_booking_id": string }; Returns: {
                 "currency_code": string,"due_date": string,"invoice_id": string,"invoice_number": string,"is_overdue": boolean,"outstanding_amount": number,"paid_amount": number,"status_code": string,"total_amount": number
               }[]
                              },
   "cancel_with_supplier_penalty":
   { Args: { "p_booking_item_id": string,"p_cancellation_reason_code"?: string,"p_customer_refund": number,"p_reason"?: string,"p_refund_reason_code"?: string,"p_supplier_refund": number }; Returns: number
                              },
   "cancellation_settlement":
   { Args: { "p_booking_id": string }; Returns: {
                 "agency_result": number,"base_status_code": string,"booking_item_id": string,"cost_amount": number,"currency_code": string,"customer_refund": number,"selling_amount": number,"supplier_penalty": number,"supplier_refund": number
               }[]
                              },
   ```

   i) immediately after the lines
   ```text
   { Args: { "p_branch_id": string,"p_department_type_code": string,"p_name": string }; Returns: string
                              },
   ```
   insert
   ```text
   "create_instalment_plan":
   { Args: { "p_booking_id": string,"p_currency_code": string,"p_instalments": Json }; Returns: number
                              },
   ```

   j) immediately after the lines
   ```text
   { Args: { "p_customer_id": string }; Returns: {
                 "actor_user_id": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"occurred_at": string,"payload": Json,"previous_state": string,"reason": string,"seq": number
               }[]
                              },
   ```
   insert
   ```text
   "daily_cash_summary":
   { Args: { "p_date"?: string }; Returns: {
                 "branch_id": string,"branch_name": string,"currency_code": string,"customer_received": number,"customer_refunded": number,"entry_count": number,"net": number,"supplier_paid": number,"supplier_refunded": number
               }[]
                              },
   ```

   k) immediately after the lines
   ```text
   { Args: { "p_booking_item_id": string,"p_cost_amount_override"?: number,"p_passenger_id": string,"p_selling_amount_override"?: number }; Returns: string
                              },
   ```
   insert
   ```text
   "margin_report":
   { Args: { "p_branch_id"?: string,"p_by": string,"p_from"?: string,"p_to"?: string }; Returns: {
                 "commission_total": number,"company_profit": number,"cost_total": number,"currency_code": string,"gross_profit": number,"group_key": string,"group_label": string,"item_count": number,"selling_total": number
               }[]
                              },
   ```

   l) immediately after the lines
   ```text
   "revoke_user_role":
   { Args: { "p_assignment_id": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "sales_target_progress":
   { Args: { "p_month"?: string }; Returns: {
                 "actual_amount": number,"currency_code": string,"employee_name": string,"item_count": number,"target_amount": number,"target_month": string,"user_id": string
               }[]
                              },
   ```

   m) immediately after the lines
   ```text
   { Args: { "p_active": boolean,"p_document_id": string,"p_reason": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "set_sales_target":
   { Args: { "p_amount": number,"p_currency_code": string,"p_month": string,"p_user_id": string }; Returns: string
                              },
   ```

   The resulting file's Git blob is 952c9e2dbef9bbe8fd77c0efd02b1554318ef0f1.

16. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_booking_item_id uuid, p_customer_refund numeric`; if so record Already Applied when its Git blob is ebc0c9d1d6804add75a53e668d86714354bef8ea, and otherwise stop and report. Otherwise make exactly these 10 edits (the generated API contract), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   |---|---|---|---|---|---|---|---|---|
   ```
   insert
   ```text
   | `account_statement` | p_party text, p_party_id uuid, p_currency_code text, p_from date, p_to date | `TABLE(line_no integer, entry_date date, entry_type text, reference text, source_id uuid, debit numeric, credit numeric, balance numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 6 | -- |
   ```

   b) immediately after the line
   ```text
   | `assign_user_role` | p_user_id uuid, p_role_code text, p_scope_type text, p_branch_id uuid, p_department_id ... | `uuid` | invoker | MANAGE_USERS | user_role_assignments | - | 3 | yes |
   ```
   insert
   ```text
   | `booking_payment_schedule` | p_booking_id uuid | `TABLE(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric, paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)` | invoker | - | - | - | 2 | -- |
   | `cancel_with_supplier_penalty` | p_booking_item_id uuid, p_customer_refund numeric, p_supplier_refund numeric, p_cancell... | `integer` | invoker | RECORD_REFUND | refunds | - | 9 | -- |
   | `cancellation_settlement` | p_booking_id uuid | `TABLE(booking_item_id uuid, base_status_code text, currency_code text, selling_amount numeric, cost_amount numeric, customer_refund numeric, supplier_refund numeric, supplier_penalty numeric, agency_result numeric)` | invoker | - | - | - | 1 | -- |
   ```

   c) immediately after the line
   ```text
   | `create_department` | p_branch_id uuid, p_department_type_code text, p_name text | `uuid` | invoker | MANAGE_DEPARTMENTS | departments | - | 3 | yes |
   ```
   insert
   ```text
   | `create_instalment_plan` | p_booking_id uuid, p_currency_code text, p_instalments jsonb | `integer` | invoker | CREATE_INVOICE | - | - | 11 | -- |
   ```

   d) immediately after the line
   ```text
   | `customer_timeline` | p_customer_id uuid | `TABLE(seq bigint, occurred_at timestamp with time zone, event_type_code text, entity_type text, entity_id uuid, actor_user_id uuid, previous_state text, new_state text, reason text, payload jsonb)` | invoker | - | - | - | 0 | yes |
   ```
   insert
   ```text
   | `daily_cash_summary` | p_date date | `TABLE(branch_id uuid, branch_name text, currency_code text, customer_received numeric, supplier_paid numeric, customer_refunded numeric, supplier_refunded numeric, net numeric, entry_count integer)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 1 | -- |
   ```

   e) immediately after the line
   ```text
   | `link_passenger_to_booking_item` | p_booking_item_id uuid, p_passenger_id uuid, p_selling_amount_override numeric, p_cost_... | `uuid` | invoker | CREATE_BOOKING_ITEM | booking_item_passengers | - | 7 | yes |
   ```
   insert
   ```text
   | `margin_report` | p_by text, p_from timestamp with time zone, p_to timestamp with time zone, p_branch_id ... | `TABLE(group_key text, group_label text, currency_code text, item_count bigint, selling_total numeric, cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)` | invoker | VIEW_FINANCIAL_DOCUMENTS | - | - | 2 | -- |
   ```

   f) immediately after the line
   ```text
   | `revoke_user_role` | p_assignment_id uuid | `void` | invoker | MANAGE_USERS | - | user_role_assignments | 2 | yes |
   ```
   insert
   ```text
   | `sales_target_progress` | p_month date | `TABLE(user_id uuid, employee_name text, target_month date, currency_code text, target_amount numeric, actual_amount numeric, item_count bigint)` | invoker | inline has_permission check | - | - | 1 | -- |
   ```

   g) immediately after the line
   ```text
   | `set_document_legal_hold` | p_document_id uuid, p_active boolean, p_reason text | `void` | invoker | - | - | documents | 5 | yes |
   ```
   insert
   ```text
   | `set_sales_target` | p_user_id uuid, p_month date, p_currency_code text, p_amount numeric | `uuid` | invoker | MANAGE_USERS | sales_targets | - | 3 | -- |
   ```

   h) replace the line
   ```text
   **97 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **106 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```

   i) immediately after the line
   ```text
   | `permissions` | `S---` | no | no | read_all_authenticated |
   ```
   insert
   ```text
   | `pilgrimage_price_caps` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
   ```

   j) immediately after the line
   ```text
   | `roles` | `S---` | no | no | read_all_authenticated |
   ```
   insert
   ```text
   | `sales_targets` | `S---` | no | no | scope_read |
   ```

   The resulting file's Git blob is ebc0c9d1d6804add75a53e668d86714354bef8ea.

17. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-20 (CRM SPEC-365`; if so record Already Applied when its Git blob is 962c88cb1b5da40fc516fe2f638676041fe20561, and otherwise stop and report. Otherwise make exactly this one edit (the plan records SPEC-365), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-13 (CRM SPEC-361, under the owner's order of 2026-12-08 (G24) and the standing Gate 2 of 2026-11-30: a fictional training company (local and rehearsal only) and BRANCH-4, which closes the branch leaks it exposed in approval requests, passengers with no customer, the ledger and the accounts. Migration `20261213100000`, guard test 213.)
   ```
   with
   ```text
   Last updated: 2026-12-20 (CRM SPEC-365, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F1 finance group (Hajj and Umrah price cap, account statements, daily cash summary, sales targets and margin report, instalment plans, cancellation with supplier penalty) and BOOK-14 and TENANT-2. Migrations `20261219100000` to `20261220130000`, guard tests 214 to 220.)

   Previously: 2026-12-13 (CRM SPEC-361, under the owner's order of 2026-12-08 (G24) and the standing Gate 2 of 2026-11-30: a fictional training company (local and rehearsal only) and BRANCH-4, which closes the branch leaks it exposed in approval requests, passengers with no customer, the ledger and the accounts. Migration `20261213100000`, guard test 213.)
   ```

   The resulting file's Git blob is 962c88cb1b5da40fc516fe2f638676041fe20561.

18. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `| BOOK-14 | **A booking item waiting for finance approval`; if so record Already Applied when its Git blob is 47d126c8fe68790e0b119e3c68d2de41a747bc7e, and otherwise stop and report. Otherwise make exactly these 3 edits (BOOK-14 and TENANT-2 fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-13 (CRM SPEC-361, under the owner's order of 2026-12-08 (G24): BRANCH-4 registers and fixes that approval requests, passengers with no customer, the ledger and the financial accounts crossed branches; migration `20261213100000`, guard test 213.)
   ```
   with
   ```text
   Last updated: 2026-12-20 (CRM SPEC-365, F1 finance features: BOOK-14 registers and fixes that a booking item awaiting finance approval could reach `in_progress` or `completed` by a direct UPDATE, and TENANT-2 that a tenant could be provisioned with no currency, which made every quotation fail; migration `20261219100000`, guard test 214.)

   Previously: 2026-12-13 (CRM SPEC-361, under the owner's order of 2026-12-08 (G24): BRANCH-4 registers and fixes that approval requests, passengers with no customer, the ledger and the financial accounts crossed branches; migration `20261213100000`, guard test 213.)
   ```

   b) immediately after the line
   ```text
   | TENANT-1 | **Every tenant-scoped foreign key permitted a cross-tenant reference.** A single-column FK answers "does this row exist?", not "does it belong to me?" RLS closes the READ side, but its `WITH CHECK` validates only the new row's own `tenant_id` — nothing stopped a tenant writing a reference across the boundary. **Reproduced:** a booking in Tenant B referencing Tenant A's customer was ACCEPTED, and the join returned `booking_tenant <> customer_tenant`; same for `leads.customer_id`. Not primarily a leak — silent corruption: the child is visible to its owner while its parent is not, so joins drop rows and `SECURITY DEFINER` paths traverse a link that should not exist. **Measured scale: 189 single-column FKs, 50 child tables, 26 parents, zero composite tenant keys** | security | **Critical** | R | 5 | A | ➕ | ✅ RESOLVED 08-21 — SPEC-129 (migration `202607050600`): `UNIQUE (tenant_id, id)` on all 26 parents, all 189 FKs re-pointed at the composite key carrying the child's own `tenant_id`. Referential actions preserved (smoke CHECK 7 passes unmodified). Guard `supabase/tests/14_tenant_qualified_fk_test.sql` is catalog-driven, so a future FK cannot re-open it | resolved (behaviourally verified on Primary: cross-tenant `23503`, same-tenant succeeds) | foundation-gate-2026-08-21 | 08-21 | 08-21 |
   ```
   insert
   ```text
   | TENANT-2 | **A tenant could be provisioned with no default currency, and then every quotation failed** | data integrity · product | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-20 (CRM SPEC-365, `20261219100000`).** `app.provision_tenant` accepted a null or blank `default_currency_code`, and pricing needs it. Repair: provisioning refuses a missing currency. Guard: `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql`. | — | SPEC-365-finance-gates-price-caps-statements-and-instalments | 12-20 | 12-20 |
   ```

   c) immediately after the line
   ```text
   | BOOK-13 | **A member chooses or rewrites the creation date of their own booking and booking item, and the sales reports date the sale by it** | reporting integrity · audit | Low | R | 6 | — | 📋 | **OPEN — found by SPEC-335's measurement of the caller-writable creation stamps, deliberately not repaired.** MEASURED at `676df3e`, rolled back: an `employee` inserted a booking at the table door with `created_at = 2001-01-01`, rewrote it to 2002-02-02, and `public.sales_activity` (`reporting.sales_activity`, `activity_date` = `bookings.created_at::date`) reported the booking on 2002-02-02; the sales owner rewrote a booking item's `created_at` and `public.my_sales_performance` (`sold_at` = `booking_items.created_at`) reported it sold on 2001-01-01. Both views are security-invoker and granted to `authenticated`. **Low:** no money moves and no commission payout exists, but once production bookings exist the reports misstate when a sale happened. **Latent:** Primary holds 0 bookings. Fix unit: the platform owns both stamps (no caller value at INSERT, frozen at UPDATE). `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. Reopening trigger: before the first production booking. | — | SPEC-335-the-exit-evidence-gaps-are-pinned-and-the-re-sweep-registered | 11-23 | 11-23 |
   ```
   insert
   ```text
   | BOOK-14 | **A booking item waiting for finance approval could reach `in_progress` or `completed` without it** | security · business rule | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-20 (CRM SPEC-365, `20261219100000`).** `advance_booking_item` checked the gate only on `confirmed` → `in_progress`, and a direct UPDATE of the status skipped it. Repair: one BEFORE UPDATE trigger `app.guard_booking_item_finance_gate` refuses every move into `in_progress` or `completed` while approval is required and not approved ("execution blocked: finance approval is required and not approved for this booking item"); session-less platform writers are exempt. Guard: `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql`. | — | SPEC-365-finance-gates-price-caps-statements-and-instalments | 12-20 | 12-20 |
   ```

   The resulting file's Git blob is 47d126c8fe68790e0b119e3c68d2de41a747bc7e.

19. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `89 of 89 recorded`; if so record Already Applied when its Git blob is 7025157ac8543b03887ea29e69572fa183b8218d, and otherwise stop and report. Otherwise make exactly these 6 edits (89 of 89 surfaces recorded, the two new tables and the changed rows), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-13 (CRM SPEC-361: `approval_requests`, `passengers`, `journal_entries`, `journal_entry_lines` and `financial_accounts` gain BRANCH-4, fixed: branch and finance-key read scope, proved by test 213.)
   ```
   with
   ```text
   Last updated: 2026-12-20 (CRM SPEC-365: `pilgrimage_price_caps` and `sales_targets` are born `AUDITED` at `ADVERSARIAL` (tests 215 and 218); `booking_items` gains BOOK-14 and `tenants` TENANT-2, both fixed by `20261219100000` and proved by test 214.)

   Previously: 2026-12-13 (CRM SPEC-361: `approval_requests`, `passengers`, `journal_entries`, `journal_entry_lines` and `financial_accounts` gain BRANCH-4, fixed: branch and finance-key read scope, proved by test 213.)
   ```

   b) replace the line
   ```text
   **87 of 87 recorded · 71 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **89 of 89 recorded · 73 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 87 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 89 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) replace the line
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, PERF-3, PERF-4, PERF-5, PERF-6 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13 |
   ```
   with
   ```text
   | `booking_items` | **AUDITED-OPEN** | ADVERSARIAL | session-2026-09-07-batch6-slice5-booking-items | BOOK-8, BOOK-9, BOOK-13, BOOK-14, PERF-3, PERF-4, PERF-5, PERF-6 | `105_booking_item_service_door_test.sql` — **44 assertions, all ten attack classes, none N/A.** `202607061500` closed **BOOK-3** (the bare booked service, and its whole UPDATE half: service type, currency, ownership and re-parenting were all free), **BOOK-4** (a cross-tenant existence-and-state oracle, PAX-3 one table up), **BOOK-5** (the canon-28 scope check read the attacker's own post-image), **BOOK-6** (the finance execution gate was clearable) and **BOOK-7** (a priced item could be redenominated). `AUDITED-OPEN` rather than `AUDITED` because two remain and **neither is engineering**: **BOOK-8** is a business decision (may a finance-approval requirement be withdrawn) and **BOOK-9** a canon one (booking items have no reassignment permission where leads have REASSIGN_LEAD). **2026-11-21 (CRM SPEC-324):** `AUDITED`, because BOOK-8 and BOOK-9 are resolved in the gap register; `20261121100000` and `183_entry_and_step_up_hold_at_the_table_door_test.sql` close this door's ARCH-2 member (archive authority at INSERT) and ENTRY-1 member (a signed-in creation opens at `draft` with no lifecycle stamp, the RPC door and session-less paths unchanged), verified on Platinum Primary. **2026-11-23 (CRM SPEC-335):** `AUDITED-OPEN`: **BOOK-13**, the sales owner rewrites a sold item's `created_at` and `reporting.my_sales_performance` reports it sold then; `194_door_evidence_and_sale_dates_open_pins_test.sql` pins it OPEN. **2026-12-03 (CRM SPEC-351):** **PERF-3** fixed: `reporting.booking_item_profit` takes its keys from this table, so a booking or item filter reaches `booking_items_booking_id_idx` or the primary key before the profit function runs; `202_booking_item_profit_reads_are_bounded_test.sql` proves the same rows for each caller and the bounded plan. **2026-12-06 (CRM SPEC-352):** **PERF-4** fixed: `app.item_financials` asks the financial permission once per item, and the permission helpers it and this table's policies call keep their plan for the session; `203_permission_checks_are_planned_once_test.sql` proves one permission call per item and the same masking for each caller. The disposition stays `AUDITED-OPEN` on BOOK-13. **2026-12-20 (CRM SPEC-365, BOOK-14):** one trigger refuses every move into `in_progress` or `completed` while finance approval is required and not approved, on the RPC and the direct UPDATE door alike; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```

   e) immediately after the line
   ```text
   | `permissions` | **AUDITED** | ADVERSARIAL | `SPEC-313-the-role-matrix-is-written-by-no-member-and-an-inactive-role-grants-nothing` | — | `179_the_role_matrix_is_written_by_no_member_and_an_inactive_role_or_permission_grants_nothing_test.sql` (14 assertions; AUTH, TENANT, DOOR, STATE, INPUT and PRIVILEGE declared, the rest N/A) proves that every member in two tenants reads every permission; that the `owner` at `aal2` cannot change a permission (missing grant); and that a deactivated permission grants nothing through `app.has_permission`, `app.effective_permissions` or `app.eligible_lead_handlers`, and is not won back by a user grant, each after a positive control. Mutants (permissions hidden from members, each of the three readers ignoring an inactive permission, UPDATE granted to members), each installed and restored md5-identical, are each killed. Tests 10, 30, 31 and 65 pass unchanged. **Swept and classified as non-defects:** no member role inserts, renames, deactivates, deletes or lifts the plan gate of a permission (no grant); an unknown `required_feature_code` or `action_kind` is refused by its check; a permission a role holds cannot be deleted (FK); a plan-gated permission is off when its feature is off for the plan (test 30); `app.has_permission` is not reachable anonymously (404) and anonymous REST on the table is refused (401). **Recorded positions:** the permission list is product reference data every member reads (RBAC-2, RBAC-5); `app.plan_allows` fails open on an unknown code by design (202607052500); only migrations write the rows. 77 hosted permissions. |
   ```
   insert
   ```text
   | `pilgrimage_price_caps` | **AUDITED** | ADVERSARIAL | `SPEC-365-finance-gates-price-caps-statements-and-instalments` | — | `215_pilgrimage_price_cap_at_quotation_test.sql` (37 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves only a `MANAGE_TENANT_SETTINGS` holder (with MFA where the role needs it) writes a cap, another tenant neither reads nor writes one, there is no client delete, and every hajj or umrah quotation line above the lowest active cap in its currency and window is refused on every door. Born with the table (`20261219110000`), in the contract that adds it. |
   | `sales_targets` | **AUDITED** | ADVERSARIAL | `SPEC-365-finance-gates-price-caps-statements-and-instalments` | — | `218_sales_targets_and_margin_report_test.sql` (32 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves only a `MANAGE_USERS` holder sets a target, through its RPC and never by a direct table write, another tenant reads none, and the margin and commission report needs `VIEW_FINANCIAL_DOCUMENTS` with MFA. Born with the table (`20261220110000`), in the contract that adds it. |
   ```

   f) replace the line
   ```text
   | `tenants` | **AUDITED** | ADVERSARIAL | `SPEC-228-tenant-row-audit-record` | — | `132_tenant_row_authority_test.sql` proves that a signed-in owner sees only its own tenant row and can edit it. The same owner is refused, each by its own message, creating a tenant (provisioning is `service_role`-only), moving its tenant's id and deleting it. Its UPDATE of another tenant's row changes nothing, and `anon` holds no grant. An installed/restored removal of `scope_insert`'s tenant conjunct lets the same owner create a tenant, so that conjunct is the creation refusal's only refuser. No finding. Swept and classified as non-defects: no column an owner or CEO may write is read by anything except `name`, which only the tenant's own members see; `status` is account-level and unread, and the subscription is the only access authority (canon 35); a lapsed tenant editing its own row is outside the commercial write gate by construction, consistent with that gate's recorded scope and canon's read-only list; the global slug is canon's declared business uniqueness and has no reader; `default_currency_code` (SUP-4a) and `created_at` (SPEC-216's schema-wide question) are already owned; canon 27 defines no tenant-settings event. The `aal1` owner or CEO edit is the `tenants` member of **STEPUP-1**, classified there as having no material consequence and deliberately not pinned |
   ```
   with
   ```text
   | `tenants` | **AUDITED** | ADVERSARIAL | `SPEC-228-tenant-row-audit-record` | TENANT-2 | `132_tenant_row_authority_test.sql` proves that a signed-in owner sees only its own tenant row and can edit it. The same owner is refused, each by its own message, creating a tenant (provisioning is `service_role`-only), moving its tenant's id and deleting it. Its UPDATE of another tenant's row changes nothing, and `anon` holds no grant. An installed/restored removal of `scope_insert`'s tenant conjunct lets the same owner create a tenant, so that conjunct is the creation refusal's only refuser. No finding. Swept and classified as non-defects: no column an owner or CEO may write is read by anything except `name`, which only the tenant's own members see; `status` is account-level and unread, and the subscription is the only access authority (canon 35); a lapsed tenant editing its own row is outside the commercial write gate by construction, consistent with that gate's recorded scope and canon's read-only list; the global slug is canon's declared business uniqueness and has no reader; `default_currency_code` (SUP-4a) and `created_at` (SPEC-216's schema-wide question) are already owned; canon 27 defines no tenant-settings event. The `aal1` owner or CEO edit is the `tenants` member of **STEPUP-1**, classified there as having no material consequence and deliberately not pinned. **2026-12-20 (CRM SPEC-365, TENANT-2):** provisioning refuses a tenant with no default currency; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```

   The resulting file's Git blob is 7025157ac8543b03887ea29e69572fa183b8218d.

20. Check whether `scripts/verify_database.sql` contains `if n <> 89 then raise exception 'CHECK 2 FAILED: expected 89 public tables`; if so record Already Applied when its Git blob is 75f98ff2ab27fb6d5e46ac66f08b40ea6cbdb3b6, and otherwise stop and report. Otherwise make exactly these 3 edits (the DATABASE smoke expects 89 public tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 87 public base tables, 82 catalog types, 686 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 89 public base tables, 82 catalog types, 686 catalog
   ```

   b) replace the line
   ```text
       if n <> 87 then raise exception 'CHECK 2 FAILED: expected 87 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 88 since 20261219110000 (F1 item 2): `pilgrimage_price_caps` holds the ministry price cap per season,
       -- service and category that a hajj or umrah quotation line is checked against.
       -- 89 since 20261220110000 (F1 items 11+16): `sales_targets` holds one monthly sales target per employee,
       -- month and currency, written only through app.set_sales_target.
       if n <> 89 then raise exception 'CHECK 2 FAILED: expected 89 public tables, found %', n; end if;
   ```

   c) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (87 tables, RLS + policies, resolver + read-scope model, 82/686 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (89 tables, RLS + policies, resolver + read-scope model, 82/686 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 75f98ff2ab27fb6d5e46ac66f08b40ea6cbdb3b6.

21. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `'PRIVILEGE (measured, not a defect): all 89 tables enable RLS`; if so record Already Applied when its Git blob is a719a5f00d574f13a77bb75f3cc1e524ed9dc7e8, and otherwise stop and report. Otherwise make exactly this one edit (test 102 counts 89 tables with RLS), each matched once, and change nothing else:

   a) replace the lines
   ```text
     87,  -- 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 87 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     89,  -- 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 89 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is a719a5f00d574f13a77bb75f3cc1e524ed9dc7e8.

22. Check whether `supabase/tests/10_grant_model_test.sql` contains `'SEC-1 ceiling: at most 61 tables accept`; if so record Already Applied when its Git blob is b4ea847325ffc0dac92a1eb07750bbf68f36898b, and otherwise stop and report. Otherwise make exactly these 4 edits (test 10: the member INSERT ceiling 61 and MEAS-2 twenty-six, adding pilgrimage_price_caps), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   --      below), so none of them raises the SECOND number. 54 + 6 = 60, no slack: Test 187 names every member.
   ```
   insert
   ```text
   --
   --      RAISED 60 -> 61 by `20261219110000` (F1 item 2, 2026-12-20), which added `pilgrimage_price_caps`, the
   --      ministry price cap per season and category. It joined on purpose: its guard
   --      `app.guard_pilgrimage_price_cap_change` charges `app.authorize('MANAGE_TENANT_SETTINGS')` (MEAS-2 below),
   --      so it does not raise the SECOND number. 61, no slack: Test 187 names every member.
   ```

   b) replace the lines
   ```text
     '<=', 60,
     'SEC-1 ceiling: at most 60 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change');
   ```
   with
   ```text
     '<=', 61,
     'SEC-1 ceiling: at most 61 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change; + pilgrimage_price_caps (F1, 2026-12-20), guarded by app.guard_pilgrimage_price_cap_change');
   ```

   c) immediately after the line
   ```text
   -- exemption, the SESSION-LESS platform write, is pinned by `211_...`.
   ```
   insert
   ```text
   --
   -- TWENTY-SIX SINCE 2026-12-20 (F1 item 2, `20261219110000`): `pilgrimage_price_caps` joined through
   -- `app.guard_pilgrimage_price_cap_change`, which charges `app.authorize('MANAGE_TENANT_SETTINGS')` for every
   -- signed-in caller on INSERT and UPDATE after its immutability refusal; the session-less exemption is pinned by `215_...`.
   ```

   d) replace the lines
   ```text
           'payments','quotation_items','receipts','refunds','user_branch_assignments','user_permission_grants','user_role_assignments','users'],
     'MEAS-2: exactly these TWENTY-FIVE tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```
   with
   ```text
           'payments','pilgrimage_price_caps','quotation_items','receipts','refunds','user_branch_assignments','user_permission_grants','user_role_assignments','users'],
     'MEAS-2: exactly these TWENTY-SIX tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```

   The resulting file's Git blob is b4ea847325ffc0dac92a1eb07750bbf68f36898b.

23. Check whether `supabase/tests/137_conversion_sources_reach_the_pipeline_test.sql` contains `insert into s137 select 'paybk', booking_id::text`; if so record Already Applied when its Git blob is f606b069b793add17a225913fd583e51dca9868e, and otherwise stop and report. Otherwise make exactly these 3 edits (test 137: the paybk fixture follows record_payment carrying the booking), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- the pre-repair resolution in a savepoint and watches `payment_received` vanish.
   ```
   with
   ```text
   -- the pre-repair resolution in a savepoint and watches `payment_received` vanish. `20261220120000` makes
   -- `app.record_payment` carry the invoice's booking; payments recorded before it keep `booking_id` NULL,
   -- and the fixture recreates such a payment so the invoice resolution stays proven on that data.
   ```

   b) immediately after the line
   ```text
   select set_config('request.jwt.claims','',true);
   ```
   insert
   ```text
   insert into s137 select 'paybk', booking_id::text from public.payments where id = (select v from s137 where k='pay')::uuid;
   update public.payments set booking_id = null where id = (select v from s137 where k='pay')::uuid;
   ```

   c) replace the lines
   ```text
   select is((select booking_id from public.payments where id = (select v from s137 where k='pay')::uuid), null,
     'CONTROL: app.record_payment pays the invoice and leaves payments.booking_id NULL -- the premise of CONV-7');
   ```
   with
   ```text
   select is((select (select v from s137 where k='paybk') = (select v from s137 where k='bk') and p.booking_id is null
                from public.payments p where p.id = (select v from s137 where k='pay')::uuid), true,
     'CONTROL: app.record_payment carries the invoice''s booking; the fixture clears it to recreate a payment recorded before 20261220120000 -- the premise of CONV-7');
   ```

   The resulting file's Git blob is f606b069b793add17a225913fd583e51dca9868e.

24. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `'EC-7: the 61 member-insertable tables are named (Test 10 <= 61)'`; if so record Already Applied when its Git blob is 387710db4af13236411550402e8bfb932922655a, and otherwise stop and report. Otherwise make exactly these 3 edits (test 187: EC-7 names 61 member-insertable tables), each matched once, and change nothing else:

   a) replace the lines
   ```text
   --     Test 10 `<= 60`  -- 60 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables) `authenticated` may INSERT into;
   ```
   with
   ```text
   --     Test 10 `<= 61`  -- 61 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables; F1 `pilgrimage_price_caps`) `authenticated` may INSERT into;
   ```

   b) replace the line
   ```text
              ('passengers'),('payment_allocations'),('payments'),('quotation_items'),('quotations'),('receipts'),
   ```
   with
   ```text
              ('passengers'),('payment_allocations'),('payments'),('pilgrimage_price_caps'),('quotation_items'),('quotations'),('receipts'),
   ```

   c) replace the line
   ```text
     'EC-7: the 60 member-insertable tables are named (Test 10 <= 60)'
   ```
   with
   ```text
     'EC-7: the 61 member-insertable tables are named (Test 10 <= 61)'
   ```

   The resulting file's Git blob is 387710db4af13236411550402e8bfb932922655a.

25. Check whether `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` contains `select plan(83);`; if so record Already Applied when its Git blob is b6faa7ecc714413ca10e5d86b3df10b3ac645531, and otherwise stop and report. Otherwise make exactly these 8 edits (test 195: nine new no-tenant refusals, plan 83), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(74);
   ```
   with
   ```text
   select plan(83);
   ```

   b) immediately after the lines
   ```text
   select is(app.current_tenant_id(),null::uuid,'a deactivated member has no active tenant');

   ```
   insert
   ```text
   select throws_ok($q$select app.account_statement(null::text, null::uuid, null::text, null::date, null::date)$q$,'P0001','no active tenant for caller','app.account_statement refuses a caller with no active tenant');
   ```

   c) immediately after the line
   ```text
   select throws_ok($q$select * from app.booking_item_profit(null::uuid, null::uuid)$q$,'P0001','no active tenant for caller','app.booking_item_profit refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.booking_payment_schedule(null::uuid)$q$,'P0001','no active tenant for caller','app.booking_payment_schedule refuses a caller with no active tenant');
   select throws_ok($q$select app.cancel_with_supplier_penalty(null::uuid, null::numeric, null::numeric, null::text, null::text, null::text)$q$,'P0001','no active tenant for caller','app.cancel_with_supplier_penalty refuses a caller with no active tenant');
   select throws_ok($q$select * from app.cancellation_settlement(null::uuid)$q$,'P0001','no active tenant for caller','app.cancellation_settlement refuses a caller with no active tenant');
   ```

   d) immediately after the line
   ```text
   select throws_ok($q$select app.create_department(null::uuid, null::text, null::text)$q$,'P0001','no active tenant for caller','app.create_department refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.create_instalment_plan(null::uuid, null::text, null::jsonb)$q$,'P0001','no active tenant for caller','app.create_instalment_plan refuses a caller with no active tenant');
   ```

   e) immediately after the line
   ```text
   select throws_ok($q$select * from app.customer_credit(null::uuid)$q$,'P0001','no active tenant for caller','app.customer_credit refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.daily_cash_summary(null::date)$q$,'P0001','no active tenant for caller','app.daily_cash_summary refuses a caller with no active tenant');
   ```

   f) immediately after the line
   ```text
   select throws_ok($q$select app.link_passenger_to_booking_item(null::uuid, null::uuid, null::numeric, null::numeric)$q$,'P0001','no active tenant for caller','app.link_passenger_to_booking_item refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.margin_report(null::text, null::timestamptz, null::timestamptz, null::uuid)$q$,'P0001','no active tenant for caller','app.margin_report refuses a caller with no active tenant');
   ```

   g) immediately after the line
   ```text
   select throws_ok($q$select app.revoke_user_role(null::uuid)$q$,'P0001','no active tenant for caller','app.revoke_user_role refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.sales_target_progress(null::date)$q$,'P0001','no active tenant for caller','app.sales_target_progress refuses a caller with no active tenant');
   ```

   h) immediately after the line
   ```text
   select throws_ok($q$select app.set_document_legal_hold(null::uuid, null::boolean, null::text)$q$,'P0001','no active tenant for caller','app.set_document_legal_hold refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.set_sales_target(null::uuid, null::date, null::text, null::numeric)$q$,'P0001','no active tenant for caller','app.set_sales_target refuses a caller with no active tenant');
   ```

   The resulting file's Git blob is b6faa7ecc714413ca10e5d86b3df10b3ac645531.

26. Check whether `supabase/tests/35_subscription_write_gate_test.sql` contains `'Gate Owner', p_default_currency_code => 'EGP')`; if so record Already Applied when its Git blob is e1104c4d8756d8bcbee249a42a19e86690f73226, and otherwise stop and report. Otherwise make exactly this one edit (test 35 provisions its tenant with EGP), each matched once, and change nothing else:

   a) replace the line
   ```text
     $$select app.provision_tenant('Gate Test Agency','gate-test-agency','owner@gate.test','Gate Owner')$$,
   ```
   with
   ```text
     $$select app.provision_tenant('Gate Test Agency','gate-test-agency','owner@gate.test','Gate Owner', p_default_currency_code => 'EGP')$$,
   ```

   The resulting file's Git blob is e1104c4d8756d8bcbee249a42a19e86690f73226.

27. Check whether `supabase/tests/53_api_surface_test.sql` contains `('sales_target_progress'),`; if so record Already Applied when its Git blob is 93fc2a8cf919e3d6aca0f300b2f9b715d47d5cbd, and otherwise stop and report. Otherwise make exactly these 3 edits (test 53: nine new endpoints, positive control 110), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       ('request_user_security_action');
   ```
   insert
   ```text
   -- F1 (2026-12-20): one account statement per customer or supplier. The wrapper is SECURITY INVOKER over an
   -- app function that needs an active tenant, VIEW_FINANCIAL_DOCUMENTS with MFA, and a party in the caller's tenant.
   insert into _expected_endpoints (name) values
       ('account_statement');
   -- F1 (2026-12-20): a read-only daily cash summary per branch and currency. SECURITY INVOKER wrapper over an app
   -- function that needs an active tenant and VIEW_FINANCIAL_DOCUMENTS with MFA; nothing is stored.
   insert into _expected_endpoints (name) values
       ('daily_cash_summary');
   -- F1 (2026-12-20): monthly sales targets and the margin and commission report. SECURITY INVOKER wrappers over
   -- app functions that need an active tenant: the target writer needs MANAGE_USERS with MFA and reach over the
   -- employee; progress shows the caller's own row unless they manage users or hold the finance key; the margin
   -- report needs VIEW_FINANCIAL_DOCUMENTS with MFA.
   insert into _expected_endpoints (name) values
       ('margin_report'),
       ('sales_target_progress'),
       ('set_sales_target');

   insert into _expected_endpoints (name) values
       ('booking_payment_schedule'),
       ('create_instalment_plan');

   -- F1 (2026-12-20): one cancellation with the customer and supplier refunds, and its settlement read. SECURITY
   -- INVOKER wrappers: the action needs RECORD_REFUND with MFA and cancels through advance_booking_item with its own
   -- key; the read masks cost, penalty and result for a caller who may not see cost.
   insert into _expected_endpoints (name) values
       ('cancel_with_supplier_penalty'),
       ('cancellation_settlement');
   ```

   b) replace the line
   ```text
     101,
   ```
   with
   ```text
     110,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 101 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 110 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is 93fc2a8cf919e3d6aca0f300b2f9b715d47d5cbd.

28. Check whether `supabase/tests/88_parent_state_on_every_door_test.sql` contains `-- EIGHTH VERIFIED NON-DEFECT, added 2026-12-20 with F1 item 19`; if so record Already Applied when its Git blob is eccc1db18e618ecbc4ece8bd0a608fca480a2d1b, and otherwise stop and report. Otherwise make exactly this one edit (test 88 records cancel_with_supplier_penalty to refunds as a verified non-defect), each matched once, and change nothing else:

   a) replace the line
   ```text
     'process_lead_sla -> notification_deliveries (leads), process_lead_sla -> notifications (leads), record_lead_interaction -> lead_interactions (leads), record_payment -> payments (invoices), upload_document -> document_links (documents), upload_subscription_payment_proof -> document_links (documents), upload_subscription_payment_proof -> subscription_payment_proofs (documents)',
   ```
   with
   ```text
     -- EIGHTH VERIFIED NON-DEFECT, added 2026-12-20 with F1 item 19 (`20261220130000`).
     -- `cancel_with_supplier_penalty -> refunds (booking_items)` reads the item's status only to decide
     -- whether to cancel it first; it never writes a refund against an item that is not cancelled or
     -- no_show, because it moves the item to cancelled itself through app.advance_booking_item in the
     -- same transaction, under a per-item advisory lock, and both states are terminal in
     -- app.status_transitions (no row leaves them), so the state it saw cannot change under it. A
     -- table-door guard on refunds requiring a cancelled item would be wrong: app.record_refund
     -- legitimately refunds part of a live item. Run down against the catalog, not matched by shape.
     'cancel_with_supplier_penalty -> refunds (booking_items), process_lead_sla -> notification_deliveries (leads), process_lead_sla -> notifications (leads), record_lead_interaction -> lead_interactions (leads), record_payment -> payments (invoices), upload_document -> document_links (documents), upload_subscription_payment_proof -> document_links (documents), upload_subscription_payment_proof -> subscription_payment_proofs (documents)',
   ```

   The resulting file's Git blob is eccc1db18e618ecbc4ece8bd0a608fca480a2d1b.

29. Check whether `supabase/tests/89_finance_periphery_parent_state_test.sql` contains `'cancel_with_supplier_penalty -> refunds (booking_items), create_customer ->`; if so record Already Applied when its Git blob is a3318015fcfd24a21b276116d0d348574054e671, and otherwise stop and report. Otherwise make exactly these 3 edits (test 89 records the same door in the finance periphery), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- THE CLASS, re-derived from the catalog on every run. Nine pairs remain and each is CLASSIFIED,
   ```
   with
   ```text
   -- THE CLASS, re-derived from the catalog on every run. Ten pairs remain and each is CLASSIFIED,
   ```

   b) immediately after the line
   ```text
   --     qualification as qualified_phone_call or qualified_lead (PH8-4), and is session-less.
   ```
   insert
   ```text
   --   SAME-TRANSACTION TERMINAL STATE (1, F1 item 19, 2026-12-20) -- cancel_with_supplier_penalty ->
   --     refunds (booking_items) cancels the item itself before writing its refunds, under a per-item
   --     advisory lock, and cancelled/no_show are terminal; a refunds door guard would wrongly refuse
   --     app.record_refund's partial refund of a live item.
   ```

   c) replace the lines
   ```text
     'create_customer -> customer_identity_signals (customers), map_outcomes_to_conversions -> offline_conversions (leads), record_lead_interaction -> lead_interactions (leads), record_payment -> payment_allocations (payments), record_refund -> refunds (payments), upload_document -> documents (document_versions), upload_subscription_payment_proof -> document_links (subscription_payment_proofs), upload_subscription_payment_proof -> documents (document_versions), upload_subscription_payment_proof -> subscription_payment_proofs (documents)',
     'CLASS GUARD (PAY-1): every app function that reads a CATALOG-CODED parent state and INSERTs into a table `authenticated` can write, where the parent is a real FK parent, either has a table-door guard or is one of these nine classified non-defects. Scope stated honestly: boolean-flag state is NOT covered -- JE-1 is that residual and was found by reading, not by this.');
   ```
   with
   ```text
     'cancel_with_supplier_penalty -> refunds (booking_items), create_customer -> customer_identity_signals (customers), map_outcomes_to_conversions -> offline_conversions (leads), record_lead_interaction -> lead_interactions (leads), record_payment -> payment_allocations (payments), record_refund -> refunds (payments), upload_document -> documents (document_versions), upload_subscription_payment_proof -> document_links (subscription_payment_proofs), upload_subscription_payment_proof -> documents (document_versions), upload_subscription_payment_proof -> subscription_payment_proofs (documents)',
     'CLASS GUARD (PAY-1): every app function that reads a CATALOG-CODED parent state and INSERTs into a table `authenticated` can write, where the parent is a real FK parent, either has a table-door guard or is one of these ten classified non-defects. Scope stated honestly: boolean-flag state is NOT covered -- JE-1 is that residual and was found by reading, not by this.');
   ```

   The resulting file's Git blob is a3318015fcfd24a21b276116d0d348574054e671.

30. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-365 pre-deploy verification.`; if so record Already Applied when its Git blob is 3484df93ac020012950108d7eeb37d64be6ddb09, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state and the suite count: repository and local stack at 295, Platinum Primary verified separately at 288), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 288 migrations** (latest `20261213100000`), ledger `35708ffbda1a3426141dc1c0b542333e`. full-function-surface hash `c01118d48514150df136090b6ac91bdc` (422 functions), structural-surface hash `e3a29a39d395369271a0d428da857c0e` (3,640 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-13. **97 client RPCs**. Suite **213 files / 4430 assertions**.
   ```
   with
   ```text
   Live state: SPEC-365 pre-deploy verification. **Repository and local stack at 295 migrations** (latest `20261220130000`), ledger `7cdaf2d3bdca0bcb8df8c2d60f5e0389`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 288 migrations** (latest `20261213100000`, ledger `35708ffbda1a3426141dc1c0b542333e`), with the seven SPEC-365 migrations absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **106 client RPCs**. Suite **220 files / 4635 assertions**.
   ```

   The resulting file's Git blob is 3484df93ac020012950108d7eeb37d64be6ddb09.

31. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 89 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 295 migrations, latest `20261220130000`, fingerprint `7cdaf2d3bdca0bcb8df8c2d60f5e0389`, 220 files and 4635 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 288, `20261213100000` and `35708ffbda1a3426141dc1c0b542333e`; the seven versions, `pilgrimage_price_caps`, `sales_targets` and the F1 functions absent; certified Primary parity. Preserve the scoped baseline row counts for `payments`, `tenants`, `bookings`, `booking_items`, `quotation_items` and `branches`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 30. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

32. **Apply the seven exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261219100000`, `20261219110000`, `20261220090000`, `20261220100000`, `20261220110000`, `20261220120000` and `20261220130000`. Afterward verify the seven ledger rows; `app.guard_booking_item_finance_gate` and the trigger `booking_items_finance_gate`; `app.provision_tenant` requiring `p_default_currency_code`; `public.pilgrimage_price_caps` with `scope_read`, `scope_insert` and `scope_update`, its two indexes and four triggers; `quotation_items.program_category_code` and the trigger `quotation_items_guard_price_cap`; `public.sales_targets` with `scope_read`, its two indexes and three triggers; `account_statement`, `daily_cash_summary`, `set_sales_target`, `sales_target_progress`, `margin_report`, `booking_payment_schedule`, `create_instalment_plan`, `cancel_with_supplier_penalty` and `cancellation_settlement` in `app` and `public`, with execute on the `app` functions revoked from `public`, `anon` and `authenticated`; the replaced `app.record_payment` and `add_quotation_item`; 89 public tables, 82 catalog types and 686 values; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

33. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 30. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

34. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 32. Set `Last Completed: **SPEC-365: Finance gates, price caps, statements and instalments.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] The finance gate holds on every door into execution, and a tenant is created only with its currency. `check: blob supabase/migrations/20261219100000_finance_gate_on_every_door_and_tenant_currency_required.sql a400a872236dc741664b58314baf9829cad2b640`
- [x] A Hajj or Umrah quotation line above the active ministry cap is refused by the database. `check: blob supabase/migrations/20261219110000_pilgrimage_price_cap_at_quotation.sql d132db3ea7723f2a2687c2ce75d35b807fcfbda7`
- [x] A finance holder reads one account statement per customer or supplier. `check: blob supabase/migrations/20261220090000_account_statement_for_customer_and_supplier.sql 86d7d9870802d09d4fb562002f8e2866b9fbd77b`
- [x] A finance holder reads the money that moved on one Cairo day, per branch. `check: blob supabase/migrations/20261220100000_daily_cash_summary_per_branch.sql 3617b27cab469ee9f28306b1562985228c0f106d`
- [x] A manager sets monthly sales targets; target against actual and the margin report read correctly. `check: blob supabase/migrations/20261220110000_sales_targets_and_margin_report.sql 97ea5852ea2cb33d43c51d3649a599a67328682c`
- [x] A finance holder splits a booking into dated instalments, and a recorded payment carries its booking. `check: blob supabase/migrations/20261220120000_booking_instalment_plans.sql dacb60be5e0c677c60b0e46b348eaa5f432c04a6`
- [x] One action cancels a booking item with the customer refund and the supplier penalty. `check: blob supabase/migrations/20261220130000_cancellation_with_supplier_penalty.sql 717270f38c6e70255079591741e3538a68ddbdf4`
- [x] Test 214 proves the finance gate and the required tenant currency. `check: blob supabase/tests/214_finance_gate_on_every_door_and_tenant_currency_required_test.sql 44d021f03d78992f1167b55e3fbf79e33c877267`
- [x] Test 215 proves the price cap, its refusals and its tenancy. `check: blob supabase/tests/215_pilgrimage_price_cap_at_quotation_test.sql 92d2f2d3f09e31ad3331a458c64bef1c82049f63`
- [x] Test 216 proves the account statement and its refusals. `check: blob supabase/tests/216_account_statement_test.sql 4770db768d42b96f45100ba43ca55e84596784f2`
- [x] Test 217 proves the daily cash summary and its refusals. `check: blob supabase/tests/217_daily_cash_summary_test.sql feac68d7d7914e8323d3d1cecbc38057a2de6f3c`
- [x] Test 218 proves the targets, the margin report and their refusals. `check: blob supabase/tests/218_sales_targets_and_margin_report_test.sql 6c00e25e1bcfd931f7e1bb103846af8c932fb375`
- [x] Test 219 proves the instalment plans and their refusals. `check: blob supabase/tests/219_booking_instalment_plans_test.sql 90957393793d8e33407af7fd574c18d6ab500279`
- [x] Test 220 proves the cancellation settlement and its refusals. `check: blob supabase/tests/220_cancellation_with_supplier_penalty_test.sql b8c5f73346d529cc0106c1a2173b4f04372881a6`
- [x] The generated database types match the migrations. `check: blob apps/web/src/lib/database.types.ts 952c9e2dbef9bbe8fd77c0efd02b1554318ef0f1`
- [x] The generated API contract matches the migrations. `check: blob reports/master/MASTER_API_CONTRACT.md ebc0c9d1d6804add75a53e668d86714354bef8ea`
- [x] The plan records SPEC-365. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 962c88cb1b5da40fc516fe2f638676041fe20561`
- [x] BOOK-14 and TENANT-2 are recorded fixed. `check: blob reports/master/MASTER_GAP_REGISTER.md 47d126c8fe68790e0b119e3c68d2de41a747bc7e`
- [x] The disposition records 89 of 89 surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 7025157ac8543b03887ea29e69572fa183b8218d`
- [x] The DATABASE smoke expects 89 public tables. `check: blob scripts/verify_database.sql 75f98ff2ab27fb6d5e46ac66f08b40ea6cbdb3b6`
- [x] Test 102 counts 89 tables with RLS. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql a719a5f00d574f13a77bb75f3cc1e524ed9dc7e8`
- [x] Test 10 holds the INSERT ceiling at 61 with pilgrimage_price_caps named. `check: blob supabase/tests/10_grant_model_test.sql b4ea847325ffc0dac92a1eb07750bbf68f36898b`
- [x] Test 137 follows a payment that carries its booking. `check: blob supabase/tests/137_conversion_sources_reach_the_pipeline_test.sql f606b069b793add17a225913fd583e51dca9868e`
- [x] Test 187 names 61 member-insertable tables. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql 387710db4af13236411550402e8bfb932922655a`
- [x] Test 195 refuses a caller with no active tenant on the nine new functions. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql b6faa7ecc714413ca10e5d86b3df10b3ac645531`
- [x] Test 35 provisions its tenant with a currency. `check: blob supabase/tests/35_subscription_write_gate_test.sql e1104c4d8756d8bcbee249a42a19e86690f73226`
- [x] Test 53 lists the nine new endpoints. `check: blob supabase/tests/53_api_surface_test.sql 93fc2a8cf919e3d6aca0f300b2f9b715d47d5cbd`
- [x] Test 88 records the cancellation door as a verified non-defect. `check: blob supabase/tests/88_parent_state_on_every_door_test.sql eccc1db18e618ecbc4ece8bd0a608fca480a2d1b`
- [x] Test 89 records the cancellation door in the finance periphery. `check: blob supabase/tests/89_finance_periphery_parent_state_test.sql a3318015fcfd24a21b276116d0d348574054e671`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The root package manifest is unchanged. `check: same package.json @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The root lockfile is unchanged. `check: same package-lock.json @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @4adba84ae72f759416635827f4970fd3e7e8ecce`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **220 files / 4635 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; BOOK-14 and TENANT-2 are fixed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-20 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 4adba84ae72f759416635827f4970fd3e7e8ecce and every source anchor matched there; Draft allocated as a963d7d and approved as e3d74ae with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261219100000_finance_gate_on_every_door_and_tenant_currency_required.sql` edited exactly as the step states; blob a400a872236dc741664b58314baf9829cad2b640 (117 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261219110000_pilgrimage_price_cap_at_quotation.sql` edited exactly as the step states; blob d132db3ea7723f2a2687c2ce75d35b807fcfbda7 (256 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261220090000_account_statement_for_customer_and_supplier.sql` edited exactly as the step states; blob 86d7d9870802d09d4fb562002f8e2866b9fbd77b (176 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/migrations/20261220100000_daily_cash_summary_per_branch.sql` edited exactly as the step states; blob 3617b27cab469ee9f28306b1562985228c0f106d (113 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/migrations/20261220110000_sales_targets_and_margin_report.sql` edited exactly as the step states; blob 97ea5852ea2cb33d43c51d3649a599a67328682c (314 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/migrations/20261220120000_booking_instalment_plans.sql` edited exactly as the step states; blob dacb60be5e0c677c60b0e46b348eaa5f432c04a6 (289 insertions, 0 deletions (created)).
- Step 8 Applied: `supabase/migrations/20261220130000_cancellation_with_supplier_penalty.sql` edited exactly as the step states; blob 717270f38c6e70255079591741e3538a68ddbdf4 (225 insertions, 0 deletions (created)).
- Step 9 Applied: `supabase/tests/214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` edited exactly as the step states; blob 44d021f03d78992f1167b55e3fbf79e33c877267 (156 insertions, 0 deletions (created)).
- Step 10 Applied: `supabase/tests/215_pilgrimage_price_cap_at_quotation_test.sql` edited exactly as the step states; blob 92d2f2d3f09e31ad3331a458c64bef1c82049f63 (235 insertions, 0 deletions (created)).
- Step 11 Applied: `supabase/tests/216_account_statement_test.sql` edited exactly as the step states; blob 4770db768d42b96f45100ba43ca55e84596784f2 (211 insertions, 0 deletions (created)).
- Step 12 Applied: `supabase/tests/217_daily_cash_summary_test.sql` edited exactly as the step states; blob feac68d7d7914e8323d3d1cecbc38057a2de6f3c (161 insertions, 0 deletions (created)).
- Step 13 Applied: `supabase/tests/218_sales_targets_and_margin_report_test.sql` edited exactly as the step states; blob 6c00e25e1bcfd931f7e1bb103846af8c932fb375 (244 insertions, 0 deletions (created)).
- Step 14 Applied: `supabase/tests/219_booking_instalment_plans_test.sql` edited exactly as the step states; blob 90957393793d8e33407af7fd574c18d6ab500279 (209 insertions, 0 deletions (created)).
- Step 15 Applied: `supabase/tests/220_cancellation_with_supplier_penalty_test.sql` edited exactly as the step states; blob b8c5f73346d529cc0106c1a2173b4f04372881a6 (246 insertions, 0 deletions (created)).
- Step 16 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 952c9e2dbef9bbe8fd77c0efd02b1554318ef0f1 (114 insertions, 5 deletions).
- Step 17 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob ebc0c9d1d6804add75a53e668d86714354bef8ea (12 insertions, 1 deletions).
- Step 18 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 962c88cb1b5da40fc516fe2f638676041fe20561 (3 insertions, 1 deletions).
- Step 19 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 47d126c8fe68790e0b119e3c68d2de41a747bc7e (5 insertions, 1 deletions).
- Step 20 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 7025157ac8543b03887ea29e69572fa183b8218d (9 insertions, 5 deletions).
- Step 21 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 75f98ff2ab27fb6d5e46ac66f08b40ea6cbdb3b6 (7 insertions, 3 deletions).
- Step 22 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob a719a5f00d574f13a77bb75f3cc1e524ed9dc7e8 (2 insertions, 2 deletions).
- Step 23 Applied: `supabase/tests/10_grant_model_test.sql` edited exactly as the step states; blob b4ea847325ffc0dac92a1eb07750bbf68f36898b (13 insertions, 4 deletions).
- Step 24 Applied: `supabase/tests/137_conversion_sources_reach_the_pipeline_test.sql` edited exactly as the step states; blob f606b069b793add17a225913fd583e51dca9868e (8 insertions, 3 deletions).
- Step 25 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob 387710db4af13236411550402e8bfb932922655a (4 insertions, 4 deletions).
- Step 26 Applied: `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` edited exactly as the step states; blob b6faa7ecc714413ca10e5d86b3df10b3ac645531 (10 insertions, 1 deletions).
- Step 27 Applied: `supabase/tests/35_subscription_write_gate_test.sql` edited exactly as the step states; blob e1104c4d8756d8bcbee249a42a19e86690f73226 (1 insertions, 1 deletions).
- Step 28 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob 93fc2a8cf919e3d6aca0f300b2f9b715d47d5cbd (29 insertions, 2 deletions).
- Step 29 Applied: `supabase/tests/88_parent_state_on_every_door_test.sql` edited exactly as the step states; blob eccc1db18e618ecbc4ece8bd0a608fca480a2d1b (9 insertions, 1 deletions).
- Step 30 Applied: `supabase/tests/89_finance_periphery_parent_state_test.sql` edited exactly as the step states; blob a3318015fcfd24a21b276116d0d348574054e671 (7 insertions, 3 deletions).
- Step 31 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 30, pre-deploy Live state, blob 3484df93ac020012950108d7eeb37d64be6ddb09); Draft Step 33 then replaced that Live state with the verified 295 state, committed blob 365b3ab9c31f53f5a2a1ffd60a344ae021e07cc3 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 31 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 220 files / 4635 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 89 tables and 82/686 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec365/runtime/original-readiness.log, SHA-256 d332470427694b504e2215705f8a9735ebe159ed12b1dbf7df9d8cd333ba7db0); local ledger 295 / 20261220130000 / 7cdaf2d3bdca0bcb8df8c2d60f5e0389, migration blobs and the generated API contract PASS (original-step31-local.log; consistency reported only RECOVER-1); local parity 295 recorded (original-local-parity-295.log, local-target-facts-295.json); Primary read-only preflight 288 / 20261213100000 / 35708ffbda1a3426141dc1c0b542333e at 87 tables, all seven targets absent, MATCH (primary-preflight-step31.log).
- Draft Step 32 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-365-DELEGATED.md, SHA-256 cdc083877294bfa9795ec5249d5b159156c8d756183de2044e107f4ccec1a542; not repeated), the seven migrations 20261219100000 to 20261220130000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (7/7 MATCH, gate2-transcription-md5.log, SHA-256 9eeaa41ec7fa7b35a3312f08142e55b6c3a25fb28c81ab78a7b2bab3784ee9b2); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 1ea773722b2608d7eb5696882cff8c070d253b6d47a1101d222707059d411ecd), guards passed; post-deploy ledger 295 / 20261220130000 / 7cdaf2d3bdca0bcb8df8c2d60f5e0389, the target facts equal local-target-facts-295.json in every field but read time and rows (Primary rows 0), and all ten ACL parity surfaces plus combined 333780f1beb5e9c1cba65230b3d197ca (3735) and functions 9ff4df1d8d7bacb83b65821b5edc682e (444) equal the local 295 state (original-primary-postdeploy-read.log, PRIMARY POST-DEPLOY READ PASS). Founder Secondary untouched.
- Draft Step 33 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 295-entry ledger read from Primary at 2026-12-20 19:22:22 UTC at the Approve commit (fingerprint 7cdaf2d3bdca0bcb8df8c2d60f5e0389), function surface 9ff4df1d8d7bacb83b65821b5edc682e (444) and structural surface 333780f1beb5e9c1cba65230b3d197ca (3735) with all ten section hashes, blob 4738d0a70d15bff049a2190a4fd6ff809939cb34 (17 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 220 / 4635; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step33.log; the first attempt with the local stack down is kept as original-step33-attempt1-docker-down.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-20 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-365 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner order to add the features before the hosted launch (owner-2026-12-19-features-before-hosted-launch.txt, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823) with more-features (SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F), more-features-worth-it (SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763), features-improve-refine (SHA-256 FDE568863F1D7E3B9EA88CFAB61B52A3933826C0077AD37AF705DC2EF8703A95), ok-go-ahead (SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41) and the simplicity rule set-aside-heavy-keep-simple (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-365.md (SHA-256 456B0F9527C777B0B50E251F30112B8E2AD9472D6C33DBDF5287BFA5D24185A8). Exact Draft SHA-256 6163AD7EDE517EA563DD556EF2C388E5D8F19FF38C3299E491ABFF48E2198F63, Git blob 1b411ba911e44ff94dabfed516862f6d305d64d8, CRM baseline 4adba84 (SPEC-364 Complete). Seven migrations 20261219100000 to 20261220130000: finance gate on every door and tenant currency required, Hajj/Umrah price cap at quotation, customer and supplier account statement, daily cash summary per branch, sales targets and margin report, booking instalment plans, cancellation with supplier penalty; record_payment sets payments.booking_id; no new permission key, no secret. Fresh-reset suite 220 files 4635 assertions twice; verify_database PASS; verify_api_end_to_end 86 of 86; final-tree consistency RECOVER-1 and two named pointer lines accepted as SPEC-357; native isolated Approve 671fb82, implement refused only by RECOVER-1, criterion checks 41 of 41 on the rehearsal tree (sandbox-criteria.log SHA-256 8AF374B26958F79A08B4A8804A26E6FA4222AAE6266093B28283F488D31643F2). Gate 1 only; Gate 2 is decided in its own record under the standing Gate 2 words (SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE) only after the Step 14 readiness passes. Immediately before allocation the hash, the Draft blob 1b411ba911e44ff94dabfed516862f6d305d64d8, all 16 source anchors, the baseline HEAD 4adba84ae72f759416635827f4970fd3e7e8ecce against refreshed origin/main 4adba84ae72f759416635827f4970fd3e7e8ecce and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as a963d7d. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft 6163AD7EDE517EA563DD556EF2C388E5D8F19FF38C3299E491ABFF48E2198F63, allocated blob 1b411ba911e44ff94dabfed516862f6d305d64d8, the 30 literal outputs (seven F1 migrations: the finance gate on every door and tenant currency required, the Hajj/Umrah price cap at quotation, the account statement, the daily cash summary, sales targets and the margin report, booking instalment plans and cancellation with a supplier penalty; the seven new pgTAP tests 214 to 220 and the nine updated tests 10, 35, 53, 88, 89, 102, 137, 187 and 195; scripts/verify_database.sql; the regenerated database types and the regenerated generated API contract; the four master registers and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 11 unchanged files and the declared scope verified; the seven migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guards, the readiness self-test, the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt f680695c5f535711aa6704790185eb9243a42c18240a841715b04c311452934b, finishHead cffa975ea99fd285d076222dc8ff71d45ad4454f, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt f680695c5f535711aa6704790185eb9243a42c18240a841715b04c311452934b and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 4adba84ae72f759416635827f4970fd3e7e8ecce (SPEC-364 Complete and released with SPEC-363; CRM main at 4adba84).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-12-19 ~11:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-set-aside-heavy-keep-simple.txt`, SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932: set aside a resource-heavy feature and move on; keep everything simple, without complex security or isolation measures.
- 2026-12-19 ~04:16 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-ok-go-ahead.txt`, SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41: go ahead with the Next list ending SPEC-363, then F1, F2 and F3.
- 2026-12-19 ~02:10 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-features-improve-refine.txt`, SHA-256 FDE568863F1D7E3B9EA88CFAB61B52A3933826C0077AD37AF705DC2EF8703A95: more features to improve, enhance and refine.
- 2026-12-19 ~02:05 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-more-features-worth-it.txt`, SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763: add more features as they are worth it, earned and simplified.
- 2026-12-19 ~01:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-more-features.txt`, SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F: the owner likes the proposed features and allows more.
- 2026-12-19 ~00:50 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-features-before-hosted-launch.txt`, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823: add passport and visa reminders, a Hajj and Umrah price cap at quoting, group bookings, supplier statements, a daily cash close per branch, a day agenda, WhatsApp and other features before the hosted launch.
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

The decisions are Workbench `data/records/batch6/fe4/spec365/DECISION-SPEC-365.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec365/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `apps/web/src/lib/database.types.ts` | `88e2d42279ec580d6ef33d9de327057bd1862351` |
| `reports/master/MASTER_API_CONTRACT.md` | `d7a68025cece43f633b9442cfa41f09c501dbde0` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `3b23679460b24dc465f0c7c5887504a1d01c017a` |
| `reports/master/MASTER_GAP_REGISTER.md` | `3c63df7ad47273a19df10e81f42ddca73419eeaf` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `ad53dc05303b03ad3357ce9cf224561afa0e1714` |
| `scripts/verify_database.sql` | `c485ef5da8026d92a67fc377e82651590ff6be20` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `47a5285d1243a01e3792d2e69fcacf5c406787a9` |
| `supabase/tests/10_grant_model_test.sql` | `bb53228b33282c019860d7488a2c322a95058e14` |
| `supabase/tests/137_conversion_sources_reach_the_pipeline_test.sql` | `df3036cf29a75e408c90cf33f9fe62506d1b32b8` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf` |
| `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` | `e18dadc093b8ec000e75242f92bc204a58c289fd` |
| `supabase/tests/35_subscription_write_gate_test.sql` | `ef904821c6cc537b15dd975f0cd12b85e3398d8d` |
| `supabase/tests/53_api_surface_test.sql` | `f7680dd9e592927de643753a62010210f540a3c1` |
| `supabase/tests/88_parent_state_on_every_door_test.sql` | `bb90b7ee49122368e817b19096e56a04db651f86` |
| `supabase/tests/89_finance_periphery_parent_state_test.sql` | `fa42524742b9dc4c9a43627fd5b67a5c0120151b` |
| `_ORVION_CANONICAL/manifest.md` | `4d58de46e452dba7703a25902b88e0b044c2cc96` |
