# Change Request — SPEC-369

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Add the database half of the owner's control panel in four forward migrations: features a company arranges in groups and switches on or off, one by one or several at once, for the whole company or for one member; the eight company lists a company edits itself; an activity log of who did what and when; and a minimum markup below which a service needs finance approval. The screens are the next contract.

## Business Reason

The owner asked on 2026-12-19 and again on 2026-12-21 to control every feature alone and in groups, per user, to read a log of what each user did, and to run the application without asking a developer for changes. Today a feature can be given or taken only through a role or one grant at a time, a company cannot change its own lists, the recorded events have no reader, and a service can be sold under its cost without anybody being asked.

## Risks

The four migrations change live objects:
- `20261222090000`: the new tables `public.feature_groups` (one unique and one further index beside its keys) and `public.tenant_features` (two indexes beside its keys), each with `tenant_read` and three triggers; the guards `app.guard_feature_group_change` and `app.guard_tenant_feature_change`; `app.has_permission` and `app.effective_permissions`, which now also ask the company switch; the helper `app.company_feature_id`; `feature_catalog`, `feature_group_list`, `save_feature_group`, `remove_feature_group`, `move_features`, `switch_features` and `set_member_features`; and two event values;
- `20261222100000`: `list_values` and `save_list_value`, and one event value;
- `20261222110000`: the permission `VIEW_AUDIT_LOG` for the owner and ceo roles, the index `events_tenant_actor_seq_idx` and `activity_log`;
- `20261222120000`: the new nullable column `tenant_settings.minimum_markup_percent` with its check, the trigger `booking_items_minimum_markup` with `app.enforce_minimum_markup`, and `set_minimum_markup`.

`app.has_permission` decides every permission in the CRM. Its answer changes only where a company has switched a feature off; with no row in `tenant_features` it is unchanged, and the full suite proves that. `MANAGE_PERMISSIONS`, `MANAGE_USERS` and `MANAGE_TENANT_SETTINGS` cannot be switched off, so a company cannot lock itself out.

It moves pinned facts:
- the public table count goes from 93 to 95 (`scripts/verify_database.sql` and test 102); the catalog keeps 82 types and goes from 690 to 693 values; permissions go from 77 to 78 and `role_permissions` from 321 to 323 rows;
- test 195 grows from plan 93 to 103 with ten no-tenant refusals; test 53 lists eleven new endpoints and its positive control goes from 120 to 131.

No company has a minimum markup until it sets one, so no existing price is judged by the apply.

