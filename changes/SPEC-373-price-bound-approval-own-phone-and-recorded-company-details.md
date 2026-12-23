# Change Request — SPEC-373

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[ ] Complete
[x] Cancelled

## Objective

An approval of a low price holds only for the selling amount, cost and currency it was asked for; the person who manages a booking item can withdraw its pending request; a person changes their own phone number; a deactivation carries its reason; the company's name, legal name, phone and e-mail change through one recorded function; and the hosted database checks use ports that outgoing connections do not take.

## Business Reason

On the released database a request made at one price can be approved after the price was changed, so a manager can approve a price nobody reviewed. The operator who asked for an approval cannot take the request back, although ADR-0020 and SPEC-082 give them that right. A person cannot correct their own phone number, a deactivation leaves no reason, and a change of the company's details leaves no record of the old and new values.

## Risks

The two migrations change live objects:
- `20261223090000`: the new columns `requested_selling_amount`, `requested_cost_amount` and `requested_currency_code` of `public.approval_requests` with two checks and one foreign key; the column grant of that table, which hides the requested cost from clients; the trigger `approval_requests_bind_price` with `app.bind_finance_approval_price`; `app.guard_approval_request_decision`, `app.guard_booking_item_financials`, `app.request_finance_approval` and `app.review_finance_approval`; and the helper `app.close_withdrawn_finance_request`;
- `20261223100000`: two event values; `app.guard_membership_authority` and `app.emit_membership_change`; `set_my_phone` and `update_company_details`; `set_user_active`, whose two-argument form is dropped and recreated with an optional reason; the update grant of `public.tenants`, narrowed to five columns; and the trigger `tenants_emit_details_change` with `app.emit_company_details_change`.

`app.guard_booking_item_financials` judges every write of a booking item. Only its approval block changes: a withdrawal of the item's own pending request is accepted from the operator of that item, and the full suite proves that the rest is unchanged. `app.close_withdrawn_finance_request` runs with the owner's rights, so it asks for the permission itself and closes only a pending finance request of an item the caller may manage.

It moves pinned facts:
- the catalog keeps 82 types and goes from 693 to 695 values (`scripts/verify_database.sql`); the 95 public tables, 78 permissions and 323 `role_permissions` rows stay;
- test 195 grows from plan 103 to 105 with two no-tenant refusals; test 53 lists two new endpoints and its positive control goes from 131 to 133.

No row is rewritten and no table or column is dropped. A request made before the first migration carries no price: it can be rejected or replaced, not approved. Primary holds no approval request.

Known limits, Workbench `data/records/batch6/fe4/spec373/DECISION-SPEC-373.md` item 12: a price changed after its approval, and still above the company minimum, keeps the approval (owner: the project owner; trigger: the project owner's answer; containment: below the minimum the approval is cleared); the screens for own phone, the reason and the company details come in the next screens contract (owner Claude; trigger: that contract; containment: the database refuses correctly and the released screens keep working); 21 older lines of `app.guard_booking_item_financials` have no test that notices their removal (owner Claude; trigger: the money part of the pre-launch review; containment: released behaviour is unchanged).

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-372 (Complete and released at 597fef57d0e084971053f22b4f57b3df1851819a), `app.authorize`, the permission tables, the finance approval functions, the booking item guard, the membership guard and the `events` table. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-373-price-bound-approval-own-phone-and-recorded-company-details.md`
- `supabase/migrations/20261223090000_an_approval_holds_for_the_price_reviewed.sql`
- `supabase/migrations/20261223100000_own_phone_deactivation_reason_and_logged_company_details.sql`
- `supabase/tests/228_an_approval_holds_for_the_price_reviewed_test.sql`
- `supabase/tests/229_own_phone_deactivation_reason_and_company_details_test.sql`
- `supabase/tests/53_api_surface_test.sql`
- `supabase/tests/132_tenant_row_authority_test.sql`
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`
- `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql`
- `scripts/verify_database.sql`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `apps/web/messages/en.json`
- `apps/web/messages/ar.json`
- `apps/web/src/lib/activity.ts`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `.github/workflows/migration-ci.yml`
- `.github/workflows/web-ci.yml`
- `.github/workflows/orvion-acceptance.yml`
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
- `package.json`
- `package-lock.json`
- `apps/web/package-lock.json`

Founder Secondary, `supabase config push`, hosting, Edge Function secrets, spend, keys, any production integration, conversion transport, OD-5, the sign-in lockout policy, n8n and any owner decision beyond the delegation are out of scope.

## Required Reading

- `CR_LIFECYCLE.md` sections 4–9; `ENGINEERING_METHOD.md` sections 2, 4 and 5.
- `reports/master/MASTER_GAP_REGISTER.md`.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `approval_requests`, `booking_items`, `users`, `tenants` and `events` rows.
- `reports/master/MASTER_API_CONTRACT.md`.
- `_ORVION_CANONICAL/27_event_catalog.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`.
- ADR-0020 in `reports/architecture-decision-records.md`.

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

Pass 1 Design: Twenty-three literal steps, each file bound by its exact Git blob, then four closing steps:
- `supabase/migrations/20261223090000_an_approval_holds_for_the_price_reviewed.sql`: an approval holds for the price it was asked for, and the operator of the item can withdraw its request (`382171cb8f75f543d2482187da2f69b3f6c4ceb1`).
- `supabase/migrations/20261223100000_own_phone_deactivation_reason_and_logged_company_details.sql`: own phone, deactivation reason and logged company details (`d8da433d8b3165359d7569f3417d782780491872`).
- `supabase/tests/228_an_approval_holds_for_the_price_reviewed_test.sql`: test 228: the price-bound approval and the withdrawal (`23db30e2b38c99d7ff8222c524863695ee5dd0d8`).
- `supabase/tests/229_own_phone_deactivation_reason_and_company_details_test.sql`: test 229: own phone, deactivation reason and company details (`35f2bfca610433603185d592677a021de5c99ff8`).
- `supabase/tests/53_api_surface_test.sql`: test 53: the two new endpoints (`98fd295746cc19861260f4a7c3c14bc474c6855b`).
- `supabase/tests/132_tenant_row_authority_test.sql`: test 132: the authority over the company row after the narrowed update (`24c5e6cb6b888e9c7e5db1b9f58375d145b0e283`).
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`: test 195: two more refusals without an active tenant (`23bb39f290056450b7010a41f6df7d76416c56f4`).
- `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql`: test 197: the other approval type is prepared as its own row (`f125262ad0d0f573545b4aae8bc075363ce851ba`).
- `scripts/verify_database.sql`: the DATABASE smoke: 695 catalog values (`37a2742ba436e1afd2b17d867d62de8b47f472c2`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the two new events (`df8bdcdacd07512f27c5b4d6a2aca982858a7a89`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: canon 28: who may do the new writes (`c6ce34297e46de619b85ce21c131ac29767f20f4`).
- `apps/web/messages/en.json`: the English labels of the two new events (`46f79725dc34f79b702570b526f1057af05f2789`).
- `apps/web/messages/ar.json`: the Arabic labels of the two new events (`3465a49ea053d0e4e6520c6985c113665e955629`).
- `apps/web/src/lib/activity.ts`: the company as a record kind of the activity log (`5bfe78122ef9a45f932e703fba16311dc4635cdc`).
- `apps/web/src/lib/database.types.ts`: the generated types (`694d65cd16c8a2aee2e95dd090dc3af8b9a45f15`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract, 129 endpoints (`7325e5a7e710b1646065dc2a82e13bd583a116d6`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register: the gaps this contract closes (`a67dba9a2a2a2be0827437ff3efbffcdf99f5d57`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the surface disposition of the changed tables (`21546f0eed0f94c99b11d8ef2380566d6e48be4a`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the dated plan entry (`8302ab9517576f748cedd8e9e9ab2311dbe84326`).
- `.github/workflows/migration-ci.yml`: Migration CI: local ports below the range of outgoing connections (`51fbf536cf25d6c6050666362d4b0f3a6bebcbbb`).
- `.github/workflows/web-ci.yml`: Web CI: the same local ports (`6e08485392759bc6c7543443f07772c1c272ac2d`).
- `.github/workflows/orvion-acceptance.yml`: ORVION acceptance: the same local ports (`2bf3b63a4ee556e35e7e5b2ccd43c2d031db0f8b`).
- `_ORVION_CANONICAL/manifest.md`: the manifest: the active contract, 304 migrations and the measured suite (`691194601f4148d2116d670f9f40d35cf641ed76`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec373/DECISION-SPEC-373.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- clearing the approval on every change of the price (decision item 10);
- a check only in the screen, which a direct call passes by (decision item 10);
- giving `APPROVE_FINANCE` to sellers so that they can withdraw (decision item 10);
- a second table for the approved price (decision item 10).

Other design choices:
- the price is written by a trigger, never by the client, and the requested cost is not readable by a client (decision item 3);
- the comparison runs under the row lock of the item, so an edit and a review cannot pass each other in either commit order (decision item 2);
- a rejection is always possible, whatever happened to the price (decision item 2);
- `set_user_active` is recreated with a default for the reason, because two overloads would be ambiguous (decision item 6);
- the activity log says which details of a person changed, never their values; for the company it keeps the old and new values (decision item 7);
- no backfill, because Primary holds no approval request (decision item 11);
- the hosted jobs keep their steps and only move the local ports below 32768 (decision item 9).

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-23.

Mutation evidence per item, on the local stack, recorded in Workbench `data/records/batch6/fe4/spec373/DECISION-SPEC-373.md` item 13:
- the price migration: 243 mutants; test 228 kills 136, 77 survive it and 30 are invalid; older tests kill part of the 77, and each of the 35 lines that stay alive is named in the record;
- the second migration: 144 mutants; test 229 kills 118, 23 survive it and 3 are invalid; older tests kill 19 of the 23, and the last four are equivalent.

On the local stack at `dbnext` over `597fef5`, 2026-12-23, item 13:
- the reset exits 0 and the full pgTAP suite passes twice at 229 files and 5302 assertions;
- the DATABASE smoke passes at 95 tables with 82 catalog types and 695 values;
- the HTTP end-to-end check reports 86 passed and 0 failed;
- the generated types equal the committed file;
- the released gap, a request approved after its price changed, is refused in both commit orders;
- repository consistency reports only the missing contract file and RECOVER-1 before this contract and the Primary rows exist.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-23 at 12:35 UTC (`primary-preflight-read.log`):
- the ledger reads 302, `20261222120000`, `848d7db18225719d24f45e93f53dadce`, with 95 public tables;
- no migration at or after `20261223000000` and none of the new functions, columns, triggers or event codes is present;
- 82 catalog types and 693 values, 78 permissions and 323 role permissions;
- 0 rows in `tenants`, `users`, `events`, `booking_items`, `approval_requests` and `tenant_settings`.

Recheck live at the deployment boundary.

Selected Version: SPEC-373; selected: the next unreserved number after SPEC-372, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| The finance approval request, its price and its review | Booking item writers; holders of `APPROVE_FINANCE`; the web approval forms | WRITE | Test 228 proves the binding, the refusals and the withdrawal; the public signatures are unchanged. |
| `app.guard_booking_item_financials` | Every write of a booking item | WRITE | Only the approval block changes; the full suite passes. |
| Column privileges of `approval_requests` | Every client read of that table | WRITE | Test 228 proves that the requested cost is refused and the other columns stay readable. |
| Own phone and the membership guard | Every member; holders of `MANAGE_USERS` | WRITE | Test 229 proves the own phone and that every other column is still refused. |
| `set_user_active` with an optional reason | Holders of `MANAGE_USERS`; the web member page | WRITE | A call with two arguments keeps working; test 229 proves the reason in the event. |
| Company details and the update grant of `tenants` | Holders of `MANAGE_TENANT_SETTINGS` | WRITE | Tests 132 and 229 prove the narrowed update, the function and the record. |
| Catalog values and event codes | Canon 27; web labels and the activity log | WRITE | 695 values; both languages and `activity.ts` know the two events. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0. |
| No-tenant refusals and the API surface | Tests 195 and 53 | WRITE | Two new refusals and two new endpoints. |
| The preparation of a refused approval type | Test 197 | WRITE | The type of a request can no longer be changed, so the test prepares its own row; its refusal is unchanged. |
| The ports of the hosted database jobs | `migration-ci.yml`, `web-ci.yml` and `orvion-acceptance.yml` | WRITE | Eleven added lines each; no step, trigger or permission of a job changes. |
| Tenant isolation, the other column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 229 files and 5302 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | The closed gaps are recorded, 95 of 95 disposition rows, a dated plan entry. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins and every script except `verify_database.sql` | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 25 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 24 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 26 | Step 27 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 24 | Step 25 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 25 | Step 26 | Step 27 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.authorize`, the booking item guard, the finance approval functions, the membership guard, the `events` table, row-level security and the column grants.

Added Property: a finance approval is given only for the selling amount, cost and currency it was asked for; the type, item and price of a request cannot be changed; the operator of an item withdraws only that item's own pending request; a person changes only their own phone number; the company's details change only with `MANAGE_TENANT_SETTINGS` and are recorded with their old and new values.

Causal Negative: each killed mutation of item 13 above fails its own test; with the migrations the two new tests pass.

Positive Test Design: an eligible price is requested, reviewed unchanged and approved, and the item and the request agree; the operator who asked withdraws the request and may ask again; a person changes their own phone; a member is deactivated with and without a reason; the company's details change and the record shows both values.

Negative Test Design:
- a changed selling amount, cost or currency is refused at approval and the request stays pending;
- a price written by the client is replaced, and a later change of the item, type or price of a request is refused;
- the withdrawal is refused for an item that is not assigned to the caller, for another company and for a request that is no longer pending;
- a member without the key is refused;
- a caller with no active tenant is refused on the two new functions (test 195);
- a person cannot change another person's phone or any other column of their own row through the new path;
- the other columns of the company row are refused to a client;
- `anon` is refused.

Non-Empty Population Obligation: Before testing the refusals, each new test creates the tenant, members, bookings, items and requests its refusals touch, and a second tenant where it tests tenancy.

Mutation Obligation: as item 13 above; every new refusal has a mutant that its test kills, except the lines named in the records of item 13.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the two ledger rows, the three columns with their checks and foreign key, the two new triggers and every new or changed function;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261223090000_an_approval_holds_for_the_price_reviewed.sql` contains `approval_requests_bind_price`; if so record Already Applied when its Git blob is 382171cb8f75f543d2482187da2f69b3f6c4ceb1, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (an approval holds for the price it was asked for, and the operator of the item can withdraw its request), and change nothing else:

   ```text
   -- =================================================================================================
   -- An approval holds for the price that was reviewed
   --
   -- FOUND (read at 597fef5): a finance approval request named a booking item and no price. The review read
   -- the item without holding it, so a price changed after the request, or while the reviewer was deciding,
   -- was approved unseen: the decision said "approved" for an amount nobody had asked about.
   --
   -- WHAT CHANGES:
   --   1. A finance request carries the selling amount, the cost and the currency of its item at the moment it
   --      is made. The database takes them from the item; whatever a client sends is overwritten.
   --   2. Approving compares them with the item, which is held for the decision. Any difference refuses the
   --      approval (23514): nothing is approved, nothing is locked, no event is written. The guard is the row
   --      trigger, so the RPC and a direct table update meet the same rule.
   --   3. Asking again after a price change replaces the waiting request: it is cancelled, with its own event,
   --      and the new one carries the new price. Asking again for the same price is refused as before.
   --   4. The item, the type and the price of a request never change afterwards.
   --   5. The cost stays private: nobody reads `requested_cost_amount` through the API. The selling amount and
   --      the currency are what every reader of the request already sees on the item.
   --   6. Whoever may ask for an item may withdraw the waiting request again, as ADR-0020 and SPEC-082 decided.
   --      FOUND (executed at 597fef5): the withdrawal asked for CREATE_BOOKING_ITEM, but the item guard and the
   --      request policy both asked for APPROVE_FINANCE as well, so only the owner and the CEO could do it.
   --
   -- WHY THE REPLACEMENT IS IN A DEFINER TRIGGER: a seller may ask but may not update a finance request
   -- (scope_update needs APPROVE_FINANCE), and may not read the cost the comparison needs.
   --
   -- WHY THE WITHDRAWAL IS A DEFINER FUNCTION AND NOT A POLICY: a policy that let a seller update the request
   -- would let the same statement rewrite its reason, its payload and who asked. The function closes the
   -- request and changes nothing else.
   --
   -- NOT CHANGED: rejecting or cancelling a request made for an older price, the zero-price and free-service
   -- rules, the smallest-profit rule, who may ask, approve or reject, every policy, and both RPC signatures. Writers without a session (migrations, seeds, maintenance) pass the decision guard as before.
   -- A request made before this migration carries no price, so it can be rejected or replaced, not approved.
   -- =================================================================================================

   alter table public.approval_requests
       add column requested_selling_amount numeric(19, 4),
       add column requested_cost_amount numeric(19, 4),
       add column requested_currency_code text
           references public.currencies (code) on delete restrict on update no action,
       add constraint approval_requests_no_nan_check
           check (requested_selling_amount is distinct from 'NaN'::numeric
                  and requested_cost_amount is distinct from 'NaN'::numeric),
       -- A price without its currency says nothing: the three are kept together or not at all.
       add constraint approval_requests_price_complete_check
           check ((requested_currency_code is null) = (requested_selling_amount is null)
                  and (requested_currency_code is null) = (requested_cost_amount is null));

   comment on column public.approval_requests.requested_selling_amount is
       'Finance requests only: the selling amount of the booking item when approval was asked. Set by the database.';
   comment on column public.approval_requests.requested_cost_amount is
       'Finance requests only: the cost of the booking item when approval was asked. Set by the database; not readable through the API.';
   comment on column public.approval_requests.requested_currency_code is
       'Finance requests only: the currency of the booking item when approval was asked. Set by the database.';

   -- -------------------------------------------------------------------------------------------------
   -- The cost is not readable: every other column keeps the read it had.
   -- -------------------------------------------------------------------------------------------------
   revoke select on public.approval_requests from authenticated;
   grant select (
       id, tenant_id, approval_type_code, approval_status_code, requested_by, reviewed_by,
       related_entity_type, related_entity_id, booking_item_id, document_id, requested_at, reviewed_at,
       reason, rejection_reason, payload, requested_selling_amount, requested_currency_code
   ) on public.approval_requests to authenticated;

   -- -------------------------------------------------------------------------------------------------
   -- A finance request takes its price from the item, once
   -- -------------------------------------------------------------------------------------------------
   create function app.bind_finance_approval_price()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   declare
       v_item record;
       v_old record;
       v_actor uuid;
   begin
       if tg_op = 'UPDATE' then
           if (select auth.uid()) is not null
              and (new.requested_selling_amount is distinct from old.requested_selling_amount
                   or new.requested_cost_amount is distinct from old.requested_cost_amount
                   or new.requested_currency_code is distinct from old.requested_currency_code
                   or ('finance_execution_approval' in (old.approval_type_code, new.approval_type_code)
                       and (new.booking_item_id is distinct from old.booking_item_id
                            or new.approval_type_code is distinct from old.approval_type_code))) then
               raise exception 'the booking item, the type and the price of an approval request cannot be changed'
                   using errcode = '23514';
           end if;
           return new;
       end if;

       new.requested_selling_amount := null;
       new.requested_cost_amount := null;
       new.requested_currency_code := null;

       -- Another company's row is left to the policies that refuse it: nothing of it is read or held here.
       if new.approval_type_code is distinct from 'finance_execution_approval'
          or new.booking_item_id is null
          or ((select auth.uid()) is not null
              and new.tenant_id is distinct from (select app.current_tenant_id())) then
           return new;
       end if;

       select bi.selling_amount, bi.cost_amount, bi.currency_code
         into v_item
       from public.booking_items bi
       where bi.id = new.booking_item_id and bi.tenant_id = new.tenant_id
       for update;
       if not found then
           return new;
       end if;

       new.requested_selling_amount := v_item.selling_amount;
       new.requested_cost_amount := v_item.cost_amount;
       new.requested_currency_code := v_item.currency_code;

       if new.approval_status_code is distinct from 'pending' then
           return new;
       end if;

       select u.id into v_actor
       from public.users u
       where u.auth_user_id = (select auth.uid()) and u.tenant_id = new.tenant_id;

       -- A request waiting for another price (or made before prices were kept) gives way to this one.
       for v_old in
           update public.approval_requests ar
           set approval_status_code = 'cancelled',
               reviewed_by = v_actor,
               reviewed_at = now()
           where ar.booking_item_id = new.booking_item_id
             and ar.tenant_id = new.tenant_id
             and ar.approval_type_code = 'finance_execution_approval'
             and ar.approval_status_code = 'pending'
             and (ar.requested_selling_amount is distinct from v_item.selling_amount
                  or ar.requested_cost_amount is distinct from v_item.cost_amount
                  or ar.requested_currency_code is distinct from v_item.currency_code)
           returning ar.id
       loop
           perform app.record_event(
               new.tenant_id, 'finance_approval_cancelled', 'booking_item', new.booking_item_id, v_actor,
               'pending', 'cancelled', null,
               jsonb_build_object('approval_request_id', v_old.id,
                                  'approval_type_code', 'finance_execution_approval',
                                  'price_changed', true),
               'warning'
           );
       end loop;

       return new;
   end;
   $$;

   revoke execute on function app.bind_finance_approval_price() from public;

   -- Triggers fire in name order: this one runs before every other guard of the table, and a refusal by any
   -- of them undoes the replacement with the rest of the statement.
   create trigger approval_requests_bind_price
       before insert or update on public.approval_requests
       for each row execute function app.bind_finance_approval_price();

   -- -------------------------------------------------------------------------------------------------
   -- Approving compares the price with the item, which is held for the decision
   -- -------------------------------------------------------------------------------------------------
   create or replace function app.guard_approval_request_decision()
   returns trigger
   language plpgsql
   security definer
   set search_path to ''
   as $$
   declare
       v_parent record;
   begin
       if (select auth.uid()) is null then
           return new;
       end if;
       if new.approval_status_code is not distinct from old.approval_status_code then
           return new;
       end if;
       if old.approval_status_code <> 'pending'
          or new.approval_status_code not in ('approved', 'rejected', 'cancelled') then
           raise exception
               '% -> % is not a permitted transition for approval_requests: a decided request is final',
               old.approval_status_code, coalesce(new.approval_status_code, '(null)')
               using errcode = '23514';
       end if;
       if new.approval_status_code = 'approved' and new.booking_item_id is not null then
           select bi.is_archived as item_archived, bi.base_status_code,
                  bi.selling_amount, bi.cost_amount, bi.currency_code,
                  b.is_archived as booking_archived, b.booking_status_code
             into v_parent
           from public.booking_items bi
           join public.bookings b on b.id = bi.booking_id
           where bi.id = new.booking_item_id
           for update of bi;
           if v_parent.item_archived
              or v_parent.base_status_code in ('cancelled', 'no_show')
              or v_parent.booking_archived
              or v_parent.booking_status_code in ('completed', 'cancelled') then
               raise exception 'cannot approve a request for a terminal/archived booking item or booking'
                   using errcode = '23514';
           end if;
           if new.approval_type_code = 'finance_execution_approval'
              and (v_parent.selling_amount is distinct from new.requested_selling_amount
                   or v_parent.cost_amount is distinct from new.requested_cost_amount
                   or v_parent.currency_code is distinct from new.requested_currency_code) then
               raise exception 'the price has changed since this approval was requested: ask for approval again'
                   using errcode = '23514';
           end if;
       end if;
       return new;
   end;
   $$;

   -- -------------------------------------------------------------------------------------------------
   -- Asking: the item is held, and a changed price asks again
   -- -------------------------------------------------------------------------------------------------
   create or replace function app.request_finance_approval(
       p_booking_item_id uuid,
       p_reason text default null
   )
   returns uuid
   language plpgsql
   security invoker
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_item record;
       v_prev_status text;
       v_request_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       -- Load the item joined to its booking, in-tenant, and hold the item: its price cannot change
       -- between this read and the request that carries it.
       select bi.id,
              bi.base_status_code,
              bi.is_archived           as item_archived,
              bi.finance_approval_status_code,
              b.booking_status_code,
              b.is_archived            as booking_archived
         into v_item
       from public.booking_items bi
       join public.bookings b on b.id = bi.booking_id
       where bi.id = p_booking_item_id and bi.tenant_id = v_tenant
       for update of bi;
       if not found then
           raise exception 'booking item is not in your tenant';
       end if;

       -- Cannot request approval on a terminal/archived item or booking.
       if v_item.item_archived or v_item.base_status_code in ('cancelled', 'no_show') then
           raise exception 'cannot request finance approval on a cancelled/no_show/archived booking item';
       end if;
       if v_item.booking_archived or v_item.booking_status_code in ('completed', 'cancelled') then
           raise exception 'cannot request finance approval on a completed/cancelled/archived booking';
       end if;

       perform app.authorize('CREATE_BOOKING_ITEM');

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       -- One open request at a time for one price. approval_requests_bind_price replaces a waiting request
       -- made for another price; one made for this same price stays, and the one-pending index refuses this.
       begin
           insert into public.approval_requests (
               tenant_id, approval_type_code, approval_status_code,
               requested_by, related_entity_type, related_entity_id,
               booking_item_id, requested_at, reason
           ) values (
               v_tenant, 'finance_execution_approval', 'pending',
               v_actor, 'booking_item', p_booking_item_id,
               p_booking_item_id, now(), p_reason
           ) returning id into v_request_id;
       exception when unique_violation then
           raise exception 'a finance approval request is already pending for this booking item';
       end;

       v_prev_status := v_item.finance_approval_status_code;

       update public.booking_items
       set finance_approval_required = true,
           finance_approval_status_code = 'pending',
           updated_at = now()
       where id = p_booking_item_id;

       perform app.record_event(
           v_tenant, 'finance_approval_requested', 'booking_item', p_booking_item_id, v_actor,
           v_prev_status, 'pending', p_reason,
           jsonb_build_object('approval_request_id', v_request_id,
                              'approval_type_code', 'finance_execution_approval'),
           'info'
       );

       return v_request_id;
   end;
   $$;

   -- -------------------------------------------------------------------------------------------------
   -- Withdrawing: whoever may ask for the item closes its waiting request, and only closes it (ADR-0020)
   -- -------------------------------------------------------------------------------------------------
   create function app.close_withdrawn_finance_request(p_approval_request_id uuid)
   returns void
   language plpgsql
   security definer
   set search_path = ''
   as $$
   begin
       perform app.authorize('CREATE_BOOKING_ITEM');

       update public.approval_requests ar
       set approval_status_code = 'cancelled',
           reviewed_by = app.current_user_id(),
           reviewed_at = now()
       from public.booking_items bi
       where ar.id = p_approval_request_id
         and ar.tenant_id = app.current_tenant_id()
         and ar.approval_type_code = 'finance_execution_approval'
         and ar.approval_status_code = 'pending'
         and bi.id = ar.booking_item_id
         and bi.tenant_id = ar.tenant_id
         and (app.is_my_booking_item(bi.owner_user_id, bi.sales_owner_user_id, bi.operational_owner_user_id)
              or app.has_tenant_wide_read());
       if not found then
           raise exception
               'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)'
               using errcode = 'insufficient_privilege';
       end if;
   end;
   $$;

   comment on function app.close_withdrawn_finance_request(uuid) is
       'Closes one waiting finance approval request for a caller who may ask for its item. Used by '
       'app.review_finance_approval; it changes the status, the reviewer and the time, and nothing else.';

   revoke execute on function app.close_withdrawn_finance_request(uuid) from public;
   grant execute on function app.close_withdrawn_finance_request(uuid) to authenticated;

   -- The item follows its request. The one change below: `pending` to `cancelled` needs the asking authority
   -- instead of APPROVE_FINANCE when no request waits any more, so a direct update cannot leave a request
   -- waiting for an item that says it was withdrawn.
   create or replace function app.guard_booking_item_financials()
   returns trigger
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_scoped boolean;
   begin
       if (select auth.uid()) is null then
           return new;
       end if;

       -- BOOK-5 (202607061500): on UPDATE this reads the PRE-image, and that is the whole repair.
       -- It used to read `new` on both paths, so the statement being judged supplied the answer to the
       -- question: `set owner_user_id = <me>, cost_amount = 555` made `v_scoped` true and the canon-28
       -- scope evaporated. REPRODUCED as an `employee` who holds ENTER_COST and was NOT assigned the
       -- item: the plain cost update was refused, the same update carrying an ownership grab took, and
       -- the ground-truth read as postgres showed 100 -> 555 with ownership seized. That is PAX-3's
       -- draft-1 defect exactly ("the attacker supplies the value it compares"), one table over.
       -- On INSERT there is no pre-image and none is wanted: the creator naming themselves is the
       -- normal act, and it already costs CREATE_BOOKING_ITEM at the table door.
       if tg_op = 'UPDATE' then
           v_scoped := app.is_my_booking_item(old.owner_user_id, old.sales_owner_user_id,
                                              old.operational_owner_user_id)
                       or app.has_tenant_wide_read();
       else
           v_scoped := app.is_my_booking_item(new.owner_user_id, new.sales_owner_user_id,
                                              new.operational_owner_user_id)
                       or app.has_tenant_wide_read();
       end if;

       if tg_op = 'INSERT' then
           if coalesce(new.cost_amount, 0) <> 0 then
               perform app.authorize('ENTER_COST');
               if not v_scoped then
                   raise exception 'ENTER_COST is scoped to items assigned to you (canon 28: assigned)'
                       using errcode = 'insufficient_privilege';
               end if;
           end if;
           -- SPEC-155: `commission_rate` removed from this condition. It is system-derived, so there is
           -- no caller value to authorize -- and leaving it here would demand ENTER_SELLING_PRICE for
           -- every bare item, since the derive trigger now sets it on every INSERT.
           if coalesce(new.selling_amount, 0) <> 0 then
               perform app.authorize('ENTER_SELLING_PRICE');
               if not v_scoped then
                   raise exception 'ENTER_SELLING_PRICE is scoped to items assigned to you (canon 28: assigned)'
                       using errcode = 'insufficient_privilege';
               end if;
           end if;
           if new.cost_locked_at is not null then
               perform app.authorize('APPROVE_FINANCE');
           end if;
           -- FIN-2: an item may be BORN carrying a request. That is the salesperson opening one, not
           -- finance granting one, so it costs the salesperson's permission and their scope. Any other
           -- starting value is a decision recorded at insert time, which only finance may do.
           if new.finance_approval_status_code is not null then
               if new.finance_approval_status_code = 'pending' then
                   perform app.authorize('CREATE_BOOKING_ITEM');
                   if not v_scoped then
                       raise exception
                           'a finance approval request is scoped to items assigned to you (canon 28: assigned)'
                           using errcode = 'insufficient_privilege';
                   end if;
               else
                   perform app.authorize('APPROVE_FINANCE');
               end if;
           end if;
           return new;
       end if;

       -- BOOK-7 (202607061500): a currency change is a change to the MONEY. SUP-4a and CA-2 already
       -- settled that the amount and its currency are one value (canon 30's money standard), so
       -- reinterpreting EGP 100 as USD 100 costs exactly what rewriting the 100 costs -- no more, and
       -- no new permission invented. Only the disjunct is added; the lock and scope logic below is
       -- untouched. REPRODUCED: a finance_manager holding no ENTER_COST changed EGP -> USD on a priced
       -- item and it took.
       --
       -- `coalesce(...) <> 0`, NOT `is not null`, and the draft that used the latter was caught by
       -- re-running the probe: both money columns are NOT NULL DEFAULT 0, so `is not null` is a
       -- tautology and would have charged ENTER_COST for the currency of a bare zero-priced item. The
       -- form used here is the one the INSERT arm above already uses.
       if new.cost_amount is distinct from old.cost_amount
          or (new.currency_code is distinct from old.currency_code
              and coalesce(old.cost_amount, 0) <> 0) then
           if old.cost_locked_at is not null then
               perform app.authorize('EDIT_LOCKED_COST');
           else
               perform app.authorize('ENTER_COST');
               if not v_scoped then
                   raise exception 'ENTER_COST is scoped to items assigned to you (canon 28: assigned)'
                       using errcode = 'insufficient_privilege';
               end if;
           end if;
       end if;

       -- SPEC-155: commission_rate dropped here too; the derive trigger guarantees new = old.
       -- BOOK-7's second half, same reasoning as the cost disjunct above.
       if new.selling_amount is distinct from old.selling_amount
          or (new.currency_code is distinct from old.currency_code
              and coalesce(old.selling_amount, 0) <> 0) then
           perform app.authorize('ENTER_SELLING_PRICE');
           if not v_scoped then
               raise exception 'ENTER_SELLING_PRICE is scoped to items assigned to you (canon 28: assigned)'
                   using errcode = 'insufficient_privilege';
           end if;
       end if;

       -- Locking a cost is, and stays, an approver-only act. It is not a request anybody can raise.
       if new.cost_locked_at is distinct from old.cost_locked_at then
           perform app.authorize('APPROVE_FINANCE');
       end if;

       -- FIN-2, the heart of it. REQUESTING is not APPROVING.
       if new.finance_approval_status_code is distinct from old.finance_approval_status_code then
           if new.finance_approval_status_code = 'pending'
              or (old.finance_approval_status_code = 'pending'
                  and new.finance_approval_status_code = 'cancelled'
                  and not app.has_permission('APPROVE_FINANCE')
                  and not exists (
                      select 1 from public.approval_requests ar
                      where ar.booking_item_id = new.id
                        and ar.approval_type_code = 'finance_execution_approval'
                        and ar.approval_status_code = 'pending')) then
               perform app.authorize('CREATE_BOOKING_ITEM');
               if not v_scoped then
                   raise exception
                       'a finance approval request is scoped to items assigned to you (canon 28: assigned)'
                       using errcode = 'insufficient_privilege';
               end if;
           else
               perform app.authorize('APPROVE_FINANCE');
           end if;
       end if;

       -- BOOK-6 (202607061500): `finance_approval_required` is the flag `advance_booking_item` reads to
       -- BLOCK execution, and it had no writer of any kind on this door -- REPRODUCED: cleared to false
       -- by an actor holding no booking-item permission, which removes the gate entirely.
       --
       -- The authority is READ OUT OF THE RPC SURFACE, not invented (SEC-1b's rule). Measured across
       -- every function that touches this column: `create_booking_item` sets it at birth,
       -- `request_finance_approval` RAISES it under CREATE_BOOKING_ITEM, `advance_booking_item` only
       -- READS it -- and NOTHING lowers it. So raising it is priced at what the RPC charges, and
       -- LOWERING it is refused, because refusing a transition no governed path produces is what this
       -- codebase already does everywhere (BOOK-1, ADMIN-1, FIN-8, QUO-1) and is the conservative
       -- direction: it removes a reach, it never grants one.
       --
       -- This deliberately does NOT decide whether a finance requirement may EVER be withdrawn. That is
       -- a business question, and the answer to it is an RPC someone asks for -- not a silent hole in a
       -- table door. Recorded as BOOK-8.
       -- BOOK-8 (2026-09-09, owner decision). BOOK-6's refusal above this line used to be
       -- unconditional -- "no governed path lowers it" -- and said in its own comment that whether a
       -- requirement may EVER be withdrawn was a business question awaiting an RPC. The owner answered
       -- it: withdrawal is permitted, but only as an explicit, attributed, privileged act.
       --
       -- RAISING is unchanged and still costs CREATE_BOOKING_ITEM. LOWERING now requires ALL of:
       --   * WITHDRAW_FINANCE_APPROVAL -- NOT CREATE_BOOKING_ITEM, which is what raised it;
       --   * a FRESH reason on the same row -- `is distinct from old` matters, or the reason from a
       --     previous withdrawal would silently satisfy the next one;
       --   * the approval not already granted, and the cost not already locked -- past either of those
       --     the history stands and a reversal is a new action, not a withdrawal.
       -- The actor and instant are server-stamped here, so neither door can forge attribution and both
       -- record identical evidence. A BARE lowering is still refused, exactly as BOOK-6 left it.
       if tg_op = 'UPDATE'
          and new.finance_approval_required is distinct from old.finance_approval_required then
           if new.finance_approval_required then
               perform app.authorize('CREATE_BOOKING_ITEM');
           else
               perform app.authorize('WITHDRAW_FINANCE_APPROVAL');

               if old.finance_approval_status_code = 'approved' then
                   raise exception
                       'the finance approval was already granted: withdrawing the requirement now would rewrite that decision'
                       using errcode = 'check_violation';
               end if;
               if old.cost_locked_at is not null then
                   raise exception
                       'the cost is locked: execution has crossed the financial gate, so a reversal is a new auditable action rather than a withdrawal'
                       using errcode = 'check_violation';
               end if;
               if new.finance_approval_withdrawal_reason is null
                  or btrim(new.finance_approval_withdrawal_reason) = ''
                  or new.finance_approval_withdrawal_reason is not distinct from old.finance_approval_withdrawal_reason then
                   raise exception
                       'withdrawing a finance approval requirement requires its own reason'
                       using errcode = 'check_violation';
               end if;

               new.finance_approval_withdrawn_at := now();
               new.finance_approval_withdrawn_by := (select app.current_user_id());
           end if;
       elsif tg_op = 'UPDATE'
             and (new.finance_approval_withdrawal_reason is distinct from old.finance_approval_withdrawal_reason
                  or new.finance_approval_withdrawn_at is distinct from old.finance_approval_withdrawn_at
                  or new.finance_approval_withdrawn_by is distinct from old.finance_approval_withdrawn_by) then
           -- The evidence of a withdrawal is not editable on its own: the reason a financial gate was
           -- removed cannot be rewritten afterwards, and attribution cannot be forged.
           raise exception 'finance approval withdrawal evidence is not editable on its own'
               using errcode = 'check_violation';
       end if;

       return new;
   end
   $function$;

   -- -------------------------------------------------------------------------------------------------
   -- Reviewing: the item is held before it is read, and a decision that misses it is refused
   -- -------------------------------------------------------------------------------------------------
   create or replace function app.review_finance_approval(
       p_approval_request_id uuid,
       p_decision text,
       p_reason text default null
   )
   returns text
   language plpgsql
   security invoker
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_actor uuid;
       v_ar record;
       v_event text;
       v_severity text;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller';
       end if;

       if p_decision not in ('approved', 'rejected', 'cancelled') then
           raise exception 'decision must be approved, rejected, or cancelled (got %)', p_decision;
       end if;

       -- Hold the item before reading it: an edit of its price finishes first or waits for this decision.
       perform 1
       from public.booking_items bi
       where bi.id = (select ar.booking_item_id from public.approval_requests ar
                      where ar.id = p_approval_request_id and ar.tenant_id = v_tenant)
       for update;

       select ar.id,
              ar.approval_type_code,
              ar.approval_status_code,
              ar.booking_item_id,
              bi.base_status_code,
              bi.is_archived        as item_archived,
              b.booking_status_code,
              b.is_archived         as booking_archived
         into v_ar
       from public.approval_requests ar
       join public.booking_items bi on bi.id = ar.booking_item_id
       join public.bookings b on b.id = bi.booking_id
       where ar.id = p_approval_request_id and ar.tenant_id = v_tenant;
       if not found then
           raise exception 'finance approval request is not in your tenant';
       end if;

       if v_ar.approval_type_code <> 'finance_execution_approval' then
           raise exception 'this RPC only reviews finance_execution_approval requests';
       end if;
       if v_ar.approval_status_code <> 'pending' then
           raise exception 'only a pending finance approval can be reviewed (is %)', v_ar.approval_status_code;
       end if;

       -- Cannot OPEN the execution gate for a terminal/archived item or booking; rejecting or withdrawing
       -- a stale request is always allowed.
       if p_decision = 'approved'
          and (v_ar.item_archived
               or v_ar.base_status_code in ('cancelled', 'no_show')
               or v_ar.booking_archived
               or v_ar.booking_status_code in ('completed', 'cancelled')) then
           raise exception 'cannot approve finance for a terminal/archived booking item or booking';
       end if;

       -- Per-decision authority (ADR-0020): finance reviews approve/reject; requester withdraws (cancel).
       if p_decision in ('approved', 'rejected') then
           perform app.authorize('APPROVE_FINANCE');
       else
           perform app.authorize('CREATE_BOOKING_ITEM');
       end if;

       select id into v_actor
       from public.users
       where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

       v_event := case p_decision
           when 'approved'  then 'finance_approval_approved'
           when 'rejected'  then 'finance_approval_rejected'
           when 'cancelled' then 'finance_approval_cancelled'
       end;
       v_severity := case p_decision when 'approved' then 'critical' else 'warning' end;

       if p_decision = 'cancelled' then
           perform app.close_withdrawn_finance_request(p_approval_request_id);
       else
           update public.approval_requests
           set approval_status_code = p_decision,
               reviewed_by = v_actor,
               reviewed_at = now(),
               rejection_reason = case when p_decision = 'rejected' then p_reason else rejection_reason end
           where id = p_approval_request_id;
       end if;

       update public.booking_items
       set finance_approval_status_code = p_decision,
           cost_locked_at = case when p_decision = 'approved' then now() else cost_locked_at end,
           updated_at = now()
       where id = v_ar.booking_item_id;
       if not found then
           raise exception 'the booking item of this request cannot be updated by you';
       end if;

       perform app.record_event(
           v_tenant, v_event, 'booking_item', v_ar.booking_item_id, v_actor,
           'pending', p_decision, p_reason,
           jsonb_build_object('approval_request_id', v_ar.id,
                              'approval_type_code', 'finance_execution_approval'),
           v_severity
       );

       return p_decision;
   end;
   $$;
   ```

   The resulting file's Git blob is 382171cb8f75f543d2482187da2f69b3f6c4ceb1.

2. Check whether `supabase/migrations/20261223100000_own_phone_deactivation_reason_and_logged_company_details.sql` contains `-- A person keeps their own phone number, a deactivation says why, and the company's details are edited in one`; if so record Already Applied when its Git blob is d8da433d8b3165359d7569f3417d782780491872, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (own phone, deactivation reason and logged company details), and change nothing else:

   ```text
   -- A person keeps their own phone number, a deactivation says why, and the company's details are edited in one
   -- place and recorded.
   --
   -- FOUND by reading the released schema:
   --   1. `public.users` is writable only with MANAGE_USERS, so nobody but a manager could correct a person's own
   --      phone number, and no change of a member's name or phone was recorded.
   --   2. `app.set_user_active` took no reason, so `user_deactivated` always carried a null reason.
   --   3. `public.tenants` had a table-wide UPDATE grant: a holder of MANAGE_TENANT_SETTINGS could rewrite the slug,
   --      the status and the trial dates of the company's own row, and no edit of that row was recorded.

   -- ---------------------------------------------------------------------------------------------------------------
   -- 1. Two event codes.
   -- ---------------------------------------------------------------------------------------------------------------
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   select null::uuid, 'event_type', v.c, v.l, v.s, true, true
   from (values
       ('user_details_changed', 'User Details Changed', 946),
       ('company_details_changed', 'Company Details Changed', 947)
   ) as v(c, l, s);

   -- ---------------------------------------------------------------------------------------------------------------
   -- 2. The membership guard, re-created with one exception: an active person changes their own phone and nothing
   --    else. Row security still asks MANAGE_USERS for every direct UPDATE of `public.users`, so a person without
   --    that key reaches this exception only through `app.set_my_phone`.
   -- ---------------------------------------------------------------------------------------------------------------
   create or replace function app.guard_membership_authority()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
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

           -- The own phone, alone: it really changes, and every other column of the row must be unchanged.
           if old.is_active
              and new.phone is distinct from old.phone
              and old.auth_user_id = (select auth.uid())
              and to_jsonb(new) - 'phone' - 'updated_at' = to_jsonb(old) - 'phone' - 'updated_at'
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
   $function$;

   -- ---------------------------------------------------------------------------------------------------------------
   -- 3. The membership events: the reason of a (de)activation, and the edit of a name or a phone. The edit names the
   --    changed fields and never their values: the log is append-only, and a phone number is personal data.
   -- ---------------------------------------------------------------------------------------------------------------
   create or replace function app.emit_membership_change()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $function$
   declare
       v_actor uuid := app.current_user_id();
       v_changed jsonb;
   begin
       if tg_op = 'INSERT' then
           perform app.record_event(new.tenant_id, 'user_created', 'user', new.id, v_actor, null, 'active', null,
               jsonb_build_object('email', new.email, 'has_auth_link', new.auth_user_id is not null), 'info');
           return null;
       end if;

       -- Membership viability. This is the transition that decides whether a human can act at all,
       -- which is why it is `security` and not `info`.
       if new.is_active is distinct from old.is_active then
           perform app.record_event(new.tenant_id,
               case when new.is_active then 'user_reactivated' else 'user_deactivated' end,
               'user', new.id, v_actor,
               case when old.is_active then 'active' else 'inactive' end,
               case when new.is_active then 'active' else 'inactive' end,
               nullif(btrim(current_setting('app.transition_reason', true)), ''),
               jsonb_build_object('email', new.email), 'security');
       end if;

       -- Identity re-binding. Moving `auth_user_id` transfers a role-bearing membership to a
       -- different human; before this it was the least visible privileged act on the table.
       if new.auth_user_id is distinct from old.auth_user_id then
           perform app.record_event(new.tenant_id, 'user_identity_bound', 'user', new.id, v_actor,
               old.auth_user_id::text, new.auth_user_id::text, null,
               jsonb_build_object('email', new.email), 'security');
       end if;

       select jsonb_agg(c.field order by c.field) into v_changed
       from (values ('full_name', new.full_name is distinct from old.full_name),
                    ('phone', new.phone is distinct from old.phone)) as c(field, is_changed)
       where c.is_changed;
       if v_changed is not null then
           perform app.record_event(new.tenant_id, 'user_details_changed', 'user', new.id, v_actor,
               null, null, null, jsonb_build_object('changed', v_changed), 'info');
       end if;
       return null;
   end;
   $function$;

   -- ---------------------------------------------------------------------------------------------------------------
   -- 4. A person's own phone number.
   -- ---------------------------------------------------------------------------------------------------------------
   create function app.set_my_phone(p_phone text)
   returns void
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_user uuid := app.current_user_id();
       v_phone text := app.normalize_phone(p_phone);
   begin
       if v_tenant is null or v_user is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       -- The same strength as every other write of a member's row: a role that needs a second step has taken it.
       if not app.mfa_satisfied() then
           raise exception 'multi-factor authentication required for this role' using errcode = '42501';
       end if;
       if v_phone is not null and v_phone !~ '^\+?[0-9]{6,15}$' then
           raise exception 'the phone number is not valid' using errcode = '22023';
       end if;
       update public.users set phone = v_phone
        where id = v_user and tenant_id = v_tenant and phone is distinct from v_phone;
   end;
   $function$;
   revoke execute on function app.set_my_phone(text) from public, anon;
   grant execute on function app.set_my_phone(text) to authenticated;

   create function public.set_my_phone(p_phone text)
   returns void
   language sql
   set search_path = ''
   as $function$ select app.set_my_phone(p_phone => p_phone); $function$;
   revoke execute on function public.set_my_phone(text) from public, anon, authenticated;
   grant execute on function public.set_my_phone(text) to authenticated;

   -- ---------------------------------------------------------------------------------------------------------------
   -- 5. A member is turned off or on with a reason. The old two-argument functions go first: beside the new ones, a
   --    two-argument call would be ambiguous.
   -- ---------------------------------------------------------------------------------------------------------------
   drop function public.set_user_active(uuid, boolean);
   drop function app.set_user_active(uuid, boolean);

   create function app.set_user_active(p_user_id uuid, p_is_active boolean, p_reason text default null)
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
       perform set_config('app.transition_reason', coalesce(p_reason, ''), true);
       update public.users set is_active = p_is_active
        where id = p_user_id and tenant_id = v_tenant and is_active is distinct from p_is_active;
       -- Cleared, so the reason never reaches a later change of the same transaction.
       perform set_config('app.transition_reason', '', true);
   end;
   $function$;
   revoke execute on function app.set_user_active(uuid, boolean, text) from public, anon;
   grant execute on function app.set_user_active(uuid, boolean, text) to authenticated;

   create function public.set_user_active(p_user_id uuid, p_is_active boolean, p_reason text default null)
   returns void
   language sql
   set search_path = ''
   as $function$
       select app.set_user_active(p_user_id => p_user_id, p_is_active => p_is_active, p_reason => p_reason);
   $function$;
   revoke execute on function public.set_user_active(uuid, boolean, text) from public, anon, authenticated;
   grant execute on function public.set_user_active(uuid, boolean, text) to authenticated;

   -- ---------------------------------------------------------------------------------------------------------------
   -- 6. The company's own details. The form is sent whole: what is blank is cleared, except the name.
   -- ---------------------------------------------------------------------------------------------------------------
   create function app.update_company_details(
       p_name text, p_legal_name text, p_primary_phone text, p_primary_email text)
   returns void
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_name text := nullif(btrim(p_name), '');
       v_legal_name text := nullif(btrim(p_legal_name), '');
       v_phone text := app.normalize_phone(p_primary_phone);
       v_email text := app.normalize_email(p_primary_email);
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_TENANT_SETTINGS');
       if v_name is null then
           raise exception 'the company name is required' using errcode = '22023';
       end if;
       if v_phone is not null and v_phone !~ '^\+?[0-9]{6,15}$' then
           raise exception 'the phone number is not valid' using errcode = '22023';
       end if;
       if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
           raise exception 'the email address is not valid' using errcode = '22023';
       end if;
       update public.tenants
          set name = v_name, legal_name = v_legal_name, primary_phone = v_phone, primary_email = v_email
        where id = v_tenant
          and (name, legal_name, primary_phone, primary_email)
              is distinct from (v_name, v_legal_name, v_phone, v_email);
   end;
   $function$;
   revoke execute on function app.update_company_details(text, text, text, text) from public, anon;
   grant execute on function app.update_company_details(text, text, text, text) to authenticated;

   create function public.update_company_details(
       p_name text, p_legal_name text, p_primary_phone text, p_primary_email text)
   returns void
   language sql
   set search_path = ''
   as $function$
       select app.update_company_details(
           p_name => p_name, p_legal_name => p_legal_name,
           p_primary_phone => p_primary_phone, p_primary_email => p_primary_email);
   $function$;
   revoke execute on function public.update_company_details(text, text, text, text) from public, anon, authenticated;
   grant execute on function public.update_company_details(text, text, text, text) to authenticated;

   -- Those four and the default currency are the company's to edit. The slug, the status and the trial dates are the
   -- platform's; no released screen or function writes them with a person's session.
   revoke update on public.tenants from authenticated;
   grant update (name, legal_name, primary_phone, primary_email, default_currency_code) on public.tenants to authenticated;

   -- Recorded by a trigger, so an edit that does not pass through the function is recorded too.
   create function app.emit_company_details_change()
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
       v_prev := jsonb_build_object('name', old.name, 'legal_name', old.legal_name,
           'primary_phone', old.primary_phone, 'primary_email', old.primary_email,
           'default_currency_code', old.default_currency_code);
       v_next := jsonb_build_object('name', new.name, 'legal_name', new.legal_name,
           'primary_phone', new.primary_phone, 'primary_email', new.primary_email,
           'default_currency_code', new.default_currency_code);
       if v_prev = v_next then
           return null;
       end if;
       perform app.record_event(new.id, 'company_details_changed', 'tenant', new.id, null, null, null, null,
           jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
       return null;
   end;
   $function$;
   revoke execute on function app.emit_company_details_change() from public, anon, authenticated;

   create trigger tenants_emit_details_change
       after update on public.tenants
       for each row execute function app.emit_company_details_change();
   ```

   The resulting file's Git blob is d8da433d8b3165359d7569f3417d782780491872.

3. Check whether `supabase/tests/228_an_approval_holds_for_the_price_reviewed_test.sql` contains `-- A finance approval holds for the price that was reviewed, and for no other.`; if so record Already Applied when its Git blob is 23db30e2b38c99d7ff8222c524863695ee5dd0d8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 228: the price-bound approval and the withdrawal), and change nothing else:

   ```text
   -- A finance approval holds for the price that was reviewed, and for no other.
   -- FOUND (at 597fef5): a request stored no price and its review read the item without holding it, so a price
   -- changed after the request (or during the review) was approved unseen.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(130);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- An item's requirement and approval, for example 'true/approved'.
   create function pg_temp.gate(p_key text) returns text language sql as $$
     select finance_approval_required || '/' || coalesce(finance_approval_status_code, 'none')
     from public.booking_items where id = current_setting('l.' || p_key)::uuid;
   $$;
   -- A new item on the test booking and a waiting approval request for it, both kept under one key.
   create function pg_temp.ask(p_key text, p_cost numeric, p_sell numeric) returns void language sql as $$
     select set_config('l.' || p_key, app.create_booking_item(current_setting('l.b')::uuid, 'umrah', 'EGP', p_cost, p_sell)::text, true);
     select set_config('r.' || p_key, app.request_finance_approval(current_setting('l.' || p_key)::uuid)::text, true);
   $$;
   create function pg_temp.review(p_key text, p_decision text) returns text language sql as $$
     select app.review_finance_approval(current_setting('r.' || p_key)::uuid, p_decision);
   $$;
   -- A request's status and the price a person may read on it, for example 'pending 150.0000 EGP'.
   create function pg_temp.req(p_key text) returns text language sql as $$
     select approval_status_code || ' ' || coalesce(requested_selling_amount::text, '-') || ' ' || coalesce(requested_currency_code, '-')
     from public.approval_requests where id = current_setting('r.' || p_key)::uuid;
   $$;
   -- An item's stored price, for example '150/100/EGP': the cost is private, so the owner of the test reads it.
   create function pg_temp.price(p_key text) returns text language sql security definer as $$
     select selling_amount::int || '/' || cost_amount::int || '/' || currency_code
     from public.booking_items where id = current_setting('l.' || p_key)::uuid;
   $$;
   -- Asks again for an item that already has a request.
   create function pg_temp.again(p_key text) returns void language sql as $$
     select set_config('r2.' || p_key, app.request_finance_approval(current_setting('l.' || p_key)::uuid)::text, true);
   $$;
   -- Who asked and who decided, for example 'Seller/Finance'.
   create function pg_temp.people(p_key text) returns text language sql security definer as $$
     select coalesce(q.full_name, '-') || '/' || coalesce(d.full_name, '-')
     from public.approval_requests a
     left join public.users q on q.id = a.requested_by
     left join public.users d on d.id = a.reviewed_by
     where a.id = current_setting('r.' || p_key)::uuid;
   $$;
   -- A whole request, read as the owner of the test: its cost is private too.
   create function pg_temp.request_row(p_key text) returns public.approval_requests language sql security definer as $$
     select a from public.approval_requests a where a.id = current_setting('r.' || p_key)::uuid;
   $$;
   -- The withdrawals logged for a request or its item.
   create function pg_temp.withdrawals(p_key text) returns table (actor text, previous_state text, new_state text) language sql security definer as $$
     select u.full_name, e.previous_state, e.new_state
     from public.events e join public.users u on u.id = e.actor_user_id
     where e.event_type_code = 'finance_approval_cancelled'
       and e.entity_id in (current_setting('l.' || p_key)::uuid, current_setting('r.' || p_key)::uuid);
   $$;
   grant execute on all functions in schema pg_temp to authenticated;

   insert into auth.users (id, email) values
     ('c2280000-0000-0000-0000-0000000000a1','seller228@example.com'),
     ('c2280000-0000-0000-0000-0000000000a2','finance228@example.com'),
     ('c2280000-0000-0000-0000-0000000000a3','emp228@example.com'),
     ('c2280000-0000-0000-0000-0000000000b1','rival228@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2280000-0000-0000-0000-000000000001','Approval Travel','approval-travel-228','active','EGP'),
     ('c2280000-0000-0000-0000-000000000002','Rival Travel','rival-travel-228','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in ('c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-000000000002');
   -- The people who act come last: a function that takes any user instead of the caller then names the wrong one.
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2280000-0000-0000-0000-000000000021','c2280000-0000-0000-0000-000000000002','Rival','rival228@example.com',true,'c2280000-0000-0000-0000-0000000000b1'),
     ('c2280000-0000-0000-0000-000000000013','c2280000-0000-0000-0000-000000000001','Emp','emp228@example.com',true,'c2280000-0000-0000-0000-0000000000a3'),
     ('c2280000-0000-0000-0000-000000000011','c2280000-0000-0000-0000-000000000001','Seller','seller228@example.com',true,'c2280000-0000-0000-0000-0000000000a1'),
     ('c2280000-0000-0000-0000-000000000012','c2280000-0000-0000-0000-000000000001','Finance','finance228@example.com',true,'c2280000-0000-0000-0000-0000000000a2');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2280000-0000-0000-0000-000000000001'::uuid,'c2280000-0000-0000-0000-000000000011'::uuid,'senior_employee'),
                ('c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-000000000012','finance_manager'),
                ('c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-000000000013','employee'),
                ('c2280000-0000-0000-0000-000000000002','c2280000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2280000-0000-0000-0000-0000000000e1','c2280000-0000-0000-0000-000000000001','HQ','spec228-hq');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2280000-0000-0000-0000-0000000000f1','c2280000-0000-0000-0000-000000000001','c2280000-0000-0000-0000-0000000000e1','sales','Sales');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select 'c2280000-0000-0000-0000-000000000001', u, 'c2280000-0000-0000-0000-0000000000e1', 'c2280000-0000-0000-0000-0000000000f1', true
   from unnest(array['c2280000-0000-0000-0000-000000000011','c2280000-0000-0000-0000-000000000012','c2280000-0000-0000-0000-000000000013']::uuid[]) as u;

   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select set_config('l.c', app.create_customer('person','Approval Customer', p_primary_phone=>'+20100000228')::text, true);
   select set_config('l.b', app.create_booking(p_customer_id=>current_setting('l.c')::uuid, p_title=>'Approval trip',
     p_branch_id=>'c2280000-0000-0000-0000-0000000000e1', p_department_id=>'c2280000-0000-0000-0000-0000000000f1')::text, true);
   select pg_temp.ask(k, 100, 150)
   from unnest(array['same','sell','cost','cur','direct','again','late','back','fixed','legacy','legacy2']) as k;
   select pg_temp.ask('zero', 0, 0);

   -- 1-6. A request keeps the price it asks about; its cost stays private.
   select is(pg_temp.req('same'), 'pending 150.0000 EGP', 'the request keeps the selling price and the currency');
   select throws_ok($$select requested_cost_amount from public.approval_requests$$, '42501', null, 'the seller cannot read the cost on a request');
   select lives_ok($$select id, reason, payload from public.approval_requests$$, 'every other column is still readable');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select throws_ok($$select requested_cost_amount from public.approval_requests$$, '42501', null, 'nor can the reviewer, except where cost is shown on purpose');
   reset role;
   select set_config('request.jwt.claims','',true);
   select is((select requested_cost_amount from public.approval_requests where id = current_setting('r.same')::uuid), 100.0000, 'the cost is kept');
   select ok(not has_function_privilege('public', 'app.bind_finance_approval_price()', 'execute'), 'the trigger function is not executable by public');

   -- 7-10. The unchanged price is approved, and decision and item agree.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(pg_temp.review('same', 'approved'), 'approved', 'the unchanged price is approved');
   select is(pg_temp.req('same'), 'approved 150.0000 EGP', 'the request is approved for that price');
   select is(pg_temp.gate('same'), 'true/approved', 'and the item agrees');
   select ok((select cost_locked_at is not null from public.booking_items where id = current_setting('l.same')::uuid), 'and its cost is locked');

   -- 11-22. A selling price, a cost or a currency changed after the request: nothing is approved.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   update public.booking_items set selling_amount = 120 where id = current_setting('l.sell')::uuid;
   update public.booking_items set cost_amount = 140 where id = current_setting('l.cost')::uuid;
   update public.booking_items set currency_code = 'USD' where id = current_setting('l.cur')::uuid;
   update public.booking_items set selling_amount = 120 where id = current_setting('l.direct')::uuid;
   select is(pg_temp.price('sell') || ' ' || pg_temp.price('cost') || ' ' || pg_temp.price('cur'),
             '120/100/EGP 150/140/EGP 150/100/USD', 'the seller changed the three prices');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select throws_ok($$select pg_temp.review('sell', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'a changed selling price is not approved');
   select throws_ok($$select pg_temp.review('cost', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'a changed cost is not approved');
   select throws_ok($$select pg_temp.review('cur', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'a changed currency is not approved');
   select throws_ok($$update public.approval_requests set approval_status_code = 'approved' where id = current_setting('r.direct')::uuid$$,
     '23514', 'the price has changed since this approval was requested: ask for approval again', 'nor by writing the request directly');
   select is(pg_temp.req('sell'), 'pending 150.0000 EGP', 'the refused request still waits, with the price it asked about');
   select is(pg_temp.gate('sell'), 'true/pending', 'its item still waits');
   select is(pg_temp.gate('cost'), 'true/pending', 'so does the item with the changed cost');
   select is(pg_temp.gate('cur'), 'true/pending', 'and the item with the changed currency');
   select ok((select bool_and(cost_locked_at is null) from public.booking_items
              where id in (current_setting('l.sell')::uuid, current_setting('l.cost')::uuid, current_setting('l.cur')::uuid)), 'no cost was locked');
   reset role;
   select set_config('request.jwt.claims','',true);
   select is((select count(*)::int from public.events where event_type_code = 'finance_approval_approved'
              and entity_id in (current_setting('l.sell')::uuid, current_setting('l.cost')::uuid, current_setting('l.cur')::uuid)), 0, 'and no approval was recorded');
   select is((select count(*)::int from public.events where event_type_code = 'finance_approval_approved'
              and entity_id = current_setting('l.same')::uuid), 1, 'while the good approval was recorded once');

   -- 23-31. Asking again replaces the old request in one step, and the new price can be approved.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$select app.request_finance_approval(current_setting('l.again')::uuid)$$, 'P0001', 'a finance approval request is already pending for this booking item', 'a second request for the same price is refused');
   update public.booking_items set selling_amount = 170 where id = current_setting('l.again')::uuid;
   select set_config('r.old', current_setting('r.again'), true);
   select lives_ok($$select set_config('r.again', app.request_finance_approval(current_setting('l.again')::uuid)::text, true)$$, 'after a change the seller asks again');
   select is(pg_temp.req('old'), 'cancelled 150.0000 EGP', 'the old request is closed');
   select is(pg_temp.req('again'), 'pending 170.0000 EGP', 'the new one asks about the new price');
   select is((select count(*)::int from public.approval_requests where booking_item_id = current_setting('l.again')::uuid and approval_status_code = 'pending'), 1, 'exactly one request waits');
   reset role;
   select set_config('request.jwt.claims','',true);
   select is((select count(*)::int from public.events where event_type_code = 'finance_approval_cancelled' and entity_id = current_setting('l.again')::uuid
              and actor_user_id = 'c2280000-0000-0000-0000-000000000011' and payload ->> 'price_changed' = 'true'
              and payload ->> 'approval_request_id' = current_setting('r.old')), 1, 'the log says who replaced it and why');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$select pg_temp.review('old', 'approved')$$, 'P0001', 'only a pending finance approval can be reviewed (is cancelled)', 'the closed request cannot be approved');
   select is(pg_temp.review('again', 'approved'), 'approved', 'the new price is approved');
   select is(pg_temp.gate('again'), 'true/approved', 'and its item agrees');

   -- 32-36. A stale request can still be rejected, and a price put back is the price that was reviewed.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   update public.booking_items set selling_amount = 90 where id = current_setting('l.late')::uuid;
   update public.booking_items set selling_amount = 90 where id = current_setting('l.back')::uuid;
   update public.booking_items set selling_amount = 150 where id = current_setting('l.back')::uuid;
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select is(pg_temp.review('late', 'rejected'), 'rejected', 'a request with a changed price can be rejected');
   select is(pg_temp.gate('late'), 'true/rejected', 'its item agrees');
   select throws_ok($$select pg_temp.review('late', 'approved')$$, 'P0001', 'only a pending finance approval can be reviewed (is rejected)', 'a second decision is refused');
   select is(pg_temp.review('back', 'approved'), 'approved', 'a price put back to the reviewed one is approved');
   select is(pg_temp.gate('back'), 'true/approved', 'and its item agrees');

   -- 37-42. The price on a request is the database's, and nobody edits it afterwards.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   select set_config('l.sent', app.create_booking_item(current_setting('l.b')::uuid, 'umrah', 'EGP', 100, 150)::text, true);
   insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id,
                                         requested_selling_amount, requested_cost_amount, requested_currency_code) values
     ('c2280000-0000-0000-0000-000000000001','finance_execution_approval','pending','booking_item',current_setting('l.sent')::uuid,current_setting('l.sent')::uuid,1,1,'USD'),
     ('c2280000-0000-0000-0000-000000000001','discount_approval','pending','booking_item',current_setting('l.sent')::uuid,current_setting('l.sent')::uuid,1,1,'USD');
   reset role;
   select set_config('request.jwt.claims','',true);
   select is((select requested_selling_amount::int || '/' || requested_cost_amount::int || '/' || requested_currency_code
              from public.approval_requests where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'finance_execution_approval'),
             '150/100/EGP', 'a price sent by the caller is replaced by the real one');
   select is((select num_nonnulls(requested_selling_amount, requested_cost_amount, requested_currency_code)
              from public.approval_requests where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'discount_approval'),
             0, 'another kind of request carries no price');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$update public.approval_requests set requested_selling_amount = 1 where id = current_setting('r.fixed')::uuid$$,
     '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'the price on a request cannot be edited');
   select throws_ok($$update public.approval_requests set requested_cost_amount = 1 where id = current_setting('r.fixed')::uuid$$,
     '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'nor its cost');
   select throws_ok($$update public.approval_requests set requested_currency_code = 'USD' where id = current_setting('r.fixed')::uuid$$,
     '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'nor its currency');
   select throws_ok($$update public.approval_requests set booking_item_id = current_setting('l.sent')::uuid where id = current_setting('r.fixed')::uuid$$,
     '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'a request cannot be moved to another item');
   select throws_ok($$update public.approval_requests set approval_type_code = 'discount_approval' where id = current_setting('r.fixed')::uuid$$,
     '23514', 'the booking item, the type and the price of an approval request cannot be changed', 'nor turned into another kind');

   -- 43-54. Who may not decide, and another company touches nothing.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   select throws_ok($$select pg_temp.review('fixed', 'approved')$$, '42501', 'permission denied: APPROVE_FINANCE', 'the seller cannot approve');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a3');
   select throws_ok($$select pg_temp.review('fixed', 'approved')$$, '42501', 'permission denied: APPROVE_FINANCE', 'an employee cannot approve');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000b1');
   select throws_ok($$select pg_temp.review('fixed', 'approved')$$, 'P0001', 'finance approval request is not in your tenant', 'another company cannot approve');
   select throws_ok($$select app.request_finance_approval(current_setting('l.fixed')::uuid)$$, 'P0001', 'booking item is not in your tenant', 'nor ask');
   select is((select count(*)::int from public.approval_requests), 0, 'nor see a request');
   -- The price moves first, so an insert that reached the replacement would close the waiting request.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   update public.booking_items set selling_amount = 160 where id = current_setting('l.fixed')::uuid;
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000b1');
   select throws_ok($$insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
     values ('c2280000-0000-0000-0000-000000000001','finance_execution_approval','pending','booking_item',current_setting('l.fixed')::uuid,current_setting('l.fixed')::uuid)$$,
     null, null, 'a request written into another company is refused');
   select throws_ok($$insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
     values ('c2280000-0000-0000-0000-000000000002','finance_execution_approval','pending','booking_item',current_setting('l.fixed')::uuid,current_setting('l.fixed')::uuid)$$,
     null, null, 'so is one of its own that names another company''s item');
   update public.approval_requests set approval_status_code = 'approved' where id = current_setting('r.fixed')::uuid;
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select is(pg_temp.req('fixed'), 'pending 150.0000 EGP', 'the waiting request is untouched');
   select is(pg_temp.gate('fixed'), 'true/pending', 'and so is its item');
   select is((select count(*)::int from public.approval_requests where booking_item_id = current_setting('l.fixed')::uuid), 1, 'and no request was added');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2', 'aal1');
   select throws_ok($$select pg_temp.review('fixed', 'rejected')$$, null, null, 'a reviewer without the second sign-in step decides nothing');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select is(pg_temp.req('fixed'), 'pending 150.0000 EGP', 'and the request still waits');

   -- 55-61. A request made before prices were kept: never approved, but rejected or replaced.
   reset role;
   select set_config('request.jwt.claims','',true);
   update public.approval_requests set requested_selling_amount = null, requested_cost_amount = null, requested_currency_code = null
   where id in (current_setting('r.legacy')::uuid, current_setting('r.legacy2')::uuid);
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(pg_temp.req('legacy'), 'pending - -', 'an older request carries no price');
   select throws_ok($$select pg_temp.review('legacy', 'approved')$$, '23514', 'the price has changed since this approval was requested: ask for approval again', 'it cannot be approved');
   select is(pg_temp.review('legacy2', 'rejected'), 'rejected', 'it can be rejected');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   select set_config('r.old', current_setting('r.legacy'), true);
   select lives_ok($$select set_config('r.legacy', app.request_finance_approval(current_setting('l.legacy')::uuid)::text, true)$$, 'and the seller can ask again');
   select is(pg_temp.req('old'), 'cancelled - -', 'which closes the older request');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select is(pg_temp.review('legacy', 'approved'), 'approved', 'the new one is approved');
   select is(pg_temp.gate('legacy'), 'true/approved', 'and its item agrees');

   -- 62-67. A free service keeps today's behaviour; a price that is not a number never reaches a request.
   select is(pg_temp.req('zero'), 'pending 0.0000 EGP', 'a free service asks with its price of zero');
   select is(pg_temp.review('zero', 'approved'), 'approved', 'and is approved');
   select is(pg_temp.gate('zero'), 'true/approved', 'its item agrees');
   reset role;
   select set_config('request.jwt.claims','',true);
   select throws_ok($$update public.approval_requests set requested_selling_amount = 'NaN' where id = current_setting('r.fixed')::uuid$$, '23514', null, 'a request refuses a price that is not a number');
   select throws_ok($$update public.approval_requests set requested_currency_code = null where id = current_setting('r.fixed')::uuid$$, '23514', null, 'a request keeps its price and its currency together');
   select is((select count(*)::int from (select 1 from public.approval_requests where approval_type_code = 'finance_execution_approval' and approval_status_code = 'pending'
              group by booking_item_id having count(*) > 1) d), 0, 'no item has two waiting requests');

   -- 69-78. Asking again: only a waiting finance request with another price is closed, and by the person who asks.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select lives_ok($$select pg_temp.again('cost')$$, 'an item whose cost changed can be asked for again');
   select is(pg_temp.req('cost'), 'cancelled 150.0000 EGP', 'its old request is closed');
   select is(pg_temp.people('cost'), 'Seller/Seller', 'by the person who asked again');
   select lives_ok($$select pg_temp.again('late')$$, 'a refused item can be asked for again');
   select is(pg_temp.req('late'), 'rejected 150.0000 EGP', 'the refused request stays refused');
   update public.booking_items set selling_amount = 160 where id = current_setting('l.sent')::uuid;
   select lives_ok($$select pg_temp.again('sent')$$, 'an item with two kinds of request can be asked for again');
   select is((select string_agg(approval_type_code || ':' || approval_status_code, ' ' order by approval_type_code, approval_status_code)
              from public.approval_requests where booking_item_id = current_setting('l.sent')::uuid),
     'discount_approval:pending finance_execution_approval:cancelled finance_execution_approval:pending',
     'only the finance request is closed, the discount request still waits');
   select pg_temp.ask(k, 100, 150) from unnest(array['drop','help','boxed','dead']) as k;

   -- The person who may ask may also withdraw (ADR-0020), and nothing more than that.
   select throws_ok($$update public.booking_items set finance_approval_status_code = 'cancelled' where id = current_setting('l.drop')::uuid$$,
     '42501', 'permission denied: APPROVE_FINANCE', 'the item alone cannot be marked withdrawn while its request waits');
   select throws_ok(format($$select pg_temp.review('drop', %L)$$, d), '42501', 'permission denied: APPROVE_FINANCE', 'the seller cannot make it ' || d)
   from unnest(array['approved','rejected']) as d;
   select is(pg_temp.gate('drop') || ' ' || pg_temp.req('drop'), 'true/pending pending 150.0000 EGP', 'a refused try leaves both waiting');
   select set_config('v.drop', (select (to_jsonb(a) - 'approval_status_code' - 'reviewed_by' - 'reviewed_at')::text
     from pg_temp.request_row('drop') as a), true);
   select is(pg_temp.review('drop', 'cancelled'), 'cancelled', 'the seller may withdraw a waiting request');
   select is(pg_temp.gate('drop') || ' ' || pg_temp.req('drop'), 'true/cancelled cancelled 150.0000 EGP', 'the item and its request agree');
   select is(pg_temp.people('drop'), 'Seller/Seller', 'the request names who withdrew it');
   select is((select (to_jsonb(a) - 'approval_status_code' - 'reviewed_by' - 'reviewed_at')::text from pg_temp.request_row('drop') as a),
     current_setting('v.drop'), 'a withdrawal changes nothing else on the request');
   select ok((select reviewed_at is not null from pg_temp.request_row('drop')), 'and says when');
   select throws_ok($$select pg_temp.review('drop', 'cancelled')$$, 'P0001', 'only a pending finance approval can be reviewed (is cancelled)',
     'a withdrawn request is final');
   select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.drop')::uuid)$$, '42501',
     'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'also for the helper');
   select throws_ok(format($$update public.booking_items set finance_approval_status_code = %L where id = current_setting('l.drop')::uuid$$, d),
     '42501', 'permission denied: APPROVE_FINANCE', 'a withdrawal does not open the way to ' || d)
   from unnest(array['approved','rejected']) as d;
   select app.advance_booking_item(current_setting('l.drop')::uuid, st) from unnest(array['pending','confirmed']) as st;
   select throws_ok($$select app.advance_booking_item(current_setting('l.drop')::uuid, 'in_progress')$$, 'P0001',
     'execution blocked: finance approval is required and not approved for this booking item', 'a withdrawn request does not let the service start');
   select lives_ok($$select pg_temp.again('drop')$$, 'the seller may ask again after a withdrawal');
   select is(pg_temp.gate('drop'), 'true/pending', 'and the item waits again');
   select set_config('l.b1', current_setting('l.b'), true);
   select set_config('l.b', app.create_booking(p_customer_id => current_setting('l.c')::uuid, p_title => 'Closed trip',
     p_branch_id => 'c2280000-0000-0000-0000-0000000000e1', p_department_id => 'c2280000-0000-0000-0000-0000000000f1')::text, true);
   select pg_temp.ask(k, 100, 150) from unnest(array['shut','shut2']) as k;
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a3');
   select throws_ok($$select pg_temp.review('fixed', 'cancelled')$$, '42501',
     'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'a colleague cannot withdraw it');
   select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501',
     'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'nor through the helper');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000b1');
   select throws_ok($$select pg_temp.review('fixed', 'cancelled')$$, 'P0001', 'finance approval request is not in your tenant',
     'another company cannot withdraw it');
   select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501',
     'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'nor through the helper: another company');
   -- The helper closes a waiting finance request only.
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   select throws_ok($$select app.close_withdrawn_finance_request((select id from public.approval_requests
       where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'discount_approval'))$$, '42501',
     'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'the helper leaves another kind of request alone');
   select lives_ok($$select app.close_withdrawn_finance_request(current_setting('r.help')::uuid)$$, 'the seller may call the helper for the own item');
   select is(pg_temp.gate('help') || ' ' || pg_temp.req('help'), 'true/pending cancelled 150.0000 EGP', 'which leaves the service blocked');
   -- The item now waits with no request behind it: the seller's way past APPROVE_FINANCE is the withdrawal alone.
   select throws_ok($$update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.help')::uuid$$,
     '42501', 'permission denied: APPROVE_FINANCE', 'the seller does not approve it by hand');
   select throws_ok($$update public.booking_items set finance_approval_status_code = 'rejected' where id = current_setting('l.help')::uuid$$,
     '42501', 'permission denied: APPROVE_FINANCE', 'nor reject it by hand');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   select lives_ok($$update public.booking_items set finance_approval_status_code = 'cancelled' where id = current_setting('l.help')::uuid$$,
     'finance may clear it, as before');
   select is(pg_temp.gate('help'), 'true/cancelled', 'and it stays blocked');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   select lives_ok($$select pg_temp.again('help')$$, 'and the seller may ask again');
   insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
     values ('c2280000-0000-0000-0000-000000000001','discount_approval','pending','booking_item',current_setting('l.help')::uuid,current_setting('l.help')::uuid);
   select is(app.review_finance_approval(current_setting('r2.help')::uuid, 'cancelled') || ' ' || pg_temp.gate('help'), 'cancelled true/cancelled',
     'a waiting discount request does not hold up the withdrawal');

   -- Finance: what it may and may not do, and nothing is approved on a closed item or booking.
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.booking_items set is_archived = true where id = current_setting('l.boxed')::uuid;
   update public.booking_items set base_status_code = 'cancelled' where id = current_setting('l.dead')::uuid;
   update public.bookings set is_archived = true where id = current_setting('l.b')::uuid;
   -- The seller loses the key for a moment, and the employee gets one service of their own.
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect)
     select 'c2280000-0000-0000-0000-000000000001', 'c2280000-0000-0000-0000-000000000011', id, 'deny' from public.permissions where key = 'CREATE_BOOKING_ITEM';
   update public.booking_items set operational_owner_user_id = 'c2280000-0000-0000-0000-000000000013' where id = current_setting('l.help')::uuid;
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$update public.booking_items set finance_approval_status_code = 'pending' where id = current_setting('l.help')::uuid$$,
     '42501', 'permission denied: CREATE_BOOKING_ITEM', 'without the key an item is not sent for approval by hand');
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a3');
   select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501',
     'withdrawing a finance approval request is scoped to items assigned to you (canon 28: assigned)', 'an own service gives no hold on the request of another');
   reset role;
   select set_config('request.jwt.claims', '', true);
   delete from public.user_permission_grants where user_id = 'c2280000-0000-0000-0000-000000000011' and effect = 'deny';
   select pg_temp.as_user('c2280000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$select app.request_finance_approval(current_setting('l.fixed')::uuid)$$, '42501', 'permission denied: CREATE_BOOKING_ITEM', 'finance does not ask');
   select throws_ok($$select pg_temp.review('fixed', 'cancelled')$$, '42501', 'permission denied: CREATE_BOOKING_ITEM', 'nor withdraw');
   select throws_ok($$select app.close_withdrawn_finance_request(current_setting('r.fixed')::uuid)$$, '42501', 'permission denied: CREATE_BOOKING_ITEM',
     'nor through the helper: finance');
   with u as (update public.approval_requests set reason = 'Please check the hotel' where id = current_setting('r.fixed')::uuid returning reason)
   select is((select reason from u), 'Please check the hotel', 'the reason of a waiting request may still be completed');
   select lives_ok($$update public.approval_requests set approval_status_code = 'pending' where id = current_setting('r.fixed')::uuid$$,
     'and saving it with the same status changes nothing');
   with u as (update public.approval_requests set approval_status_code = 'approved'
              where booking_item_id = current_setting('l.sent')::uuid and approval_type_code = 'discount_approval' returning approval_status_code)
   select is((select approval_status_code from u), 'approved', 'another kind of request is decided without the finance price check');
   select throws_ok(format($$update public.approval_requests set approval_status_code = 'approved' where id = %L$$, current_setting('r.' || k)),
     '23514', 'cannot approve a request for a terminal/archived booking item or booking', 'no direct approval: ' || k)
   from unnest(array['boxed','dead','shut']) as k;
   select throws_ok(format($$select pg_temp.review(%L, 'approved')$$, k), 'P0001',
     'cannot approve finance for a terminal/archived booking item or booking', 'no approval through the function: ' || k)
   from unnest(array['boxed','dead','shut']) as k;
   select is(pg_temp.review('dead', 'rejected'), 'rejected', 'a request on a closed item can still be refused');
   select is(pg_temp.people('same'), 'Seller/Finance', 'a request names who asked and who decided');
   reset role;
   select set_config('request.jwt.claims', '', true);
   select is(pg_temp.gate('same'), 'true/approved', 'none of this touched another item');

   -- What the log says, and who the functions run as.
   select is((select string_agg(distinct event_type_code || ':' || severity_code, ' ' order by event_type_code || ':' || severity_code)
              from public.events where tenant_id = 'c2280000-0000-0000-0000-000000000001' and event_type_code like 'finance_approval_%'),
     'finance_approval_approved:critical finance_approval_cancelled:warning finance_approval_rejected:warning finance_approval_requested:info',
     'each step is logged with its weight');
   select is((select count(*)::int from public.events where tenant_id = 'c2280000-0000-0000-0000-000000000001'
              and event_type_code like 'finance_approval_%' and payload->>'approval_type_code' is distinct from 'finance_execution_approval'),
     0, 'and names the kind of request');
   select is((select previous_state from public.events where event_type_code = 'finance_approval_requested'
              and entity_id in (current_setting('l.late')::uuid, current_setting('r2.late')::uuid) order by seq desc limit 1),
     'rejected', 'asking again after a refusal says what stood before');
   select is((select string_agg(proname || ':' || prosecdef, ' ' order by proname) from pg_proc
              where pronamespace = 'app'::regnamespace and proname in ('bind_finance_approval_price','close_withdrawn_finance_request',
                'guard_approval_request_decision','guard_booking_item_financials','request_finance_approval','review_finance_approval')),
     'bind_finance_approval_price:true close_withdrawn_finance_request:true guard_approval_request_decision:true'
       || ' guard_booking_item_financials:false request_finance_approval:false review_finance_approval:false',
     'only the price reader, the withdrawal and the decision guard act past the caller');
   select ok(not has_function_privilege('anon', 'app.close_withdrawn_finance_request(uuid)', 'execute')
     and has_function_privilege('authenticated', 'app.close_withdrawn_finance_request(uuid)', 'execute'), 'and the withdrawal is for signed-in members only');
   select is((select string_agg(e.actor || ' ' || e.previous_state || '>' || e.new_state, ', ') from pg_temp.withdrawals('drop') as e),
     'Seller pending>cancelled', 'a withdrawal is logged once, with who did it');

   -- Outside a session (imports, repairs): the price is still the real one, and a decided request may be corrected.
   with i as (insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, related_entity_type, related_entity_id, booking_item_id)
              values ('c2280000-0000-0000-0000-000000000001','finance_execution_approval','cancelled','booking_item',
                      current_setting('l.fixed')::uuid,current_setting('l.fixed')::uuid) returning requested_selling_amount::int || '/' || requested_currency_code as price)
   select is((select price from i), '160/EGP', 'a request written outside a session carries the price of its item');
   select is(pg_temp.req('fixed'), 'pending 150.0000 EGP', 'a closed request does not close a waiting one');
   with u as (update public.approval_requests set approval_status_code = 'cancelled' where id = current_setting('r.same')::uuid returning approval_status_code)
   select is((select approval_status_code from u), 'cancelled', 'a repair outside a session may correct a decided request');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 23db30e2b38c99d7ff8222c524863695ee5dd0d8.

4. Check whether `supabase/tests/229_own_phone_deactivation_reason_and_company_details_test.sql` contains `-- pgTAP: a person keeps their own phone number, a deactivation says why, and the company's details are edited in`; if so record Already Applied when its Git blob is 35f2bfca610433603185d592677a021de5c99ff8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 229: own phone, deactivation reason and company details), and change nothing else:

   ```text
   -- pgTAP: a person keeps their own phone number, a deactivation says why, and the company's details are edited in
   -- one place and recorded.
   --
   -- FOUND: only a MANAGE_USERS holder could write `users.phone`, even the person's own, and no edit of a member's name
   -- or phone was recorded; `user_deactivated` never had a reason; a MANAGE_TENANT_SETTINGS holder could rewrite the
   -- slug, status and trial dates of the company's row, and no edit of that row was recorded.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE INPUT OBSERVABILITY
   -- Runs as `authenticated` wherever RLS or a privilege is part of the claim.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(100);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;

   insert into auth.users (id, email) values
     ('c2290000-0000-0000-0000-0000000000a1','owner229@example.com'),
     ('c2290000-0000-0000-0000-0000000000a2','manager229@example.com'),
     ('c2290000-0000-0000-0000-0000000000a3','seller229@example.com'),
     ('c2290000-0000-0000-0000-0000000000a4','colleague229@example.com'),
     ('c2290000-0000-0000-0000-0000000000a5','left229@example.com'),
     ('c2290000-0000-0000-0000-0000000000a6','waiting229@example.com'),
     ('c2290000-0000-0000-0000-0000000000a7','joined229@example.com'),
     ('c2290000-0000-0000-0000-0000000000b1','rival229@example.com');
   insert into public.tenants (id, name, slug, status, primary_phone) values
     ('c2290000-0000-0000-0000-000000000001','Phone Travel','phone-travel-229','active',null),
     ('c2290000-0000-0000-0000-000000000002','Rival Travel','rival-travel-229','active','+20111111111');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2290000-0000-0000-0000-000000000001','c2290000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2290000-0000-0000-0000-00000000000a','c2290000-0000-0000-0000-000000000001','Aswan','aswan'),
     ('c2290000-0000-0000-0000-00000000000c','c2290000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2290000-0000-0000-0000-0000000000c1','c2290000-0000-0000-0000-000000000001','c2290000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2290000-0000-0000-0000-0000000000c3','c2290000-0000-0000-0000-000000000002','c2290000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, phone, is_active, auth_user_id) values
     ('c2290000-0000-0000-0000-000000000011','c2290000-0000-0000-0000-000000000001','Owner','owner229@example.com',null,true,'c2290000-0000-0000-0000-0000000000a1'),
     ('c2290000-0000-0000-0000-000000000012','c2290000-0000-0000-0000-000000000001','Manager','manager229@example.com',null,true,'c2290000-0000-0000-0000-0000000000a2'),
     ('c2290000-0000-0000-0000-000000000013','c2290000-0000-0000-0000-000000000001','Seller','seller229@example.com','+20100000001',true,'c2290000-0000-0000-0000-0000000000a3'),
     ('c2290000-0000-0000-0000-000000000014','c2290000-0000-0000-0000-000000000001','Colleague','colleague229@example.com','+20100000002',true,'c2290000-0000-0000-0000-0000000000a4'),
     ('c2290000-0000-0000-0000-000000000015','c2290000-0000-0000-0000-000000000001','Left','left229@example.com','+20100000003',false,'c2290000-0000-0000-0000-0000000000a5'),
     -- Invited, not signed in yet, and of the manager's own rank.
     ('c2290000-0000-0000-0000-000000000016','c2290000-0000-0000-0000-000000000001','Waiting','waiting229@example.com',null,true,null),
     ('c2290000-0000-0000-0000-000000000021','c2290000-0000-0000-0000-000000000002','Rival','rival229@example.com','+20100000004',true,'c2290000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
   select u.tenant_id, u.id, d.branch_id, d.id, true
   from public.users u join public.departments d on d.tenant_id = u.tenant_id
   where u.id::text like 'c2290000-%';
   -- Session-less, as provision_tenant and the seeds write: the guards exempt it.
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select u.tenant_id, u.id, r.id, v.scope,
          case when v.scope = 'department' then 'c2290000-0000-0000-0000-00000000000a'::uuid end,
          case when v.scope = 'department' then 'c2290000-0000-0000-0000-0000000000c1'::uuid end
   from (values ('Owner','owner','tenant'), ('Manager','department_manager','department'),
                ('Seller','employee','department'), ('Colleague','employee','department'),
                ('Left','employee','department'), ('Rival','owner','tenant'),
                ('Waiting','department_manager','department')) as v(who, role_code, scope)
   join public.users u on u.full_name = v.who and u.id::text like 'c2290000-%'
   join public.roles r on r.code = v.role_code;

   -- Roles that no longer count: one ended, one switched off. Neither stands in the manager's way in section C.
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, starts_at, ends_at, is_active)
   select u.tenant_id, u.id, r.id, 'tenant', now() - interval '2 years', v.ends_at, v.is_active
   from (values (now() - interval '1 year', true), (null::timestamptz, false)) as v(ends_at, is_active)
   cross join public.users u cross join public.roles r
   where u.id = 'c2290000-0000-0000-0000-000000000014' and r.code = 'finance_manager';

   -- What the row and the log hold, read past RLS and the column grants. The log is read by position, because every
   -- event of one transaction has the same time.
   create function pg_temp.member(p_who text) returns public.users language sql security definer as $$
     select u from public.users u where u.full_name = p_who and u.id::text like 'c2290000-%';
   $$;
   create function pg_temp.company(p_id text) returns public.tenants language sql security definer as $$
     select t from public.tenants t where t.id = ('c2290000-0000-0000-0000-00000000000' || p_id)::uuid;
   $$;
   create function pg_temp.events_of(p_code text, p_entity uuid) returns integer language sql security definer as $$
     select count(*)::integer from public.events e where e.event_type_code = p_code and e.entity_id = p_entity;
   $$;
   create function pg_temp.last_event(p_code text, p_entity uuid) returns public.events language sql security definer as $$
     select e from public.events e where e.event_type_code = p_code and e.entity_id = p_entity order by e.seq desc limit 1;
   $$;
   -- The guard alone, without row security in front of it: a definer function writes as the table's owner.
   create function pg_temp.past_rls(p_sql text) returns void language plpgsql security definer as $$
   begin execute p_sql; end; $$;

   -- ================================================================================================
   -- A. The own phone.
   -- ================================================================================================
   set local role authenticated;
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3');
   create temporary table seller_before as select to_jsonb(pg_temp.member('Seller')) - 'phone' - 'updated_at' as j;

   select lives_ok($$select public.set_my_phone(' +20 (100) 123-4567 ')$$, 'an employee saves their own phone number');
   select is((pg_temp.member('Seller')).phone, '+201001234567', 'the number is stored without spaces, brackets and dashes');
   select is((select to_jsonb(pg_temp.member('Seller')) - 'phone' - 'updated_at'), (select j from seller_before),
     'nothing else on the row changed');
   select is((pg_temp.member('Colleague')).phone, '+20100000002', 'a colleague''s number is untouched');
   select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000013'), 1, 'the change is recorded once');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000013')).actor_user_id,
     'c2290000-0000-0000-0000-000000000013'::uuid, 'with the person as its actor');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000013')).payload,
     '{"changed": ["phone"]}'::jsonb, 'and it names the field, never the number');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000013')).severity_code, 'info',
     'as information, not as a security event');

   select lives_ok($$select public.set_my_phone('+20 100 123 4567')$$, 'the same number again is accepted');
   select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000013'), 1, 'and records nothing');

   select throws_ok($$select public.set_my_phone('call me')$$, '22023', 'the phone number is not valid', 'words are not a number');
   select throws_ok($$select public.set_my_phone('12345')$$, '22023', 'the phone number is not valid', 'five digits are too few');
   select throws_ok($$select public.set_my_phone('+1234567890123456')$$, '22023', 'the phone number is not valid',
     'sixteen digits are too many');
   select throws_ok($$select public.set_my_phone('100+1234567')$$, '22023', 'the phone number is not valid',
     'a plus sign stands only at the start');
   select lives_ok($$select public.set_my_phone('123456')$$, 'six digits are enough');
   select lives_ok($$select public.set_my_phone('+123456789012345')$$, 'fifteen digits are accepted');
   select is((pg_temp.member('Seller')).phone, '+123456789012345', 'and stored');
   select lives_ok($$select public.set_my_phone('   ')$$, 'a blank clears the number');
   select is((pg_temp.member('Seller')).phone, null, 'and nothing is stored');

   -- The other doors stay shut.
   update public.users set phone = '+20999999999' where id = 'c2290000-0000-0000-0000-000000000013';
   select is((pg_temp.member('Seller')).phone, null, 'a direct edit of the own row still changes nothing without MANAGE_USERS');
   select throws_ok(
     $$select public.update_tenant_user('c2290000-0000-0000-0000-000000000013', 'New Name', null)$$,
     '42501', 'permission denied: MANAGE_USERS', 'the member form still needs MANAGE_USERS, also for the own name');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set phone = ''+20999999999'' where id = ''c2290000-0000-0000-0000-000000000014''')$$,
     '42501', 'permission denied: MANAGE_USERS', 'the guard refuses another person''s phone');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set phone = ''+20999999999'', full_name = ''Boss'' where id = ''c2290000-0000-0000-0000-000000000013''')$$,
     '42501', 'permission denied: MANAGE_USERS', 'the guard refuses the own phone with the name beside it');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set is_active = false where id = ''c2290000-0000-0000-0000-000000000013''')$$,
     '42501', 'permission denied: MANAGE_USERS', 'the guard refuses the own activation');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set is_platform_user = true where id = ''c2290000-0000-0000-0000-000000000013''')$$,
     '42501', 'permission denied: MANAGE_USERS', 'the guard refuses the platform mark');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set email = ''boss@example.com'' where id = ''c2290000-0000-0000-0000-000000000013''')$$,
     '23514', null, 'the identity binding refuses the own email');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set phone = phone where id = ''c2290000-0000-0000-0000-000000000013''')$$,
     '42501', 'permission denied: MANAGE_USERS', 'the guard refuses a write that leaves the phone as it was');

   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a5');
   select throws_ok($$select public.set_my_phone('+20100000009')$$, 'P0001', 'no active tenant for caller',
     'a deactivated member saves nothing');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set phone = ''+20999999999'' where id = ''c2290000-0000-0000-0000-000000000015''')$$,
     '42501', null, 'and the guard refuses their own phone too');
   select is((pg_temp.member('Left')).phone, '+20100000003', 'their number is as it was');

   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1', 'aal1');
   select throws_ok($$select public.set_my_phone('+20100000010')$$, '42501', 'multi-factor authentication required for this role',
     'an owner who has not taken the second step saves nothing');
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1');
   select lives_ok($$select public.set_my_phone('+20100000010')$$, 'with the second step the owner saves it');
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3', 'aal1');
   select lives_ok($$select public.set_my_phone('+20100000011')$$, 'an employee needs no second step');

   reset role;
   select ok(not has_function_privilege('anon', 'public.set_my_phone(text)', 'execute')
         and not has_function_privilege('anon', 'app.set_my_phone(text)', 'execute'), 'a visitor cannot call it');
   select ok(has_function_privilege('authenticated', 'public.set_my_phone(text)', 'execute'), 'a signed-in person can');

   -- ================================================================================================
   -- B. The manager's edit is recorded.
   -- ================================================================================================
   set local role authenticated;
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a2');
   select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000014', 'Colleague', '+20100000022')$$,
     'a manager edits a member''s phone');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).payload,
     '{"changed": ["phone"]}'::jsonb, 'only the phone is named');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).actor_user_id,
     'c2290000-0000-0000-0000-000000000012'::uuid, 'the manager is the actor');
   select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000014', 'Colleague Two', '+20100000023')$$,
     'a manager edits both');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).payload,
     '{"changed": ["full_name", "phone"]}'::jsonb, 'both are named');
   select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000014', 'Colleague', null)$$,
     'a manager edits the name alone');
   select is((pg_temp.last_event('user_details_changed', 'c2290000-0000-0000-0000-000000000014')).payload,
     '{"changed": ["full_name"]}'::jsonb, 'the name alone is named');
   select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000014'), 3, 'three edits, three records');

   -- ================================================================================================
   -- C. A deactivation says why.
   -- ================================================================================================
   select lives_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000014', false, '  Left the company  ')$$,
     'a manager deactivates a member with a reason');
   select is((pg_temp.last_event('user_deactivated', 'c2290000-0000-0000-0000-000000000014')).reason, 'Left the company',
     'the reason is in the record, trimmed');
   select is((pg_temp.last_event('user_deactivated', 'c2290000-0000-0000-0000-000000000014')).new_state, 'inactive',
     'beside the new state');
   select is(pg_temp.events_of('user_details_changed', 'c2290000-0000-0000-0000-000000000014'), 3,
     'a deactivation is not an edit of details');
   select lives_ok($$update public.users set is_active = true where id = 'c2290000-0000-0000-0000-000000000014'$$,
     'the member is restored by a plain edit in the same transaction');
   select is((pg_temp.last_event('user_reactivated', 'c2290000-0000-0000-0000-000000000014')).reason, null,
     'which does not inherit the earlier reason');
   select lives_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000014', true, 'Already active')$$,
     'turning on an active member changes nothing');
   select is(pg_temp.events_of('user_reactivated', 'c2290000-0000-0000-0000-000000000014'), 1, 'and records nothing');
   select lives_ok($$update public.users set is_active = false where id = 'c2290000-0000-0000-0000-000000000014'$$,
     'a plain edit after it');
   select is((pg_temp.last_event('user_deactivated', 'c2290000-0000-0000-0000-000000000014')).reason, null,
     'does not inherit the unused reason');
   select lives_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000014', true, '   ')$$, 'a blank reason is accepted');
   select is((pg_temp.last_event('user_reactivated', 'c2290000-0000-0000-0000-000000000014')).reason, null, 'and stored as none');
   select lives_ok($$select public.set_user_active(p_user_id => 'c2290000-0000-0000-0000-000000000014', p_is_active => false)$$,
     'a caller that sends no reason still works');
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3');
   select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000012', false, 'No')$$,
     '42501', 'permission denied: MANAGE_USERS', 'an employee deactivates nobody, whatever the reason');
   reset role;
   select ok(to_regprocedure('public.set_user_active(uuid, boolean)') is null
         and to_regprocedure('app.set_user_active(uuid, boolean)') is null, 'the functions without a reason are gone');
   select ok(not has_function_privilege('anon', 'public.set_user_active(uuid, boolean, text)', 'execute')
         and not has_function_privilege('anon', 'app.set_user_active(uuid, boolean, text)', 'execute')
         and has_function_privilege('authenticated', 'public.set_user_active(uuid, boolean, text)', 'execute'),
     'the new ones are for signed-in people only');

   -- ================================================================================================
   -- D. The company's details.
   -- ================================================================================================
   set local role authenticated;
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1');
   select lives_ok(
     $$select public.update_company_details(' Phone Travel Co ', ' Phone Travel LLC ', '+20 2 1234-5678', ' Info@Phone.Example ')$$,
     'the owner saves the company''s details');
   select is((select array[t.name, t.legal_name, t.primary_phone, t.primary_email] from (select (pg_temp.company('1')).*) t),
     array['Phone Travel Co', 'Phone Travel LLC', '+20212345678', 'info@phone.example'], 'trimmed and in one form');
   select is((pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).payload,
     '{"previous": {"name": "Phone Travel", "legal_name": null, "primary_phone": null, "primary_email": null, "default_currency_code": null},
       "current": {"name": "Phone Travel Co", "legal_name": "Phone Travel LLC", "primary_phone": "+20212345678", "primary_email": "info@phone.example", "default_currency_code": null}}'::jsonb,
     'the record holds what was there and what is there now');
   select is((select array[e.actor_user_id::text, e.entity_type, e.tenant_id::text, e.severity_code]
                from (select (pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).*) e),
     array['c2290000-0000-0000-0000-000000000011', 'tenant', 'c2290000-0000-0000-0000-000000000001', 'info'],
     'by the owner, about the company, in the company''s own log');
   select lives_ok(
     $$select public.update_company_details('Phone Travel Co', 'Phone Travel LLC', '+20212345678', 'info@phone.example')$$,
     'the same details again are accepted');
   select is(pg_temp.events_of('company_details_changed', 'c2290000-0000-0000-0000-000000000001'), 1, 'and record nothing');
   select throws_ok($$select public.update_company_details('  ', 'X', null, null)$$, '22023', 'the company name is required',
     'a company keeps a name');
   select throws_ok($$select public.update_company_details('Phone Travel Co', null, 'soon', null)$$, '22023',
     'the phone number is not valid', 'a phone is a number');
   select throws_ok($$select public.update_company_details('Phone Travel Co', null, null, 'info@phone')$$, '22023',
     'the email address is not valid', 'an email has a full address');
   select lives_ok($$select public.update_company_details('Phone Travel Co', '', ' ', null)$$, 'blanks clear the other three');
   select is((select array[t.name, t.legal_name, t.primary_phone, t.primary_email] from (select (pg_temp.company('1')).*) t),
     array['Phone Travel Co', null, null, null], 'and only those');
   select is((select array[t.name, t.primary_phone] from (select (pg_temp.company('2')).*) t),
     array['Rival Travel', '+20111111111'], 'another company is untouched');

   select lives_ok($$update public.tenants set legal_name = 'Direct LLC' where id = 'c2290000-0000-0000-0000-000000000001'$$,
     'a direct edit of one of the four is still accepted');
   select is((pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).payload #>> '{current,legal_name}',
     'Direct LLC', 'and recorded as well');
   select lives_ok($$update public.tenants set default_currency_code = 'USD' where id = 'c2290000-0000-0000-0000-000000000001'$$,
     'the owner still chooses the default currency');
   select is((pg_temp.last_event('company_details_changed', 'c2290000-0000-0000-0000-000000000001')).payload #> '{current,default_currency_code}',
     '"USD"'::jsonb, 'and that is recorded too');
   select throws_ok(format('update public.tenants set %s where id = %L', v.change, 'c2290000-0000-0000-0000-000000000001'),
     '42501', 'permission denied for table tenants', v.what)
   from (values ($$status = 'disabled'$$, 'the owner does not write the status'),
                ($$slug = 'taken'$$, 'the owner does not write the slug'),
                ($$trial_ends_at = now() + interval '1 year'$$, 'the owner does not write the trial end')) as v(change, what);

   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a3');
   select throws_ok($$select public.update_company_details('Mine', null, null, null)$$,
     '42501', 'permission denied: MANAGE_TENANT_SETTINGS', 'an employee does not edit the company');

   reset role;
   select is((select array_agg(a.attname::text order by a.attname) from pg_attribute a
               where a.attrelid = 'public.tenants'::regclass and a.attnum > 0 and not a.attisdropped
                 and has_column_privilege('authenticated', 'public.tenants', a.attname, 'update')),
     array['default_currency_code', 'legal_name', 'name', 'primary_email', 'primary_phone'], 'exactly five columns are writable with a session');
   select ok(not has_function_privilege('anon', 'public.update_company_details(text, text, text, text)', 'execute')
         and not has_function_privilege('anon', 'app.update_company_details(text, text, text, text)', 'execute')
         and not has_function_privilege('authenticated', 'app.emit_company_details_change()', 'execute'),
     'a visitor cannot edit the company, and nobody calls the recorder');
   select set_config('request.jwt.claims', '', true);
   update public.tenants set legal_name = 'Seeded LLC' where id = 'c2290000-0000-0000-0000-000000000001';
   select is(pg_temp.events_of('company_details_changed', 'c2290000-0000-0000-0000-000000000001'), 4,
     'a write without a session records nothing, as for branches');

   -- E. The edges of the guard and of the records.
   -- The manager loses one key an employee holds, by a personal refusal.
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect)
   select 'c2290000-0000-0000-0000-000000000001', 'c2290000-0000-0000-0000-000000000012', p.id, 'deny' from public.permissions p where p.key = 'SEND_QUOTATION';

   set local role authenticated;
   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a2');
   select throws_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000016', 'Renamed', null)$$,
     '42501', 'permission denied: the user is outside the part of the organisation you manage',
     'a member who has not signed in yet is under the same reach rule: only their own first sign-in passes it');
   select lives_ok($$select public.update_tenant_user('c2290000-0000-0000-0000-000000000013', 'Seller', '+20100000031')$$,
     'a manager who lacks one of the member''s keys still edits their details');
   select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000013', false, 'No')$$,
     '42501', 'permission denied: the member holds the employee role, which carries keys you do not hold',
     'but does not turn them off');
   select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000099', false)$$, 'P0001', 'target user is not in your tenant',
     'an unknown member is refused, not passed over');
   select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000021', false)$$, 'P0001', 'target user is not in your tenant',
     'and so is a member of another company');

   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a6');
   select throws_ok($$select public.set_user_active('c2290000-0000-0000-0000-000000000013', false)$$, 'P0001', 'no active tenant for caller',
     'a login without a membership turns nobody off');
   select throws_ok(
     $$select pg_temp.past_rls('update public.users set auth_user_id = ''c2290000-0000-0000-0000-0000000000a6'', tenant_id = ''c2290000-0000-0000-0000-000000000002'' where id = ''c2290000-0000-0000-0000-000000000016''')$$,
     '42501', 'permission denied: MANAGE_USERS', 'the first sign-in does not move the membership to another company');
   select lives_ok(
     $$select pg_temp.past_rls('update public.users set auth_user_id = ''c2290000-0000-0000-0000-0000000000a6'' where id = ''c2290000-0000-0000-0000-000000000016''')$$,
     'the first sign-in itself links the membership');

   select pg_temp.as_user('c2290000-0000-0000-0000-0000000000a1');
   select pg_temp.past_rls('insert into public.users (id, tenant_id, full_name, email, auth_user_id) values
     (''c2290000-0000-0000-0000-000000000017'', ''c2290000-0000-0000-0000-000000000001'', ''Joined'', ''joined229@example.com'', ''c2290000-0000-0000-0000-0000000000a7''),
     (''c2290000-0000-0000-0000-000000000018'', ''c2290000-0000-0000-0000-000000000001'', ''Invited'', ''invited229@example.com'', null)');
   select is((pg_temp.last_event('user_created', 'c2290000-0000-0000-0000-000000000017')).payload,
     '{"email": "joined229@example.com", "has_auth_link": true}'::jsonb, 'a new member is recorded, with a login');
   select is((pg_temp.last_event('user_created', 'c2290000-0000-0000-0000-000000000018')).payload,
     '{"email": "invited229@example.com", "has_auth_link": false}'::jsonb, 'or without one');
   select is((pg_temp.last_event('user_created', 'c2290000-0000-0000-0000-000000000018')).severity_code, 'info', 'as an ordinary event');

   select throws_ok($$select public.update_company_details('Phone Travel Co', null, 'x+20212345678', null)$$,
     '22023', 'the phone number is not valid', 'a phone number with text before it is refused');
   select throws_ok($$select public.update_company_details('Phone Travel Co', null, '+20212345678x', null)$$,
     '22023', 'the phone number is not valid', 'and with text after it');
   select throws_ok($$select public.update_company_details('Phone Travel Co', null, null, 'a b@c.example')$$,
     '22023', 'the email address is not valid', 'an email address with text before it is refused');
   select throws_ok($$select public.update_company_details('Phone Travel Co', null, null, 'a@b.example x')$$,
     '22023', 'the email address is not valid', 'and with text after it');
   update public.tenants set legal_name = legal_name where id = 'c2290000-0000-0000-0000-000000000001';
   select is(pg_temp.events_of('company_details_changed', 'c2290000-0000-0000-0000-000000000001'), 4, 'a save that changes nothing records nothing');
   reset role;

   select ok((select bool_and(p.prosecdef) from pg_proc p
              where p.oid in ('app.emit_membership_change()'::regprocedure, 'app.emit_company_details_change()'::regprocedure)),
     'the records are written as the table owner: no member needs a right on the event log for them');
   select is((select count(*)::int from regexp_matches(pg_get_functiondef('app.set_user_active(uuid, boolean, text)'::regprocedure),
                'set_config\(''app\.transition_reason'', [^;]*, true\)', 'g')), 2,
     'the reason lives for the transaction only: a pooled connection never carries it to the next request');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 35f2bfca610433603185d592677a021de5c99ff8.

5. Check whether `supabase/tests/53_api_surface_test.sql` contains `('set_my_phone'),`; if so record Already Applied when its Git blob is 98fd295746cc19861260f4a7c3c14bc474c6855b, and otherwise stop and report. Otherwise make exactly these 3 edits (test 53: the two new endpoints), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       ('switch_features');
   ```
   insert
   ```text
   -- 2026-12-23: a person's own phone and the logged company details, both SECURITY INVOKER wrappers.
   insert into _expected_endpoints (name) values
       ('set_my_phone'),
       ('update_company_details');
   ```

   b) replace the line
   ```text
     131,
   ```
   with
   ```text
     133,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 131 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 133 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is 98fd295746cc19861260f4a7c3c14bc474c6855b.

6. Check whether `supabase/tests/132_tenant_row_authority_test.sql` contains `OBSERVABILITY=N/A: the only recorded tenant change is`; if so record Already Applied when its Git blob is 24c5e6cb6b888e9c7e5db1b9f58375d145b0e283, and otherwise stop and report. Otherwise make exactly these 2 edits (test 132: the authority over the company row after the narrowed update), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- OBSERVABILITY=N/A: canon 27 defines no tenant-settings event, so there is no record to compare.
   ```
   with
   ```text
   -- OBSERVABILITY=N/A: the only recorded tenant change is `company_details_changed`, pinned in `229_...`.
   ```

   b) replace the lines
   ```text
       where id='13200000-0000-0000-0000-000000000001'$$,
     '42501','new row violates row-level security policy for table "tenants"',
   ```
   with
   ```text
       where id='13200000-0000-0000-0000-000000000001'$$,
     '42501','permission denied for table tenants',
   ```

   The resulting file's Git blob is 24c5e6cb6b888e9c7e5db1b9f58375d145b0e283.