Known limits, Workbench `data/records/batch6/fe4/spec369/DECISION-SPEC-369.md` item 9: the price override of one traveller is stored but not judged against the minimum; the labels of the new events, the new permission and the groups are in the next contract (owner Claude; trigger SPEC-370; containment: the codes are returned as they are).

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-368 (Complete and released at 3243c054aed9081a4a52bab147999e0944e9cd66), `app.authorize`, the permission tables, the finance approval functions, the subscription write gate and the catalog-code triggers. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-369-feature-switches-company-lists-activity-log-and-low-price-approval.md`
- `supabase/migrations/20261222090000_feature_groups_and_company_switches.sql`
- `supabase/migrations/20261222100000_company_lists.sql`
- `supabase/migrations/20261222110000_activity_log.sql`
- `supabase/migrations/20261222120000_low_price_needs_approval.sql`
- `supabase/tests/224_feature_groups_and_company_switches_test.sql`
- `supabase/tests/225_company_lists_test.sql`
- `supabase/tests/226_activity_log_test.sql`
- `supabase/tests/227_low_price_needs_approval_test.sql`
- `_ORVION_CANONICAL/25_catalog_registry.md`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `_ORVION_CANONICAL/28_permissions_matrix.md`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `scripts/verify_database.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`
- `supabase/tests/53_api_surface_test.sql`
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
- `reports/master/MASTER_GAP_REGISTER.md`.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `feature_groups`, `tenant_features`, `tenant_settings`, `catalog_values` and `events` rows.
- `reports/master/MASTER_API_CONTRACT.md`.
- `_ORVION_CANONICAL/25_catalog_registry.md`, `_ORVION_CANONICAL/27_event_catalog.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`.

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
Pass 1 Design: Twenty-one literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261222090000_feature_groups_and_company_switches.sql`: feature groups, the company switch of each feature and one member's features in one action (`f738dd1803de958a959624b514ca52dc398c9419`).
- `supabase/migrations/20261222100000_company_lists.sql`: the eight company lists, read and edited by the company (`766bae7ce24a7c72cc8706b024db8b0dc415c4e8`).
- `supabase/migrations/20261222110000_activity_log.sql`: the activity log, its permission and its index (`bb5b415d6ead1756c168a21461e527cd755d26a6`).
- `supabase/migrations/20261222120000_low_price_needs_approval.sql`: the company minimum markup and the finance approval of a low price (`3a505712e61e6dfb3a705275a2c0b93cd674045a`).
- `supabase/tests/224_feature_groups_and_company_switches_test.sql`: test 224: the groups, the switches and their refusals (`f2ffddcd344abc9a1912f7e2a7ca653e93c3f462`).
- `supabase/tests/225_company_lists_test.sql`: test 225: the company lists and their refusals (`571947c279c74f80202d04824ee5cd3d0590ea88`).
- `supabase/tests/226_activity_log_test.sql`: test 226: the activity log, its filters and its refusals (`2c7a994c24053092bfff834d1031d5787675659f`).
- `supabase/tests/227_low_price_needs_approval_test.sql`: test 227: the minimum markup and the approval it asks for (`486f011e648dce4bd60b1f6e99fc26c2d7814bd7`).
- `_ORVION_CANONICAL/25_catalog_registry.md`: canon 25: the company edits its lists through one door (`8d7eedb3872db1bc12ef6eaa92619c6338564ed7`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the three new events (`cb2e3cee092e5ea500cc92069b3ea49673c5ac71`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: canon 28: VIEW_AUDIT_LOG and the company switch (`d6b0b3333d38df1f1383733b66bc03641dce5552`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`eae38632eb0a06a30614606a700c37cbe02334ab`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`9e2943f62d9c75ed4df7455e6ade7b34c75bf255`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-369 (`d4337e2722171f136781e09514b43e90e3a34676`).
- `reports/master/MASTER_GAP_REGISTER.md`: the gap register records that no finding was opened (`bfea880f4c60a20926be535f9f0de3500022ebc4`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: 95 of 95 surfaces recorded, the two new tables included (`aa042dcdcfb2e8393f6a27f937f87d9d3ae295b0`).
- `scripts/verify_database.sql`: the DATABASE smoke expects 95 public tables (`f5a3edfcde0109f56dd86acfee913a5cfcc8082c`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: test 102 counts 95 tables with RLS (`9b2bac67e9f8beaea76cdfc46b9b23e581f8bafa`).
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`: test 195: ten new no-tenant refusals, plan 103 (`52e84af4526f0ea844b60e8b730e5e2347ef5b47`).
- `supabase/tests/53_api_surface_test.sql`: test 53: eleven new endpoints, positive control 131 (`e4821eaf5b3d775c19e6a053202651848453e279`).
- `_ORVION_CANONICAL/manifest.md`: the pre-deploy Live state and the suite count: repository and local stack at 302, Platinum Primary at 298 (`414204e126a75700c2a23033dda3daebab069d75`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec369/DECISION-SPEC-369.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- one SPEC per migration: four Primary applies and four hosted releases for one feature group (decision item 1);
- a new kind of feature beside the permission keys, or the plan table `feature_entitlements`: the first would be a second home for the same rule, the second is per plan and shared by all companies (item 2);
- changing role grants when a feature is switched off: switching it back on could not restore what was there (item 2);
- a new protection of the last owner: `app.assert_owner_remains` already holds it (item 3);
- deleting a list value: old records would lose their label, so a value is retired (item 5);
- a second log table: `events` already records the actions (item 6);
- the unused approval type `discount_approval`: it would be a second approval of one decision (item 7);
- rewriting the document access policies for speed: measured slower at 5,000 documents, so they are untouched (item 8).

Other design choices:
- a company switch is a security event, a group change is not;
- the activity log returns no event payload and reads in pages of at most 1000 rows;
- the reads of the two new tables need `MANAGE_PERMISSIONS`, and row-level security keeps them inside the company.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-22.

Mutation evidence per item, on the local stack, recorded in Workbench `data/records/batch6/fe4/spec369/DECISION-SPEC-369.md` item 11:
- the first pass left 70 survivors, so assertions were added; they exposed two defects in the first migration, both fixed;
- second pass, groups and switches: 76 of 77 mutants killed; company lists: 30 of 30; activity log: 18 of 19; minimum markup: 27 of 29;
- the four survivors change no behaviour: a role that does not exist, a value another check already refuses, and two rules that row-level security or a called function already enforces.

On the local stack at `db369` over `3243c05`, 2026-12-22, item 11:
- the reset exits 0 and the full pgTAP suite passes twice at 227 files and 5070 assertions;
- the DATABASE smoke passes at 95 tables with 82 catalog types and 693 values;
- the HTTP end-to-end check reports 86 passed and 0 failed;
- the generated types equal the committed file;
- repository consistency reports only the missing contract file and RECOVER-1 before this contract and the Primary rows exist.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-22 at 04:20 UTC (`primary-preflight-read.log`):
- the ledger reads 298, `20261221110000`, `143b5a4db00dbbeee746ab6e2dbcd809`;
- 93 public tables; no migration at or after `20261222000000`; the two new tables, the new index, the new column and the new functions absent;
- 82 catalog types and 690 values; 77 permissions without `VIEW_AUDIT_LOG`; 321 role permissions;
- 0 rows in `tenants`, `events`, `booking_items` and `tenant_settings`.

Recheck live at the deployment boundary.

Selected Version: SPEC-369; selected: the next unreserved number after SPEC-368, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| `app.has_permission` and `app.effective_permissions` | Every permission check, policy and screen | WRITE | Test 224 proves the company switch; with no switch the full suite passes unchanged. |
| Feature groups and switches | Holders of `MANAGE_PERMISSIONS` | WRITE | Test 224 proves the groups, the switches, one member's features and their refusals. |
| Company lists | Holders of `MANAGE_TENANT_SETTINGS`; every screen that reads a list | WRITE | Test 225 proves the edits; system values keep their rows. |
| `VIEW_AUDIT_LOG` and `activity_log` | Owner and ceo roles | WRITE | Test 226 proves the filters, the pages and the refusals; canon 28 names the key. |
| Minimum markup | Holders of the settings key; booking item writers; finance approval | WRITE | Test 227 proves both; no company has a minimum until it sets one. |
| Catalog values and event codes | Canon 25 and 27; web labels | WRITE | 693 values; the labels come with the screens in the next contract. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Public table count and surface registers | Test 102 and the DATABASE smoke | WRITE | 95 tables. |
| No-tenant refusals and the API surface | Tests 195 and 53 | WRITE | Ten new refusals and eleven new endpoints. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 227 files and 5070 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | No finding opened, 95 of 95 disposition rows, a dated plan entry. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 23 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 22 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 24 | Step 25 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 22 | Step 23 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 23 | Step 24 | Step 25 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.authorize` and `app.has_permission`, the permission grants, the finance approval functions, the `events` table, the subscription write gate, the catalog-code triggers, `created_by` derivation and row-level security for the caller's reads.

Added Property: a feature a company switched off is refused to every member of that company and of no other; three features cannot be switched off; only a holder of `MANAGE_PERMISSIONS` changes groups, switches and another member's features; only a holder of `MANAGE_TENANT_SETTINGS` changes the company lists; only a holder of `VIEW_AUDIT_LOG` reads the activity log; a service priced under the company minimum is not started or completed without finance approval.

Causal Negative: each killed mutation of item 11 above fails its own test; with the migrations the four new tests pass.

Positive Test Design: an owner groups features, switches one and several off and on, and sets one member's features; a company adds, renames, reorders and retires a list value; the owner reads the activity log by user, event, record and date; a low price asks for approval and an approved one is started and completed.

Negative Test Design:
- a switched-off feature is refused to its holders, and another company is not affected;
- the three protected features cannot be switched off;
- a caller with no active tenant is refused on the ten new functions that need a permission (test 195);
- a member without the key is refused;
- another tenant's groups, switches, list values and events are not visible;
- a low price is not started or completed without approval, and a new low price loses an earlier approval;
- `anon` is refused.

Non-Empty Population Obligation: Before testing the refusals, each new test creates the tenant, members, features, list values, events and booking items its refusals touch, and a second tenant where it tests tenancy.

Mutation Obligation: as item 11 above; every new refusal has a mutant that its test kills, except the four survivors named there.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the four ledger rows, the two tables with their policies, indexes and triggers, the column with its check, the new index, the new trigger and every new function;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261222090000_feature_groups_and_company_switches.sql` contains `-- SPEC-369 (F4 item 1): the company's own feature groups, a company-wide switch per feature, and one user's`; if so record Already Applied when its Git blob is f738dd1803de958a959624b514ca52dc398c9419, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (feature groups, the company switch of each feature and one member's features in one action), and change nothing else:

   ```text
   -- SPEC-369 (F4 item 1): the company's own feature groups, a company-wide switch per feature, and one user's
   -- access saved in one step.
   --
   -- FOUND. A feature is a permission key. Its group is fixed in public.permissions, only a plan can switch a
   -- key off for a company, and a user's access is saved one key at a time.
   --
   -- THE SHAPE.
   --   * feature_groups: a company's own name, order or removal of a group. A group's code is a capability_group for
   --     a built-in group and custom_<id> for the company's own. No row means the built-in group as it is, and a
   --     null name means the built-in name.
   --   * tenant_features: one row per feature a company moved or switched. No row means the built-in group, and on.
   --   * app.has_permission and app.effective_permissions both refuse a switched-off key, in lockstep.
   --   * MANAGE_PERMISSIONS, MANAGE_USERS and MANAGE_TENANT_SETTINGS have no off switch: they lead back in.
   --   * app.set_member_features: a list of keys on and a list off for one user, all or nothing.
   --
   -- NOT CHANGED. app.holds_key_by_authority ignores the switch as it ignores the plan, so an owner can still give out
   -- a role that carries a switched-off feature. A group is a label: it never decides access.

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   select null::uuid, 'event_type', v.c, v.l, v.s, true, true
   from (values
       ('feature_group_changed', 'Feature Group Changed', 943),
       ('feature_switched', 'Feature Switched', 944)
   ) as v(c, l, s);

   create table public.feature_groups (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       code text not null,
       name text,
       sort_order integer not null default 0,
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint feature_groups_one_per_code_key unique (tenant_id, code),
       constraint feature_groups_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint feature_groups_code_check check (btrim(code) <> '' and length(code) <= 60),
       constraint feature_groups_own_group_has_a_name_check check (name is not null or not starts_with(code, 'custom_')),
       constraint feature_groups_name_check check (name = btrim(name) and name <> '' and length(name) <= 60),
       constraint feature_groups_sort_order_check check (sort_order between 0 and 1000)
   );
   comment on table public.feature_groups is
       'A company''s own name, order or removal of a feature group. No row means the built-in group as it is. A group never decides access.';
   create unique index feature_groups_one_active_name_idx on public.feature_groups (tenant_id, lower(name)) where is_active;
   create index feature_groups_created_by_idx on public.feature_groups (tenant_id, created_by);

   create table public.tenant_features (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       permission_id uuid not null references public.permissions (id) on delete restrict,
       group_code text,
       is_enabled boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint tenant_features_one_per_feature_key unique (tenant_id, permission_id),
       constraint tenant_features_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.tenant_features is
       'One row per feature a company moved to another group or switched. No row means the built-in group, and on. app.has_permission refuses a key that is off.';
   create index tenant_features_permission_id_idx on public.tenant_features (permission_id);
   create index tenant_features_created_by_idx on public.tenant_features (tenant_id, created_by);

   create or replace function app.guard_feature_group_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if (new.id, new.tenant_id, new.code, new.created_by, new.created_at)
          is distinct from (old.id, old.tenant_id, old.code, old.created_by, old.created_at) then
           raise exception 'the company, code and origin of a feature group cannot change' using errcode = '23514';
       end if;
       new.updated_at := now();
       return new;
   end;
   $$;
   revoke execute on function app.guard_feature_group_change() from public;

   create or replace function app.guard_tenant_feature_change()
   returns trigger
   language plpgsql
   security definer
   set search_path = ''
   as $$
   begin
       if tg_op = 'UPDATE' then
           if (new.id, new.tenant_id, new.permission_id, new.created_by, new.created_at)
              is distinct from (old.id, old.tenant_id, old.permission_id, old.created_by, old.created_at) then
               raise exception 'the company, feature and origin of a feature row cannot change' using errcode = '23514';
           end if;
           new.updated_at := now();
       end if;
       if not new.is_enabled and exists (
           select 1 from public.permissions p
           where p.id = new.permission_id
             and p.key in ('MANAGE_PERMISSIONS', 'MANAGE_USERS', 'MANAGE_TENANT_SETTINGS')
       ) then
           raise exception 'this feature cannot be switched off: it is the way back in' using errcode = '23514';
       end if;
       return new;
   end;
   $$;
   revoke execute on function app.guard_tenant_feature_change() from public;

   create trigger feature_groups_derive_created_by before insert or update on public.feature_groups
       for each row execute function app.derive_created_by();
   create trigger feature_groups_enforce_subscription_write_gate before insert or update or delete on public.feature_groups
       for each row execute function app.enforce_subscription_write_gate();
   create trigger feature_groups_guard_change before update on public.feature_groups
       for each row execute function app.guard_feature_group_change();
   create trigger tenant_features_derive_created_by before insert or update on public.tenant_features
       for each row execute function app.derive_created_by();
   create trigger tenant_features_enforce_subscription_write_gate before insert or update or delete on public.tenant_features
       for each row execute function app.enforce_subscription_write_gate();
   create trigger tenant_features_guard_change before insert or update on public.tenant_features
       for each row execute function app.guard_tenant_feature_change();

   -- Readable only through app.feature_catalog; the two permission functions read them as their owner.
   alter table public.feature_groups enable row level security;
   create policy tenant_read on public.feature_groups for select to authenticated
       using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_PERMISSIONS')));
   revoke all on table public.feature_groups from anon, authenticated;
   grant select on table public.feature_groups to authenticated;
   alter table public.tenant_features enable row level security;
   create policy tenant_read on public.tenant_features for select to authenticated
       using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_PERMISSIONS')));
   revoke all on table public.tenant_features from anon, authenticated;
   grant select on table public.tenant_features to authenticated;

   -- The body of 20261206100000 with one more line: the company switch.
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
           and not exists (
               select 1
               from public.tenant_features tf
               join me on me.tenant_id = tf.tenant_id
               join perm on perm.id = tf.permission_id
               where not tf.is_enabled
           )
     );
   end;
   $function$;

   -- The body of 202607060700 with the same line, so the two keep agreeing.
   create or replace function app.effective_permissions(p_user_id uuid default null)
   returns table (
       permission_key text, capability_group text, action_kind text,
       from_role boolean, user_grant boolean, user_deny boolean,
       plan_allows boolean, effective boolean
   )
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       with target as (
           select coalesce(p_user_id, app.current_user_id()) as uid,
                  app.current_tenant_id() as tid
       ),
       rows as (
           select p.key as k,
                  p.capability_group as g,
                  p.action_kind as a,
                  exists (select 1
                            from public.user_role_assignments ura
                            join public.roles r on r.id = ura.role_id and r.is_active
                            join public.role_permissions rp
                                 on rp.role_id = ura.role_id and rp.permission_id = p.id
                           where ura.user_id = (select uid from target)
                             and ura.tenant_id = (select tid from target)
                             -- AUTH-2 (202607060700): moved in lockstep with `app.has_permission`.
                             and ura.is_active and ura.starts_at <= now()
                             and (ura.ends_at is null or ura.ends_at > now())) as fr,
                  exists (select 1 from public.user_permission_grants ug
                           where ug.user_id = (select uid from target)
                             and ug.tenant_id = (select tid from target)
                             and ug.permission_id = p.id and ug.effect = 'grant' and ug.is_active
                             and ug.starts_at <= now() and (ug.ends_at is null or ug.ends_at > now())) as ugr,
                  exists (select 1 from public.user_permission_grants ud
                           where ud.user_id = (select uid from target)
                             and ud.tenant_id = (select tid from target)
                             and ud.permission_id = p.id and ud.effect = 'deny' and ud.is_active
                             and ud.starts_at <= now() and (ud.ends_at is null or ud.ends_at > now())) as udn,
                  app.plan_allows(p.required_feature_code) as pa,
                  not exists (select 1 from public.tenant_features tf
                               where tf.tenant_id = (select tid from target)
                                 and tf.permission_id = p.id and not tf.is_enabled) as sw
           from public.permissions p
           where p.is_active
             -- A caller may itemise their OWN permissions freely; itemising someone else's is reading
             -- the tenant's access matrix, which is what MANAGE_PERMISSIONS governs.
             and ((select uid from target) = app.current_user_id()
                  or app.has_permission('MANAGE_PERMISSIONS'))
       )
       -- The precedence rule is restated here in exactly the order `has_permission` applies it, and
       -- assertion 11 of the new test proves the two agree for EVERY permission and every actor -- so a
       -- future edit to one that is not made to the other fails a test rather than misleading a reader.
       select k, g, a, fr, ugr, udn, pa,
              (not udn) and (ugr or fr) and pa and sw
       from rows
   $$;

   -- The features a company can organise and switch: every active key except the two that belong to the platform.
   create or replace function app.feature_catalog()
   returns table (permission_key text, built_in_group text, group_code text, is_enabled boolean,
                  can_switch_off boolean, plan_allows boolean)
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
       perform app.authorize('MANAGE_PERMISSIONS');
       return query
           select p.key,
                  coalesce(p.capability_group, 'other'),
                  -- A removed or unknown group shows its features under other; access is untouched.
                  case when g.is_active
                            or (g.id is null and exists (select 1 from public.permissions b
                                                         where b.is_active and b.capability_group = w.code))
                       then w.code else 'other' end,
                  coalesce(f.is_enabled, true),
                  p.key not in ('MANAGE_PERMISSIONS', 'MANAGE_USERS', 'MANAGE_TENANT_SETTINGS'),
                  app.plan_allows(p.required_feature_code)
           from public.permissions p
           left join public.tenant_features f on f.tenant_id = v_tenant and f.permission_id = p.id
           cross join lateral (select coalesce(f.group_code, p.capability_group, 'other') as code) as w
           left join public.feature_groups g on g.tenant_id = v_tenant and g.code = w.code
           where p.is_active and p.key not in ('MANAGE_SUBSCRIPTION', 'REVIEW_SUBSCRIPTION_PAYMENT')
           order by p.key;
   end;
   $$;

   create or replace function app.feature_group_list()
   returns table (code text, name text, sort_order integer, is_built_in boolean, is_active boolean)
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
       perform app.authorize('MANAGE_PERMISSIONS');
       return query
           select coalesce(b.code, g.code), g.name, coalesce(g.sort_order, 0), b.code is not null, coalesce(g.is_active, true)
           from (select distinct p.capability_group as code from public.permissions p
                 where p.is_active and p.capability_group is not null) as b
           full join (select * from public.feature_groups x where x.tenant_id = v_tenant) as g on g.code = b.code
           order by 3, 1;
   end;
   $$;

   -- A null code makes a new group; saving a removed group brings it back.
   create or replace function app.save_feature_group(p_code text, p_name text, p_sort_order integer)
   returns text
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_code text := p_code;
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       if v_code is null then
           v_code := 'custom_' || replace(gen_random_uuid()::text, '-', '');
       elsif not exists (select 1 from public.permissions p where p.is_active and p.capability_group = v_code)
         and not exists (select 1 from public.feature_groups g where g.tenant_id = v_tenant and g.code = v_code) then
           raise exception 'the feature group was not found' using errcode = 'P0002';
       end if;
       insert into public.feature_groups as g (tenant_id, code, name, sort_order)
       values (v_tenant, v_code, nullif(btrim(p_name), ''), coalesce(p_sort_order, 0))
       on conflict on constraint feature_groups_one_per_code_key do update
           set name = excluded.name, sort_order = excluded.sort_order, is_active = true
       returning g.id into v_id;
       perform app.record_event(v_tenant, 'feature_group_changed', 'feature_group', v_id, app.current_user_id(),
                                null, 'active', null, jsonb_build_object('code', v_code, 'name', nullif(btrim(p_name), '')));
       return v_code;
   end;
   $$;

   create or replace function app.remove_feature_group(p_code text)
   returns void
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       if exists (select 1 from public.permissions p where p.is_active and p.capability_group = p_code) then
           insert into public.feature_groups as g (tenant_id, code, is_active)
           values (v_tenant, p_code, false)
           on conflict on constraint feature_groups_one_per_code_key do update set is_active = false
               where g.is_active
           returning g.id into v_id;
       else
           update public.feature_groups g set is_active = false
           where g.tenant_id = v_tenant and g.code = p_code and g.is_active
           returning g.id into v_id;
       end if;
       if v_id is null then
           raise exception 'the feature group was not found' using errcode = 'P0002';
       end if;
       perform app.record_event(v_tenant, 'feature_group_changed', 'feature_group', v_id, app.current_user_id(),
                                'active', 'removed', null, jsonb_build_object('code', p_code));
   end;
   $$;

   -- A null group sends the features back to their built-in group.
   create or replace function app.move_features(p_permission_keys text[], p_group_code text)
   returns integer
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_key text;
       v_permission uuid;
       v_built_in text;
       v_old text;
       v_new text;
       v_id uuid;
       v_moved integer := 0;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       if p_group_code is not null
          and not exists (select 1 from public.feature_groups g
                          where g.tenant_id = v_tenant and g.code = p_group_code and g.is_active)
          and (exists (select 1 from public.feature_groups g where g.tenant_id = v_tenant and g.code = p_group_code)
               or not exists (select 1 from public.permissions p where p.is_active and p.capability_group = p_group_code)) then
           raise exception 'the feature group was not found' using errcode = 'P0002';
       end if;
       for v_key in select distinct u.k from unnest(p_permission_keys) as u(k) order by 1 loop
           v_permission := app.company_feature_id(v_key);
           v_id := null;
           -- Both sides are the group the company sees, so a first move names the built-in group it left.
           select coalesce(p.capability_group, 'other') into v_built_in from public.permissions p where p.id = v_permission;
           select f.group_code into v_old from public.tenant_features f
           where f.tenant_id = v_tenant and f.permission_id = v_permission;
           v_old := coalesce(v_old, v_built_in);
           v_new := coalesce(p_group_code, v_built_in);
           insert into public.tenant_features as f (tenant_id, permission_id, group_code)
           values (v_tenant, v_permission, p_group_code)
           on conflict on constraint tenant_features_one_per_feature_key do update set group_code = excluded.group_code
               where f.group_code is distinct from excluded.group_code
           returning f.id into v_id;
           if v_id is not null and v_old is distinct from v_new then
               v_moved := v_moved + 1;
               perform app.record_event(v_tenant, 'feature_group_changed', 'tenant_feature', v_id, app.current_user_id(),
                                        v_old, v_new, null, jsonb_build_object('permission_key', v_key));
           end if;
       end loop;
       return v_moved;
   end;
   $$;

   -- One feature or a whole group: the caller passes the keys. All or nothing.
   create or replace function app.switch_features(p_permission_keys text[], p_is_enabled boolean)
   returns integer
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_key text;
       v_permission uuid;
       v_was boolean;
       v_id uuid;
       v_switched integer := 0;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       if p_is_enabled is null then
           raise exception 'say whether the features are on or off' using errcode = '22023';
       end if;
       for v_key in select distinct u.k from unnest(p_permission_keys) as u(k) order by 1 loop
           v_permission := app.company_feature_id(v_key);
           select f.is_enabled into v_was from public.tenant_features f
           where f.tenant_id = v_tenant and f.permission_id = v_permission;
           v_was := coalesce(v_was, true);
           continue when v_was = p_is_enabled;
           insert into public.tenant_features as f (tenant_id, permission_id, is_enabled)
           values (v_tenant, v_permission, p_is_enabled)
           on conflict on constraint tenant_features_one_per_feature_key do update set is_enabled = excluded.is_enabled
           returning f.id into v_id;
           v_switched := v_switched + 1;
           perform app.record_event(v_tenant, 'feature_switched', 'tenant_feature', v_id, app.current_user_id(),
                                    case when v_was then 'on' else 'off' end, case when p_is_enabled then 'on' else 'off' end,
                                    null, jsonb_build_object('permission_key', v_key), 'security');
       end loop;
       return v_switched;
   end;
   $$;

   create or replace function app.company_feature_id(p_permission_key text)
   returns uuid
   language plpgsql
   stable
   set search_path = ''
   as $$
   declare
       v_id uuid;
   begin
       select p.id into v_id from public.permissions p
       where p.key = p_permission_key and p.is_active
         and p.key not in ('MANAGE_SUBSCRIPTION', 'REVIEW_SUBSCRIPTION_PAYMENT');
       if v_id is null then
           raise exception 'unknown feature: %', coalesce(p_permission_key, 'null') using errcode = '22023';
       end if;
       return v_id;
   end;
   $$;
   revoke execute on function app.company_feature_id(text) from public;

   -- One user's features in one step. A feature is turned on by lifting a refusal and granting only what no role gives,
   -- and off by ending a grant and refusing only what a role gives, so a role change later still works as expected.
   -- SECURITY INVOKER: every write goes through the two existing functions and their guards.
   create or replace function app.set_member_features(p_user_id uuid, p_keys_on text[], p_keys_off text[])
   returns integer
   language plpgsql
   volatile
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_changed integer := 0;
       v_grant uuid;
       r record;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_PERMISSIONS');
       if not exists (select 1 from public.users u where u.id = p_user_id and u.tenant_id = v_tenant) then
           raise exception 'target user is not in your tenant' using errcode = 'P0002';
       end if;
       if coalesce(p_keys_on, '{}') && coalesce(p_keys_off, '{}') then
           raise exception 'a feature cannot be both on and off' using errcode = '22023';
       end if;

       for r in
           select w.k, w.is_on, p.id as permission_id, e.from_role
           from (select distinct u.k, true as is_on from unnest(p_keys_on) as u(k)
                 union all
                 select distinct u.k, false from unnest(p_keys_off) as u(k)) as w
           left join public.permissions p on p.key = w.k and p.is_active
           left join app.effective_permissions(p_user_id) e on e.permission_key = w.k
           order by w.k
       loop
           if r.permission_id is null then
               raise exception 'unknown permission key: %', coalesce(r.k, 'null') using errcode = '22023';
           end if;
           -- The opposite override ends first, one that has not started yet included.
           select g.id into v_grant from public.user_permission_grants g
           where g.tenant_id = v_tenant and g.user_id = p_user_id and g.permission_id = r.permission_id
             and g.effect = case when r.is_on then 'deny' else 'grant' end
             and g.is_active and (g.ends_at is null or g.ends_at > now());
           if v_grant is not null then
               perform app.revoke_user_permission(v_grant);
               v_changed := v_changed + 1;
           end if;
           if r.from_role is distinct from r.is_on and not exists (
               select 1 from public.user_permission_grants g
               where g.tenant_id = v_tenant and g.user_id = p_user_id and g.permission_id = r.permission_id
                 and g.effect = case when r.is_on then 'grant' else 'deny' end
                 and g.is_active and g.starts_at <= now() and (g.ends_at is null or g.ends_at > now())
           ) then
               perform app.grant_user_permission(p_user_id, r.k, case when r.is_on then 'grant' else 'deny' end);
               v_changed := v_changed + 1;
           end if;
       end loop;
       return v_changed;
   end;
   $$;

   create or replace function public.feature_catalog()
   returns table (permission_key text, built_in_group text, group_code text, is_enabled boolean,
                  can_switch_off boolean, plan_allows boolean)
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.feature_catalog();
   $$;
   revoke execute on function app.feature_catalog() from public, anon;
   grant execute on function app.feature_catalog() to authenticated;
   revoke execute on function public.feature_catalog() from public, anon;
   grant execute on function public.feature_catalog() to authenticated;

   create or replace function public.feature_group_list()
   returns table (code text, name text, sort_order integer, is_built_in boolean, is_active boolean)
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.feature_group_list();
   $$;
   revoke execute on function app.feature_group_list() from public, anon;
   grant execute on function app.feature_group_list() to authenticated;
   revoke execute on function public.feature_group_list() from public, anon;
   grant execute on function public.feature_group_list() to authenticated;

   create or replace function public.save_feature_group(p_code text, p_name text, p_sort_order integer)
   returns text
   language sql
   volatile
   set search_path = ''
   as $$
       select app.save_feature_group(p_code, p_name, p_sort_order);
   $$;
   revoke execute on function app.save_feature_group(text, text, integer) from public, anon;
   grant execute on function app.save_feature_group(text, text, integer) to authenticated;
   revoke execute on function public.save_feature_group(text, text, integer) from public, anon;
   grant execute on function public.save_feature_group(text, text, integer) to authenticated;

   create or replace function public.remove_feature_group(p_code text)
   returns void
   language sql
   volatile
   set search_path = ''
   as $$
       select app.remove_feature_group(p_code);
   $$;
   revoke execute on function app.remove_feature_group(text) from public, anon;
   grant execute on function app.remove_feature_group(text) to authenticated;
   revoke execute on function public.remove_feature_group(text) from public, anon;
   grant execute on function public.remove_feature_group(text) to authenticated;

   create or replace function public.move_features(p_permission_keys text[], p_group_code text)
   returns integer
   language sql
   volatile
   set search_path = ''
   as $$
       select app.move_features(p_permission_keys, p_group_code);
   $$;
   revoke execute on function app.move_features(text[], text) from public, anon;
   grant execute on function app.move_features(text[], text) to authenticated;
   revoke execute on function public.move_features(text[], text) from public, anon;
   grant execute on function public.move_features(text[], text) to authenticated;

   create or replace function public.switch_features(p_permission_keys text[], p_is_enabled boolean)
   returns integer
   language sql
   volatile
   set search_path = ''
   as $$
       select app.switch_features(p_permission_keys, p_is_enabled);
   $$;
   revoke execute on function app.switch_features(text[], boolean) from public, anon;
   grant execute on function app.switch_features(text[], boolean) to authenticated;
   revoke execute on function public.switch_features(text[], boolean) from public, anon;
   grant execute on function public.switch_features(text[], boolean) to authenticated;

   create or replace function public.set_member_features(p_user_id uuid, p_keys_on text[], p_keys_off text[])
   returns integer
   language sql
   volatile
   set search_path = ''
   as $$
       select app.set_member_features(p_user_id, p_keys_on, p_keys_off);
   $$;
   revoke execute on function app.set_member_features(uuid, text[], text[]) from public, anon;
   grant execute on function app.set_member_features(uuid, text[], text[]) to authenticated;
   revoke execute on function public.set_member_features(uuid, text[], text[]) from public, anon;
   grant execute on function public.set_member_features(uuid, text[], text[]) to authenticated;
   ```

   The resulting file's Git blob is f738dd1803de958a959624b514ca52dc398c9419.

2. Check whether `supabase/migrations/20261222100000_company_lists.sql` contains `-- SPEC-369 (F4 item 2): a company edits its own dropdown lists: add, rename, order, retire.`; if so record Already Applied when its Git blob is 766bae7ce24a7c72cc8706b024db8b0dc415c4e8, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the eight company lists, read and edited by the company), and change nothing else:

   ```text
   -- SPEC-369 (F4 item 2): a company edits its own dropdown lists: add, rename, order, retire.
   --
   -- FOUND. public.catalog_values takes a company's own rows in the tenant-extendable lists, and its guard trigger charges
   -- MANAGE_TENANT_SETTINGS and keeps list and code fixed. What is missing: a code made from the name, a built-in
   -- value a company can rename, order or hide, and a record of the change.
   --
   -- THE SHAPE. A built-in value (no tenant) is never edited. A company's row with the same code stands in front of it, so
   -- list_values shows the company's name, order and state. No value is deleted: a retired one leaves the dropdown and stays
   -- readable on old records.
   --
   -- LIMIT, ON PURPOSE. Retiring a built-in value hides it from the dropdown. The write check still accepts its code,
   -- because imports and integrations use the built-in codes.

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'list_value_changed', 'List Value Changed', 945, true, true);

   create or replace function app.list_values()
   returns table (list_code text, list_name text, code text, label text, sort_order integer, is_active boolean,
                  is_built_in boolean, is_changed boolean)
   language sql
   stable
   set search_path = ''
   as $$
       select t.code, t.name, v.code, v.label, v.sort_order, v.is_active,
              v.tenant_id is null or b.id is not null,
              v.tenant_id is not null and b.id is not null
       from (select distinct on (c.catalog_type_code, c.code) c.*
             from public.catalog_values c
             where c.tenant_id is null or c.tenant_id = (select app.current_tenant_id())
             order by c.catalog_type_code, c.code, c.tenant_id nulls last) v
       join public.catalog_types t on t.code = v.catalog_type_code
       left join public.catalog_values b
              on b.tenant_id is null and b.catalog_type_code = v.catalog_type_code and b.code = v.code
       where t.ownership_type = 'tenant_extendable_system' and t.is_active
         -- A built-in value the platform itself retired is not offered; a company row for it still is.
         and (v.is_active or v.tenant_id is not null)
       order by t.name, v.sort_order, v.label, v.code;
   $$;
   comment on function app.list_values() is
       'Every value of the lists a company can edit, the company''s own row in front of the built-in one.';

   create or replace function app.save_list_value(p_list_code text, p_code text, p_label text, p_sort_order integer,
                                                  p_is_active boolean)
   returns text
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_label text := btrim(p_label);
       v_code text := p_code;
       v_id uuid;
       v_before text;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_TENANT_SETTINGS');
       if v_label is null or v_label = '' or length(v_label) > 80 then
           raise exception 'a list value needs a name of 1 to 80 characters' using errcode = '23514';
       end if;
       if coalesce(p_sort_order, 0) not between 0 and 10000 then
           raise exception 'the order must be between 0 and 10000' using errcode = '23514';
       end if;
       if not exists (select 1 from public.catalog_types t
                      where t.code = p_list_code and t.ownership_type = 'tenant_extendable_system' and t.is_active) then
           raise exception 'the list was not found' using errcode = 'P0002';
       end if;
       -- One edit of a company's list at a time, so two saves cannot both pass the name check.
       perform pg_advisory_xact_lock(hashtextextended('save_list_value:' || v_tenant::text || ':' || p_list_code, 0));
       if coalesce(p_is_active, true)
          and exists (select 1 from app.list_values() v
                      where v.list_code = p_list_code and v.is_active and lower(v.label) = lower(v_label)
                        and v.code is distinct from p_code) then
           raise exception 'the list already has a value with this name' using errcode = '23505';
       end if;
       if v_code is null then
           v_code := btrim(left(regexp_replace(lower(v_label), '[^a-z0-9]+', '_', 'g'), 30), '_');
           if v_code = '' or exists (select 1 from public.catalog_values c
                                     where c.catalog_type_code = p_list_code and c.code = v_code
                                       and (c.tenant_id is null or c.tenant_id = v_tenant)) then
               v_code := concat_ws('_', nullif(v_code, ''), left(replace(gen_random_uuid()::text, '-', ''), 8));
           end if;
       else
           select v.label || case when v.is_active then '' else ' (retired)' end into v_before
           from app.list_values() v where v.list_code = p_list_code and v.code = v_code;
           if not found then
               raise exception 'the list value was not found' using errcode = 'P0002';
           end if;
       end if;
       insert into public.catalog_values as c
              (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system, created_by)
       values (v_tenant, p_list_code, v_code, v_label, coalesce(p_sort_order, 0), coalesce(p_is_active, true), false,
               app.current_user_id())
       on conflict (tenant_id, catalog_type_code, code) where tenant_id is not null do update
           set label = excluded.label, sort_order = excluded.sort_order, is_active = excluded.is_active, updated_at = now()
       returning c.id into v_id;
       perform app.record_event(v_tenant, 'list_value_changed', 'catalog_value', v_id, app.current_user_id(), v_before,
                                v_label || case when coalesce(p_is_active, true) then '' else ' (retired)' end, null,
                                jsonb_build_object('list', p_list_code, 'code', v_code, 'sort_order', coalesce(p_sort_order, 0)));
       return v_code;
   end;
   $$;

   create or replace function public.list_values()
   returns table (list_code text, list_name text, code text, label text, sort_order integer, is_active boolean,
                  is_built_in boolean, is_changed boolean)
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.list_values();
   $$;
   revoke execute on function app.list_values() from public, anon;
   grant execute on function app.list_values() to authenticated;
   revoke execute on function public.list_values() from public, anon;
   grant execute on function public.list_values() to authenticated;

   create or replace function public.save_list_value(p_list_code text, p_code text, p_label text, p_sort_order integer,
                                                     p_is_active boolean)
   returns text
   language sql
   volatile
   set search_path = ''
   as $$
       select app.save_list_value(p_list_code, p_code, p_label, p_sort_order, p_is_active);
   $$;
   revoke execute on function app.save_list_value(text, text, text, integer, boolean) from public, anon;
   grant execute on function app.save_list_value(text, text, text, integer, boolean) to authenticated;
   revoke execute on function public.save_list_value(text, text, text, integer, boolean) from public, anon;
   grant execute on function public.save_list_value(text, text, text, integer, boolean) to authenticated;
   ```

   The resulting file's Git blob is 766bae7ce24a7c72cc8706b024db8b0dc415c4e8.

3. Check whether `supabase/migrations/20261222110000_activity_log.sql` contains `-- SPEC-369 (F4 item 3): the activity log: who did what and when, one page at a time.`; if so record Already Applied when its Git blob is bb5b415d6ead1756c168a21461e527cd755d26a6, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the activity log, its permission and its index), and change nothing else:

   ```text
   -- SPEC-369 (F4 item 3): the activity log: who did what and when, one page at a time.
   --
   -- FOUND. public.events already records account activation, deactivation, role and permission changes and every business
   -- write. Reading it follows VIEW_ALL_BRANCHES or one's own actions; there is no key for the log itself and no read
   -- that filters it by person, type, record and date.
   --
   -- THE SHAPE. A new key VIEW_AUDIT_LOG for owner and ceo. app.activity_log reads the caller's company only, newest
   -- first, paged by the event number, so a page never shifts when new events arrive. The payload is not returned: it can
   -- carry amounts the reader's other keys may not cover.

   insert into public.permissions (key, name, description, capability_group, action_kind, is_system, is_active)
   values ('VIEW_AUDIT_LOG', 'View the activity log',
           'Read who did what and when across the whole company, with the person, action, record and date.',
           'Organization', 'view', true, true);

   insert into public.role_permissions (role_id, permission_id)
   select r.id, p.id
   from public.roles r cross join public.permissions p
   where p.key = 'VIEW_AUDIT_LOG' and r.code in ('owner', 'ceo');

   create index events_tenant_actor_seq_idx on public.events (tenant_id, actor_user_id, seq desc);

   create or replace function app.activity_log(p_user_id uuid, p_event_type_code text, p_entity_type text, p_entity_id uuid,
                                               p_from date, p_to date, p_before bigint, p_limit integer)
   returns table (seq bigint, created_at timestamptz, event_type_code text, severity_code text, actor_user_id uuid,
                  actor_name text, entity_type text, entity_id uuid, previous_state text, new_state text, reason text)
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
       perform app.authorize('VIEW_AUDIT_LOG');
       if coalesce(p_limit, 50) not between 1 and 1000 then
           raise exception 'a page holds 1 to 1000 rows' using errcode = '22023';
       end if;
       return query
       select e.seq, e.created_at, e.event_type_code, e.severity_code, e.actor_user_id, u.full_name, e.entity_type,
              e.entity_id, e.previous_state, e.new_state, e.reason
       from public.events e
       left join public.users u on u.tenant_id = e.tenant_id and u.id = e.actor_user_id
       where e.tenant_id = v_tenant
         and (p_before is null or e.seq < p_before)
         and (p_user_id is null or e.actor_user_id = p_user_id)
         and (p_event_type_code is null or e.event_type_code = p_event_type_code)
         and (p_entity_type is null or e.entity_type = p_entity_type)
         and (p_entity_id is null or e.entity_id = p_entity_id)
         and (p_from is null or e.created_at >= (p_from::timestamp at time zone 'Africa/Cairo'))
         and (p_to is null or e.created_at < ((p_to + 1)::timestamp at time zone 'Africa/Cairo'))
       order by e.seq desc
       limit coalesce(p_limit, 50);
   end;
   $$;
   comment on function app.activity_log(uuid, text, text, uuid, date, date, bigint, integer) is
       'The caller''s company events, newest first; p_before is the last event number of the page before. Needs VIEW_AUDIT_LOG.';

   create or replace function public.activity_log(p_user_id uuid default null, p_event_type_code text default null,
                                                  p_entity_type text default null, p_entity_id uuid default null,
                                                  p_from date default null, p_to date default null,
                                                  p_before bigint default null, p_limit integer default 50)
   returns table (seq bigint, created_at timestamptz, event_type_code text, severity_code text, actor_user_id uuid,
                  actor_name text, entity_type text, entity_id uuid, previous_state text, new_state text, reason text)
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.activity_log(p_user_id, p_event_type_code, p_entity_type, p_entity_id, p_from, p_to, p_before, p_limit);
   $$;
   revoke execute on function app.activity_log(uuid, text, text, uuid, date, date, bigint, integer) from public, anon;
   grant execute on function app.activity_log(uuid, text, text, uuid, date, date, bigint, integer) to authenticated;
   revoke execute on function public.activity_log(uuid, text, text, uuid, date, date, bigint, integer) from public, anon;
   grant execute on function public.activity_log(uuid, text, text, uuid, date, date, bigint, integer) to authenticated;
   ```

   The resulting file's Git blob is bb5b415d6ead1756c168a21461e527cd755d26a6.

4. Check whether `supabase/migrations/20261222120000_low_price_needs_approval.sql` contains `-- Migration: low_price_needs_approval (SPEC-369, Batch 6 F4: feature 27)`; if so record Already Applied when its Git blob is 3a505712e61e6dfb3a705275a2c0b93cd674045a, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company minimum markup and the finance approval of a low price), and change nothing else:

   ```text
   -- Migration: low_price_needs_approval (SPEC-369, Batch 6 F4: feature 27)
   --
   -- A company could not say "a service sold too close to its cost needs approval": only a person could raise the finance
   --   requirement. A company now sets the smallest profit it accepts, as a percent over cost. No value means no rule, and
   --   0 means "never below cost".
   --
   -- The existing approval is reused as it is: finance_approval_required, app.request_finance_approval,
   --   app.review_finance_approval, app.withdraw_finance_approval and the gate of 20261219100000. No new approval kind.
   -- 1. A price or cost that lands under the rule raises finance_approval_required. An approval given for an earlier price
   --    does not cover a new one, so it is cleared and has to be asked for again. A selling price of 0 is "not priced yet".
   -- 2. Execution of a service still under the rule is refused until it is approved, or finance has withdrawn the
   --    requirement for that price. This also covers services priced before the rule was set, and unpriced ones.
   --
   -- The trigger's name sorts after booking_items_guard_financials and booking_items_finance_gate on purpose: BEFORE
   --   triggers run in name order, so the permission checks judge only what the caller wrote, never what this rule sets.
   -- Session-less writers stay exempt by auth.uid() is null, exactly as the finance gate.

   alter table public.tenant_settings add column minimum_markup_percent numeric(5,2);
   alter table public.tenant_settings add constraint tenant_settings_minimum_markup_percent_check
       check (minimum_markup_percent between 0 and 100 and minimum_markup_percent is distinct from 'NaN'::numeric);
   comment on column public.tenant_settings.minimum_markup_percent is
       'The smallest profit over cost, in percent, a service may be sold at without finance approval. Null: no rule. 0: never below cost.';

   create or replace function app.enforce_minimum_markup()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   declare
       v_percent numeric;
       v_repriced boolean;
   begin
       if auth.uid() is null then
           return new;
       end if;
       select s.minimum_markup_percent into v_percent
       from public.tenant_settings s where s.tenant_id = new.tenant_id;
       if v_percent is null
          or new.selling_amount >= new.cost_amount * (1 + v_percent / 100) then
           return new;
       end if;

       v_repriced := tg_op = 'INSERT';
       if tg_op = 'UPDATE' then
           v_repriced := new.cost_amount is distinct from old.cost_amount
                      or new.selling_amount is distinct from old.selling_amount
                      or new.currency_code is distinct from old.currency_code;
       end if;
       -- A price of 0 raises nothing on a service nobody judged yet, but it never keeps an earlier approval or withdrawal.
       if v_repriced and (new.selling_amount > 0 or new.finance_approval_required
                          or new.finance_approval_withdrawn_at is not null) then
           new.finance_approval_required := true;
           if new.finance_approval_status_code = 'approved' then
               new.finance_approval_status_code := null;
           end if;
       end if;

       if tg_op = 'UPDATE'
          and new.base_status_code in ('in_progress', 'completed')
          and new.base_status_code is distinct from old.base_status_code
          and coalesce(new.finance_approval_status_code, '') <> 'approved'
          and (new.finance_approval_required or new.finance_approval_withdrawn_at is null) then
           raise exception 'execution blocked: the price is under the company minimum and is not approved'
               using errcode = '23514';
       end if;
       return new;
   end;
   $$;
   revoke execute on function app.enforce_minimum_markup() from public;

   create trigger booking_items_minimum_markup
       before insert or update on public.booking_items
       for each row execute function app.enforce_minimum_markup();

   create or replace function app.set_minimum_markup(p_percent numeric)
   returns void
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_TENANT_SETTINGS');
       insert into public.tenant_settings (tenant_id, minimum_markup_percent)
       values (v_tenant, p_percent)
       on conflict on constraint tenant_settings_one_per_tenant_key do update
           set minimum_markup_percent = excluded.minimum_markup_percent;
   end;
   $$;
   revoke execute on function app.set_minimum_markup(numeric) from public, anon;
   grant execute on function app.set_minimum_markup(numeric) to authenticated;
   comment on function app.set_minimum_markup(numeric) is
       'Sets or clears (null) the company''s smallest profit over cost. MANAGE_TENANT_SETTINGS. SECURITY DEFINER: tenant_settings has no direct write.';

   create or replace function public.set_minimum_markup(p_percent numeric default null)
   returns void
   language sql
   volatile
   security invoker
   set search_path = ''
   as $$ select app.set_minimum_markup(p_percent) $$;
   revoke execute on function public.set_minimum_markup(numeric) from public, anon;
   grant execute on function public.set_minimum_markup(numeric) to authenticated;
   comment on function public.set_minimum_markup(numeric) is
       'HTTP surface for the governed app.set_minimum_markup operation.';
   ```

   The resulting file's Git blob is 3a505712e61e6dfb3a705275a2c0b93cd674045a.

5. Check whether `supabase/tests/224_feature_groups_and_company_switches_test.sql` contains `-- F4 item 1 (SPEC-369): a company's own feature groups, a company-wide switch per feature, and one user's`; if so record Already Applied when its Git blob is f2ffddcd344abc9a1912f7e2a7ca653e93c3f462, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 224: the groups, the switches and their refusals), and change nothing else:

   ```text
   -- F4 item 1 (SPEC-369): a company's own feature groups, a company-wide switch per feature, and one user's
   -- features saved in one step.
   -- FOUND (at 50d35c9): groups fixed in public.permissions, no company switch, user overrides saved one by one.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(96);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- The catalogue row of one key, as group:on.
   create function pg_temp.feature(p_key text) returns text language sql as $$
     select c.group_code || ':' || c.is_enabled from public.feature_catalog() c where c.permission_key = p_key;
   $$;
   -- The live overrides of the employee, as KEY=effect.
   create function pg_temp.overrides() returns text language sql as $$
     select coalesce(string_agg(p.key || '=' || g.effect, ' ' order by p.key), 'none')
     from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
     where g.user_id = 'c2240000-0000-0000-0000-000000000012' and g.is_active and (g.ends_at is null or g.ends_at > now());
   $$;
   -- Keys where the explanation and the decision disagree for the caller.
   create function pg_temp.disagreements() returns bigint language sql as $$
     select count(*) from public.effective_permissions() e where e.effective is distinct from app.has_permission(e.permission_key);
   $$;
   create temp table made (label text primary key, code text);
   grant select, insert on made to authenticated;
   grant execute on all functions in schema pg_temp to authenticated;

   insert into auth.users (id, email) values
     ('c2240000-0000-0000-0000-0000000000a1','owner224@example.com'),
     ('c2240000-0000-0000-0000-0000000000a2','emp224@example.com'),
     ('c2240000-0000-0000-0000-0000000000b1','rival224@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2240000-0000-0000-0000-000000000001','Feature Travel','feature-travel-224','active','EGP'),
     ('c2240000-0000-0000-0000-000000000002','Rival Travel','rival-travel-224','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2240000-0000-0000-0000-000000000001','c2240000-0000-0000-0000-000000000002');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2240000-0000-0000-0000-000000000011','c2240000-0000-0000-0000-000000000001','Owner','owner224@example.com',true,'c2240000-0000-0000-0000-0000000000a1'),
     ('c2240000-0000-0000-0000-000000000012','c2240000-0000-0000-0000-000000000001','Emp','emp224@example.com',true,'c2240000-0000-0000-0000-0000000000a2'),
     ('c2240000-0000-0000-0000-000000000021','c2240000-0000-0000-0000-000000000002','Rival','rival224@example.com',true,'c2240000-0000-0000-0000-0000000000b1');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2240000-0000-0000-0000-000000000001'::uuid,'c2240000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2240000-0000-0000-0000-000000000001','c2240000-0000-0000-0000-000000000012','employee'),
                ('c2240000-0000-0000-0000-000000000002','c2240000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   -- The surface.
   select ok((select bool_and(not p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
                              and not has_function_privilege('anon', p.oid, 'execute')) and count(*) = 7
              from pg_proc p where p.pronamespace = 'public'::regnamespace
                and p.proname in ('feature_catalog','feature_group_list','save_feature_group','remove_feature_group',
                                  'move_features','switch_features','set_member_features')),
             'the seven public functions are SECURITY INVOKER, open to authenticated and closed to anon');
   select ok((select bool_and(c.relrowsecurity
                              and has_table_privilege('authenticated', c.oid, 'select')
                              and not has_table_privilege('authenticated', c.oid, 'insert')
                              and not has_table_privilege('authenticated', c.oid, 'update')
                              and not has_table_privilege('authenticated', c.oid, 'delete')
                              and not has_table_privilege('anon', c.oid, 'select'))
              from pg_class c where c.oid in ('public.feature_groups'::regclass, 'public.tenant_features'::regclass)),
             'both tables have RLS, authenticated reads only, anon nothing');

   -- No session, then an employee.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select public.switch_features('{CREATE_LEAD}', false) $$, 'P0001', 'no active tenant for caller',
                    'without a session nobody switches a feature');
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a2');
   select ok(app.has_permission('CREATE_LEAD'), 'the employee starts with CREATE_LEAD from its role');
   select throws_like($$ select * from public.feature_catalog() $$, '%permission denied%', 'an employee cannot read the catalogue');
   select throws_like($$ select public.save_feature_group(null, 'Mine', 1) $$, '%permission denied%', 'an employee cannot make a group');
   select throws_like($$ select public.remove_feature_group('leads') $$, '%permission denied%', 'an employee cannot remove a group');
   select throws_like($$ select public.move_features('{CREATE_LEAD}', null) $$, '%permission denied%', 'an employee cannot move a feature');
   select throws_like($$ select public.switch_features('{CREATE_LEAD}', false) $$, '%permission denied%', 'an employee cannot switch a feature');
   select throws_like($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VIEW_FINANCIAL_DOCUMENTS}', '{}') $$,
                      '%permission denied%', 'an employee cannot give itself a feature');

   -- The owner's catalogue.
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   select ok((select bool_and(c.is_enabled and c.group_code = c.built_in_group) and count(*) > 50 from public.feature_catalog() c),
             'with nothing set every feature is on and in its built-in group');
   select is((select count(*) from public.feature_catalog() c
              where c.permission_key in ('MANAGE_SUBSCRIPTION','REVIEW_SUBSCRIPTION_PAYMENT')), 0::bigint,
             'the platform''s own keys are not a company''s features');
   select ok((select count(*) from public.permissions p where p.is_active) = (select count(*) + 2 from public.feature_catalog())
             and (select bool_and(c.built_in_group = coalesce(p.capability_group, 'other'))
                  from public.feature_catalog() c join public.permissions p on p.key = c.permission_key),
             'every other active key is in the catalogue, one without a group under Other, so a new key cannot miss its switch');
   select is((select string_agg(c.permission_key, ' ' order by c.permission_key) from public.feature_catalog() c where not c.can_switch_off),
             'MANAGE_PERMISSIONS MANAGE_TENANT_SETTINGS MANAGE_USERS', 'exactly three features have no off switch');
   select ok((select bool_and(g.is_built_in and g.is_active and g.name is null) and count(*) > 3 from public.feature_group_list() g),
             'the built-in groups are listed before anything is saved');

   -- Groups.
   insert into made select 'desk', public.save_feature_group(null, '  Front desk  ', 5);
   select is((select g.name || ':' || g.sort_order || ':' || g.is_built_in from public.feature_group_list() g join made m on m.code = g.code and m.label = 'desk'),
             'Front desk:5:false', 'a new group is saved with its name trimmed');
   select throws_ok($$ select public.save_feature_group(null, 'front DESK', 6) $$, '23505', null, 'two groups cannot share a name');
   select throws_ok($$ select public.save_feature_group(null, '   ', 6) $$, '23514', null, 'a company''s own group needs a name');
   select throws_ok($$ select public.save_feature_group('no_such_group', 'X', 6) $$, 'P0002', 'the feature group was not found', 'an unknown group is refused');
   select is(public.move_features('{CREATE_LEAD,CREATE_CUSTOMER,CREATE_LEAD}', (select code from made where label = 'desk')), 2, 'two features move, the repeated key once');
   select is(pg_temp.feature('CREATE_LEAD'), (select code from made where label = 'desk') || ':true', 'a moved feature shows in its new group and stays on');
   select is(public.move_features('{CREATE_LEAD}', (select code from made where label = 'desk')), 0, 'moving a feature where it already is changes nothing');
   select throws_ok($$ select public.move_features('{CREATE_LEAD}', 'no_such_group') $$, 'P0002', 'the feature group was not found', 'a feature cannot move to an unknown group');
   select throws_ok($$ select public.move_features('{CREATE_LEAD,NO_SUCH_KEY}', null) $$, '22023', 'unknown feature: NO_SUCH_KEY', 'an unknown feature is refused');
   select is(pg_temp.feature('CREATE_LEAD'), (select code from made where label = 'desk') || ':true', 'and the refused call moved nothing');

   -- Another company sees and changes only its own.
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000b1');
   select ok(not exists (select 1 from public.feature_group_list() g join made m on m.code = g.code and m.label = 'desk')
             and not exists (select 1 from public.feature_groups) and not exists (select 1 from public.tenant_features),
             'the other company sees none of it, by function or by table');
   select throws_ok(format($$ select public.remove_feature_group(%L) $$, (select code from made where label = 'desk')), 'P0002', 'the feature group was not found', 'the other company cannot remove the group');
   select throws_ok(format($$ select public.move_features('{CREATE_LEAD}', %L) $$, (select code from made where label = 'desk')), 'P0002', 'the feature group was not found', 'nor use it');
   select throws_like($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VIEW_FINANCIAL_DOCUMENTS}', '{}') $$,
                      '%not in your tenant%', 'nor change the other company''s user');

   -- Removing a group changes no access.
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   select lives_ok(format($$ select public.remove_feature_group(%L) $$, (select code from made where label = 'desk')), 'the group is removed');
   select is(pg_temp.feature('CREATE_LEAD'), 'other:true', 'its features fall to Other and stay on');
   select throws_ok(format($$ select public.move_features('{CREATE_LEAD}', %L) $$, (select code from made where label = 'desk')), 'P0002', 'the feature group was not found', 'a removed group takes no features');
   select is(public.move_features('{CREATE_LEAD,CREATE_CUSTOMER}', null), 2, 'both features go back to their built-in group');

   -- The company switch.
   select is(public.switch_features('{CREATE_LEAD,CREATE_CUSTOMER}', false), 2, 'two features are switched off together');
   select ok(not app.has_permission('CREATE_LEAD') and pg_temp.disagreements() = 0,
             'the owner loses the switched-off feature too, and the explanation agrees for every key');
   select throws_ok($$ select public.switch_features('{CREATE_TASK,MANAGE_PERMISSIONS}', false) $$, '23514', null, 'the way back in cannot be switched off');
   select is(split_part(pg_temp.feature('CREATE_TASK'), ':', 2), 'true', 'and the refused call switched nothing');
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a2');
   select ok(not app.has_permission('CREATE_LEAD') and app.has_permission('CREATE_TASK') and pg_temp.disagreements() = 0,
             'the employee loses exactly the switched-off features');
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000b1');
   select ok(app.has_permission('CREATE_LEAD'), 'the other company keeps the feature');
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   select is(public.switch_features('{CREATE_LEAD,CREATE_CUSTOMER,CREATE_TASK}', true), 2, 'switching back on counts only what was off');

   -- One user's features in one step.
   select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VIEW_FINANCIAL_DOCUMENTS,CREATE_TASK}', '{CREATE_LEAD}'), 2,
             'one key is given, one refused, and one the role already gives is left alone');
   select is(pg_temp.overrides(), 'CREATE_LEAD=deny VIEW_FINANCIAL_DOCUMENTS=grant', 'only the two needed overrides are stored');
   select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_LEAD}', '{NO_SUCH_KEY}') $$,
                    '22023', 'unknown permission key: NO_SUCH_KEY', 'an unknown key stops the whole save');
   select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_LEAD}', '{CREATE_LEAD}') $$,
                    '22023', 'a feature cannot be both on and off', 'a key in both lists is refused');
   select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_LEAD}', '{VIEW_FINANCIAL_DOCUMENTS}') || ' ' || pg_temp.overrides(),
             '2 none', 'the reverse save ends both overrides and leaves the role as it was');

   -- What was recorded.
   reset role;
   select is((select count(*) from public.events e where e.tenant_id = 'c2240000-0000-0000-0000-000000000001'
                and e.event_type_code = 'feature_switched' and e.severity_code = 'security' and e.actor_user_id = 'c2240000-0000-0000-0000-000000000011'), 4::bigint,
             'every switch is recorded as a security event with its actor');
   select is((select count(*) from public.events e where e.tenant_id = 'c2240000-0000-0000-0000-000000000001'
                and e.event_type_code = 'feature_group_changed'), 6::bigint,
             'every group change is recorded: one made, one removed, four moves');

   -- Edges. What the rows themselves refuse, whoever writes them.
   select set_config('request.jwt.claims', '', true);
   -- The newest records of one kind in this company's log, newest first, as from>to.
   create function pg_temp.newest(p_type text, p_count integer) returns text language sql security definer as $$
     select string_agg(e.previous_state || '>' || e.new_state, ' ' order by e.seq desc)
     from (select * from public.events e where e.tenant_id = 'c2240000-0000-0000-0000-000000000001' and e.event_type_code = p_type
           order by e.seq desc limit p_count) e;
   $$;
   grant execute on function pg_temp.newest(text, integer) to authenticated;
   select throws_ok($$ update public.feature_groups set code = 'other_code' where tenant_id = 'c2240000-0000-0000-0000-000000000001' $$,
                    '23514', 'the company, code and origin of a feature group cannot change', 'a saved group keeps its identity');
   select throws_ok($$ update public.tenant_features set permission_id = (select id from public.permissions where key = 'CREATE_TASK')
                       where tenant_id = 'c2240000-0000-0000-0000-000000000001'
                         and permission_id = (select id from public.permissions where key = 'CREATE_LEAD') $$,
                    '23514', 'the company, feature and origin of a feature row cannot change', 'a saved feature row keeps its identity');

   -- The other company sets up everything differently first; this company must not notice.
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   insert into made select 'rival', public.save_feature_group(null, 'Rival group', 1);
   select is(public.save_feature_group('Booking', 'Rival bookings', 1) || ':' || public.switch_features('{CREATE_LEAD,CREATE_COMPLAINT}', false)
             || ':' || public.move_features('{CREATE_TASK}', 'Finance') || ':' || public.move_features('{CREATE_LEAD}', (select code from made where label = 'rival')),
             'Booking:2:1:1', 'the other company renames, switches and moves its own');
   select lives_ok($$ select public.remove_feature_group('CRM') $$, 'and removes a built-in group for itself');
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   select ok(pg_temp.disagreements() = 0 and app.has_permission('CREATE_LEAD') and app.has_permission('CREATE_COMPLAINT'),
             'the other company''s switches change no permission here');
   select ok((select count(*) = count(distinct c.permission_key) and bool_and(c.is_enabled and c.group_code = coalesce(c.built_in_group, 'other'))
              from public.feature_catalog() c), 'the catalogue lists each feature once, on and in its built-in group');
   select is((select string_agg(g.code || '=' || coalesce(g.name, '-') || ':' || g.is_active, ' ' order by g.code) from public.feature_group_list() g where g.code in ('Booking', 'CRM')),
             'Booking=-:true CRM=-:true', 'the built-in groups keep their own name and stay');
   select throws_ok(format($$ select public.save_feature_group(%L, 'Mine now', 1) $$, (select code from made where label = 'rival')),
                    'P0002', 'the feature group was not found', 'a group code of another company is unknown here');
   select is((select string_agg(c.permission_key, ' ' order by c.permission_key) from public.feature_catalog() c where not c.can_switch_off),
             'MANAGE_PERMISSIONS MANAGE_TENANT_SETTINGS MANAGE_USERS', 'exactly the three ways back in are marked as always on');
   select throws_ok($$ select public.switch_features('{MANAGE_USERS}', false) $$, '23514', null, 'managing users cannot be switched off');
   select throws_ok($$ select public.switch_features('{MANAGE_TENANT_SETTINGS}', false) $$, '23514', null, 'nor managing the company settings');
   select throws_ok($$ select public.switch_features('{CREATE_TASK}', null) $$, '22023', 'say whether the features are on or off', 'a switch needs a direction');
   select throws_ok($$ select public.switch_features('{MANAGE_SUBSCRIPTION}', false) $$, '22023', 'unknown feature: MANAGE_SUBSCRIPTION', 'a platform key is not a company feature');

   -- What each change records.
   select is(public.move_features('{CREATE_TASK}', 'Finance') || ':' || public.move_features('{CREATE_TASK}', 'Booking') || ':' || pg_temp.feature('CREATE_TASK'),
             '1:1:Booking:true', 'a feature moves to one built-in group and on to another');
   select is(pg_temp.newest('feature_group_changed', 2), 'Finance>Booking CRM>Finance',
             'each move records the group it left');
   select is(public.switch_features('{CREATE_COMPLAINT}', false) || ':' || pg_temp.feature('CREATE_COMPLAINT'), '1:CRM:false', 'a switched off feature shows as off');
   select is(pg_temp.newest('feature_switched', 1), 'on>off', 'the switch records on before and off after');
   select is(public.switch_features('{CREATE_COMPLAINT}', true) || ':' || public.move_features('{CREATE_TASK}', null), '1:1', 'both go back');
   select is(pg_temp.newest('feature_group_changed', 1) || ':' || public.move_features('{CREATE_COMPLAINT}', 'CRM'), 'Booking>CRM:0', 'the way back names the built-in group, and a feature already at home does not move');

   -- Built-in groups: named, ordered, removed and brought back.
   select is(public.save_feature_group('CRM', 'Sales team', 50), 'CRM', 'a built-in group takes the company''s name');
   select is(public.save_feature_group('CRM', 'Sales desk', 3), 'CRM', 'and a second one');
   select is((select g.name || ':' || g.sort_order || ':' || g.is_built_in || ':' || g.is_active from public.feature_group_list() g where g.code = 'CRM'),
             'Sales desk:3:true:true', 'the last name and order count');
   select is((select array_agg(g.code order by g.n) from public.feature_group_list() with ordinality g(code, name, sort_order, is_built_in, is_active, n)),
             (select array_agg(g.code order by g.sort_order, g.code) from public.feature_group_list() g), 'the groups are listed in the company''s order');
   select lives_ok($$ select public.remove_feature_group('CRM') $$, 'a built-in group is removed');
   select lives_ok($$ select public.remove_feature_group('Marketing') $$, 'also one that was never renamed');
   select is((select string_agg(g.code || ':' || g.is_active, ' ' order by g.code) from public.feature_group_list() g where g.code in ('CRM', 'Marketing'))
             || ' ' || pg_temp.feature('CREATE_TASK'), 'CRM:false Marketing:false other:true', 'both stay listed as removed and their features fall to Other');
   select throws_ok($$ select public.remove_feature_group('CRM') $$, 'P0002', 'the feature group was not found', 'a removed built-in group cannot be removed again');
   select throws_ok(format($$ select public.remove_feature_group(%L) $$, (select code from made where label = 'desk')),
                    'P0002', 'the feature group was not found', 'nor a removed group of the company');
   select throws_ok($$ select public.move_features('{CREATE_LEAD}', 'CRM') $$, 'P0002', 'the feature group was not found', 'and it takes no features');
   select is(public.save_feature_group('CRM', null, 10) || ':' || pg_temp.feature('CREATE_TASK'), 'CRM:CRM:true', 'saving it brings it back with its features');
   insert into made select 'desk2', public.save_feature_group(null, 'Front desk', 5);
   select is((select count(*) from public.feature_groups g where g.name = 'Front desk'), 2::bigint, 'the name of a removed group can be used again');
   select throws_ok($$ select public.save_feature_group(null, 'Too far', 1001) $$, '23514', null, 'the order ends at 1000');
   select throws_ok(format($$ select public.save_feature_group(null, %L, 1) $$, repeat('n', 61)), '23514', null, 'a name has at most 60 characters');

   -- An employee, and a user of another company.
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a2');
   select ok(not exists (select 1 from public.feature_groups) and not exists (select 1 from public.tenant_features), 'an employee reads neither table');
   select throws_ok($$ select * from public.feature_group_list() $$, '42501', null, 'nor the list of groups');
   select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{}', '{}') $$, '42501', null, 'nor saves a user''s features');
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000021', '{}', '{}') $$, 'P0002', 'target user is not in your tenant', 'a user of another company is refused, even with nothing to save');

   -- Overrides with a date: a future one is ended when it says the opposite, and counts for nothing when it agrees; nor does an expired one.
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, is_active, starts_at, ends_at)
   select 'c2240000-0000-0000-0000-000000000001', 'c2240000-0000-0000-0000-000000000012', p.id, v.effect, true, now() + v.s, now() + v.e
   from (values ('CREATE_TASK', 'deny', interval '1 day', interval '9 days'), ('MANAGE_CUSTOMER_CREDIT', 'grant', interval '1 day', interval '9 days'),
                ('VOID_INVOICE', 'grant', interval '-9 days', interval '-1 day')) as v(k, effect, s, e)
   join public.permissions p on p.key = v.k;
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_TASK}', '{}'), 1, 'switching a feature on ends a refusal that has not started yet');
   select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{MANAGE_CUSTOMER_CREDIT}', '{}'), 1, 'a permission that starts later does not count as given');
   select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{VOID_INVOICE}', '{}'), 1, 'nor does an expired one');
   select is(public.set_member_features('c2240000-0000-0000-0000-000000000012', '{MANAGE_CUSTOMER_CREDIT,VOID_INVOICE}', '{}'), 0, 'saving the same again changes nothing');
   reset role;
   select set_config('request.jwt.claims', '', true);
   select ok(not exists (select 1 from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
                         where g.user_id = 'c2240000-0000-0000-0000-000000000012' and p.key = 'CREATE_TASK' and g.is_active)
             and (select count(*) = 2 and bool_and(g.starts_at <= now() and (g.ends_at is null or g.ends_at > now()))
                  from public.user_permission_grants g join public.permissions p on p.id = g.permission_id
                  where g.user_id = 'c2240000-0000-0000-0000-000000000012' and p.key in ('MANAGE_CUSTOMER_CREDIT', 'VOID_INVOICE') and g.is_active),
             'the refusal is gone and both permissions are live now');
   select ok((select bool_and(g.created_by = 'c2240000-0000-0000-0000-000000000011') from public.feature_groups g where g.tenant_id = 'c2240000-0000-0000-0000-000000000001')
             and (select bool_and(f.created_by = 'c2240000-0000-0000-0000-000000000011') from public.tenant_features f where f.tenant_id = 'c2240000-0000-0000-0000-000000000001'),
             'every row names the user who made it');

   -- A feature the platform retired.
   update public.permissions set is_active = false where key = 'CREATE_COMPLAINT';
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select ok(not exists (select 1 from public.feature_catalog() c where c.permission_key = 'CREATE_COMPLAINT'), 'a retired feature leaves the catalogue');
   select throws_ok($$ select public.switch_features('{CREATE_COMPLAINT}', false) $$, '22023', 'unknown feature: CREATE_COMPLAINT', 'it cannot be switched');
   select throws_ok($$ select public.set_member_features('c2240000-0000-0000-0000-000000000012', '{CREATE_COMPLAINT}', '{}') $$, '22023', 'unknown permission key: CREATE_COMPLAINT', 'nor given to a user');

   -- The subscription: a smaller plan is shown, a suspended one stops changes.
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.subscriptions set subscription_plan_id = (select id from public.subscription_plans where plan_code = 'starter')
   where tenant_id = 'c2240000-0000-0000-0000-000000000001';
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select ok((select bool_and(c.plan_allows = (p.required_feature_code is null or app.plan_allows(p.required_feature_code))) and not bool_and(c.plan_allows)
              from public.feature_catalog() c join public.permissions p on p.key = c.permission_key), 'the catalogue shows what the plan leaves out');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.subscriptions set subscription_status_code = 'suspended' where tenant_id = 'c2240000-0000-0000-0000-000000000001';
   select pg_temp.as_user('c2240000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.save_feature_group(null, 'While suspended', 5) $$, '42501', null, 'a suspended company saves no group');
   select throws_ok($$ select public.switch_features('{CREATE_CUSTOMER}', false) $$, '42501', null, 'and switches no feature');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is f2ffddcd344abc9a1912f7e2a7ca653e93c3f462.

6. Check whether `supabase/tests/225_company_lists_test.sql` contains `-- F4 item 2 (SPEC-369): a company adds, renames, orders and retires the values of its own dropdown lists.`; if so record Already Applied when its Git blob is 571947c279c74f80202d04824ee5cd3d0590ea88, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 225: the company lists and their refusals), and change nothing else:

   ```text
   -- F4 item 2 (SPEC-369): a company adds, renames, orders and retires the values of its own dropdown lists.
   -- FOUND (at 50d35c9): rows could be written directly, with no code made from the name, no built-in override and no record.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(36);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- One value as the caller sees it: label:order:active:built-in:changed.
   create function pg_temp.val(p_list text, p_code text) returns text language sql as $$
     select concat_ws(':', v.label, v.sort_order, v.is_active::text::char(1), v.is_built_in::text::char(1), v.is_changed::text::char(1))
     from public.list_values() v where v.list_code = p_list and v.code = p_code;
   $$;
   create temp table made (label text primary key, code text);
   grant select, insert on made to authenticated;
   grant execute on all functions in schema pg_temp to authenticated;

   insert into auth.users (id, email) values
     ('c2250000-0000-0000-0000-0000000000a1','owner225@example.com'),
     ('c2250000-0000-0000-0000-0000000000a2','emp225@example.com'),
     ('c2250000-0000-0000-0000-0000000000b1','rival225@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2250000-0000-0000-0000-000000000001','List Travel','list-travel-225','active','EGP'),
     ('c2250000-0000-0000-0000-000000000002','Rival Travel','rival-travel-225','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in ('c2250000-0000-0000-0000-000000000001','c2250000-0000-0000-0000-000000000002');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2250000-0000-0000-0000-000000000011','c2250000-0000-0000-0000-000000000001','Owner','owner225@example.com',true,'c2250000-0000-0000-0000-0000000000a1'),
     ('c2250000-0000-0000-0000-000000000012','c2250000-0000-0000-0000-000000000001','Emp','emp225@example.com',true,'c2250000-0000-0000-0000-0000000000a2'),
     ('c2250000-0000-0000-0000-000000000021','c2250000-0000-0000-0000-000000000002','Rival','rival225@example.com',true,'c2250000-0000-0000-0000-0000000000b1');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2250000-0000-0000-0000-000000000001'::uuid,'c2250000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2250000-0000-0000-0000-000000000001','c2250000-0000-0000-0000-000000000012','employee'),
                ('c2250000-0000-0000-0000-000000000002','c2250000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   -- The surface.
   select ok((select bool_and(not p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
                              and not has_function_privilege('anon', p.oid, 'execute')) and count(*) = 2
              from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('list_values','save_list_value')),
             'both public functions are SECURITY INVOKER, open to authenticated and closed to anon');

   -- No session, then an employee.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select public.save_list_value('lead_source', null, 'Fair', 1, true) $$, 'P0001', 'no active tenant for caller',
                    'without a session nobody edits a list');
   select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a2');
   select ok((select count(distinct v.list_code) = (select count(*) from public.catalog_types t where t.ownership_type = 'tenant_extendable_system' and t.is_active) and bool_and(v.is_built_in and not v.is_changed and v.is_active) from public.list_values() v),
             'an employee reads the four editable lists, for the dropdowns');
   select throws_like($$ select public.save_list_value('lead_source', null, 'Fair', 1, true) $$, '%permission denied%',
                      'an employee cannot edit a list');

   -- Adding.
   select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a1');
   select is(public.save_list_value('lead_source', null, '  Travel Fair 2027!  ', 40, true), 'travel_fair_2027', 'the code is made from the name');
   select is(pg_temp.val('lead_source', 'travel_fair_2027'), 'Travel Fair 2027!:40:t:f:f', 'the new value is the company''s own');
   insert into made select 'arabic', public.save_list_value('lead_source', null, U&'\0645\0639\0631\0636', 41, true);
   select matches((select code from made where label = 'arabic'), '^[0-9a-f]{8}$', 'a name with no Latin letters still gets a valid code');
   insert into made select 'clash', public.save_list_value('lead_source', null, 'Travel-Fair 2027', 42, true);
   select matches((select code from made where label = 'clash'), '^travel_fair_2027_[0-9a-f]{8}$', 'a name that makes a used code gets its own');
   select throws_ok($$ select public.save_list_value('lead_source', null, 'travel fair 2027!', 1, true) $$, '23505', null, 'two active values cannot share a name');
   select throws_ok($$ select public.save_list_value('lead_source', null, '   ', 1, true) $$, '23514', null, 'a value needs a name');
   select throws_ok(format($$ select public.save_list_value('lead_source', null, %L, 1, true) $$, repeat('x', 81)), '23514', null, 'a name has at most 80 characters');
   select throws_ok($$ select public.save_list_value('lead_source', null, 'Far', -1, true) $$, '23514', null, 'the order is not negative');
   select throws_ok($$ select public.save_list_value('approval_status_code', null, 'Mine', 1, true) $$, 'P0002', 'the list was not found', 'a list the system depends on is not editable');
   select throws_ok($$ select public.save_list_value('lead_source', 'no_such_code', 'Mine', 1, true) $$, 'P0002', 'the list value was not found', 'an unknown code is refused');

   -- Using, retiring and keeping history.
   select is(public.save_list_value('lead_source', 'travel_fair_2027', 'Fair 2027', 7, false), 'travel_fair_2027', 'a value is renamed, moved and retired in one save');
   select is(pg_temp.val('lead_source', 'travel_fair_2027'), 'Fair 2027:7:f:f:f', 'a retired value stays readable for old records');
   select is(public.save_list_value('lead_source', null, 'Fair 2027', 8, true), 'fair_2027', 'a retired name can be used again');

   -- A built-in value.
   select is(public.save_list_value('payment_method', 'cash', 'Cash desk', 3, true), 'cash', 'a built-in value is renamed under its own code');
   select is(pg_temp.val('payment_method', 'cash'), 'Cash desk:3:t:t:t', 'the company sees its own name on it');
   select is(public.save_list_value('payment_method', 'wallet', 'Wallet', 9, false) || ':' || pg_temp.val('payment_method', 'wallet'),
             'wallet:Wallet:9:f:t:t', 'a built-in value can be hidden');

   -- Another company sees none of it.
   select pg_temp.as_user('c2250000-0000-0000-0000-0000000000b1');
   select ok(pg_temp.val('payment_method', 'cash') like '%:t:t:f' and pg_temp.val('payment_method', 'cash') not like 'Cash desk%'
             and pg_temp.val('payment_method', 'wallet') like '%:t:t:f' and pg_temp.val('lead_source', 'fair_2027') is null,
             'the other company keeps the built-in values and sees no foreign one');
   select throws_ok($$ select public.save_list_value('lead_source', 'fair_2027', 'Taken', 1, true) $$, 'P0002', 'the list value was not found',
                    'and cannot edit a foreign value');

   -- What was recorded.
   reset role;
   select is((select count(*) from public.catalog_values c where c.tenant_id is null and c.code in ('cash','wallet') and c.catalog_type_code = 'payment_method'
                and c.is_active and c.label not in ('Cash desk')), 2::bigint, 'the built-in rows are untouched');
   select is((select count(*) from public.events e where e.tenant_id = 'c2250000-0000-0000-0000-000000000001'
                and e.event_type_code = 'list_value_changed' and e.actor_user_id = 'c2250000-0000-0000-0000-000000000011'), 7::bigint,
             'every saved change is recorded with its actor');
   select is((select e.previous_state || ' > ' || e.new_state from public.events e where e.event_type_code = 'list_value_changed'
                and e.payload ->> 'code' = 'travel_fair_2027' and e.previous_state is not null), 'Travel Fair 2027! > Fair 2027 (retired)',
             'the record shows the name before and after');

   -- Edges.
   select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.save_list_value('lead_source', null, null, 1, true) $$, '23514', null, 'a value needs a name');
   select throws_ok($$ select public.save_list_value('lead_source', null, 'Too far', 10001, true) $$, '23514', null, 'the order ends at 10000');
   select throws_ok($$ select public.save_list_value('approval_status_code', 'pending', 'Waiting', 1, true) $$, 'P0002', 'the list was not found', 'a list the system runs on cannot be edited');
   select is((select array_agg(v.list_code || '/' || v.code order by v.n)
              from public.list_values() with ordinality v(list_code, list_name, code, label, sort_order, is_active, is_built_in, is_changed, n)),
             (select array_agg(v.list_code || '/' || v.code order by v.list_name, v.sort_order, v.label, v.code) from public.list_values() v),
             'the values are listed by list, order and name');
   select is(public.save_list_value('lead_source', 'fair_2027', 'Fair 2027', 9, true), 'fair_2027', 'a value keeps its own name when only its order changes');
   select is(public.save_list_value('lead_source', 'travel_fair_2027', 'Fair 2027', 7, false), 'travel_fair_2027', 'a retired value may share a name in use');
   select lives_ok($$ select public.save_list_value('lead_source', 'travel_fair_2027', 'Old fair', 7, true) $$, 'a retired value comes back under a new name');
   select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a2');
   select throws_ok($$ select public.save_list_value('no_such_list', null, 'Mine', 1, true) $$, '42501', 'permission denied: MANAGE_TENANT_SETTINGS', 'an employee is refused before anything else is looked at');
   reset role;
   select set_config('request.jwt.claims', '', true);
   select ok(exists (select 1 from public.events e where e.tenant_id = 'c2250000-0000-0000-0000-000000000001' and e.event_type_code = 'list_value_changed'
                       and e.previous_state = 'Fair 2027 (retired)' and e.new_state = 'Old fair'), 'the record shows that it was retired');
   update public.catalog_values set is_active = false where tenant_id is null and catalog_type_code = 'lead_source' and code = 'direct_call';
   update public.catalog_types set is_active = false where code = 'visa_type';
   select pg_temp.as_user('c2250000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select ok(not exists (select 1 from public.list_values() v where v.code = 'direct_call' or v.list_code = 'visa_type')
             and exists (select 1 from public.list_values() v where v.list_code = 'lead_source'), 'a value or a list the platform retired is not offered');
   select throws_ok($$ select public.save_list_value('visa_type', null, 'New visa', 1, true) $$, 'P0002', 'the list was not found', 'and a retired list takes no values');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 571947c279c74f80202d04824ee5cd3d0590ea88.

7. Check whether `supabase/tests/226_activity_log_test.sql` contains `-- F4 item 3 (SPEC-369): the activity log reads one company's events, filtered and one page at a time.`; if so record Already Applied when its Git blob is 2c7a994c24053092bfff834d1031d5787675659f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 226: the activity log, its filters and its refusals), and change nothing else:

   ```text
   -- F4 item 3 (SPEC-369): the activity log reads one company's events, filtered and one page at a time.
   -- FOUND (at 50d35c9): no permission for the log and no filtered read of public.events.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(21);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- The rows of one read as entity types, newest first.
   create function pg_temp.kinds(p_user uuid, p_type text, p_entity text, p_id uuid, p_from date, p_to date, p_before bigint, p_limit integer)
   returns text language sql as $$
     select coalesce(string_agg(l.reason, ' ' order by l.seq desc), 'none')
     from public.activity_log(p_user, p_type, p_entity, p_id, p_from, p_to, p_before, p_limit) l where l.reason like 't%';
   $$;
   grant execute on all functions in schema pg_temp to authenticated;

   insert into auth.users (id, email) values
     ('c2260000-0000-0000-0000-0000000000a1','owner226@example.com'),
     ('c2260000-0000-0000-0000-0000000000a2','emp226@example.com'),
     ('c2260000-0000-0000-0000-0000000000b1','rival226@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2260000-0000-0000-0000-000000000001','Log Travel','log-travel-226','active','EGP'),
     ('c2260000-0000-0000-0000-000000000002','Rival Travel','rival-travel-226','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in ('c2260000-0000-0000-0000-000000000001','c2260000-0000-0000-0000-000000000002');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2260000-0000-0000-0000-000000000011','c2260000-0000-0000-0000-000000000001','Owner','owner226@example.com',true,'c2260000-0000-0000-0000-0000000000a1'),
     ('c2260000-0000-0000-0000-000000000012','c2260000-0000-0000-0000-000000000001','Emp','emp226@example.com',true,'c2260000-0000-0000-0000-0000000000a2'),
     ('c2260000-0000-0000-0000-000000000021','c2260000-0000-0000-0000-000000000002','Rival','rival226@example.com',true,'c2260000-0000-0000-0000-0000000000b1');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2260000-0000-0000-0000-000000000001'::uuid,'c2260000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2260000-0000-0000-0000-000000000001','c2260000-0000-0000-0000-000000000012','employee'),
                ('c2260000-0000-0000-0000-000000000002','c2260000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   -- Five known events of the company and one of the other, oldest first. t4 is 23:30 UTC on 1 March: 2 March in Cairo.
   insert into public.events (tenant_id, event_type_code, severity_code, actor_user_id, entity_type, entity_id, reason, payload, created_at) values
     ('c2260000-0000-0000-0000-000000000001','user_deactivated','info','c2260000-0000-0000-0000-000000000011','user','c2260000-0000-0000-0000-0000000000e1','t1',null,'2026-02-10 10:00+00'),
     ('c2260000-0000-0000-0000-000000000001','role_assigned','info','c2260000-0000-0000-0000-000000000012','user','c2260000-0000-0000-0000-0000000000e2','t2',null,'2026-02-20 10:00+00'),
     ('c2260000-0000-0000-0000-000000000001','role_assigned','info','c2260000-0000-0000-0000-000000000011','user','c2260000-0000-0000-0000-0000000000e1','t3','{"amount": 5}','2026-03-01 10:00+00'),
     ('c2260000-0000-0000-0000-000000000001','user_reactivated','info',null,'user','c2260000-0000-0000-0000-0000000000e1','t4',null,'2026-03-01 23:30+00'),
     ('c2260000-0000-0000-0000-000000000001','role_removed','info','c2260000-0000-0000-0000-000000000012','role','c2260000-0000-0000-0000-0000000000e3','t5',null,'2026-03-05 10:00+00'),
     ('c2260000-0000-0000-0000-000000000002','role_removed','info','c2260000-0000-0000-0000-000000000021','role','c2260000-0000-0000-0000-0000000000e4','t6',null,'2026-03-05 10:00+00');

   -- The surface.
   select ok((select not p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')
              from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'activity_log'),
             'the public function is SECURITY INVOKER, open to authenticated and closed to anon');
   select is((select string_agg(r.code, ' ' order by r.code) from public.role_permissions rp join public.roles r on r.id = rp.role_id
                join public.permissions p on p.id = rp.permission_id where p.key = 'VIEW_AUDIT_LOG'), 'ceo owner', 'the owner and the ceo hold the key');

   -- No session, then an employee.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select * from public.activity_log() $$, 'P0001', 'no active tenant for caller', 'without a session there is no log');
   select pg_temp.as_user('c2260000-0000-0000-0000-0000000000a2');
   select throws_like($$ select * from public.activity_log() $$, '%permission denied%', 'an employee cannot read the log');
   select throws_like($$ select * from public.activity_log(p_user_id => 'c2260000-0000-0000-0000-000000000012') $$, '%permission denied%', 'not even its own part of it');

   -- The owner.
   select pg_temp.as_user('c2260000-0000-0000-0000-0000000000a1');
   select is(pg_temp.kinds(null,null,null,null,null,null,null,1000), 't5 t4 t3 t2 t1', 'the owner reads the company''s events, newest first, and no foreign one');
   select is(pg_temp.kinds('c2260000-0000-0000-0000-000000000012',null,null,null,null,null,null,1000), 't5 t2', 'by person');
   select is(pg_temp.kinds(null,'role_assigned',null,null,'2026-01-01','2026-03-31',null,1000), 't3 t2', 'by action');
   select is(pg_temp.kinds(null,null,'role',null,'2026-01-01','2026-03-31',null,1000), 't5', 'by kind of record');
   select is(pg_temp.kinds(null,null,'user','c2260000-0000-0000-0000-0000000000e1',null,null,null,1000), 't4 t3 t1', 'by one record');
   select is(pg_temp.kinds(null,null,null,null,'2026-03-02','2026-03-05',null,1000), 't5 t4', 'the dates are Cairo days, both ends included');
   select is(pg_temp.kinds(null,null,null,null,'2026-02-01','2026-03-01',null,1000), 't3 t2 t1', 'an event after Cairo midnight belongs to the next day');
   select is(pg_temp.kinds('c2260000-0000-0000-0000-000000000021',null,null,null,null,null,null,1000), 'none', 'a foreign person finds nothing');
   select is((select l.actor_name from public.activity_log(p_event_type_code => 'role_assigned', p_to => '2026-02-28') l where l.reason = 't2'), 'Emp', 'a row names the person');
   select ok((select l.actor_name is null and l.actor_user_id is null from public.activity_log(p_event_type_code => 'user_reactivated') l where l.reason = 't4'),
             'an event of the system itself has no person');

   -- Paging.
   select is((select string_agg(l.reason, ' ' order by l.seq desc) from public.activity_log(p_from => '2026-01-01', p_to => '2026-03-31', p_limit => 2) l), 't5 t4', 'the first page');
   select is((select string_agg(n.reason, ' ' order by n.seq desc)
              from (select min(l.seq) as last from public.activity_log(p_from => '2026-01-01', p_to => '2026-03-31', p_limit => 2) l) f,
                   public.activity_log(p_from => '2026-01-01', p_to => '2026-03-31', p_before => f.last, p_limit => 2) n), 't3 t2', 'the next page starts after the last event of the first');
   select throws_ok($$ select * from public.activity_log(p_limit => 0) $$, '22023', null, 'a page has at least one row');
   select throws_ok($$ select * from public.activity_log(p_limit => 1001) $$, '22023', null, 'and at most a thousand');

   -- The other company.
   select pg_temp.as_user('c2260000-0000-0000-0000-0000000000b1');
   select is(pg_temp.kinds(null,null,null,null,null,null,null,1000), 't6', 'the other company reads only its own');

   -- The size of a page nobody asked a size for.
   reset role;
   select set_config('request.jwt.claims', '', true);
   select app.record_event('c2260000-0000-0000-0000-000000000001', 'list_value_changed', 'tenant', 'c2260000-0000-0000-0000-000000000001',
                           null, null, 'x', 'bulk', '{}'::jsonb) from generate_series(1, 60);
   select pg_temp.as_user('c2260000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select is((select count(*) from public.activity_log()), 50::bigint, 'a page has fifty rows unless asked otherwise');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 2c7a994c24053092bfff834d1031d5787675659f.

8. Check whether `supabase/tests/227_low_price_needs_approval_test.sql` contains `-- F4 feature 27 (SPEC-369): a service sold under the company's smallest profit waits for finance approval.`; if so record Already Applied when its Git blob is 486f011e648dce4bd60b1f6e99fc26c2d7814bd7, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 227: the minimum markup and the approval it asks for), and change nothing else:

   ```text
   -- F4 feature 27 (SPEC-369): a service sold under the company's smallest profit waits for finance approval.
   -- FOUND (at 50d35c9): only a person could raise finance_approval_required; no company rule on price existed.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(43);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- An item's requirement and approval, for example 'true/approved'.
   create function pg_temp.gate(p_key text) returns text language sql as $$
     select finance_approval_required || '/' || coalesce(finance_approval_status_code, 'none')
     from public.booking_items where id = current_setting(p_key)::uuid;
   $$;
   -- A new item on the test booking, its id kept under a key.
   create function pg_temp.item(p_key text, p_cost numeric, p_sell numeric) returns void language sql as $$
     select set_config(p_key, app.create_booking_item(current_setting('l.b')::uuid, 'umrah', 'EGP', p_cost, p_sell)::text, true);
   $$;
   grant execute on all functions in schema pg_temp to authenticated;

   insert into auth.users (id, email) values
     ('c2270000-0000-0000-0000-0000000000a1','owner227@example.com'),
     ('c2270000-0000-0000-0000-0000000000a2','emp227@example.com'),
     ('c2270000-0000-0000-0000-0000000000b1','rival227@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2270000-0000-0000-0000-000000000001','Price Travel','price-travel-227','active','EGP'),
     ('c2270000-0000-0000-0000-000000000002','Rival Travel','rival-travel-227','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in ('c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-000000000002');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2270000-0000-0000-0000-000000000011','c2270000-0000-0000-0000-000000000001','Owner','owner227@example.com',true,'c2270000-0000-0000-0000-0000000000a1'),
     ('c2270000-0000-0000-0000-000000000012','c2270000-0000-0000-0000-000000000001','Emp','emp227@example.com',true,'c2270000-0000-0000-0000-0000000000a2'),
     ('c2270000-0000-0000-0000-000000000021','c2270000-0000-0000-0000-000000000002','Rival','rival227@example.com',true,'c2270000-0000-0000-0000-0000000000b1');
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2270000-0000-0000-0000-000000000001'::uuid,'c2270000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-000000000012','employee'),
                ('c2270000-0000-0000-0000-000000000002','c2270000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2270000-0000-0000-0000-0000000000e1','c2270000-0000-0000-0000-000000000001','HQ','spec227-hq');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2270000-0000-0000-0000-0000000000f1','c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-0000000000e1','sales','Sales');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2270000-0000-0000-0000-000000000001','c2270000-0000-0000-0000-000000000011','c2270000-0000-0000-0000-0000000000e1','c2270000-0000-0000-0000-0000000000f1',true);

   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select set_config('l.c', app.create_customer('person','Price Customer', p_primary_phone=>'+20100000227')::text, true);
   select set_config('l.b', app.create_booking(p_customer_id=>current_setting('l.c')::uuid, p_title=>'Price trip',
     p_branch_id=>'c2270000-0000-0000-0000-0000000000e1', p_department_id=>'c2270000-0000-0000-0000-0000000000f1')::text, true);

   -- 1-3. No rule, no change: a sale below cost needs nothing.
   select pg_temp.item('l.old', 100, 90);
   select is(pg_temp.gate('l.old'), 'false/none', 'without a rule a sale below cost raises no requirement');
   select is((select minimum_markup_percent from public.tenant_settings where tenant_id = 'c2270000-0000-0000-0000-000000000001'), null::numeric, 'no rule by default');
   select ok(not has_function_privilege('public', 'app.enforce_minimum_markup()', 'execute'), 'the trigger function is not executable by public');

   -- 4-9. Who may set the rule, and what it accepts.
   select throws_ok($$select public.set_minimum_markup(-1)$$, '23514', null, 'a negative percent is refused');
   select throws_ok($$select public.set_minimum_markup(100.01)$$, '23514', null, 'more than 100 percent is refused');
   select throws_ok($$select public.set_minimum_markup('NaN'::numeric)$$, '23514', null, 'a percent that is not a number is refused');
   select lives_ok($$select public.set_minimum_markup(10)$$, 'the owner sets ten percent');
   select is((select minimum_markup_percent from public.tenant_settings where tenant_id = 'c2270000-0000-0000-0000-000000000001'), 10.00, 'ten percent is stored');
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a2');
   select throws_ok($$select public.set_minimum_markup(0)$$, '42501', null, 'an employee cannot set the rule');
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000b1');
   select is((select count(*)::int from public.tenant_settings), 0, 'another company neither sees nor receives the rule');
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');

   -- 10-14. The rule on a new price: exactly the smallest profit is enough, a cent less is not, 0 is not priced yet.
   select pg_temp.item('l.ok', 100, 110);
   select is(pg_temp.gate('l.ok'), 'false/none', 'exactly ten percent over cost needs no approval');
   select pg_temp.item('l.low', 100, 109.99);
   select is(pg_temp.gate('l.low'), 'true/none', 'a cent less needs approval');
   select pg_temp.item('l.zero', 100, 0);
   select is(pg_temp.gate('l.zero'), 'false/none', 'a service that is not priced yet is not flagged');
   update public.booking_items set selling_amount = 105 where id = current_setting('l.ok')::uuid;
   select is(pg_temp.gate('l.ok'), 'true/none', 'lowering the price under the rule needs approval');
   update public.booking_items set selling_amount = 120 where id = current_setting('l.ok')::uuid;
   select is(pg_temp.gate('l.ok'), 'true/none', 'raising it again does not lift the requirement: finance does');

   -- 15-17. Execution is refused under the rule, also for a service priced before it and for one never priced.
   select app.advance_booking_item(current_setting(s)::uuid, v.st)
   from (values ('pending', 1), ('confirmed', 2)) as v(st, o), unnest(array['l.old', 'l.low', 'l.zero']) as s order by v.o;
   select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.low')::uuid$$, 'P0001', 'execution blocked: finance approval is required and not approved for this booking item', 'a flagged service cannot start');
   select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.old')::uuid$$, '23514', 'execution blocked: the price is under the company minimum and is not approved', 'a service priced before the rule cannot start');
   select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.zero')::uuid$$, '23514', 'execution blocked: the price is under the company minimum and is not approved', 'a service with a cost and no price cannot start');

   -- 18-21. An approval covers the price it was given for, and no lower one.
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.low')::uuid;
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select is(pg_temp.gate('l.low'), 'true/approved', 'the approval is in place');
   update public.booking_items set updated_at = now() where id = current_setting('l.low')::uuid;
   select is(pg_temp.gate('l.low'), 'true/approved', 'a change that is not a price keeps the approval');
   update public.booking_items set selling_amount = 101 where id = current_setting('l.low')::uuid;
   select is(pg_temp.gate('l.low'), 'true/none', 'a lower price clears the approval');
   select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.low')::uuid$$, 'P0001', null, 'and the service cannot start on the old approval');

   -- 22-23. A requirement finance withdrew stays withdrawn for that price only.
   select app.withdraw_finance_approval(current_setting('l.low')::uuid, 'agreed with the owner');
   select is(pg_temp.gate('l.low'), 'false/none', 'finance withdraws the requirement');
   update public.booking_items set selling_amount = 99 where id = current_setting('l.low')::uuid;
   select is(pg_temp.gate('l.low'), 'true/none', 'the next low price raises it again');

   -- 24-26. A price of 0 keeps neither an approval nor a withdrawal.
   select app.withdraw_finance_approval(current_setting('l.low')::uuid, 'agreed again');
   update public.booking_items set selling_amount = 0 where id = current_setting('l.low')::uuid;
   select is(pg_temp.gate('l.low'), 'true/none', 'a price of 0 raises a withdrawn requirement again');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.booking_items set selling_amount = 50, finance_approval_status_code = 'approved' where id = current_setting('l.low')::uuid;
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   update public.booking_items set selling_amount = 0 where id = current_setting('l.low')::uuid;
   select is(pg_temp.gate('l.low'), 'true/none', 'a price of 0 clears an approval');
   select throws_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.low')::uuid$$, 'P0001', null, 'and the service cannot start for nothing');

   -- 27-28. Clearing the rule.
   select lives_ok($$select public.set_minimum_markup()$$, 'the owner clears the rule');
   select pg_temp.item('l.free', 100, 1);
   select is(pg_temp.gate('l.free'), 'false/none', 'without the rule nothing is flagged');

   -- Edges. The other company's rule is written first, so a rule read without its company would be found first.
   select app.advance_booking_item(current_setting('l.free')::uuid, v.st) from (values ('pending', 1), ('confirmed', 2), ('in_progress', 3)) as v(st, o) order by v.o;
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000b1');
   select lives_ok($$select public.set_minimum_markup(100)$$, 'the other company asks for a hundred percent');
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   select lives_ok($$select public.set_minimum_markup(10)$$, 'this company asks for ten again');
   select pg_temp.item('l.own', 100, 110);
   select is(pg_temp.gate('l.own'), 'false/none', 'only the company''s own rule counts');
   update public.booking_items set cost_amount = 105 where id = current_setting('l.own')::uuid;
   select is(pg_temp.gate('l.own'), 'true/none', 'a higher cost under the same price needs approval');
   update public.booking_items set currency_code = 'USD' where id = current_setting('l.old')::uuid;
   select is(pg_temp.gate('l.old'), 'true/none', 'a price in another currency is a new price');
   update public.booking_items set selling_amount = 0 where id = current_setting('l.ok')::uuid;
   select is(pg_temp.gate('l.ok'), 'true/none', 'taking the price away does not lift the requirement');

   -- A decision other than an approval stays as it is; a system change without a user is not judged.
   select pg_temp.item('l.sys', 100, 110);
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.booking_items set selling_amount = 50 where id = current_setting('l.sys')::uuid;
   select is(pg_temp.gate('l.sys'), 'false/none', 'a change without a user is not judged');
   update public.booking_items set finance_approval_status_code = 'rejected' where id = current_setting('l.own')::uuid;
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   update public.booking_items set selling_amount = 60 where id = current_setting('l.own')::uuid;
   select is(pg_temp.gate('l.own'), 'true/rejected', 'a refusal stays on a still lower price');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.own')::uuid;
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   update public.booking_items set selling_amount = 0 where id = current_setting('l.own')::uuid;
   select is(pg_temp.gate('l.own'), 'true/none', 'an approval does not outlive its price, even when the price is taken away');

   -- Starting and finishing.
   select throws_ok($$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.zero')::uuid$$, '23514',
                    'execution blocked: the price is under the company minimum and is not approved', 'a service cannot be completed under the rule either');
   select lives_ok($$update public.booking_items set base_status_code = base_status_code where id = current_setting('l.free')::uuid$$, 'a service that started before the rule can still be edited');
   select throws_ok($$update public.booking_items set base_status_code = 'completed' where id = current_setting('l.free')::uuid$$, '23514',
                    'execution blocked: the price is under the company minimum and is not approved', 'but not completed before its price is settled');
   reset role;
   select set_config('request.jwt.claims', '', true);
   update public.booking_items set finance_approval_status_code = 'approved' where id = current_setting('l.old')::uuid;
   select pg_temp.as_user('c2270000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select lives_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.old')::uuid$$, 'an approved low price can start');
   update public.booking_items set selling_amount = 70 where id = current_setting('l.zero')::uuid;
   select app.withdraw_finance_approval(current_setting('l.zero')::uuid, 'agreed for this price');
   select lives_ok($$update public.booking_items set base_status_code = 'in_progress' where id = current_setting('l.zero')::uuid$$, 'and so can one whose requirement finance withdrew');

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 486f011e648dce4bd60b1f6e99fc26c2d7814bd7.

9. Check whether `_ORVION_CANONICAL/25_catalog_registry.md` contains `the five system tags are the vocabulary`; if so record Already Applied when its Git blob is 8d7eedb3872db1bc12ef6eaa92619c6338564ed7, and otherwise stop and report. Otherwise make exactly these 4 edits (canon 25: the company edits its lists through one door), each matched once, and change nothing else:

   a) replace the line
   ```text
   Allowed through the catalog screen once tenants can edit catalogs. Until then the five system tags are the vocabulary.
   ```
   with
   ```text
   Allowed through `public.save_list_value` (`MANAGE_TENANT_SETTINGS`, SPEC-369): a company adds its own values and may rename, reorder or retire any value for itself. Without a change of its own, the five system tags are the vocabulary.
   ```

   b) replace the lines
   ```text
   - Kind of visa applied for (`booking_item_visa_applications.visa_type_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through the catalog screen once tenants can edit catalogs. Until then the system values are the vocabulary.
   ```
   with
   ```text
   - Kind of visa applied for (`booking_item_visa_applications.visa_type_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through `public.save_list_value` (`MANAGE_TENANT_SETTINGS`, SPEC-369): a company adds its own values and may rename, reorder or retire any value for itself. Without a change of its own, the system values are the vocabulary.
   ```

   c) replace the lines
   ```text
   - Vehicle of a transfer leg (`booking_item_transfer_legs.vehicle_type_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through the catalog screen once tenants can edit catalogs. Until then the system values are the vocabulary.
   ```
   with
   ```text
   - Vehicle of a transfer leg (`booking_item_transfer_legs.vehicle_type_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through `public.save_list_value` (`MANAGE_TENANT_SETTINGS`, SPEC-369): a company adds its own values and may rename, reorder or retire any value for itself. Without a change of its own, the system values are the vocabulary.
   ```

   d) replace the line
   ```text
   Allowed through the catalog screen once tenants can edit catalogs. Until then the system values are the vocabulary.
   ```
   with
   ```text
   Allowed through `public.save_list_value` (`MANAGE_TENANT_SETTINGS`, SPEC-369): a company adds its own values and may rename, reorder or retire any value for itself. Without a change of its own, the system values are the vocabulary.
   ```

   The resulting file's Git blob is 8d7eedb3872db1bc12ef6eaa92619c6338564ed7.

10. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `## feature_switched`; if so record Already Applied when its Git blob is cb2e3cee092e5ea500cc92069b3ea49673c5ac71, and otherwise stop and report. Otherwise make exactly this one edit (canon 27: the three new events), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   `permission_granted` and `permission_revoked` are created when a user permission grant takes or leaves effect. When a live grant moves to another user, permission, effect or tenant, the old row is recorded leaving effect and the new row taking effect (RBAC-7, SPEC-307); an edit that changes no effect, such as a reason, records nothing.

   ```
   insert
   ```text
   ## feature_switched

   Severity: security

   A company switched one feature (permission key) on or off for all its users, through `public.switch_features` (SPEC-369). Only a real change records it.

   ## feature_group_changed

   Severity: info

   A company added, renamed, reordered or removed a feature group, or moved a feature to another group (SPEC-369). A group never decides access.

   ## list_value_changed

   Severity: info

   A company added, renamed, reordered or retired a value of one of its own lists, through `public.save_list_value` (SPEC-369).

   ```

   The resulting file's Git blob is cb2e3cee092e5ea500cc92069b3ea49673c5ac71.

11. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `| VIEW_AUDIT_LOG | Yes | Yes | No | No | No | No | tenant |`; if so record Already Applied when its Git blob is d6b0b3333d38df1f1383733b66bc03641dce5552, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 28: VIEW_AUDIT_LOG and the company switch), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | MANAGE_PERMISSIONS | Yes | Yes | No | No | No | Optional | tenant |
   ```
   insert
   ```text
   | VIEW_AUDIT_LOG | Yes | Yes | No | No | No | No | tenant |
   ```

   b) immediately after the line
   ```text
   - CEO sees all branches.
   ```
   insert
   ```text
   - `VIEW_AUDIT_LOG` reads who did what and when across the company through `public.activity_log`; the event payload is not returned (SPEC-369).
   - A `MANAGE_PERMISSIONS` holder can switch a feature off for the whole company (`public.switch_features`, SPEC-369). A feature that is off is refused to every user of that company, whatever their role or personal grant. `MANAGE_PERMISSIONS`, `MANAGE_USERS` and `MANAGE_TENANT_SETTINGS` cannot be switched off.
   ```

   The resulting file's Git blob is d6b0b3333d38df1f1383733b66bc03641dce5552.

12. Check whether `apps/web/src/lib/database.types.ts` contains `foreignKeyName: "tenant_features_permission_id_fkey"`; if so record Already Applied when its Git blob is eae38632eb0a06a30614606a700c37cbe02334ab, and otherwise stop and report. Otherwise make exactly these 13 edits (the generated database types), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         foreignKeyName: "feature_entitlements_subscription_plan_id_fkey"
         columns: ["subscription_plan_id"]
   isOneToOne: false
         referencedRelation: "subscription_plans"
         referencedColumns: ["id"]
   ```
   insert
   ```text
       }
                     ]
                   },"feature_groups": {
                     Row: {
                       "code": string,"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"name": string | null,"sort_order": number,"tenant_id": string,"updated_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "code": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string | null,"sort_order"?: number,"tenant_id": string,"updated_at"?: string | null
                     }
                     Update: {
                       "code"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string | null,"sort_order"?: number,"tenant_id"?: string,"updated_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "feature_groups_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "feature_groups_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```

   b) immediately after the lines
   ```text
         foreignKeyName: "tasks_tenant_id_fkey"
         columns: ["tenant_id"]
   ```
   insert
   ```text
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"tenant_features": {
                     Row: {
                       "created_at": string,"created_by": string | null,"group_code": string | null,"id": string,"is_enabled": boolean,"permission_id": string,"tenant_id": string,"updated_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"group_code"?: string | null,"id"?: string,"is_enabled"?: boolean,"permission_id": string,"tenant_id": string,"updated_at"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"group_code"?: string | null,"id"?: string,"is_enabled"?: boolean,"permission_id"?: string,"tenant_id"?: string,"updated_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "tenant_features_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tenant_features_permission_id_fkey"
         columns: ["permission_id"]
   isOneToOne: false
         referencedRelation: "permissions"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "tenant_features_tenant_id_fkey"
         columns: ["tenant_id"]
   ```

   c) replace the line
   ```text
                       "created_at": string,"created_by": string | null,"expiry_lead_days": (number)[],"id": string,"licence_number": string | null,"logo_path": string | null,"payment_lead_days": number,"quotation_lead_days": number,"tenant_id": string,"updated_at": string | null
   ```
   with
   ```text
                       "created_at": string,"created_by": string | null,"expiry_lead_days": (number)[],"id": string,"licence_number": string | null,"logo_path": string | null,"minimum_markup_percent": number | null,"payment_lead_days": number,"quotation_lead_days": number,"tenant_id": string,"updated_at": string | null
   ```

   d) replace the line
   ```text
                       "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id": string,"updated_at"?: string | null
   ```
   with
   ```text
                       "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"minimum_markup_percent"?: number | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id": string,"updated_at"?: string | null
   ```

   e) replace the line
   ```text
                       "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id"?: string,"updated_at"?: string | null
   ```
   with
   ```text
                       "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"minimum_markup_percent"?: number | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id"?: string,"updated_at"?: string | null
   ```

   f) immediately after the lines
   ```text
   "activate_membership":
   { Args: Record<PropertyKey, never>; Returns: {
                 "is_active": boolean,"membership_id": string,"tenant_id": string,"tenant_name": string
               }[]
                              },
   ```
   insert
   ```text
   "activity_log":
   { Args: { "p_before"?: number,"p_entity_id"?: string,"p_entity_type"?: string,"p_event_type_code"?: string,"p_from"?: string,"p_limit"?: number,"p_to"?: string,"p_user_id"?: string }; Returns: {
                 "actor_name": string,"actor_user_id": string,"created_at": string,"entity_id": string,"entity_type": string,"event_type_code": string,"new_state": string,"previous_state": string,"reason": string,"seq": number,"severity_code": string
               }[]
                              },
   ```

   g) immediately after the lines
   ```text
                 "days_until_expiry": number,"document_id": string,"document_type_code": string,"expires_at": string,"is_confidential": boolean,"title": string
               }[]
                              },
   ```
   insert
   ```text
   "feature_catalog":
   { Args: Record<PropertyKey, never>; Returns: {
                 "built_in_group": string,"can_switch_off": boolean,"group_code": string,"is_enabled": boolean,"permission_key": string,"plan_allows": boolean
               }[]
                              },
   "feature_group_list":
   { Args: Record<PropertyKey, never>; Returns: {
                 "code": string,"is_active": boolean,"is_built_in": boolean,"name": string,"sort_order": number
               }[]
                              },
   ```

   h) immediately after the lines
   ```text
   { Args: { "p_booking_item_id": string,"p_cost_amount_override"?: number,"p_passenger_id": string,"p_selling_amount_override"?: number }; Returns: string
                              },
   ```
   insert
   ```text
   "list_values":
   { Args: Record<PropertyKey, never>; Returns: {
                 "code": string,"is_active": boolean,"is_built_in": boolean,"is_changed": boolean,"label": string,"list_code": string,"list_name": string,"sort_order": number
               }[]
                              },
   ```

   i) immediately after the lines
   ```text
   { Args: { "p_reason"?: string,"p_source_customer_id": string,"p_target_customer_id": string }; Returns: string
                              },
   ```
   insert
   ```text
   "move_features":
   { Args: { "p_group_code": string,"p_permission_keys": (string)[] }; Returns: number
                              },
   ```

   j) immediately after the lines
   ```text
   { Args: { "p_customer_id": string,"p_tag_code": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "remove_feature_group":
   { Args: { "p_code": string }; Returns: undefined
                              },
   ```

   k) immediately after the lines
   ```text
   { Args: { "p_destination_country_code"?: string,"p_last_trip_max_days"?: number,"p_last_trip_min_days"?: number,"p_min_spend"?: number,"p_name": string,"p_season_months"?: (number)[],"p_segment_id": string,"p_spend_currency_code"?: string,"p_tag_codes"?: (string)[] }; Returns: string
                              },
   ```
   insert
   ```text
   "save_feature_group":
   { Args: { "p_code": string,"p_name": string,"p_sort_order": number }; Returns: string
                              },
   "save_list_value":
   { Args: { "p_code": string,"p_is_active": boolean,"p_label": string,"p_list_code": string,"p_sort_order": number }; Returns: string
                              },
   ```

   l) immediately after the lines
   ```text
   { Args: { "p_active": boolean,"p_document_id": string,"p_reason": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "set_member_features":
   { Args: { "p_keys_off": (string)[],"p_keys_on": (string)[],"p_user_id": string }; Returns: number
                              },
   "set_minimum_markup":
   { Args: { "p_percent"?: number }; Returns: undefined
                              },
   ```

   m) immediately after the lines
   ```text
                 "credit_limit_amount": number,"credit_limit_currency_code": string,"exposure_amount": number,"permitted": boolean,"threshold_exceeded": boolean,"unconvertible_currencies": (string)[]
               }[]
                              },
   ```
   insert
   ```text
   "switch_features":
   { Args: { "p_is_enabled": boolean,"p_permission_keys": (string)[] }; Returns: number
                              },
   ```

   The resulting file's Git blob is eae38632eb0a06a30614606a700c37cbe02334ab.

13. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_user_id uuid, p_event_type_code text, p_entity_type text, p_entity_id uuid`; if so record Already Applied when its Git blob is 9e2943f62d9c75ed4df7455e6ade7b34c75bf255, and otherwise stop and report. Otherwise make exactly these 11 edits (the generated API contract), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `activate_membership` |  | `TABLE(membership_id uuid, tenant_id uuid, tenant_name text, is_active boolean)` | invoker | - | - | users | 4 | yes |
   ```
   insert
   ```text
   | `activity_log` | p_user_id uuid, p_event_type_code text, p_entity_type text, p_entity_id uuid, p_from da... | `TABLE(seq bigint, created_at timestamp with time zone, event_type_code text, severity_code text, actor_user_id uuid, actor_name text, entity_type text, entity_id uuid, previous_state text, new_state text, reason text)` | invoker | VIEW_AUDIT_LOG | - | - | 2 | -- |
   ```

   b) immediately after the line
   ```text
   | `expiring_documents` | p_within_days integer | `TABLE(document_id uuid, document_type_code text, title text, expires_at timestamp with time zone, days_until_expiry integer, is_confidential boolean)` | invoker | - | - | - | 2 | yes |
   ```
   insert
   ```text
   | `feature_catalog` |  | `TABLE(permission_key text, built_in_group text, group_code text, is_enabled boolean, can_switch_off boolean, plan_allows boolean)` | invoker | MANAGE_PERMISSIONS | - | - | 1 | -- |
   | `feature_group_list` |  | `TABLE(code text, name text, sort_order integer, is_built_in boolean, is_active boolean)` | invoker | MANAGE_PERMISSIONS | - | - | 1 | -- |
   ```

   c) immediately after the line
   ```text
   | `link_passenger_to_booking_item` | p_booking_item_id uuid, p_passenger_id uuid, p_selling_amount_override numeric, p_cost_... | `uuid` | invoker | CREATE_BOOKING_ITEM | booking_item_passengers | - | 7 | yes |
   ```
   insert
   ```text
   | `list_values` |  | `TABLE(list_code text, list_name text, code text, label text, sort_order integer, is_active boolean, is_built_in boolean, is_changed boolean)` | invoker | - | - | - | 0 | -- |
   ```

   d) immediately after the line
   ```text
   | `merge_customer_identity` | p_source_customer_id uuid, p_target_customer_id uuid, p_reason text | `uuid` | invoker | MERGE_CUSTOMER_IDENTITY | customer_identity_merges | customer_contact_methods, customers | 10 | yes |
   ```
   insert
   ```text
   | `move_features` | p_permission_keys text[], p_group_code text | `integer` | invoker | MANAGE_PERMISSIONS | tenant_features | - | 2 | -- |
   ```

   e) immediately after the line
   ```text
   | `remove_customer_tag` | p_customer_id uuid, p_tag_code text | `void` | invoker | CREATE_CUSTOMER | - | customer_tags | 2 | yes |
   ```
   insert
   ```text
   | `remove_feature_group` | p_code text | `void` | invoker | MANAGE_PERMISSIONS | feature_groups | feature_groups | 2 | -- |
   ```

   f) immediately after the line
   ```text
   | `save_customer_segment` | p_segment_id uuid, p_name text, p_tag_codes text[], p_last_trip_min_days integer, p_las... | `uuid` | invoker | MANAGE_MARKETING_CAMPAIGN | customer_segments | customer_segments | 4 | -- |
   ```
   insert
   ```text
   | `save_feature_group` | p_code text, p_name text, p_sort_order integer | `text` | invoker | MANAGE_PERMISSIONS | feature_groups | - | 2 | -- |
   | `save_list_value` | p_list_code text, p_code text, p_label text, p_sort_order integer, p_is_active boolean | `text` | invoker | MANAGE_TENANT_SETTINGS | catalog_values | - | 6 | -- |
   ```

   g) immediately after the line
   ```text
   | `set_document_legal_hold` | p_document_id uuid, p_active boolean, p_reason text | `void` | invoker | - | - | documents | 5 | yes |
   ```
   insert
   ```text
   | `set_member_features` | p_user_id uuid, p_keys_on text[], p_keys_off text[] | `integer` | invoker | MANAGE_PERMISSIONS | - | - | 4 | -- |
   | `set_minimum_markup` | p_percent numeric | `void` | invoker | MANAGE_TENANT_SETTINGS | tenant_settings | - | 1 | -- |
   ```

   h) immediately after the line
   ```text
   | `supplier_credit` | p_supplier_id uuid | `TABLE(credit_limit_amount numeric, credit_limit_currency_code text, permitted boolean, exposure_amount numeric, threshold_exceeded boolean, unconvertible_currencies text[])` | invoker | inline has_permission check | - | - | 2 | yes |
   ```
   insert
   ```text
   | `switch_features` | p_permission_keys text[], p_is_enabled boolean | `integer` | invoker | MANAGE_PERMISSIONS | tenant_features | - | 2 | -- |
   ```

   i) replace the line
   ```text
   **116 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **127 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```

   j) immediately after the line
   ```text
   | `feature_entitlements` | `S---` | no | no | read_all_authenticated |
   ```
   insert
   ```text
   | `feature_groups` | `S---` | no | no | tenant_read |
   ```

   k) immediately after the line
   ```text
   | `tasks` | `SIU-` | yes | conditional | scope_isolation |
   ```
   insert
   ```text
   | `tenant_features` | `S---` | no | no | tenant_read |
   ```

   The resulting file's Git blob is 9e2943f62d9c75ed4df7455e6ade7b34c75bf255.

14. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-22 (CRM SPEC-369`; if so record Already Applied when its Git blob is d4337e2722171f136781e09514b43e90e3a34676, and otherwise stop and report. Otherwise make exactly this one edit (the plan records SPEC-369), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-21 (CRM SPEC-366, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F2 group (tenant settings, reminder choices, the reminder engine, quotation renewal, ticketing deadlines, staff agenda, departure checklist, visa board, lead conversion report and customer segments). Migrations `20261221090000` to `20261221110000`, guard tests 221 to 223.)
   ```
   with
   ```text
   Last updated: 2026-12-22 (CRM SPEC-369, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F4 database (feature groups and company switches, company lists, the activity log and approval of a low price). Migrations `20261222090000` to `20261222120000`, guard tests 224 to 227.)

   Previously: 2026-12-21 (CRM SPEC-366, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F2 group (tenant settings, reminder choices, the reminder engine, quotation renewal, ticketing deadlines, staff agenda, departure checklist, visa board, lead conversion report and customer segments). Migrations `20261221090000` to `20261221110000`, guard tests 221 to 223.)
   ```

   The resulting file's Git blob is d4337e2722171f136781e09514b43e90e3a34676.

15. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-22 (CRM SPEC-369`; if so record Already Applied when its Git blob is bfea880f4c60a20926be535f9f0de3500022ebc4, and otherwise stop and report. Otherwise make exactly this one edit (the gap register records that no finding was opened), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-21 (CRM SPEC-366, F2 features: no finding opened; PERM-1 and RPC-1 are updated because `VIEW_ADVANCED_DASHBOARDS` now has a surface, the lead conversion report, and is held by `owner` and `ceo`; migration `20261221110000`, guard tests 186 and 223.)
   ```
   with
   ```text
   Last updated: 2026-12-22 (CRM SPEC-369, F4 features: no finding opened; migrations `20261222090000` to `20261222120000`, guard tests 224 to 227.)

   Previously: 2026-12-21 (CRM SPEC-366, F2 features: no finding opened; PERM-1 and RPC-1 are updated because `VIEW_ADVANCED_DASHBOARDS` now has a surface, the lead conversion report, and is held by `owner` and `ceo`; migration `20261221110000`, guard tests 186 and 223.)
   ```

   The resulting file's Git blob is bfea880f4c60a20926be535f9f0de3500022ebc4.

16. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `95 of 95 recorded`; if so record Already Applied when its Git blob is aa042dcdcfb2e8393f6a27f937f87d9d3ae295b0, and otherwise stop and report. Otherwise make exactly these 5 edits (95 of 95 surfaces recorded, the two new tables included), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-21 (CRM SPEC-366: `tenant_settings`, `user_reminder_preferences`, `reminder_log` and `customer_segments` are born `AUDITED` at `ADVERSARIAL`, proved by tests 221, 222 and 223.)
   ```
   with
   ```text
   Last updated: 2026-12-22 (CRM SPEC-369: `feature_groups` and `tenant_features` are born `AUDITED` at `ADVERSARIAL`, proved by test 224; `tenant_settings` gains the smallest profit over cost, proved by test 227.)

   Previously: 2026-12-21 (CRM SPEC-366: `tenant_settings`, `user_reminder_preferences`, `reminder_log` and `customer_segments` are born `AUDITED` at `ADVERSARIAL`, proved by tests 221, 222 and 223.)
   ```

   b) replace the line
   ```text
   **93 of 93 recorded · 77 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **95 of 95 recorded · 79 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 93 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 95 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) immediately after the line
   ```text
   | `feature_entitlements` | **AUDITED** | ADVERSARIAL | `SPEC-312-every-member-reads-the-price-list-and-only-its-own-meter` | — | `178_the_price_list_is_read_by_every_member_and_a_meter_only_by_its_tenant_test.sql` (10 assertions; TENANT, DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that every member reads every plan's entitlements, the same rows at `aal1` and `aal2` in two tenants; that every plan limit is a whole number; that `app.plan_allows` allows a feature code no plan names; and that the `owner` at `aal2` cannot raise a plan limit. Mutants (entitlements hidden, read only where enabled, a limit made fractional, plan gating failing closed, UPDATE granted to members), each installed and restored md5-identical, are each killed. Tests 10, 30, 35, 58 and 117 pass unchanged. **Swept and classified as non-defects:** no member role inserts, enables, raises or deletes an entitlement (no grant); the readers `app.plan_allows`, `app.plan_limit` and `app.tenant_capabilities` read only the caller's own subscription; `app.plan_limit` is not reachable anonymously (404); anonymous REST on the table is refused (401). **Recorded positions:** reading every plan's prices and limits is a product position (the price list is public to members); `app.plan_allows` fails open on an unknown code or an absent subscription by design (202607052500); no check refuses a negative or fractional limit, and six `max_*` rows carry no limit (unlimited); only migrations write the rows. 66 hosted rows, none negative or fractional. |
   ```
   insert
   ```text
   | `feature_groups` | **AUDITED** | ADVERSARIAL | `SPEC-369-feature-switches-company-lists-activity-log-and-low-price-approval` | — | `224_feature_groups_and_company_switches_test.sql` (96 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves only a `MANAGE_PERMISSIONS` holder adds, renames, reorders or removes a group, through its RPCs and never by a direct table write, another tenant sees only its own, and a group never decides access. Born with the table (`20261222090000`), in the contract that adds it. |
   ```

   e) immediately after the line
   ```text
   | `tasks` | AUDITED | ADVERSARIAL | `SPEC-230-task-queue-authority` | TASK-4, TASK-5, ENTRY-1, ARCH-2 | `134_task_queue_authority_test.sql` proves that an employee holding CREATE_TASK and COMPLETE_TASK but not ASSIGN_TASK is refused moving its own task's department, branch or both at the table, as `app.assign_task` refuses it, and the task stays in its department manager's queue; handing it to a colleague stays refused (TASK-1). The owner still edits, re-prioritises, reschedules and starts its own task, an ASSIGN_TASK holder moves it on both doors, and the session-less platform path is exempt. Another tenant can be neither planted into nor updated, DELETE has no grant, a trainee cannot create, an `aal1` owner is refused step-up at the table, and a user denied COMPLETE_TASK is refused completion on both doors. An installed/restored pre-repair guard lets the move land and the manager lose sight. For the `tasks` member of **ENTRY-1**, CRM SPEC-318 (migration `20261119112137`, verified on Platinum Primary) adds the INSERT guard and Test 134 proves refusal of `completed` and `cancelled`, ordinary open creation and absence of rejected rows. CRM SPEC-319 closes the task ARCH-2 member. Tests 134 and 182 prove archive refusal, absence of the refused row and server attribution, with migration `20261119203357` and verified Platinum Primary parity. Swept and classified as non-defects: nothing outside the three task RPCs reads a task and no table references one; `completed_at` is caller-writable at the table and read by nothing; a department-queue member working a colleague's queued task is what both doors allow (`app.advance_task` checks no ownership); direct creation and transitions emit no task event, CAMP-4's shape, and nothing reads task events; `created_at` is SPEC-216's schema-wide question; the related-entity reference is existence-checked in the row's own tenant. CRM SPEC-350 (2026-12-01, `20261201100000`) closes **TASK-5**: the same guard fires on INSERT too, so a CREATE_TASK holder without ASSIGN_TASK creates a task only in its own hands (itself as owner, in one of its open assignments), and `create_task` takes an idempotency key (DC-2); `201_task_hands_keyed_writes_and_conversion_reads_are_bounded_test.sql` pins both, and Test 134 #16 proves the tenant wall with the ASSIGN_TASK holder |
   ```
   insert
   ```text
   | `tenant_features` | **AUDITED** | ADVERSARIAL | `SPEC-369-feature-switches-company-lists-activity-log-and-low-price-approval` | — | `224_feature_groups_and_company_switches_test.sql` (96 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves a switched-off feature is refused to every user of that company and of no other, `MANAGE_PERMISSIONS`, `MANAGE_USERS` and `MANAGE_TENANT_SETTINGS` cannot be switched off, and every switch is recorded as a security event. Born with the table (`20261222090000`), in the contract that adds it. |
   ```

   The resulting file's Git blob is aa042dcdcfb2e8393f6a27f937f87d9d3ae295b0.

17. Check whether `scripts/verify_database.sql` contains `if n <> 95 then raise exception 'CHECK 2 FAILED: expected 95 public tables`; if so record Already Applied when its Git blob is f5a3edfcde0109f56dd86acfee913a5cfcc8082c, and otherwise stop and report. Otherwise make exactly these 4 edits (the DATABASE smoke expects 95 public tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 93 public base tables, 82 catalog types, 690 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 95 public base tables, 82 catalog types, 693 catalog
   ```

   b) replace the line
   ```text
       if n <> 93 then raise exception 'CHECK 2 FAILED: expected 93 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 95 since 20261222090000 (F4 item 1): `feature_groups` holds a company's own feature groups and `tenant_features` the
       -- features it moved or switched, each written only by its RPCs.
       if n <> 95 then raise exception 'CHECK 2 FAILED: expected 95 public tables, found %', n; end if;
   ```

   c) replace the line
   ```text
       if n <> 690 then raise exception 'CHECK 6b FAILED: expected 690 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 690 -> 693: F4 (20261222090000, 20261222100000) registered feature_group_changed, feature_switched and
       -- list_value_changed on event_type.
       if n <> 693 then raise exception 'CHECK 6b FAILED: expected 693 catalog_values, found %', n; end if;
   ```

   d) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (93 tables, RLS + policies, resolver + read-scope model, 82/690 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (95 tables, RLS + policies, resolver + read-scope model, 82/693 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is f5a3edfcde0109f56dd86acfee913a5cfcc8082c.

18. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `'PRIVILEGE (measured, not a defect): all 95 tables enable RLS`; if so record Already Applied when its Git blob is 9b2bac67e9f8beaea76cdfc46b9b23e581f8bafa, and otherwise stop and report. Otherwise make exactly this one edit (test 102 counts 95 tables with RLS), each matched once, and change nothing else:

   a) replace the lines
   ```text
     93,  -- 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 93 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     95,  -- 93 -> 95: F4 (20261222090000) added feature_groups and tenant_features, each RLS-enabled; 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 95 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is 9b2bac67e9f8beaea76cdfc46b9b23e581f8bafa.

19. Check whether `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` contains `select plan(103);`; if so record Already Applied when its Git blob is 52e84af4526f0ea844b60e8b730e5e2347ef5b47, and otherwise stop and report. Otherwise make exactly these 8 edits (test 195: ten new no-tenant refusals, plan 103), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(93);
   ```
   with
   ```text
   select plan(103);
   ```

   b) immediately after the line
   ```text
   select throws_ok($q$select app.account_statement(null::text, null::uuid, null::text, null::date, null::date)$q$,'P0001','no active tenant for caller','app.account_statement refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.activity_log(null::uuid, null::text, null::text, null::uuid, null::date, null::date, null::bigint, null::integer)$q$,'P0001','no active tenant for caller','app.activity_log refuses a caller with no active tenant');
   ```

   c) immediately after the line
   ```text
   select throws_ok($q$select * from app.expiring_documents(null::integer)$q$,'P0001','no active tenant for caller','app.expiring_documents refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.feature_catalog()$q$,'P0001','no active tenant for caller','app.feature_catalog refuses a caller with no active tenant');
   select throws_ok($q$select * from app.feature_group_list()$q$,'P0001','no active tenant for caller','app.feature_group_list refuses a caller with no active tenant');
   ```

   d) immediately after the line
   ```text
   select throws_ok($q$select app.merge_customer_identity(null::uuid, null::uuid, null::text)$q$,'P0001','no active tenant for caller','app.merge_customer_identity refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.move_features(null::text[], null::text)$q$,'P0001','no active tenant for caller','app.move_features refuses a caller with no active tenant');
   ```

   e) immediately after the line
   ```text
   select throws_ok($q$select app.redeem_license_token(null::text)$q$,'P0001','no active tenant for caller','app.redeem_license_token refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.remove_feature_group(null::text)$q$,'P0001','no active tenant for caller','app.remove_feature_group refuses a caller with no active tenant');
   ```

   f) immediately after the line
   ```text
   select throws_ok($q$select app.save_customer_segment(null::uuid, null::text)$q$,'P0001','no active tenant for caller','app.save_customer_segment refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.save_feature_group(null::text, null::text, null::integer)$q$,'P0001','no active tenant for caller','app.save_feature_group refuses a caller with no active tenant');
   select throws_ok($q$select app.save_list_value(null::text, null::text, null::text, null::integer, null::boolean)$q$,'P0001','no active tenant for caller','app.save_list_value refuses a caller with no active tenant');
   ```

   g) immediately after the line
   ```text
   select throws_ok($q$select app.set_document_legal_hold(null::uuid, null::boolean, null::text)$q$,'P0001','no active tenant for caller','app.set_document_legal_hold refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.set_member_features(null::uuid, null::text[], null::text[])$q$,'P0001','no active tenant for caller','app.set_member_features refuses a caller with no active tenant');
   select throws_ok($q$select app.set_minimum_markup(null::numeric)$q$,'P0001','no active tenant for caller','app.set_minimum_markup refuses a caller with no active tenant');
   ```

   h) immediately after the line
   ```text
   select throws_ok($q$select * from app.supplier_credit(null::uuid)$q$,'P0001','no active tenant for caller','app.supplier_credit refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.switch_features(null::text[], null::boolean)$q$,'P0001','no active tenant for caller','app.switch_features refuses a caller with no active tenant');
   ```

   The resulting file's Git blob is 52e84af4526f0ea844b60e8b730e5e2347ef5b47.