7. Check whether `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` contains `select plan(105);`; if so record Already Applied when its Git blob is 23bb39f290056450b7010a41f6df7d76416c56f4, and otherwise stop and report. Otherwise make exactly these 3 edits (test 195: two more refusals without an active tenant), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(103);
   ```
   with
   ```text
   select plan(105);
   ```

   b) immediately after the line
   ```text
   select throws_ok($q$select app.set_minimum_markup(null::numeric)$q$,'P0001','no active tenant for caller','app.set_minimum_markup refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.set_my_phone(null::text)$q$,'P0001','no active tenant for caller','app.set_my_phone refuses a caller with no active tenant');
   ```

   c) immediately after the line
   ```text
   select throws_ok($q$select app.switch_features(null::text[], null::boolean)$q$,'P0001','no active tenant for caller','app.switch_features refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.update_company_details(null::text, null::text, null::text, null::text)$q$,'P0001','no active tenant for caller','app.update_company_details refuses a caller with no active tenant');
   ```

   The resulting file's Git blob is 23bb39f290056450b7010a41f6df7d76416c56f4.

8. Check whether `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql` contains `select set_config('l.ar', id::text, true) from r;`; if so record Already Applied when its Git blob is f125262ad0d0f573545b4aae8bc075363ce851ba, and otherwise stop and report. Otherwise make exactly this one edit (test 197: the other approval type is prepared as its own row), each matched once, and change nothing else:

   a) replace the line
   ```text
   select is(pg_temp.t338($p$reset role; update public.booking_items set finance_approval_required=true where id=current_setting('l.i')::uuid; set local role authenticated;select set_config('l.ar', app.request_finance_approval(current_setting('l.i')::uuid,'spec338')::text, true);reset role; update public.approval_requests set approval_type_code='refund_approval' where id=current_setting('l.ar')::uuid; set local role authenticated;$p$, $q$select app.review_finance_approval(p_approval_request_id => current_setting('l.ar')::uuid, p_decision => 'approved', p_reason => 'spec338 reason')$q$), $m$P0001|this RPC only reviews finance_execution_approval requests$m$, $d$app.review_finance_approval#4 refuses$d$);
   ```
   with
   ```text
   select is(pg_temp.t338($p$reset role; update public.booking_items set finance_approval_required=true where id=current_setting('l.i')::uuid; set local role authenticated;select set_config('l.ar', app.request_finance_approval(current_setting('l.i')::uuid,'spec338')::text, true);reset role; with r as (insert into public.approval_requests (tenant_id, approval_type_code, approval_status_code, requested_by, related_entity_type, related_entity_id, booking_item_id, reason) select tenant_id, 'refund_approval', approval_status_code, requested_by, related_entity_type, related_entity_id, booking_item_id, reason from public.approval_requests where id=current_setting('l.ar')::uuid returning id) select set_config('l.ar', id::text, true) from r; set local role authenticated;$p$, $q$select app.review_finance_approval(p_approval_request_id => current_setting('l.ar')::uuid, p_decision => 'approved', p_reason => 'spec338 reason')$q$), $m$P0001|this RPC only reviews finance_execution_approval requests$m$, $d$app.review_finance_approval#4 refuses$d$);
   ```

   The resulting file's Git blob is f125262ad0d0f573545b4aae8bc075363ce851ba.

9. Check whether `scripts/verify_database.sql` contains `if n <> 695 then raise exception`; if so record Already Applied when its Git blob is 37a2742ba436e1afd2b17d867d62de8b47f472c2, and otherwise stop and report. Otherwise make exactly these 3 edits (the DATABASE smoke: 695 catalog values), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 693 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 695 catalog
   ```

   b) replace the line
   ```text
       if n <> 693 then raise exception 'CHECK 6b FAILED: expected 693 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 693 -> 695: (20261223100000) registered user_details_changed and company_details_changed on event_type.
       if n <> 695 then raise exception 'CHECK 6b FAILED: expected 695 catalog_values, found %', n; end if;
   ```

   c) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/693 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/695 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 37a2742ba436e1afd2b17d867d62de8b47f472c2.

10. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `## company_details_changed`; if so record Already Applied when its Git blob is df8bdcdacd07512f27c5b4d6a2aca982858a7a89, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 27: the two new events), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   ## user_deactivated

   Severity: security

   ```
   insert
   ```text
   Its reason is the one given to `public.set_user_active`, or empty (`20261223100000`).

   ```

   b) immediately after the lines
   ```text
   A company added, renamed, reordered or retired a value of one of its own lists, through `public.save_list_value` (SPEC-369).

   ```
   insert
   ```text
   ## user_details_changed

   Severity: info

   A member's name or phone changed, by an administrator or, for the own phone, through `public.set_my_phone` (`20261223100000`). The payload names the changed fields and never holds their values.

   ## company_details_changed

   Severity: info

   A company changed its name, legal name, phone, email or default currency, through `public.update_company_details` or directly (`20261223100000`). The payload holds the previous and the current values.

   ```

   The resulting file's Git blob is df8bdcdacd07512f27c5b4d6a2aca982858a7a89.

11. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `SECURITY DEFINER because row security asks MANAGE_USERS`; if so record Already Applied when its Git blob is c6ce34297e46de619b85ce21c131ac29767f20f4, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 28: who may do the new writes), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `app.add_lead_tag`, `app.remove_lead_tag` | the lead's handler, or ASSIGN_LEAD |
   ```
   insert
   ```text
   | `app.update_company_details` | MANAGE_TENANT_SETTINGS |
   | `app.set_my_phone` | none: the caller's own phone and nothing else |
   ```

   b) replace the line
   ```text
   Every door is SECURITY INVOKER: RLS and the triggers decide; the RPC adds the tenant and name checks.
   ```
   with
   ```text
   Every door is SECURITY INVOKER: RLS and the triggers decide; the RPC adds the tenant and name checks. The one
   exception is `app.set_my_phone`, SECURITY DEFINER because row security asks MANAGE_USERS for every UPDATE of
   `public.users`; the membership guard still refuses any other column (`20261223100000`).
   ```

   The resulting file's Git blob is c6ce34297e46de619b85ce21c131ac29767f20f4.