20. Check whether `supabase/tests/53_api_surface_test.sql` contains `('set_member_features'),`; if so record Already Applied when its Git blob is e4821eaf5b3d775c19e6a053202651848453e279, and otherwise stop and report. Otherwise make exactly these 3 edits (test 53: eleven new endpoints, positive control 131), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       ('visa_application_board');

   ```
   insert
   ```text
   -- F4 (2026-12-22): feature groups and company switches, company lists, the activity log and the smallest profit over
   -- cost; SECURITY INVOKER wrappers.
   insert into _expected_endpoints (name) values
       ('activity_log'),
       ('feature_catalog'),
       ('feature_group_list'),
       ('list_values'),
       ('move_features'),
       ('remove_feature_group'),
       ('save_feature_group'),
       ('save_list_value'),
       ('set_member_features'),
       ('set_minimum_markup'),
       ('switch_features');

   ```

   b) replace the line
   ```text
     120,
   ```
   with
   ```text
     131,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 120 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 131 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is e4821eaf5b3d775c19e6a053202651848453e279.

21. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 302 migrations**`; if so record Already Applied when its Git blob is 414204e126a75700c2a23033dda3daebab069d75, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state and the suite count: repository and local stack at 302, Platinum Primary at 298), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 298 migrations** (latest `20261221110000`), ledger `143b5a4db00dbbeee746ab6e2dbcd809`. full-function-surface hash `31d0e1db319984036632deb6e95322d7` (469 functions), structural-surface hash `117f37aa374e1d5250905d5942f3a5b1` (3,864 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-21. **116 client RPCs**. Suite **223 files / 4864 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 302 migrations** (latest `20261222120000`), ledger `848d7db18225719d24f45e93f53dadce`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 298 (`20261221110000`) until SPEC-369 is applied; at that state: full-function-surface hash `31d0e1db319984036632deb6e95322d7` (469 functions), structural-surface hash `117f37aa374e1d5250905d5942f3a5b1` (3,864 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-21. **127 client RPCs**. Suite **227 files / 5070 assertions**.
   ```

   The resulting file's Git blob is 414204e126a75700c2a23033dda3daebab069d75.

22. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 95 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 302 migrations, latest `20261222120000`, fingerprint `848d7db18225719d24f45e93f53dadce`, 227 files and 5070 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 298, `20261221110000` and `143b5a4db00dbbeee746ab6e2dbcd809`; the four versions, `feature_groups`, `tenant_features`, `events_tenant_actor_seq_idx`, the column `minimum_markup_percent`, `VIEW_AUDIT_LOG` and the F4 functions absent; certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `events`, `booking_items`, `tenant_settings`, `permissions` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 21. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

23. **Apply the four exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261222090000`, `20261222100000`, `20261222110000` and `20261222120000`. Afterward verify the four ledger rows; `public.feature_groups` and `public.tenant_features`, each with `tenant_read`, its indexes and its three triggers; the guard functions, `app.company_feature_id` and `app.enforce_minimum_markup` with no client grant; `events_tenant_actor_seq_idx`; `tenant_settings.minimum_markup_percent` with its check; the trigger `booking_items_minimum_markup`; `feature_catalog`, `feature_group_list`, `save_feature_group`, `remove_feature_group`, `move_features`, `switch_features`, `set_member_features`, `list_values`, `save_list_value`, `activity_log` and `set_minimum_markup` in `app` and `public`, with execute revoked from `public` and `anon` and granted to `authenticated`; 95 public tables, 82 catalog types, 693 values, 78 permissions and 323 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

24. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 21. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

25. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 23. Set `Last Completed: **SPEC-369: Feature switches, company lists, activity log and low-price approval.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] A company arranges its features in groups and switches each one, or several at once, on or off. `check: blob supabase/migrations/20261222090000_feature_groups_and_company_switches.sql f738dd1803de958a959624b514ca52dc398c9419`
- [x] A company adds, renames, reorders and retires the values of its own lists. `check: blob supabase/migrations/20261222100000_company_lists.sql 766bae7ce24a7c72cc8706b024db8b0dc415c4e8`
- [x] The owner and the ceo read who did what and when. `check: blob supabase/migrations/20261222110000_activity_log.sql bb5b415d6ead1756c168a21461e527cd755d26a6`
- [x] A service priced under the company minimum needs finance approval before it is started or completed. `check: blob supabase/migrations/20261222120000_low_price_needs_approval.sql 3a505712e61e6dfb3a705275a2c0b93cd674045a`
- [x] Test 224 proves the groups, the switches, one member's features and their refusals. `check: blob supabase/tests/224_feature_groups_and_company_switches_test.sql f2ffddcd344abc9a1912f7e2a7ca653e93c3f462`
- [x] Test 225 proves the company lists and their refusals. `check: blob supabase/tests/225_company_lists_test.sql 571947c279c74f80202d04824ee5cd3d0590ea88`
- [x] Test 226 proves the activity log, its filters, its pages and its refusals. `check: blob supabase/tests/226_activity_log_test.sql 2c7a994c24053092bfff834d1031d5787675659f`
- [x] Test 227 proves the minimum markup and the approval it asks for. `check: blob supabase/tests/227_low_price_needs_approval_test.sql 486f011e648dce4bd60b1f6e99fc26c2d7814bd7`
- [x] Canon 25 names the door of the company lists. `check: blob _ORVION_CANONICAL/25_catalog_registry.md 8d7eedb3872db1bc12ef6eaa92619c6338564ed7`
- [x] Canon 27 defines the three new events. `check: blob _ORVION_CANONICAL/27_event_catalog.md cb2e3cee092e5ea500cc92069b3ea49673c5ac71`
- [x] Canon 28 names VIEW_AUDIT_LOG and the company switch. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md d6b0b3333d38df1f1383733b66bc03641dce5552`
- [x] The generated database types match the migrations. `check: blob apps/web/src/lib/database.types.ts eae38632eb0a06a30614606a700c37cbe02334ab`
- [x] The generated API contract matches the migrations. `check: blob reports/master/MASTER_API_CONTRACT.md 9e2943f62d9c75ed4df7455e6ade7b34c75bf255`
- [x] The plan records SPEC-369. `check: blob reports/master/MASTER_EXECUTION_PLAN.md d4337e2722171f136781e09514b43e90e3a34676`
- [x] The gap register records SPEC-369. `check: blob reports/master/MASTER_GAP_REGISTER.md bfea880f4c60a20926be535f9f0de3500022ebc4`
- [x] The disposition records 95 of 95 surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md aa042dcdcfb2e8393f6a27f937f87d9d3ae295b0`
- [x] The DATABASE smoke expects 95 public tables. `check: blob scripts/verify_database.sql f5a3edfcde0109f56dd86acfee913a5cfcc8082c`
- [x] Test 102 counts 95 tables with RLS. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 9b2bac67e9f8beaea76cdfc46b9b23e581f8bafa`
- [x] Test 195 refuses a caller with no active tenant on the ten new functions that need a permission. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql 52e84af4526f0ea844b60e8b730e5e2347ef5b47`
- [x] Test 53 lists the eleven new endpoints. `check: blob supabase/tests/53_api_surface_test.sql e4821eaf5b3d775c19e6a053202651848453e279`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The root package manifest is unchanged. `check: same package.json @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The root lockfile is unchanged. `check: same package-lock.json @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @3243c054aed9081a4a52bab147999e0944e9cd66`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **227 files / 5070 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-22 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 3243c054aed9081a4a52bab147999e0944e9cd66 and every source anchor matched there; Draft allocated as be51096 and approved as 824fbf5 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261222090000_feature_groups_and_company_switches.sql` edited exactly as the step states; blob f738dd1803de958a959624b514ca52dc398c9419 (658 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261222100000_company_lists.sql` edited exactly as the step states; blob 766bae7ce24a7c72cc8706b024db8b0dc415c4e8 (134 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261222110000_activity_log.sql` edited exactly as the step states; blob bb5b415d6ead1756c168a21461e527cd755d26a6 (78 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/migrations/20261222120000_low_price_needs_approval.sql` edited exactly as the step states; blob 3a505712e61e6dfb3a705275a2c0b93cd674045a (110 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/tests/224_feature_groups_and_company_switches_test.sql` edited exactly as the step states; blob f2ffddcd344abc9a1912f7e2a7ca653e93c3f462 (296 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/tests/225_company_lists_test.sql` edited exactly as the step states; blob 571947c279c74f80202d04824ee5cd3d0590ea88 (132 insertions, 0 deletions (created)).
- Step 8 Applied: `supabase/tests/226_activity_log_test.sql` edited exactly as the step states; blob 2c7a994c24053092bfff834d1031d5787675659f (101 insertions, 0 deletions (created)).
- Step 9 Applied: `supabase/tests/227_low_price_needs_approval_test.sql` edited exactly as the step states; blob 486f011e648dce4bd60b1f6e99fc26c2d7814bd7 (181 insertions, 0 deletions (created)).
- Step 10 Applied: `_ORVION_CANONICAL/25_catalog_registry.md` edited exactly as the step states; blob 8d7eedb3872db1bc12ef6eaa92619c6338564ed7 (4 insertions, 4 deletions).
- Step 11 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob cb2e3cee092e5ea500cc92069b3ea49673c5ac71 (18 insertions, 0 deletions).
- Step 12 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob d6b0b3333d38df1f1383733b66bc03641dce5552 (3 insertions, 0 deletions).
- Step 13 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob eae38632eb0a06a30614606a700c37cbe02334ab (102 insertions, 3 deletions).
- Step 14 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob 9e2943f62d9c75ed4df7455e6ade7b34c75bf255 (14 insertions, 1 deletions).
- Step 15 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob d4337e2722171f136781e09514b43e90e3a34676 (3 insertions, 1 deletions).
- Step 16 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob bfea880f4c60a20926be535f9f0de3500022ebc4 (3 insertions, 1 deletions).
- Step 17 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob aa042dcdcfb2e8393f6a27f937f87d9d3ae295b0 (7 insertions, 3 deletions).
- Step 18 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob f5a3edfcde0109f56dd86acfee913a5cfcc8082c (8 insertions, 4 deletions).
- Step 19 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob 9b2bac67e9f8beaea76cdfc46b9b23e581f8bafa (2 insertions, 2 deletions).
- Step 20 Applied: `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` edited exactly as the step states; blob 52e84af4526f0ea844b60e8b730e5e2347ef5b47 (11 insertions, 1 deletions).
- Step 21 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob e4821eaf5b3d775c19e6a053202651848453e279 (17 insertions, 2 deletions).
- Step 22 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 21, pre-deploy Live state, blob 414204e126a75700c2a23033dda3daebab069d75); Draft Step 24 then replaced that Live state with the verified 302 state, committed blob 594a9c95abafc01b06dd8ae5eaab40ebc7f70893 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 22 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 227 files / 5070 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 95 tables and 82/693 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec369/runtime/original-readiness.log, SHA-256 9de56fe421fb5bbd37e5a26738125bef4a01f67057b0c359eaa9ec3c2dfd0d4a); local ledger 302 / 20261222120000 / 848d7db18225719d24f45e93f53dadce, migration blobs and the generated API contract PASS (original-step22-local-full.log, SHA-256 5ca00d144ae5314295fa17c8c0ca886cc6a5fd06091b7e4d313e9024e05d9cc9; consistency reported only RECOVER-1); local parity 302 recorded (original-local-parity-302.log, local-target-facts-302.json); Primary read-only preflight 298 / 20261221110000 / 143b5a4db00dbbeee746ab6e2dbcd809, all four targets absent, MATCH (primary-preflight-step22.log, SHA-256 717a58a548b8904239d346a62aa51493d9700fe4dffc19ed1e674b2678680048).
- Draft Step 23 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-369-DELEGATED.md, SHA-256 ae902375b6cd3e4f2fb10b2aa21f5432594c4fc070439f85769ecd64f5fca35f; not repeated), the four migrations 20261222090000, 20261222100000, 20261222110000 and 20261222120000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (4/4 MATCH, gate2-transcription-md5.log, SHA-256 61f2889a69775a4aa5be2dfa1521f3a11580d467a8a50decc54ffad71c9323ef); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 9ff5a41340f9e55ff9142e5748694bef6f3f2c9b4d508b5ef771686dde120f29), guards passed; post-deploy ledger 302 / 20261222120000 / 848d7db18225719d24f45e93f53dadce, the target facts equal local-target-facts-302.json in every field but read time and rows (Primary rows 0), and all ten ACL parity surfaces plus combined 5a570118c13da3461f27015213b39007 (3944) and functions 9fde83927e104b31c5597d2e85a84de8 (495) equal the local 302 state (original-primary-postdeploy-read.log, SHA-256 bf4eed04f04df1b8eab749c95bb741a6ffba125be6eb32ab07d678d2bb122272). Founder Secondary untouched.
- Draft Step 24 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 302-entry ledger read from Primary at 2026-12-22T05:21:33.072699Z at the Approve commit (fingerprint 848d7db18225719d24f45e93f53dadce), function surface 9fde83927e104b31c5597d2e85a84de8 (495) and structural surface 5a570118c13da3461f27015213b39007 (3944) with all ten section hashes, blob 21a913e45a5e5384909c2035c8467e3cea2891b4 (14 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 227 / 5070; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step24.log, SHA-256 8018c4b2a5942380149f7d9d5a655d7719e1bc7521b12ceab2a4aff0d76e381e); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-22 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-369 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner words ok-continue of 2026-12-22 (SHA-256 A5269492DB0E3DBC3AC655B518DE4DE13150504A5259D967116A8D2842E8B377), godaddy-landing-feature-groups-panel (SHA-256 A6C3102B97844096ECA3902A9EF58AF47F846A19E91B441069418563D302EF5C) and domain-vercel-landing-pwa-ai-toggles (SHA-256 A443993F58F4625868A815CDF7890C16E83D6CA55C6E9527CE5DA4ED4FD7E943) of 2026-12-21, audit-log (SHA-256 8F94102C57290D42344B49C79C83B9A7E6E37DBB90FED130E2B600554B57512F), feature-control-panel (SHA-256 8A1B95318F451BBDE45B25F5C8B2636B7DE9EDC286650A252F96775DCD64FB98) and the simplicity rule set-aside-heavy-keep-simple (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932) of 2026-12-19, then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-369.md (SHA-256 B0516E133AA11B6B83631B66D153EE5E96C4EE451D15C67A5F411D7396E625C9). Exact Draft SHA-256 A7692B25430BB35FFC96511D6C6B03805C1A474CE716B1C7B1D046821BD22858, Git blob cae81d7bae3219f37f9548835af366767e38202f, CRM baseline 3243c05 (SPEC-368 Complete). Four migrations 20261222090000, 20261222100000, 20261222110000 and 20261222120000: feature groups and company switches, company lists, activity log, finance approval of a low price; new permission key VIEW_AUDIT_LOG for owner and ceo; no secret. Fresh-reset suite 227 files 5070 assertions twice; database smoke PASS; verify_api_end_to_end 86 of 86; consistency RECOVER-1 and two named pointer lines accepted as SPEC-366; native isolated Approve e851f10, implement refused only by RECOVER-1, criterion checks 32 of 32. Recorded as DELEGATED, never as typed by the owner. Gate 1 only; Gate 2 is a separate record. Immediately before allocation the hash, the Draft blob cae81d7bae3219f37f9548835af366767e38202f, all 13 source anchors, the baseline HEAD 3243c054aed9081a4a52bab147999e0944e9cd66 against refreshed origin/main 3243c054aed9081a4a52bab147999e0944e9cd66 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as be51096. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft A7692B25430BB35FFC96511D6C6B03805C1A474CE716B1C7B1D046821BD22858, allocated blob cae81d7bae3219f37f9548835af366767e38202f, the 21 literal outputs (four F4 migrations: feature groups and company feature switches; company lists; the activity log; the low-price approval rule; the four new pgTAP tests 224 to 227 and the three updated tests 53, 102 and 195; scripts/verify_database.sql; the regenerated database types and generated API contract; canon 25, 27 and 28; three master registers and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 11 unchanged files and the declared scope verified; the four migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guards, the readiness self-test, the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 893e14befc76357c74b2f1cb64aa280c20c5205af97217e3cae065e61f073932, finishHead 312d816d5bc6f7b1db7d05fd2b2b60190e0e84c2, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 893e14befc76357c74b2f1cb64aa280c20c5205af97217e3cae065e61f073932 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 3243c054aed9081a4a52bab147999e0944e9cd66 (SPEC-368 Complete and released; CRM main at 3243c05).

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

The decisions are Workbench `data/records/batch6/fe4/spec369/DECISION-SPEC-369.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec369/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `_ORVION_CANONICAL/25_catalog_registry.md` | `f878a951dab6361480b27b26df3b929a454fefef` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `fc99930ebce9d829a2395bcdeaa62af933fc3bed` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `67587bc457b7a1fd7e674397369daa0113ffa53c` |
| `apps/web/src/lib/database.types.ts` | `7865b2e0e0470fd76e19af7e7ded42daf8cd57e3` |
| `reports/master/MASTER_API_CONTRACT.md` | `cd3c699748bf38af8fe06810f9ed6470d3cbb39d` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `6374c8cf14333e45fb654ef10f1cf83fc4da3d7c` |
| `reports/master/MASTER_GAP_REGISTER.md` | `586938e9f913d4a45a622f9b01c570a91b994c8a` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `4579e78d7f8a1ca6aeeca69498c56d620a1cbaef` |
| `scripts/verify_database.sql` | `85502a081c4ed4a463a4b54b2598cdcb742e21fd` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `62065493c8ae53987bed65bbb4b19d8703a9920e` |
| `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` | `6c38b0a84a03f36bc2ea54afd93bf43deb7ec989` |
| `supabase/tests/53_api_surface_test.sql` | `59ce81d9e7b9406c3303b093fc7806a5657856a8` |
| `_ORVION_CANONICAL/manifest.md` | `1f204d0ebb61caeff184a8dc83dad9ce904ae13c` |