12. Check whether `apps/web/messages/en.json` contains `"company_details_changed": "Company details changed"`; if so record Already Applied when its Git blob is 46f79725dc34f79b702570b526f1057af05f2789, and otherwise stop and report. Otherwise make exactly these 3 edits (the English labels of the two new events), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "company_asset_created": "Company asset added",
   ```
   insert
   ```text
         "company_details_changed": "Company details changed",
   ```

   b) immediately after the line
   ```text
         "user_deactivated": "Member deactivated",
   ```
   insert
   ```text
         "user_details_changed": "Member details changed",
   ```

   c) immediately after the line
   ```text
         "task": "Task",
   ```
   insert
   ```text
         "tenant": "Company",
   ```

   The resulting file's Git blob is 46f79725dc34f79b702570b526f1057af05f2789.

13. Check whether `apps/web/messages/ar.json` contains `"company_details_changed": "تعديل بيانات الشركة"`; if so record Already Applied when its Git blob is 3465a49ea053d0e4e6520c6985c113665e955629, and otherwise stop and report. Otherwise make exactly these 3 edits (the Arabic labels of the two new events), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "company_asset_created": "إضافة أصل للشركة",
   ```
   insert
   ```text
         "company_details_changed": "تعديل بيانات الشركة",
   ```

   b) immediately after the line
   ```text
         "user_deactivated": "إيقاف حساب عضو",
   ```
   insert
   ```text
         "user_details_changed": "تعديل بيانات عضو",
   ```

   c) immediately after the line
   ```text
         "task": "مهمة",
   ```
   insert
   ```text
         "tenant": "الشركة",
   ```

   The resulting file's Git blob is 3465a49ea053d0e4e6520c6985c113665e955629.

14. Check whether `apps/web/src/lib/activity.ts` contains `tenant: null,`; if so record Already Applied when its Git blob is 5bfe78122ef9a45f932e703fba16311dc4635cdc, and otherwise stop and report. Otherwise make exactly this one edit (the company as a record kind of the activity log), each matched once, and change nothing else:

   a) immediately after the line
   ```text
     task: null,
   ```
   insert
   ```text
     tenant: null,
   ```

   The resulting file's Git blob is 5bfe78122ef9a45f932e703fba16311dc4635cdc.

15. Check whether `apps/web/src/lib/database.types.ts` contains `approval_requests_requested_currency_code_fkey`; if so record Already Applied when its Git blob is 694d65cd16c8a2aee2e95dd090dc3af8b9a45f15, and otherwise stop and report. Otherwise make exactly these 7 edits (the generated types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "approval_status_code": string,"approval_type_code": string,"booking_item_id": string | null,"document_id": string | null,"id": string,"payload": Json | null,"reason": string | null,"rejection_reason": string | null,"related_entity_id": string,"related_entity_type": string,"requested_at": string,"requested_by": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"tenant_id": string
   ```
   with
   ```text
                       "approval_status_code": string,"approval_type_code": string,"booking_item_id": string | null,"document_id": string | null,"id": string,"payload": Json | null,"reason": string | null,"rejection_reason": string | null,"related_entity_id": string,"related_entity_type": string,"requested_at": string,"requested_by": string | null,"requested_cost_amount": number | null,"requested_currency_code": string | null,"requested_selling_amount": number | null,"reviewed_at": string | null,"reviewed_by": string | null,"tenant_id": string
   ```

   b) replace the line
   ```text
                       "approval_status_code": string,"approval_type_code": string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id": string,"related_entity_type": string,"requested_at"?: string,"requested_by"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id": string
   ```
   with
   ```text
                       "approval_status_code": string,"approval_type_code": string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id": string,"related_entity_type": string,"requested_at"?: string,"requested_by"?: string | null,"requested_cost_amount"?: number | null,"requested_currency_code"?: string | null,"requested_selling_amount"?: number | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id": string
   ```

   c) replace the line
   ```text
                       "approval_status_code"?: string,"approval_type_code"?: string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id"?: string,"related_entity_type"?: string,"requested_at"?: string,"requested_by"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id"?: string
   ```
   with
   ```text
                       "approval_status_code"?: string,"approval_type_code"?: string,"booking_item_id"?: string | null,"document_id"?: string | null,"id"?: string,"payload"?: Json | null,"reason"?: string | null,"rejection_reason"?: string | null,"related_entity_id"?: string,"related_entity_type"?: string,"requested_at"?: string,"requested_by"?: string | null,"requested_cost_amount"?: number | null,"requested_currency_code"?: string | null,"requested_selling_amount"?: number | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"tenant_id"?: string
   ```

   d) immediately after the lines
   ```text
         columns: ["tenant_id","requested_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```
   insert
   ```text
       },{
         foreignKeyName: "approval_requests_requested_currency_code_fkey"
         columns: ["requested_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
   ```

   e) immediately after the lines
   ```text
   { Args: { "p_percent"?: number }; Returns: undefined
                              },
   ```
   insert
   ```text
   "set_my_phone":
   { Args: { "p_phone": string }; Returns: undefined
                              },
   ```

   f) replace the line
   ```text
   { Args: { "p_is_active": boolean,"p_user_id": string }; Returns: undefined
   ```
   with
   ```text
   { Args: { "p_is_active": boolean,"p_reason"?: string,"p_user_id": string }; Returns: undefined
   ```

   g) immediately after the lines
   ```text
   { Args: { "p_address": string,"p_branch_id": string,"p_branch_type": string,"p_name": string,"p_primary_phone": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "update_company_details":
   { Args: { "p_legal_name": string,"p_name": string,"p_primary_email": string,"p_primary_phone": string }; Returns: undefined
                              },
   ```

   The resulting file's Git blob is 694d65cd16c8a2aee2e95dd090dc3af8b9a45f15.

16. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `**129 RPC endpoints executable`; if so record Already Applied when its Git blob is 7325e5a7e710b1646065dc2a82e13bd583a116d6, and otherwise stop and report. Otherwise make exactly these 7 edits (the generated API contract, 129 endpoints), each matched once, and change nothing else:

   a) replace the line
   ```text
   | `review_finance_approval` | p_approval_request_id uuid, p_decision text, p_reason text | `text` | invoker | APPROVE_FINANCE or CREATE_BOOKING_ITEM | - | approval_requests, booking_items | 6 | yes |
   ```
   with
   ```text
   | `review_finance_approval` | p_approval_request_id uuid, p_decision text, p_reason text | `text` | invoker | APPROVE_FINANCE or CREATE_BOOKING_ITEM | - | approval_requests, booking_items | 7 | yes |
   ```

   b) immediately after the line
   ```text
   | `set_minimum_markup` | p_percent numeric | `void` | invoker | MANAGE_TENANT_SETTINGS | tenant_settings | - | 1 | -- |
   ```
   insert
   ```text
   | `set_my_phone` | p_phone text | `void` | invoker | - | - | users | 3 | -- |
   ```

   c) replace the line
   ```text
   | `set_user_active` | p_user_id uuid, p_is_active boolean | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
   ```
   with
   ```text
   | `set_user_active` | p_user_id uuid, p_is_active boolean, p_reason text | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
   ```

   d) immediately after the line
   ```text
   | `update_branch` | p_branch_id uuid, p_name text, p_branch_type text, p_primary_phone text, p_address text | `void` | invoker | MANAGE_BRANCHES | - | branches | 2 | yes |
   ```
   insert
   ```text
   | `update_company_details` | p_name text, p_legal_name text, p_primary_phone text, p_primary_email text | `void` | invoker | MANAGE_TENANT_SETTINGS | - | tenants | 4 | -- |
   ```

   e) replace the line
   ```text
   **127 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **129 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```

   f) replace the line
   ```text
   | `approval_requests` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
   ```
   with
   ```text
   | `approval_requests` | `-IU-` | yes | conditional | scope_insert, scope_read, scope_update |
   ```

   g) replace the line
   ```text
   | `tenants` | `SIU-` | no | no | scope_delete, scope_insert, scope_read, scope_update |
   ```
   with
   ```text
   | `tenants` | `SI--` | no | no | scope_delete, scope_insert, scope_read, scope_update |
   ```

   The resulting file's Git blob is 7325e5a7e710b1646065dc2a82e13bd583a116d6.

17. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-23 (CRM SPEC-373`; if so record Already Applied when its Git blob is a67dba9a2a2a2be0827437ff3efbffcdf99f5d57, and otherwise stop and report. Otherwise make exactly these 4 edits (the gap register: the gaps this contract closes), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-22 (CRM SPEC-369, F4 features: no finding opened; migrations `20261222090000` to `20261222120000`, guard tests 224 to 227.)
   ```
   with
   ```text
   Last updated: 2026-12-23 (CRM SPEC-373: AR-4, AR-5, USR-7 and TENANT-3 found and fixed; migrations `20261223090000` and `20261223100000`, guard tests 228 and 229.)

   Previously: 2026-12-22 (CRM SPEC-369, F4 features: no finding opened; migrations `20261222090000` to `20261222120000`, guard tests 224 to 227.)
   ```

   b) immediately after the line
   ```text
   | TENANT-2 | **A tenant could be provisioned with no default currency, and then every quotation failed** | data integrity · product | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-20 (CRM SPEC-365, `20261219100000`).** `app.provision_tenant` accepted a null or blank `default_currency_code`, and pricing needs it. Repair: provisioning refuses a missing currency. Guard: `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql`. | — | SPEC-365-finance-gates-price-caps-statements-and-instalments | 12-20 | 12-20 |
   ```
   insert
   ```text
   | TENANT-3 | **A table-wide UPDATE grant on `tenants` let a holder of `MANAGE_TENANT_SETTINGS` rewrite the company's `slug`, status and trial dates, and no edit of the company was recorded** | security · audit | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-23 (CRM SPEC-373, `20261223100000`).** Repair: the grant names five columns (name, legal name, phone, email, default currency), `public.update_company_details` is the bounded door for the first four, and every change of the five is recorded as `company_details_changed`. Guard: `229_own_phone_deactivation_reason_and_company_details_test.sql`. | — | SPEC-373-price-bound-approval-own-phone-and-recorded-company-details | 12-23 | 12-23 |
   ```

   c) immediately after the line
   ```text
   | AR-3 | **The reviewer's direct table door changed an approval request outside every rule the RPC keeps** | security / state | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-11-09 (SPEC-299, `20261109120000`), DEPLOYED to Primary under the exact-SHA Gate-2 record of this contract; the fresh Primary ledger, functions and structure equal local.** **MEASURED** at `a4fc1e1`: RLS `scope_update` opens the table to the reviewer the request type names, by design, but no rule bound what that door could write. After an RPC rejection, a finance manager's plain `update` turned the request `approved` (the item stayed `rejected`, no event), and approved a pending request on a CANCELLED booking that the RPC refuses. **Repaired:** the AR-1 guard holds on every door, and an approval of a booking-item request obeys the RPC's parent-state rule (item not archived, cancelled or no_show; booking not archived, completed or cancelled), 23514; a rejection stays possible. **Recorded positions, not repaired:** a direct approval of a still-pending request leaves the item pending with no cost lock and no event (an authorized reviewer, no money effect; reopening trigger: a consumer that reads the request instead of the item); a `ceo` or `owner` may approve their own request (separation of duties is an owner policy; reopening trigger: that policy); the RPC's requester-`cancelled` branch is unreachable because the item guard charges APPROVE_FINANCE (withdrawal covers the need). Pinned by `159_...` | — | SPEC-299-a-decided-approval-is-final | 11-09 | 11-09 |
   ```
   insert
   ```text
   | AR-4 | **A finance approval was bound to the booking item but not to the price: a price changed after the request was approved unseen** | security · financial integrity | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-23 (CRM SPEC-373, `20261223090000`).** Reproduced in the local sandbox: asked at 105, price then lowered to 50 under a cost of 100, and the old request still approved the item; the same with a raised cost, with another currency, and when the edit committed first in a race of two connections. Repair: the request stores the selling price, the cost and the currency it was asked for, a review refuses when any of them differs from the item (`23514`, "the price has changed since this approval was requested: ask for approval again"), and the item, the type and the stored price of a request cannot be changed. A request made before this migration carries no price: it can be rejected or replaced, not approved. NOT CHANGED: raising or lowering an already approved price to a value at or above the company minimum keeps the approval, as before. Guard: `228_an_approval_holds_for_the_price_reviewed_test.sql`. | — | SPEC-373-price-bound-approval-own-phone-and-recorded-company-details | 12-23 | 12-23 |
   | AR-5 | **The person who asked for finance approval could not withdraw the request, although the rule and the screen say they can** | workflow · authorization | Low | R | 6 | M | ✅ | **✅ FIXED 2026-12-23 (CRM SPEC-373, `20261223090000`).** AR-3 recorded that the requester's `cancelled` branch of `review_finance_approval` is unreachable, with a requester-cancel requirement as the reopening trigger. That requirement exists: ADR-0020 and SPEC-082 let the booking operator withdraw an approval request on an item they manage, and the web screen offers the button. Reproduced on the released functions: the requesting salesperson and the department manager were refused for `APPROVE_FINANCE`, the finance manager for `CREATE_BOOKING_ITEM`. It failed closed. Repair: `app.close_withdrawn_finance_request` closes the pending request and its item state for a holder of `CREATE_BOOKING_ITEM` within their item scope; no permission key, RPC signature or approval power changed. Guard: `228_an_approval_holds_for_the_price_reviewed_test.sql`. | — | SPEC-373-price-bound-approval-own-phone-and-recorded-company-details | 12-23 | 12-23 |
   ```

   d) immediately after the line
   ```text
   | USR-6 | **Any holder of `MANAGE_USERS` could change any member of the tenant, so account control could not follow the org chart** | security · authorization | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-12 (CRM SPEC-356, `20261209100000`).** The owner's instruction of 2026-12-09: control flows down the hierarchy (owner over the CEO, the CEO over branch managers, branch managers over department managers, department managers over their staff), and suspend, password reset and TOTP reset follow the same chart. A rank model (`app.role_rank`: owner 5; ceo and system_administrator 4; branch_manager and finance_manager 3; department_manager 2; other roles 1) and `app.can_reach_user` (strictly lower rank, and inside the caller's branch or department unless the caller is tenant-wide) now gate the four guards on role assignment, placement, membership and permission grant. One new door, `request_user_security_action(p_user_id, p_action)`, checks `MANAGE_USERS`, the tenant, self (refused), reach (refused) and a rate limit of 20 per 10 minutes, then suspends or unsuspends (`users.is_active`) or records `password_reset` / `totp_reset` for the Edge Function `user-security`, the only holder of the Auth admin key, which performs the Auth change. `209_account_control_follows_the_org_chart_test.sql` (44 assertions) was red before the migration and green after; `204` moves one staff member from employee to department manager to follow the chart, with no assertion weakened; the local web test of the Edge Function passed 26 of 26 including refusals outside the chart, another branch and another tenant. |
   ```
   insert
   ```text
   | USR-7 | **A member could not correct their own phone, a change of a member's name or phone left no record, and a deactivation never carried its reason** | product · audit | Medium | R | 6 | M | ✅ | **✅ FIXED 2026-12-23 (CRM SPEC-373, `20261223100000`).** Only a holder of `MANAGE_USERS` could change a phone; the event `user_deactivated` always stored an empty reason. Repair: `public.set_my_phone` changes the caller's own phone and nothing else; `user_details_changed` records who changed which detail; `public.set_user_active` takes an optional reason and the event keeps it. Name, email, role and branch stay administrator-only. Guard: `229_own_phone_deactivation_reason_and_company_details_test.sql`. | — | SPEC-373-price-bound-approval-own-phone-and-recorded-company-details | 12-23 | 12-23 |
   ```

   The resulting file's Git blob is a67dba9a2a2a2be0827437ff3efbffcdf99f5d57.

18. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2026-12-23 (CRM SPEC-373`; if so record Already Applied when its Git blob is 21546f0eed0f94c99b11d8ef2380566d6e48be4a, and otherwise stop and report. Otherwise make exactly these 4 edits (the surface disposition of the changed tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-22 (CRM SPEC-369: `feature_groups` and `tenant_features` are born `AUDITED` at `ADVERSARIAL`, proved by test 224; `tenant_settings` gains the smallest profit over cost, proved by test 227.)
   ```
   with
   ```text
   Last updated: 2026-12-23 (CRM SPEC-373: `approval_requests`, `tenants` and `users` keep their dispositions and gain AR-4, AR-5, TENANT-3 and USR-7, proved by tests 228 and 229.)

   Previously: 2026-12-22 (CRM SPEC-369: `feature_groups` and `tenant_features` are born `AUDITED` at `ADVERSARIAL`, proved by test 224; `tenant_settings` gains the smallest profit over cost, proved by test 227.)
   ```

   b) replace the line
   ```text
   | `approval_requests` | **AUDITED** | ADVERSARIAL | `SPEC-299-a-decided-approval-is-final` | AR-1, AR-2, AR-3, BRANCH-4 | `159_a_decided_approval_is_final_test.sql` (14 assertions, nine attack classes declared, OBSERVABILITY N/A) proves that one pending finance request per item is a unique rule refused 23505 on the table door, that a decided request cannot be re-decided or reopened (23514), that an approval cannot land on a withdrawn request, that an approval obeys the parent-state rule on the table door while a rejection stays possible, and that an edit that does not move the status is unaffected. The two-session races and mutants M1 (guard dropped) and M2 (index dropped) were each killed on the prototype; the causal negative (both removed, the `a4fc1e1` schema) brought back every measured race. **Swept and sound:** an employee's direct update touches no row (RLS); approval authority stays per request type in `scope_update`; reviewer and time are derived by `approval_requests_derive_reviewer`; an approval granted first cannot be withdrawn after (the item guard). **Recorded positions, not repaired:** a direct approval of a still-pending request leaves the item pending with no cost lock and no event; reopening trigger: a consumer that reads the request instead of the item. A `ceo` or `owner` may approve their own request; reopening trigger: an owner separation-of-duties policy. The RPC's requester-`cancelled` branch is unreachable because the item guard charges APPROVE_FINANCE; reopening trigger: a requester-cancel requirement. **2026-12-13 (CRM SPEC-361, BRANCH-4):** read scope follows the booking item's branch, the requester, company-wide read or (no booking item) the reviewer key of the type; insert only on a visible booking item; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. |
   ```
   with
   ```text
   | `approval_requests` | **AUDITED** | ADVERSARIAL | `SPEC-299-a-decided-approval-is-final` | AR-1, AR-2, AR-3, AR-4, AR-5, BRANCH-4 | `159_a_decided_approval_is_final_test.sql` (14 assertions, nine attack classes declared, OBSERVABILITY N/A) proves that one pending finance request per item is a unique rule refused 23505 on the table door, that a decided request cannot be re-decided or reopened (23514), that an approval cannot land on a withdrawn request, that an approval obeys the parent-state rule on the table door while a rejection stays possible, and that an edit that does not move the status is unaffected. The two-session races and mutants M1 (guard dropped) and M2 (index dropped) were each killed on the prototype; the causal negative (both removed, the `a4fc1e1` schema) brought back every measured race. **Swept and sound:** an employee's direct update touches no row (RLS); approval authority stays per request type in `scope_update`; reviewer and time are derived by `approval_requests_derive_reviewer`; an approval granted first cannot be withdrawn after (the item guard). **Recorded positions, not repaired:** a direct approval of a still-pending request leaves the item pending with no cost lock and no event; reopening trigger: a consumer that reads the request instead of the item. A `ceo` or `owner` may approve their own request; reopening trigger: an owner separation-of-duties policy. The RPC's requester-`cancelled` branch is unreachable because the item guard charges APPROVE_FINANCE; reopening trigger: a requester-cancel requirement. **2026-12-13 (CRM SPEC-361, BRANCH-4):** read scope follows the booking item's branch, the requester, company-wide read or (no booking item) the reviewer key of the type; insert only on a visible booking item; `213_g24_branch_scope_for_approvals_passengers_and_ledger_test.sql` proves it. **2026-12-23 (CRM SPEC-373, AR-4, AR-5):** a finance request stores the selling price, cost and currency it was asked for, a review refuses when the item no longer has them, and the reopening trigger above was met: the requester can withdraw their own pending request within their item scope; `228_an_approval_holds_for_the_price_reviewed_test.sql` proves both. |
   ```

   c) replace the line
   ```text
   | `tenants` | **AUDITED** | ADVERSARIAL | `SPEC-228-tenant-row-audit-record` | TENANT-2 | `132_tenant_row_authority_test.sql` proves that a signed-in owner sees only its own tenant row and can edit it. The same owner is refused, each by its own message, creating a tenant (provisioning is `service_role`-only), moving its tenant's id and deleting it. Its UPDATE of another tenant's row changes nothing, and `anon` holds no grant. An installed/restored removal of `scope_insert`'s tenant conjunct lets the same owner create a tenant, so that conjunct is the creation refusal's only refuser. No finding. Swept and classified as non-defects: no column an owner or CEO may write is read by anything except `name`, which only the tenant's own members see; `status` is account-level and unread, and the subscription is the only access authority (canon 35); a lapsed tenant editing its own row is outside the commercial write gate by construction, consistent with that gate's recorded scope and canon's read-only list; the global slug is canon's declared business uniqueness and has no reader; `default_currency_code` (SUP-4a) and `created_at` (SPEC-216's schema-wide question) are already owned; canon 27 defines no tenant-settings event. The `aal1` owner or CEO edit is the `tenants` member of **STEPUP-1**, classified there as having no material consequence and deliberately not pinned. **2026-12-20 (CRM SPEC-365, TENANT-2):** provisioning refuses a tenant with no default currency; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. |
   ```
   with
   ```text
   | `tenants` | **AUDITED** | ADVERSARIAL | `SPEC-228-tenant-row-audit-record` | TENANT-2, TENANT-3 | `132_tenant_row_authority_test.sql` proves that a signed-in owner sees only its own tenant row and can edit it. The same owner is refused, each by its own message, creating a tenant (provisioning is `service_role`-only), moving its tenant's id and deleting it. Its UPDATE of another tenant's row changes nothing, and `anon` holds no grant. An installed/restored removal of `scope_insert`'s tenant conjunct lets the same owner create a tenant, so that conjunct is the creation refusal's only refuser. No finding. Swept and classified as non-defects: no column an owner or CEO may write is read by anything except `name`, which only the tenant's own members see; `status` is account-level and unread, and the subscription is the only access authority (canon 35); a lapsed tenant editing its own row is outside the commercial write gate by construction, consistent with that gate's recorded scope and canon's read-only list; the global slug is canon's declared business uniqueness and has no reader; `default_currency_code` (SUP-4a) and `created_at` (SPEC-216's schema-wide question) are already owned; canon 27 defines no tenant-settings event. The `aal1` owner or CEO edit is the `tenants` member of **STEPUP-1**, classified there as having no material consequence and deliberately not pinned. **2026-12-20 (CRM SPEC-365, TENANT-2):** provisioning refuses a tenant with no default currency; `214_finance_gate_on_every_door_and_tenant_currency_required_test.sql` proves it. **2026-12-23 (CRM SPEC-373, TENANT-3):** the UPDATE grant names five columns instead of the whole table, and `company_details_changed` records every change of them; `229_own_phone_deactivation_reason_and_company_details_test.sql` proves it. |
   ```

   d) replace the line
   ```text
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. |
   ```
   with
   ```text
   | `users` | **AUDITED-OPEN** | ADVERSARIAL | `SPEC-206-slice-12-closure` | USR-1, USR-2, USR-4, ADMIN-4, USR-6, USR-7 | Deployment and adversarial evidence lives in the terminal `SPEC-203-membership-authority-and-audit`, which deployed the repair and was then Cancelled without certifying it; `SPEC-206-slice-12-closure` is the contract that certified this surface. `118_membership_authority_and_audit_test.sql` — **43 assertions, eight attack classes, two declared `N/A` with reasons.** `20260920120000` closed **USR-1** (High — the only canon-34 identity-and-access table with NO emitter at all: three membership mutations by direct DML left the tenant's event count at 2 → 2, while the same `user_created` fact through the RPC moved it 2 → 3) and **USR-2** (High — `app.authorize` is permission AND MFA, the four RLS policies call `app.has_permission`, which is permission only, so at `aal1` the RPC refused 42501 while the equivalent direct INSERT, deactivation and identity re-point all succeeded). **IDENT-2 closed by the same emitter**, because the claim moves the column that emitter observes. **What HELD is recorded as deliberately as what did not:** tenant isolation on both insert and relocation, `users_enforce_identity_binding`, and the ordinary employee self-claim, which is pinned by an `employee`-role claimant rather than a CEO fixture that would have hidden the regression. **The slice's method finding: INCIDENTAL DEFENSE ≠ INTENTIONAL CONTROL, a second time.** BEFORE triggers fire alphabetically, so `users_enforce_identity_binding` refuses the carve-out attack `23514` before the authority check is ever reached; reading those refusals as proof the guard holds would have measured the wrong control, so the incidental defence is REMOVED inside a savepoint and the same attacks re-measured as `42501` from the authorization model itself. `AUDITED-OPEN` because **USR-4** remains open — `is_platform_user` is settable and read by nothing — classified **DEFER WITH TRIGGER**, whose exact trigger is the first time any policy, function or application path reads that column. No owner decision is owed for it: nothing reads the column, so no business or compliance question has been reached. **USR-3 is NOT on this row** — `user_permission_grants` and `user_branch_assignments` are separate surfaces, and their gap is step-up only, not audit **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: the extended `app.guard_membership_authority` refuses a non-owner editing or deactivating an owner and the deactivation of the tenant's last owner; `public.update_tenant_user` and `public.set_user_active` are the bounded doors. Tests 204 and 205 pin it. The disposition stays `AUDITED-OPEN` on USR-4. **2026-12-23 (CRM SPEC-373, USR-7):** `public.set_my_phone` changes only the caller's own phone, `user_details_changed` records changes of name and phone, and a deactivation keeps its reason; `229_own_phone_deactivation_reason_and_company_details_test.sql` proves it. USR-4 stays open. |
   ```

   The resulting file's Git blob is 21546f0eed0f94c99b11d8ef2380566d6e48be4a.

19. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-23 (CRM SPEC-373`; if so record Already Applied when its Git blob is 8302ab9517576f748cedd8e9e9ab2311dbe84326, and otherwise stop and report. Otherwise make exactly this one edit (the dated plan entry), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-22 (CRM SPEC-369, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F4 database (feature groups and company switches, company lists, the activity log and approval of a low price). Migrations `20261222090000` to `20261222120000`, guard tests 224 to 227.)
   ```
   with
   ```text
   Last updated: 2026-12-23 (CRM SPEC-373, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: a finance approval holds only for the price it was asked for, the requester can withdraw the request again, a member corrects their own phone, a deactivation carries its reason, and changes to a member's details or to the company's details are recorded. Migrations `20261223090000` and `20261223100000`, guard tests 228 and 229. The three hosted workflows take their local ports from below the range Linux gives to outgoing connections. The screens for these doors are a later contract.)

   Previously: 2026-12-22 (CRM SPEC-369, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F4 database (feature groups and company switches, company lists, the activity log and approval of a low price). Migrations `20261222090000` to `20261222120000`, guard tests 224 to 227.)
   ```

   The resulting file's Git blob is 8302ab9517576f748cedd8e9e9ab2311dbe84326.

20. Check whether `.github/workflows/migration-ci.yml` contains `SUPABASE_ANALYTICS_PORT: 24327`; if so record Already Applied when its Git blob is 51fbf536cf25d6c6050666362d4b0f3a6bebcbbb, and otherwise stop and report. Otherwise make exactly this one edit (Migration CI: local ports below the range of outgoing connections), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       runs-on: ubuntu-latest
   ```
   insert
   ```text
       # Ports below 32768. Linux gives 32768-60999 to outgoing connections, and one of those once held the
       # default database port (54322) when the stack started.
       env:
         SUPABASE_API_PORT: 24321
         SUPABASE_DB_PORT: 24322
         SUPABASE_DB_SHADOW_PORT: 24320
         SUPABASE_DB_POOLER_PORT: 24329
         SUPABASE_STUDIO_PORT: 24323
         SUPABASE_INBUCKET_PORT: 24324
         SUPABASE_LOCAL_SMTP_PORT: 24324
         SUPABASE_ANALYTICS_PORT: 24327
   ```

   The resulting file's Git blob is 51fbf536cf25d6c6050666362d4b0f3a6bebcbbb.

21. Check whether `.github/workflows/web-ci.yml` contains `SUPABASE_ANALYTICS_PORT: 24327`; if so record Already Applied when its Git blob is 6e08485392759bc6c7543443f07772c1c272ac2d, and otherwise stop and report. Otherwise make exactly this one edit (Web CI: the same local ports), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       runs-on: ubuntu-latest
   ```
   insert
   ```text
       # Ports below 32768. Linux gives 32768-60999 to outgoing connections, and one of those once held the
       # default database port (54322) when the stack started.
       env:
         SUPABASE_API_PORT: 24321
         SUPABASE_DB_PORT: 24322
         SUPABASE_DB_SHADOW_PORT: 24320
         SUPABASE_DB_POOLER_PORT: 24329
         SUPABASE_STUDIO_PORT: 24323
         SUPABASE_INBUCKET_PORT: 24324
         SUPABASE_LOCAL_SMTP_PORT: 24324
         SUPABASE_ANALYTICS_PORT: 24327
   ```

   The resulting file's Git blob is 6e08485392759bc6c7543443f07772c1c272ac2d.

22. Check whether `.github/workflows/orvion-acceptance.yml` contains `SUPABASE_ANALYTICS_PORT: 24327`; if so record Already Applied when its Git blob is 2bf3b63a4ee556e35e7e5b2ccd43c2d031db0f8b, and otherwise stop and report. Otherwise make exactly this one edit (ORVION acceptance: the same local ports), each matched once, and change nothing else:

   a) immediately after the line
   ```text
       timeout-minutes: 30
   ```
   insert
   ```text
       # Ports below 32768. Linux gives 32768-60999 to outgoing connections, and one of those once held the
       # default database port (54322) when the stack started.
       env:
         SUPABASE_API_PORT: 24321
         SUPABASE_DB_PORT: 24322
         SUPABASE_DB_SHADOW_PORT: 24320
         SUPABASE_DB_POOLER_PORT: 24329
         SUPABASE_STUDIO_PORT: 24323
         SUPABASE_INBUCKET_PORT: 24324
         SUPABASE_LOCAL_SMTP_PORT: 24324
         SUPABASE_ANALYTICS_PORT: 24327
   ```

   The resulting file's Git blob is 2bf3b63a4ee556e35e7e5b2ccd43c2d031db0f8b.

23. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 304 migrations**`; if so record Already Applied when its Git blob is 691194601f4148d2116d670f9f40d35cf641ed76, and otherwise stop and report. Otherwise make exactly this one edit (the manifest: the active contract, 304 migrations and the measured suite), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 302 migrations** (latest `20261222120000`), ledger `848d7db18225719d24f45e93f53dadce`. full-function-surface hash `9fde83927e104b31c5597d2e85a84de8` (495 functions), structural-surface hash `5a570118c13da3461f27015213b39007` (3,944 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-22. **127 client RPCs**. Suite **227 files / 5070 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 304 migrations** (latest `20261223100000`), ledger `ff13af9eac02750cd9385243637b59ea`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 302 (`20261222120000`) until SPEC-373 is applied; at that state: full-function-surface hash `9fde83927e104b31c5597d2e85a84de8` (495 functions), structural-surface hash `5a570118c13da3461f27015213b39007` (3,944 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-22. **129 client RPCs**. Suite **229 files / 5302 assertions**.
   ```

   The resulting file's Git blob is 691194601f4148d2116d670f9f40d35cf641ed76.

24. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 95 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 304 migrations, latest `20261223100000`, fingerprint `ff13af9eac02750cd9385243637b59ea`, 229 files and 5302 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 302, `20261222120000` and `848d7db18225719d24f45e93f53dadce`; the two versions, the three `requested_` price columns, `approval_requests_bind_price`, `tenants_emit_details_change`, `set_my_phone`, `update_company_details` and the two event codes absent; certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `users`, `events`, `booking_items`, `approval_requests`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 23. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

25. **Apply the two exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261223090000` and `20261223100000`. Afterward verify the two ledger rows; the three price columns of `public.approval_requests` with `approval_requests_no_nan_check`, `approval_requests_price_complete_check` and `approval_requests_requested_currency_code_fkey`, and no client read of `requested_cost_amount`; the triggers `approval_requests_bind_price` and `tenants_emit_details_change`; `app.bind_finance_approval_price` and `app.emit_company_details_change` with no client grant; `app.close_withdrawn_finance_request`; `set_my_phone`, `update_company_details` and the one form of `set_user_active` with three arguments in `app` and `public`, with execute revoked from `public` and `anon` and granted to `authenticated`; the update grant of `public.tenants` on exactly five columns; 95 public tables, 82 catalog types, 695 values, 78 permissions and 323 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

26. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 23. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

27. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 25. Set `Last Completed: **SPEC-373: Price-bound approval, own phone and recorded company details.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [ ] The first migration binds an approval to its price and returns the withdrawal to the operator of the item. `check: blob supabase/migrations/20261223090000_an_approval_holds_for_the_price_reviewed.sql 382171cb8f75f543d2482187da2f69b3f6c4ceb1`
- [ ] The second migration adds own phone, the deactivation reason and logged company details. `check: blob supabase/migrations/20261223100000_own_phone_deactivation_reason_and_logged_company_details.sql d8da433d8b3165359d7569f3417d782780491872`
- [ ] Test 228 proves the price-bound approval and the withdrawal. `check: blob supabase/tests/228_an_approval_holds_for_the_price_reviewed_test.sql 23db30e2b38c99d7ff8222c524863695ee5dd0d8`
- [ ] Test 229 proves own phone, the deactivation reason and the company details. `check: blob supabase/tests/229_own_phone_deactivation_reason_and_company_details_test.sql 35f2bfca610433603185d592677a021de5c99ff8`
- [ ] Test 53 lists the two new endpoints. `check: blob supabase/tests/53_api_surface_test.sql 98fd295746cc19861260f4a7c3c14bc474c6855b`
- [ ] Test 132 proves the authority over the company row after the narrowed update. `check: blob supabase/tests/132_tenant_row_authority_test.sql 24c5e6cb6b888e9c7e5db1b9f58375d145b0e283`
- [ ] Test 195 proves two more refusals without an active tenant. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql 23bb39f290056450b7010a41f6df7d76416c56f4`
- [ ] Test 197 prepares the other approval type as its own row. `check: blob supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql f125262ad0d0f573545b4aae8bc075363ce851ba`
- [ ] The DATABASE smoke expects 695 catalog values. `check: blob scripts/verify_database.sql 37a2742ba436e1afd2b17d867d62de8b47f472c2`
- [ ] Canon 27 defines the two new events. `check: blob _ORVION_CANONICAL/27_event_catalog.md df8bdcdacd07512f27c5b4d6a2aca982858a7a89`
- [ ] Canon 28 says who may do the new writes. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md c6ce34297e46de619b85ce21c131ac29767f20f4`
- [ ] The English messages label the two new events. `check: blob apps/web/messages/en.json 46f79725dc34f79b702570b526f1057af05f2789`
- [ ] The Arabic messages label the two new events. `check: blob apps/web/messages/ar.json 3465a49ea053d0e4e6520c6985c113665e955629`
- [ ] The activity log knows the company as a record kind. `check: blob apps/web/src/lib/activity.ts 5bfe78122ef9a45f932e703fba16311dc4635cdc`
- [ ] The generated types match the migrated schema. `check: blob apps/web/src/lib/database.types.ts 694d65cd16c8a2aee2e95dd090dc3af8b9a45f15`
- [ ] The generated API contract lists 129 endpoints. `check: blob reports/master/MASTER_API_CONTRACT.md 7325e5a7e710b1646065dc2a82e13bd583a116d6`
- [ ] The gap register records the gaps this contract closes. `check: blob reports/master/MASTER_GAP_REGISTER.md a67dba9a2a2a2be0827437ff3efbffcdf99f5d57`
- [ ] The surface disposition covers the changed tables. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 21546f0eed0f94c99b11d8ef2380566d6e48be4a`
- [ ] The execution plan carries the dated entry. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 8302ab9517576f748cedd8e9e9ab2311dbe84326`
- [ ] Migration CI uses local ports below the range of outgoing connections. `check: blob .github/workflows/migration-ci.yml 51fbf536cf25d6c6050666362d4b0f3a6bebcbbb`
- [ ] Web CI uses the same local ports. `check: blob .github/workflows/web-ci.yml 6e08485392759bc6c7543443f07772c1c272ac2d`
- [ ] ORVION acceptance uses the same local ports. `check: blob .github/workflows/orvion-acceptance.yml 2bf3b63a4ee556e35e7e5b2ccd43c2d031db0f8b`
- [ ] The governance pins are unchanged. `check: same GOVERNANCE.md @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The root package manifest is unchanged. `check: same package.json @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The root lockfile is unchanged. `check: same package-lock.json @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The web lockfile is unchanged. `check: same apps/web/package-lock.json @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @597fef57d0e084971053f22b4f57b3df1851819a`
- [ ] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **229 files / 5302 assertions**"`
- [ ] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-23 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 597fef57d0e084971053f22b4f57b3df1851819a and every source anchor matched there; Draft allocated as 5ea053a and approved as 2349526 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261223090000_an_approval_holds_for_the_price_reviewed.sql` edited exactly as the step states; blob 382171cb8f75f543d2482187da2f69b3f6c4ceb1 (670 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261223100000_own_phone_deactivation_reason_and_logged_company_details.sql` edited exactly as the step states; blob d8da433d8b3165359d7569f3417d782780491872 (336 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/228_an_approval_holds_for_the_price_reviewed_test.sql` edited exactly as the step states; blob 23db30e2b38c99d7ff8222c524863695ee5dd0d8 (423 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/229_own_phone_deactivation_reason_and_company_details_test.sql` edited exactly as the step states; blob 35f2bfca610433603185d592677a021de5c99ff8 (357 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob 98fd295746cc19861260f4a7c3c14bc474c6855b (6 insertions, 2 deletions).
- Step 7 Applied: `supabase/tests/132_tenant_row_authority_test.sql` edited exactly as the step states; blob 24c5e6cb6b888e9c7e5db1b9f58375d145b0e283 (2 insertions, 2 deletions).
- Step 8 Applied: `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` edited exactly as the step states; blob 23bb39f290056450b7010a41f6df7d76416c56f4 (3 insertions, 1 deletions).
- Step 9 Applied: `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql` edited exactly as the step states; blob f125262ad0d0f573545b4aae8bc075363ce851ba (1 insertions, 1 deletions).
- Step 10 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 37a2742ba436e1afd2b17d867d62de8b47f472c2 (4 insertions, 3 deletions).
- Step 11 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob df8bdcdacd07512f27c5b4d6a2aca982858a7a89 (14 insertions, 0 deletions).
- Step 12 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob c6ce34297e46de619b85ce21c131ac29767f20f4 (5 insertions, 1 deletions).
- Step 13 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob 46f79725dc34f79b702570b526f1057af05f2789 (3 insertions, 0 deletions).
- Step 14 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob 3465a49ea053d0e4e6520c6985c113665e955629 (3 insertions, 0 deletions).
- Step 15 Applied: `apps/web/src/lib/activity.ts` edited exactly as the step states; blob 5bfe78122ef9a45f932e703fba16311dc4635cdc (1 insertions, 0 deletions).
- Step 16 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 694d65cd16c8a2aee2e95dd090dc3af8b9a45f15 (16 insertions, 4 deletions).
- Step 17 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 7325e5a7e710b1646065dc2a82e13bd583a116d6 (7 insertions, 5 deletions).
- Step 18 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob a67dba9a2a2a2be0827437ff3efbffcdf99f5d57 (7 insertions, 1 deletions).
- Step 19 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 21546f0eed0f94c99b11d8ef2380566d6e48be4a (6 insertions, 4 deletions).
- Step 20 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 8302ab9517576f748cedd8e9e9ab2311dbe84326 (3 insertions, 1 deletions).
- Step 21 Applied: `.github/workflows/migration-ci.yml` edited exactly as the step states; blob 51fbf536cf25d6c6050666362d4b0f3a6bebcbbb (11 insertions, 0 deletions).
- Step 22 Applied: `.github/workflows/web-ci.yml` edited exactly as the step states; blob 6e08485392759bc6c7543443f07772c1c272ac2d (11 insertions, 0 deletions).
- Step 23 Applied: `.github/workflows/orvion-acceptance.yml` edited exactly as the step states; blob 2bf3b63a4ee556e35e7e5b2ccd43c2d031db0f8b (11 insertions, 0 deletions).
- Step 24 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 23, pre-deploy Live state, blob 691194601f4148d2116d670f9f40d35cf641ed76); Draft Step 26 then replaced that Live state with the verified 304 state, committed blob 44c4d41b7c3eae9b895b1df9f7067aef7d4bfed6 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 24 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 229 files / 5302 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 95 tables and 82/695 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec373/runtime/original-readiness.log, SHA-256 a27e9a9532570d20e8c9c4c0a00b76977cf0ff8807cfb7dde9d297c5230be062); local ledger 304 / 20261223100000 / ff13af9eac02750cd9385243637b59ea, migration blobs and the generated API contract PASS (original-step22-local-full.log, SHA-256 445906386ecdcffa92a1faa3ba5cc53618f28fa68323024e71c4d964ca4b3ab3; consistency reported only RECOVER-1); local parity 304 recorded (original-local-parity-304.log, local-target-facts-304.json); Primary read-only preflight 302 / 20261222120000 / 848d7db18225719d24f45e93f53dadce, both targets absent, MATCH (primary-preflight-step22.log, SHA-256 a42609c45a6047a0a3630d8661d8ec050cbc393ced071c6c9d17cf8d463f243f).
- Draft Step 25 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-373-DELEGATED.md, SHA-256 496b761e79cdfef0550815a267621b85ea01bc91c0f3ad5e6a4ee2b23d590fd0; not repeated), the two migrations 20261223090000 and 20261223100000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (2/2 MATCH, gate2-transcription-md5.log, SHA-256 f9bcbb8d45d9a8c9af17135f6c19fe7691ea26fe967f595f06f5d58da1518bb9); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 53bcd4671e17fb999092655f131d783c89207bb7d93a6c17fcd7f4813ea72128), guards passed; post-deploy ledger 304 / 20261223100000 / ff13af9eac02750cd9385243637b59ea, the target facts equal local-target-facts-304.json in every field but read time and rows (Primary rows 0), and all ten ACL parity surfaces plus combined b349ecc9054ab7027632ef3e962e7c70 (3957) and functions 1d24ce0edd7bd43dd519317a8e8b21bf (502) equal the local 304 state (original-primary-postdeploy-read.log, SHA-256 2c52997fae2ba1e8cd8d751eebe3f50d0d9ceef670747bb80bd93bac4df4c0b9). Founder Secondary untouched.
- Draft Step 26 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 304-entry ledger read from Primary at 2026-12-23T14:52:13.232548Z at the Approve commit (fingerprint ff13af9eac02750cd9385243637b59ea), function surface 1d24ce0edd7bd43dd519317a8e8b21bf (502) and structural surface b349ecc9054ab7027632ef3e962e7c70 (3957) with all ten section hashes, blob 63bb69ec38e41acc45afaf506badda9a9539cc22 (12 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 229 / 5302; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step26.log, SHA-256 dbd8a3f5635b5a6a069cd288b2f66995b669d6b12fb96f35af75c54c3bae851f); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-23 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-373 only, under DEC-02, in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73); owner words owner-2026-12-22-ok-continue.txt (SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377), owner-2026-12-03-fix-backend-gaps-found-during-frontend.txt (SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB), owner-2026-12-19-audit-log.txt (SHA-256 8F94102C57290D42344B49C79C83B9A7E6E37DBB90FED130E2B600554B57512F); design decisions DECISION-SPEC-373.md (SHA-256 6E582B90048462333A789EF0A8763CBCB2268FEBC1328621240E23D6CEC644F0). Exact Draft SHA-256 43925640DCD093BCF4909D054E74A99820A68EE47D828A00D6D5A6CE5110227B, Git blob c88415ff3839cbef46f313669dcb05d64e16bb12, CRM baseline 597fef5 (SPEC-372 Complete). Two migrations, 20261223090000 and 20261223100000: a finance approval holds for the price reviewed, own phone, optional deactivation reason, logged company details; no secret, no backfill. Fresh-reset suite 229 files 5302 assertions twice; database smoke PASS; end-to-end API 86 of 86; consistency exit 0 on a clean clone; isolated Approve 7b4b5be, implement refused only by RECOVER-1, criterion checks 32 of 32. Recorded as DELEGATED, never as typed by the owner. Gate 1 only; Gate 2 is a separate record. Immediately before allocation the hash, the Draft blob c88415ff3839cbef46f313669dcb05d64e16bb12, all 19 source anchors, the baseline HEAD 597fef57d0e084971053f22b4f57b3df1851819a against refreshed origin/main 597fef57d0e084971053f22b4f57b3df1851819a and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 5ea053a. No implementation performed before this transition.

### 2026-12-23 — Cancelled (DELEGATED owner command)

- **Authority.** The owner's AFK Mode (`data/records/batch6/owner-words/owner-2026-11-23-modes-any-session.txt`, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), the owner's delegation of 2026-12-23 (`data/records/batch6/owner-words/owner-2026-12-23-afk-decision-clarification.md`, SHA-256 C40ADA0C32B3948BF713892271E2DD99FAA4CB05F056497933BC502DB07B59CB), the owner's review of this failure (`data/records/batch6/owner-words/owner-2026-12-23-spec373-failure-review.md`, SHA-256 805EC2296BCD9D3F846D489F0D58073186D0BE9B2C83948B3EE1165E8314EF78) and the constitution deciding in the owner's absence (`data/records/WS-046/owner-words/owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); all paths are in the Workbench. The question "SPEC-373: Cancel and carry it by one successor that corrects the outdated browser test and names the refusal?" was answered yes, recorded as DELEGATED and never as typed by the owner, in `data/records/batch6/fe4/spec373/DELEGATED-CANCEL.md`.
- **Why.** The native Finish at f78bbcf passed repository consistency, the five guard suites, the installation, lint, type check, unit tests, Knip, the local environment and the build, then stopped with `ADDITIONAL_VERIFICATION_FAILED` on `npm --prefix apps/web run test:e2e`: 310 passed, 2 failed. Both failures are `stewards.spec.ts:238` (phone and desktop). The test changes the selling price while an approval request waits and then approves the outdated request; this contract's own rule refuses exactly that, so the expectation is obsolete. The same run showed that the refusal reaches the user as a general form error. The test and the two files that name the refusal are outside this contract's Write Scope, which cannot be widened after approval, and an unchanged rerun is not lawful.
- **What stands.** The implementation commit f78bbcf stays in history unchanged. Migrations `20261223090000` and `20261223100000` are applied to Primary (`vrvtsxexkiiiivlkdxzp`), whose ledger holds 304 migrations equal to the repository; they stay applied and are not sent again. Primary holds no company, user or booking, and no application is deployed. Founder Secondary was never contacted, and nothing was pushed.
- **What remains.** One successor contract carries the outputs forward, corrects that one test, names the refusal for the user and names this file in its `Supersedes / Depends On`. The manifest names no active change request and `ai-map.json` is regenerated by its script.

## Review Gate

- [ ] Exact approved payload and allowed scope.
- [ ] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [ ] Verified Primary identity, ledger, parity and per-item registry changes.
- [ ] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 597fef57d0e084971053f22b4f57b3df1851819a (SPEC-372 Complete and released; CRM main at 597fef5).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

- 2026-12-22 ~01:33 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-22-ok-continue.txt`, SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377: continue.
- 2026-12-21 ~15:20 to 15:23 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-godaddy-landing-feature-groups-panel.txt`, SHA-256 A6C3102B97844096ECA3902A9EF58AF47F846A19E91B441069418563D302EF5C: control each feature alone and in groups, give a user a whole group or one or two features of it, and a control panel with complete authority over the application.
- 2026-12-21 ~14:55 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-21-domain-vercel-landing-pwa-ai-toggles.txt`, SHA-256 A443993F58F4625868A815CDF7890C16E83D6CA55C6E9527CE5DA4ED4FD7E943: an on and off switch for every individual feature.
- 2026-12-19 ~10:00 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-audit-log.txt`, SHA-256 8F94102C57290D42344B49C79C83B9A7E6E37DBB90FED130E2B600554B57512F: a compact log of feature use and user activity.
- 2026-12-19 ~09:45 Cairo, Workbench `data/records/batch6/owner-words/owner-2026-12-19-feature-control-panel.txt`, SHA-256 8A1B95318F451BBDE45B25F5C8B2636B7DE9EDC286650A252F96775DCD64FB98: one section of the control panel for all features, with a switch for each feature and each user.
- 2026-12-21 morning, Workbench `data/records/batch6/owner-words/owner-2026-12-21-trust-bypass-governance-own-assessment.txt`, SHA-256 8AECAB1FA87C8C58A7D72C0CB9C574341B38E075E9A9FC8366B84F15D8A65174: the agent may temporarily bypass draining governance and redundant tests on its own assessment, and finish quickly to a high standard.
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

The decisions are Workbench `data/records/batch6/fe4/spec373/DECISION-SPEC-373.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec373/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/53_api_surface_test.sql` | `e4821eaf5b3d775c19e6a053202651848453e279` |
| `supabase/tests/132_tenant_row_authority_test.sql` | `249ad69390c2d69cd1313355e0288da5d8facd7a` |
| `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` | `52e84af4526f0ea844b60e8b730e5e2347ef5b47` |
| `supabase/tests/197_each_prepared_state_refusal_is_reached_test.sql` | `05dc8925972f07f939a2520a8213615b6e7b5ac5` |
| `scripts/verify_database.sql` | `f5a3edfcde0109f56dd86acfee913a5cfcc8082c` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `cb2e3cee092e5ea500cc92069b3ea49673c5ac71` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `d6b0b3333d38df1f1383733b66bc03641dce5552` |
| `apps/web/messages/en.json` | `ae4fb0c2829bd23a3235475fdc1de050dbcb8a42` |
| `apps/web/messages/ar.json` | `7a08cb6e4d9bc1a4c86574827e6d5f7690226aa5` |
| `apps/web/src/lib/activity.ts` | `6d55c2e9264b3c25642afb0b84a01188f853aa14` |
| `apps/web/src/lib/database.types.ts` | `eae38632eb0a06a30614606a700c37cbe02334ab` |
| `reports/master/MASTER_API_CONTRACT.md` | `9e2943f62d9c75ed4df7455e6ade7b34c75bf255` |
| `reports/master/MASTER_GAP_REGISTER.md` | `bfea880f4c60a20926be535f9f0de3500022ebc4` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `aa042dcdcfb2e8393f6a27f937f87d9d3ae295b0` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `d4337e2722171f136781e09514b43e90e3a34676` |
| `.github/workflows/migration-ci.yml` | `9bf8ca02d8ffac6591871b66bff53d5dbfc6e75c` |
| `.github/workflows/web-ci.yml` | `2d5e5b0ff6a0476f5693f0d5af959be38889a39b` |
| `.github/workflows/orvion-acceptance.yml` | `b242e4c7401258404c5d43bffb49c3f53f42467e` |
| `_ORVION_CANONICAL/manifest.md` | `1f355158a9fa136518dff7ab70c65a7d0c46ed5c` |
