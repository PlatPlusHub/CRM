# Change Request — SPEC-366

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[x] Complete
[ ] Cancelled

## Objective

Add the second group of the owner's pre-launch features at the database door, in three forward migrations: the settings a company chooses and each employee's reminder choices; staff reminders that fire once per window for passports, visas, documents, payments, ticketing deadlines and quotations, and quotation renewal in one action; and the staff agenda, the checklist before departure, the visa board, the lead conversion report and customer segments.

## Business Reason

The owner asked on 2026-12-19 for these features before the hosted launch, worth it, earned and simplified, and set aside anything heavy at 11:33 the same day. An agency loses money when a passport, a ticketing deadline, a payment date or a quotation passes unseen; today nothing in the CRM reminds the employee who owns the work. The agenda, the checklist and the visa board give staff one place to see the day's work, and the conversion report and segments show management which leads and customers to act on.

## Risks

The three migrations change live objects:
- `20261221090000`: the new tables `public.tenant_settings` (`tenant_read`, one index beside its key, three triggers and `app.guard_tenant_settings_change`) and `public.user_reminder_preferences` (`own_read`, three triggers and `app.guard_reminder_preference_change`), `set_tenant_settings` and `set_my_reminder_preference`, and three `notification_type` values;
- `20261221100000`: the new column `booking_item_flight_segments.ticketing_deadline_at`, the new table `public.reminder_log` (`platform_only`, no client grant, three triggers), `app.reminders_due` and `app.process_reminders` (service role only), the hourly `pg_cron` job `staff-reminders`, `renew_quotation` and the `quotation_renewed` event value;
- `20261221110000`: the new table `public.customer_segments` (`marketing_read`, two indexes beside its key, three triggers and `app.guard_customer_segment_change`), `booking_departure_checklist`, `staff_agenda`, `visa_application_board`, `lead_conversion_report`, `save_customer_segment`, `archive_customer_segment` and `segment_customers`, and `VIEW_ADVANCED_DASHBOARDS` granted to the owner and ceo roles.

It moves pinned facts:
- the public table count goes from 89 to 93 (`scripts/verify_database.sql` and test 102); the catalog keeps 82 types and goes from 686 to 690 values; `role_permissions` goes from 319 to 321 rows;
- test 186 holds three permissions enforced nowhere, down from four, and eighteen tables on a basis other than the tenant predicate, with `reminder_log`;
- test 187 names 36 reserved event codes, down from 38; test 104 names three invoker functions of the passenger manifest;
- test 195 grows from plan 83 to 93 with ten no-tenant refusals; test 53 lists ten new endpoints and its positive control goes from 110 to 120.

The reminder job runs every hour from the apply. Primary holds 0 tenants, so its first runs find nothing to remind; it writes notifications to staff only and sends nothing to a customer.

Deferred, owner and trigger in Workbench `data/records/batch6/fe4/spec366/DECISION-SPEC-366.md` item 6: the supplier balances ignore a cancelled item's supplier penalty (owner Claude; trigger the F3 supplier-balance screens or the first owner report; containment: `cancellation_settlement` reports it). Known limits, item 7: a reminder whose work has no active owner or manager is recorded as deferred and reaches nobody.

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-365 (Complete and released at 57bd5f1d0a06ed6d7158a55aa45f329e680f47a2), `app.authorize`, the notification tables, the subscription write gate and the catalog-code triggers. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-366-reminders-agenda-segments-and-tenant-settings.md`
- `supabase/migrations/20261221090000_tenant_settings_and_reminder_choices.sql`
- `supabase/migrations/20261221100000_reminder_engine_and_quotation_renewal.sql`
- `supabase/migrations/20261221110000_agenda_checklist_visa_board_conversion_and_segments.sql`
- `supabase/tests/221_tenant_settings_and_reminder_choices_test.sql`
- `supabase/tests/222_staff_reminders_fire_once_per_window_test.sql`
- `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql`
- `_ORVION_CANONICAL/10_notifications_model.md`
- `_ORVION_CANONICAL/25_catalog_registry.md`
- `_ORVION_CANONICAL/26_state_machines.md`
- `_ORVION_CANONICAL/27_event_catalog.md`
- `apps/web/messages/ar.json`
- `apps/web/messages/en.json`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `scripts/verify_database.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql`
- `supabase/tests/186_every_permission_is_enforced_and_every_table_states_its_isolation_basis_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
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
- `reports/master/MASTER_GAP_REGISTER.md`: PERM-1 and RPC-1.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `tenant_settings`, `user_reminder_preferences`, `reminder_log`, `customer_segments` and `booking_item_flight_segments` rows.
- `reports/master/MASTER_API_CONTRACT.md`.
- `_ORVION_CANONICAL/10_notifications_model.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`.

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
Pass 1 Design: Twenty-five literal steps, each file bound by its exact Git blob, then four closing steps:

- `supabase/migrations/20261221090000_tenant_settings_and_reminder_choices.sql`: the company settings, each employee's reminder choices and three reminder kinds (`814703ef98b584bdef095d921ded1381cb84515f`).
- `supabase/migrations/20261221100000_reminder_engine_and_quotation_renewal.sql`: the hourly staff reminder engine, the ticketing deadline and quotation renewal (`9752803b7bebc440fd33aa8acdab0ffffc9e1885`).
- `supabase/migrations/20261221110000_agenda_checklist_visa_board_conversion_and_segments.sql`: the staff agenda, the departure checklist, the visa board, the lead conversion report and customer segments (`dfa3af0a59657de4b023c2d0eaef728bf3e1eeed`).
- `supabase/tests/221_tenant_settings_and_reminder_choices_test.sql`: test 221: the settings and the reminder choices (`61b93e6e5052fa859f3563eb5ffa411801b62f87`).
- `supabase/tests/222_staff_reminders_fire_once_per_window_test.sql`: test 222: reminders fire once per window, and quotation renewal (`08927506bd0a0c2a390dce1c56194fc8954de160`).
- `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql`: test 223: the agenda, the checklist, the board, the report and the segments (`feaf13730dda2932c04822bfb58fa62910d3a012`).
- `_ORVION_CANONICAL/10_notifications_model.md`: canon 10: each employee chooses which staff reminders to receive (`365f94a1324ac7351ec170b4e45c986048ffd2c6`).
- `_ORVION_CANONICAL/25_catalog_registry.md`: canon 25: the three new reminder kinds (`f878a951dab6361480b27b26df3b929a454fefef`).
- `_ORVION_CANONICAL/26_state_machines.md`: canon 26: the quotation renewal event (`97890844814de75f271d37cacf84f87c17081a22`).
- `_ORVION_CANONICAL/27_event_catalog.md`: canon 27: the quotation_renewed event (`fc99930ebce9d829a2395bcdeaa62af933fc3bed`).
- `apps/web/messages/ar.json`: the Arabic labels of the four new catalog codes (`a60bc8b6323d4ff2a8175f084de2701c2331cbd7`).
- `apps/web/messages/en.json`: the English labels of the four new catalog codes (`e1ba9c954dd11df83c2cb7516f285108eab98ade`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`7865b2e0e0470fd76e19af7e7ded42daf8cd57e3`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`cd3c699748bf38af8fe06810f9ed6470d3cbb39d`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-366 (`6374c8cf14333e45fb654ef10f1cf83fc4da3d7c`).
- `reports/master/MASTER_GAP_REGISTER.md`: PERM-1 and RPC-1 updated: the lead conversion report uses VIEW_ADVANCED_DASHBOARDS (`586938e9f913d4a45a622f9b01c570a91b994c8a`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: 93 of 93 surfaces recorded, the four new tables included (`4579e78d7f8a1ca6aeeca69498c56d620a1cbaef`).
- `scripts/verify_database.sql`: the DATABASE smoke expects 93 public tables (`85502a081c4ed4a463a4b54b2598cdcb742e21fd`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: test 102 counts 93 tables with RLS (`62065493c8ae53987bed65bbb4b19d8703a9920e`).
- `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql`: test 104 names the read-only departure checklist beside the two manifest doors (`1a060b9d0953d15b0ff0f915e44b3d8124a70541`).
- `supabase/tests/186_every_permission_is_enforced_and_every_table_states_its_isolation_basis_test.sql`: test 186: three permissions enforced nowhere, down from four, and reminder_log on the platform-only basis (`5026d92203851f1679aaf35af3e61a942feb102d`).
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`: test 187: 36 reserved event codes, down from 38 (`09f0157ca1f6446745b11300e0fe9b3b087b1a1a`).
- `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql`: test 195: ten new no-tenant refusals, plan 93 (`6c38b0a84a03f36bc2ea54afd93bf43deb7ec989`).
- `supabase/tests/53_api_surface_test.sql`: test 53: ten new endpoints, positive control 120 (`59ce81d9e7b9406c3303b093fc7806a5657856a8`).
- `_ORVION_CANONICAL/manifest.md`: the pre-deploy Live state and the suite count: repository and local stack at 298, Platinum Primary at 295 (`f3648e7dbd902ae1260ddce066bbc6255d858195`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec366/DECISION-SPEC-366.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- one SPEC per feature: three Primary applies and three hosted releases for one feature group (decision items 1 and 2);
- messages to customers and birthday greetings: set aside; birthdays are only listed (item 3);
- a setting for the ticketing reminder hours: fixed at 48 and 24 hours (item 3);
- new permission keys: existing keys already separate these readers (item 3);
- a company name in `tenant_settings`: `tenants` already holds it (item 4);
- the supplier-penalty change inside this contract: it alters the ratified SPEC-104 money policy (item 6).

Other design choices:
- the reminder log holds one row per item and window, so an hourly run never repeats a reminder, and a renewed quotation is reminded again;
- the reads run as the caller, so row-level security decides what each employee sees;
- dates are Cairo dates.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-21.

Mutation evidence per item, on the local stack, recorded in Workbench `data/records/batch6/fe4/spec366/DECISION-SPEC-366.md` item 8:
- settings and reminder choices: 39 of 39 mutants killed;
- reminders and quotation renewal: 52 of 52 killed, after three equivalent mutants were removed; a two-session run proves the lock;
- agenda, checklist, board, report and segments: the first run killed 134 of 210, so 39 assertions were added to test 223; the second run killed 206 of 206.

On the local stack at `proto366` over `57bd5f1` (the same payload is commit `9cf48ce` on branch `spec366`), 2026-12-21, item 8:
- the reset exits 0 and the full pgTAP suite passes 223 files and 4864 assertions;
- the DATABASE smoke passes at 93 tables with 82 catalog types and 690 values;
- the HTTP end-to-end check reports 86 passed and 0 failed;
- the web type check and lint exit 0 and 218 of 218 web unit tests pass;
- repository consistency reports only the missing contract file and RECOVER-1 before this contract and the Primary rows exist.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-21 at 08:34 UTC (`primary-preflight-read.log`):
- the ledger reads 295, `20261220130000`, `7cdaf2d3bdca0bcb8df8c2d60f5e0389`;
- 89 public tables; no migration at or after `20261221000000`; the four new tables, the new column and the new functions absent;
- 82 catalog types and 686 values; 319 role permissions;
- 0 rows in `tenants`, `quotations`, `bookings` and `booking_item_flight_segments`.

Recheck live at the deployment boundary.

Selected Version: SPEC-366; selected: the next unreserved number after SPEC-365, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Company settings and reminder choices | Tenant owners; every employee | WRITE | Test 221 proves both and their refusals. |
| Reminder engine, log and hourly job | Staff notifications; `pg_cron` | WRITE | Test 222 proves each kind, window and recipient; three existing jobs unchanged. |
| `ticketing_deadline_at` and `renew_quotation` | Ticketing staff; quotation senders | WRITE | Test 222 proves both; the column is nullable, so existing writers keep working. |
| Agenda, checklist, visa board, conversion report and segments | Staff, management and marketing | WRITE | Test 223 proves the reads as the caller and their refusals. |
| `VIEW_ADVANCED_DASHBOARDS` | Owner and ceo roles; PERM-1 and RPC-1 | WRITE | Test 186 holds the unenforced set at three; canon 28 already names the key. |
| Catalog values and event codes | Canon 25 to 27, web labels, test 187 | WRITE | 690 values, both languages labelled, 36 reserved event codes. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0; the web type check passes. |
| Public table count and surface registers | Tests 102 and 104 and the DATABASE smoke | WRITE | 93 tables; three invoker functions on the manifest table. |
| No-tenant refusals and the API surface | Tests 195 and 53 | WRITE | Ten new refusals and ten new endpoints. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 223 files and 4864 assertions. |
| Repository root tooling and the lockfiles | npm installs | UNAFFECTED | The root manifest and both lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | PERM-1 and RPC-1 updated, 93 of 93 disposition rows, a dated plan entry. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 27 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 26 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 28 | Step 29 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 26 | Step 27 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 27 | Step 28 | Step 29 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: `app.authorize`, the notification tables, the scheduled-job pattern of the lead SLA processor, the subscription write gate, the catalog-code triggers, `created_by` derivation and row-level security for the caller's reads.

Added Property: a staff reminder fires once per item and window to the employee who owns the work, unless that employee turned the kind off; only a holder of the settings key changes company settings; an employee changes only their own choices; the reads show only what the caller may already see; segments and the conversion report are read only by their key holders inside their tenant.

Causal Negative: each mutation of item 8 above fails its own test; with the migrations the three new tests pass.

Positive Test Design: a tenant owner saves settings; an employee mutes a kind; a due passport, visa, document, payment, ticketing deadline and quotation each produce one notification; a sent quotation is renewed; staff read the agenda, the checklist and the board; the owner reads the conversion report and saves a segment.

Negative Test Design:
- a second run in the same window sends nothing;
- a muted kind sends nothing to that employee;
- a caller with no active tenant is refused on every new client function (test 195);
- a member without the key is refused;
- another tenant's rows are not visible;
- `anon` is refused, and no client role reads the reminder log or runs the engine.

Non-Empty Population Obligation: Before testing the refusals, each new test creates the tenant, members, customers, bookings, quotations, documents and dates its refusals touch, and a second tenant where it tests tenancy.

Mutation Obligation: as item 8 above; every new refusal has a mutant that its test kills.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the three ledger rows, the four tables with their policies, indexes and triggers, the column, the hourly job and every new function;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261221090000_tenant_settings_and_reminder_choices.sql` contains `-- SPEC-366 (F2, extension items 5 and 2): the settings a company chooses for itself, and which reminders`; if so record Already Applied when its Git blob is 814703ef98b584bdef095d921ded1381cb84515f, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the company settings, each employee's reminder choices and three reminder kinds), and change nothing else:

   ```text
   -- SPEC-366 (F2, extension items 5 and 2): the settings a company chooses for itself, and which reminders
   -- each employee wants.
   --
   -- FOUND. Reminder lead days were fixed in code or absent, branded documents had no logo or licence number
   -- to print, and nobody could switch a kind of reminder off.
   --
   -- THE SHAPE.
   --   * tenant_settings: one row per tenant. No row means the defaults, so nothing is backfilled.
   --   * app.set_tenant_settings: the only writer, under MANAGE_TENANT_SETTINGS. It replaces the whole set.
   --   * user_reminder_preferences: one row per employee and kind. No row means the reminder is on.
   --   * app.set_my_reminder_preference: the caller's own row only; there is no user argument to forge.
   --   * Three new notification_type values, so a kind has one code in the choice, the notification and the job.
   --
   -- NOT CHANGED. The company name stays in public.tenants (name, legal_name) and the Hajj price cap in
   -- pilgrimage_price_caps: neither gets a second home here.

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   select null::uuid, 'notification_type', v.c, v.l, v.s, true, true
   from (values
       ('payment_due', 'Payment Due', 11),
       ('ticketing_deadline', 'Ticketing Deadline', 12),
       ('quotation_expiry', 'Quotation Expiry', 13)
   ) as v(c, l, s);

   create table public.tenant_settings (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       logo_path text,
       licence_number text,
       expiry_lead_days integer[] not null default '{90,30,7}',
       payment_lead_days integer not null default 7,
       quotation_lead_days integer not null default 2,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint tenant_settings_one_per_tenant_key unique (tenant_id),
       constraint tenant_settings_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint tenant_settings_logo_path_check check (logo_path is null or (btrim(logo_path) <> '' and length(logo_path) <= 500)),
       constraint tenant_settings_licence_number_check check (licence_number is null or (btrim(licence_number) <> '' and length(licence_number) <= 100)),
       constraint tenant_settings_expiry_lead_days_check check (
           array_ndims(expiry_lead_days) = 1
           and cardinality(expiry_lead_days) between 1 and 5
           and array_position(expiry_lead_days, null) is null
           and 1 <= all (expiry_lead_days)
           and 365 >= all (expiry_lead_days)),
       constraint tenant_settings_payment_lead_days_check check (payment_lead_days between 1 and 90),
       constraint tenant_settings_quotation_lead_days_check check (quotation_lead_days between 1 and 30)
   );
   comment on table public.tenant_settings is
       'One row per tenant: logo and licence number for branded documents, and reminder lead days. No row means the defaults. Written only by app.set_tenant_settings.';
   create index tenant_settings_created_by_idx on public.tenant_settings (tenant_id, created_by);

   create table public.user_reminder_preferences (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       user_id uuid not null,
       notification_type_code text not null,
       is_enabled boolean not null,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint user_reminder_preferences_one_per_kind_key unique (tenant_id, user_id, notification_type_code),
       constraint user_reminder_preferences_user_fkey foreign key (tenant_id, user_id)
           references public.users (tenant_id, id) on delete restrict,
       constraint user_reminder_preferences_kind_check check (notification_type_code in
           ('passport_expiry', 'document_expiry', 'payment_due', 'ticketing_deadline', 'quotation_expiry'))
   );
   comment on table public.user_reminder_preferences is
       'Which reminder kinds an employee switched on or off. No row means on. Written only by app.set_my_reminder_preference, for the caller.';

   create or replace function app.guard_tenant_settings_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if new.id is distinct from old.id
          or new.tenant_id is distinct from old.tenant_id
          or new.created_by is distinct from old.created_by
          or new.created_at is distinct from old.created_at then
           raise exception 'the tenant and origin of the settings cannot change' using errcode = '23514';
       end if;
       new.updated_at := now();
       return new;
   end;
   $$;
   revoke execute on function app.guard_tenant_settings_change() from public;

   create or replace function app.guard_reminder_preference_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if new.id is distinct from old.id
          or new.tenant_id is distinct from old.tenant_id
          or new.user_id is distinct from old.user_id
          or new.notification_type_code is distinct from old.notification_type_code
          or new.created_at is distinct from old.created_at then
           raise exception 'the employee and kind of a reminder choice cannot change' using errcode = '23514';
       end if;
       new.updated_at := now();
       return new;
   end;
   $$;
   revoke execute on function app.guard_reminder_preference_change() from public;

   create trigger tenant_settings_derive_created_by before insert or update on public.tenant_settings
       for each row execute function app.derive_created_by();
   create trigger tenant_settings_enforce_subscription_write_gate before insert or update or delete on public.tenant_settings
       for each row execute function app.enforce_subscription_write_gate();
   create trigger tenant_settings_guard_change before update on public.tenant_settings
       for each row execute function app.guard_tenant_settings_change();

   create trigger user_reminder_preferences_enforce_catalog_codes before insert or update on public.user_reminder_preferences
       for each row execute function app.enforce_catalog_codes('notification_type_code', 'notification_type');
   create trigger user_reminder_preferences_enforce_subscription_write_gate before insert or update or delete on public.user_reminder_preferences
       for each row execute function app.enforce_subscription_write_gate();
   create trigger user_reminder_preferences_guard_change before update on public.user_reminder_preferences
       for each row execute function app.guard_reminder_preference_change();

   alter table public.tenant_settings enable row level security;
   create policy tenant_read on public.tenant_settings for select to authenticated
       using (tenant_id = (select app.current_tenant_id()));
   revoke all on table public.tenant_settings from anon, authenticated;
   grant select on table public.tenant_settings to authenticated;

   alter table public.user_reminder_preferences enable row level security;
   create policy own_read on public.user_reminder_preferences for select to authenticated
       using (tenant_id = (select app.current_tenant_id()) and user_id = (select app.current_user_id()));
   revoke all on table public.user_reminder_preferences from anon, authenticated;
   grant select on table public.user_reminder_preferences to authenticated;

   create or replace function app.set_tenant_settings(
       p_logo_path text,
       p_licence_number text,
       p_expiry_lead_days integer[],
       p_payment_lead_days integer,
       p_quotation_lead_days integer
   )
   returns uuid
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_days integer[];
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_TENANT_SETTINGS');

       if p_expiry_lead_days is null or p_payment_lead_days is null or p_quotation_lead_days is null then
           raise exception 'the reminder lead days are required' using errcode = '22023';
       end if;
       -- Stored once each, longest first; a null inside the list survives to be refused by the check.
       select array_agg(d.day order by d.day desc nulls last) into v_days
       from (select distinct u.day from unnest(p_expiry_lead_days) as u(day)) as d;
       if v_days is null then
           raise exception 'at least one expiry reminder day is required' using errcode = '22023';
       end if;

       insert into public.tenant_settings as t
           (tenant_id, logo_path, licence_number, expiry_lead_days, payment_lead_days, quotation_lead_days)
       values
           (v_tenant, nullif(btrim(p_logo_path), ''), nullif(btrim(p_licence_number), ''), v_days, p_payment_lead_days, p_quotation_lead_days)
       on conflict on constraint tenant_settings_one_per_tenant_key do update
           set logo_path = excluded.logo_path,
               licence_number = excluded.licence_number,
               expiry_lead_days = excluded.expiry_lead_days,
               payment_lead_days = excluded.payment_lead_days,
               quotation_lead_days = excluded.quotation_lead_days
       returning t.id into v_id;
       return v_id;
   end;
   $$;
   revoke execute on function app.set_tenant_settings(text, text, integer[], integer, integer) from public, anon;
   grant execute on function app.set_tenant_settings(text, text, integer[], integer, integer) to authenticated;

   create or replace function app.set_my_reminder_preference(p_kind text, p_is_enabled boolean)
   returns uuid
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_user uuid := app.current_user_id();
       v_id uuid;
   begin
       if v_tenant is null or v_user is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       if p_kind is null or p_is_enabled is null then
           raise exception 'the reminder kind and the choice are required' using errcode = '22023';
       end if;

       insert into public.user_reminder_preferences as t (tenant_id, user_id, notification_type_code, is_enabled)
       values (v_tenant, v_user, p_kind, p_is_enabled)
       on conflict on constraint user_reminder_preferences_one_per_kind_key do update
           set is_enabled = excluded.is_enabled
       returning t.id into v_id;
       return v_id;
   end;
   $$;
   revoke execute on function app.set_my_reminder_preference(text, boolean) from public, anon;
   grant execute on function app.set_my_reminder_preference(text, boolean) to authenticated;

   create or replace function public.set_tenant_settings(
       p_logo_path text,
       p_licence_number text,
       p_expiry_lead_days integer[],
       p_payment_lead_days integer,
       p_quotation_lead_days integer
   )
   returns uuid
   language sql
   set search_path = ''
   as $$
       select app.set_tenant_settings(p_logo_path, p_licence_number, p_expiry_lead_days, p_payment_lead_days, p_quotation_lead_days);
   $$;
   revoke execute on function public.set_tenant_settings(text, text, integer[], integer, integer) from public, anon;
   grant execute on function public.set_tenant_settings(text, text, integer[], integer, integer) to authenticated;

   create or replace function public.set_my_reminder_preference(p_kind text, p_is_enabled boolean)
   returns uuid
   language sql
   set search_path = ''
   as $$
       select app.set_my_reminder_preference(p_kind, p_is_enabled);
   $$;
   revoke execute on function public.set_my_reminder_preference(text, boolean) from public, anon;
   grant execute on function public.set_my_reminder_preference(text, boolean) to authenticated;
   ```

   The resulting file's Git blob is 814703ef98b584bdef095d921ded1381cb84515f.

2. Check whether `supabase/migrations/20261221100000_reminder_engine_and_quotation_renewal.sql` contains `-- SPEC-366 (F2, plan rows 1, 9, 12, 13): staff are reminded before a date costs them something, once per window.`; if so record Already Applied when its Git blob is 9752803b7bebc440fd33aa8acdab0ffffc9e1885, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the hourly staff reminder engine, the ticketing deadline and quotation renewal), and change nothing else:

   ```text
   -- SPEC-366 (F2, plan rows 1, 9, 12, 13): staff are reminded before a date costs them something, once per window.
   --
   -- FOUND. app.expiring_documents lists what expires, but only for a person who opens the screen; nothing reminds
   -- anyone of a passport, a visa, a payment due before travel, a ticketing deadline or a quotation about to lapse.
   -- A flight segment had no place for its ticketing deadline, and a sent quotation could not be given more time.
   --
   -- THE SHAPE.
   --   * app.reminders_due(): every reminder that is due now, as rows. It reads; it writes nothing.
   --   * app.process_reminders(): hourly. Per row: one staff notification with a pending email delivery per recipient,
   --     and one reminder_log row. The log's unique key is what makes a reminder fire once.
   --   * The window key carries the date itself, so a renewed passport, a moved due date or a renewed quotation is
   --     reminded again, and a date first met inside a late window fires that window only.
   --   * Recipients: the active owner of the work; if there is none, the active managers of its branch or department;
   --     if there is none, the reminder is recorded as deferred work and retried by the next pass.
   --   * app.renew_quotation(): a later validity date on a sent quotation, under SEND_QUOTATION.
   --
   -- NOT DONE. Nothing is sent to a customer.

   -- The one new event.
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   values (null, 'event_type', 'quotation_renewed', 'Quotation Renewed', 942, true, true);

   alter table public.booking_item_flight_segments
       add column ticketing_deadline_at timestamptz,
       add constraint booking_item_flight_segments_ticketing_deadline_check
           check (ticketing_deadline_at is null or ticketing_deadline_at <= departs_at);
   comment on column public.booking_item_flight_segments.ticketing_deadline_at is
       'When the airline drops the reservation unless a ticket is issued. Staff are reminded 48 and 24 hours before, while no ticket number is stored.';

   create table public.reminder_log (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       notification_type_code text not null,
       entity_type text not null,
       entity_id uuid not null,
       window_key text not null,
       recipient_count integer not null,
       created_at timestamptz not null default now(),
       constraint reminder_log_once_per_window_key unique (tenant_id, notification_type_code, entity_type, entity_id, window_key),
       constraint reminder_log_recipient_count_check check (recipient_count >= 0)
   );
   comment on table public.reminder_log is
       'Which reminder was handled for which window, so it fires once. recipient_count 0 means every recipient had switched the kind off. Written only by app.process_reminders.';

   create trigger reminder_log_enforce_catalog_codes before insert or update on public.reminder_log
       for each row execute function app.enforce_catalog_codes('notification_type_code', 'notification_type');
   create trigger reminder_log_enforce_entity_reference before insert or update on public.reminder_log
       for each row execute function app.enforce_entity_reference('entity_type', 'entity_id');
   create trigger reminder_log_enforce_subscription_write_gate before insert or update or delete on public.reminder_log
       for each row execute function app.enforce_subscription_write_gate();

   alter table public.reminder_log enable row level security;
   create policy platform_only on public.reminder_log for all to authenticated using (false) with check (false);
   revoke all on table public.reminder_log from anon, authenticated;

   create or replace function app.reminders_due()
   returns table (
       tenant_id uuid,
       kind text,
       entity_type text,
       entity_id uuid,
       window_key text,
       title text,
       body text,
       owner_ids uuid[],
       branch_id uuid,
       department_id uuid
   )
   language sql
   stable
   security definer
   set search_path = ''
   as $$
       with clock as (
           select (now() at time zone 'Africa/Cairo')::date as today
       ), cfg as (
           select t.id as tenant_id,
                  coalesce(s.expiry_lead_days, '{90,30,7}'::integer[]) as expiry_days,
                  coalesce(s.payment_lead_days, 7) as payment_days,
                  coalesce(s.quotation_lead_days, 2) as quotation_days
           from public.tenants t
           left join public.tenant_settings s on s.tenant_id = t.id
       ), open_booking as (
           select b.id, b.tenant_id, b.booking_reference, b.travel_start_date, b.owner_user_id,
                  coalesce(b.owner_branch_id, b.branch_id) as branch_id,
                  coalesce(b.owner_department_id, b.department_id) as department_id
           from public.bookings b
           where not b.is_archived
             and b.booking_status_code not in ('completed', 'cancelled', 'void', 'refunded')
       ), open_item as (
           select bi.id, bi.tenant_id, bi.booking_id, coalesce(bi.owner_user_id, b.owner_user_id) as owner_user_id,
                  b.booking_reference, b.travel_start_date,
                  coalesce(bi.owner_branch_id, b.branch_id) as branch_id,
                  coalesce(bi.owner_department_id, b.department_id) as department_id
           from public.booking_items bi
           join open_booking b on b.id = bi.booking_id and b.tenant_id = bi.tenant_id
           where not bi.is_archived and bi.base_status_code not in ('completed', 'cancelled', 'no_show')
       ), traveller as (
           select p.id, p.tenant_id, p.full_name, p.passport_expiry_date, p.visa_expiry_date,
                  coalesce(o.branch_id, p.branch_id, cu.branch_id) as branch_id,
                  o.owner_ids, o.owner_ids is not null as is_travelling
           from public.passengers p
           left join public.customers cu on cu.id = p.customer_id and cu.tenant_id = p.tenant_id
           left join lateral (
               select array_agg(distinct i.owner_user_id) as owner_ids,
                      (array_agg(i.branch_id order by i.travel_start_date, i.id))[1] as branch_id
               from public.booking_item_passengers bp
               join open_item i on i.id = bp.booking_item_id and i.tenant_id = bp.tenant_id
               where bp.passenger_id = p.id and bp.tenant_id = p.tenant_id
           ) o on true
           where not p.is_archived
       ), dated as (
           select t.tenant_id, 'passport_expiry' as kind, 'passenger' as entity_type, t.id as entity_id,
                  t.passport_expiry_date as due_on, 'Passport expiring' as title,
                  'The passport of ' || t.full_name as subject,
                  t.owner_ids, t.branch_id, null::uuid as department_id
           from traveller t
           where t.passport_expiry_date is not null
           union all
           -- A visa matters only while its holder is still travelling; most lapse by themselves after the trip.
           select t.tenant_id, 'document_expiry', 'passenger', t.id, v.due_on, 'Visa expiring',
                  'The visa of ' || t.full_name, t.owner_ids, t.branch_id, null::uuid
           from traveller t
           cross join lateral (
               select t.visa_expiry_date as due_on
               union
               select a.expires_on
               from public.booking_item_visa_applications a
               join open_item i on i.id = a.booking_item_id and i.tenant_id = a.tenant_id
               where a.passenger_id = t.id and a.tenant_id = t.tenant_id and a.is_active
           ) v
           where t.is_travelling and v.due_on is not null
           union all
           -- A confidential document is named by nothing but its existence.
           select d.tenant_id, 'document_expiry', 'document', d.id, (d.expires_at at time zone 'Africa/Cairo')::date,
                  'Document expiring',
                  case when d.is_confidential then 'A confidential document' else 'The document ' || d.title end,
                  array[d.created_by], l.branch_id, l.department_id
           from public.documents d
           left join lateral (
               select coalesce(b.owner_branch_id, b.branch_id, p.branch_id, cu.branch_id) as branch_id,
                      coalesce(b.owner_department_id, b.department_id) as department_id
               from public.document_links k
               left join public.booking_items bi on bi.id = k.booking_item_id and bi.tenant_id = k.tenant_id
               left join public.bookings b on b.id = coalesce(k.booking_id, bi.booking_id) and b.tenant_id = k.tenant_id
               left join public.passengers p on p.id = k.passenger_id and p.tenant_id = k.tenant_id
               left join public.customers cu on cu.id = p.customer_id and cu.tenant_id = p.tenant_id
               where k.document_id = d.id and k.tenant_id = d.tenant_id
                 and (b.id is not null or p.id is not null)
               order by b.id nulls last, p.id
               limit 1
           ) l on true
           where not d.is_archived and d.lifecycle_status_code = 'active' and d.expires_at is not null
       ), owed as (
           select i.id, i.tenant_id, i.booking_id, i.customer_id, i.invoice_number, i.due_date, i.currency_code, i.created_by,
                  i.total_amount - coalesce((
                      select sum(coalesce(a.allocated_amount_invoice_currency, a.allocated_amount))
                      from public.payment_allocations a
                      where a.tenant_id = i.tenant_id and a.invoice_id = i.id), 0) as outstanding
           from public.invoices i
           where i.voided_at is null and not i.is_archived
             and i.status_code in ('issued', 'partially_paid', 'overdue')
       )
       -- Passports, visas and documents: the smallest lead-day window that the date has reached.
       select d.tenant_id, d.kind, d.entity_type, d.entity_id, d.due_on || '/' || w.lead_day,
              d.title, d.subject || ' expires on ' || d.due_on || '.',
              d.owner_ids, d.branch_id, d.department_id
       from dated d
       cross join clock c
       join cfg on cfg.tenant_id = d.tenant_id
       cross join lateral (
           select min(u.lead_day) as lead_day
           from unnest(cfg.expiry_days) as u(lead_day)
           where d.due_on - c.today <= u.lead_day
       ) w
       where d.due_on >= c.today and w.lead_day is not null
       union all
       select o.tenant_id, 'payment_due', 'invoice', o.id, o.due_date::text, 'Payment due',
              'Invoice ' || o.invoice_number || ' has ' || to_char(o.outstanding, 'FM999,999,999,999,990.00') || ' '
                  || o.currency_code || ' outstanding, due on ' || o.due_date || '.',
              array[coalesce(b.owner_user_id, o.created_by)],
              coalesce(b.owner_branch_id, b.branch_id, cu.branch_id), coalesce(b.owner_department_id, b.department_id)
       from owed o
       cross join clock c
       join cfg on cfg.tenant_id = o.tenant_id
       join public.customers cu on cu.id = o.customer_id and cu.tenant_id = o.tenant_id
       left join public.bookings b on b.id = o.booking_id and b.tenant_id = o.tenant_id
       where o.outstanding > 0 and o.due_date between c.today and c.today + cfg.payment_days
       union all
       -- Travel is close and money is still open. One line per currency: amounts are never added across currencies.
       select b.tenant_id, 'payment_due', 'booking', b.id, b.travel_start_date::text, 'Unpaid balance before travel',
              'Booking ' || b.booking_reference || ' travels on ' || b.travel_start_date || ' with '
                  || m.balances || ' outstanding.',
              array[b.owner_user_id], b.branch_id, b.department_id
       from open_booking b
       cross join clock c
       join cfg on cfg.tenant_id = b.tenant_id
       cross join lateral (
           select string_agg(to_char(x.amount, 'FM999,999,999,999,990.00') || ' ' || x.currency_code, ' and '
                             order by x.currency_code) as balances
           from (select o.currency_code, sum(o.outstanding) as amount
                 from owed o
                 where o.booking_id = b.id and o.tenant_id = b.tenant_id and o.outstanding > 0
                 group by o.currency_code) x
       ) m
       where m.balances is not null and b.travel_start_date between c.today and c.today + cfg.payment_days
       union all
       -- One reminder per booking item and deadline, however many segments and travellers share it.
       select i.tenant_id, 'ticketing_deadline', 'booking_item', i.id,
              extract(epoch from g.ticketing_deadline_at)::bigint || '/' || w.hours,
              'Ticketing deadline',
              'Booking ' || i.booking_reference || ' has ' || g.segments || ' flight segment(s) without a ticket number. The deadline is '
                  || to_char(g.ticketing_deadline_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time.',
              array[i.owner_user_id], i.branch_id, i.department_id
       from (
           select s.tenant_id, s.booking_item_id, s.ticketing_deadline_at, count(*) as segments
           from public.booking_item_flight_segments s
           where s.is_active and s.ticket_number is null
             and s.ticketing_deadline_at > now() and s.ticketing_deadline_at <= now() + interval '48 hours'
           group by s.tenant_id, s.booking_item_id, s.ticketing_deadline_at
       ) g
       join open_item i on i.id = g.booking_item_id and i.tenant_id = g.tenant_id
       cross join lateral (
           select case when g.ticketing_deadline_at <= now() + interval '24 hours' then 24 else 48 end as hours
       ) w
       union all
       select q.tenant_id, 'quotation_expiry', 'quotation', q.id, extract(epoch from q.valid_until)::bigint::text,
              'Quotation expiring',
              'Quotation ' || q.quotation_number || ' is valid until '
                  || to_char(q.valid_until at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || ' Cairo time and has no answer yet.',
              array[q.owner_user_id], q.owner_branch_id, q.owner_department_id
       from public.quotations q
       cross join clock c
       join cfg on cfg.tenant_id = q.tenant_id
       where not q.is_archived and q.quotation_status_code = 'sent' and q.valid_until > now()
         and (q.valid_until at time zone 'Africa/Cairo')::date <= c.today + cfg.quotation_days;
   $$;
   revoke execute on function app.reminders_due() from public, anon, authenticated;
   grant execute on function app.reminders_due() to service_role;
   comment on function app.reminders_due() is
       'Every staff reminder due now, for all tenants, whether or not it was already handled. Read only by app.process_reminders.';

   create or replace function app.process_reminders()
   returns integer
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       r record;
       v_users uuid[];
       v_sent integer;
       v_done integer := 0;
   begin
       -- One pass at a time: pg_cron starts the next run even while this one is still working.
       if not pg_try_advisory_xact_lock(hashtextextended('app.process_reminders', 0)) then
           return 0;
       end if;

       for r in
           select d.* from app.reminders_due() d
           where not exists (
               select 1 from public.reminder_log l
               where l.tenant_id = d.tenant_id and l.notification_type_code = d.kind
                 and l.entity_type = d.entity_type and l.entity_id = d.entity_id and l.window_key = d.window_key)
           order by d.tenant_id, d.kind, d.entity_id, d.window_key
       loop
           -- A lapsed tenant is deferred, not failed: a later pass picks the reminder up while it is still due.
           if not app.subscription_allows_write(r.tenant_id) then
               continue;
           end if;

           begin
               v_users := array(
                   select u.id from public.users u
                   where u.tenant_id = r.tenant_id and u.is_active and u.id = any (r.owner_ids));
               if cardinality(v_users) = 0 then
                   v_users := array(
                       select u.id
                       from app.lead_responsible_managers(r.tenant_id, r.branch_id, r.department_id, null) as m(user_id)
                       join public.users u on u.id = m.user_id and u.tenant_id = r.tenant_id
                       where u.is_active);
               end if;

               if cardinality(v_users) = 0 then
                   perform app.record_job_finding('process_reminders/' || r.kind, 'item_deferred', r.tenant_id,
                       r.entity_type, r.entity_id, null, null,
                       'a reminder is due but its work has no active owner and its branch has no active manager');
                   continue;
               end if;

               with told as (
                   insert into public.notifications (tenant_id, target_user_id, notification_type_code, title, body,
                                                     related_entity_type, related_entity_id)
                   select r.tenant_id, u.id, r.kind, r.title, r.body, r.entity_type, r.entity_id
                   from unnest(v_users) as u(id)
                   where not exists (
                       select 1 from public.user_reminder_preferences p
                       where p.tenant_id = r.tenant_id and p.user_id = u.id
                         and p.notification_type_code = r.kind and not p.is_enabled)
                   returning id
               )
               insert into public.notification_deliveries (tenant_id, notification_id, channel_code, delivery_status_code)
               select r.tenant_id, told.id, 'email', 'pending' from told;
               get diagnostics v_sent = row_count;

               insert into public.reminder_log (tenant_id, notification_type_code, entity_type, entity_id, window_key, recipient_count)
               values (r.tenant_id, r.kind, r.entity_type, r.entity_id, r.window_key, v_sent);

               if r.kind in ('passport_expiry', 'document_expiry') then
                   perform app.record_event(r.tenant_id,
                       case r.kind when 'passport_expiry' then 'passenger_passport_expiry_warning' else 'document_expiry_warning' end,
                       r.entity_type, r.entity_id, null, null, null, null,
                       jsonb_build_object('window', r.window_key, 'recipient_count', v_sent), 'warning');
               end if;
               v_done := v_done + 1;
           exception when others then
               perform app.record_job_finding('process_reminders/' || r.kind, 'item_failed', r.tenant_id,
                   r.entity_type, r.entity_id, null, sqlstate, sqlerrm);
           end;
       end loop;

       -- What this pass did not record again was handled, or is no longer due.
       update public.scheduled_job_findings f
       set resolved_at = now(), resolution_note = 'a later pass handled this reminder, or it is no longer due'
       where f.job_name like 'process\_reminders/%' and f.resolved_at is null and f.last_seen_at < now();

       return v_done;
   end;
   $$;
   revoke execute on function app.process_reminders() from public, anon, authenticated;
   grant execute on function app.process_reminders() to service_role;

   do $$
   begin
       if exists (select 1 from cron.job where jobname = 'staff-reminders') then
           perform cron.unschedule('staff-reminders');
       end if;
       perform cron.schedule('staff-reminders', '5 * * * *', 'select app.process_reminders()');
   end;
   $$;

   create or replace function app.renew_quotation(p_quotation_id uuid, p_valid_until timestamptz)
   returns uuid
   language plpgsql
   volatile
   set search_path = ''
   as $$
   declare
       v_tenant uuid := app.current_tenant_id();
       v_q record;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       select * into v_q from public.quotations q
       where q.id = p_quotation_id and q.tenant_id = v_tenant
       for update;
       if not found then
           raise exception 'quotation is not in your tenant' using errcode = 'P0001';
       end if;
       perform app.authorize('SEND_QUOTATION');
       if v_q.quotation_status_code <> 'sent' then
           raise exception 'only a sent quotation can be renewed, this one is %', v_q.quotation_status_code using errcode = '23514';
       end if;
       if p_valid_until is null or not isfinite(p_valid_until) or p_valid_until <= now() or p_valid_until <= v_q.valid_until then
           raise exception 'the new validity must be a future date later than the current one' using errcode = '22023';
       end if;

       update public.quotations set valid_until = p_valid_until where id = p_quotation_id and tenant_id = v_tenant;
       perform app.record_event(v_tenant, 'quotation_renewed', 'quotation', p_quotation_id, app.current_user_id(),
           v_q.quotation_status_code, v_q.quotation_status_code, null,
           jsonb_build_object('quotation_number', v_q.quotation_number, 'previous_valid_until', v_q.valid_until,
                              'valid_until', p_valid_until), 'info');
       return p_quotation_id;
   end;
   $$;
   revoke execute on function app.renew_quotation(uuid, timestamptz) from public, anon;
   grant execute on function app.renew_quotation(uuid, timestamptz) to authenticated;

   create or replace function public.renew_quotation(p_quotation_id uuid, p_valid_until timestamptz)
   returns uuid
   language sql
   set search_path = ''
   as $$
       select app.renew_quotation(p_quotation_id, p_valid_until);
   $$;
   revoke execute on function public.renew_quotation(uuid, timestamptz) from public, anon;
   grant execute on function public.renew_quotation(uuid, timestamptz) to authenticated;
   ```

   The resulting file's Git blob is 9752803b7bebc440fd33aa8acdab0ffffc9e1885.

3. Check whether `supabase/migrations/20261221110000_agenda_checklist_visa_board_conversion_and_segments.sql` contains `-- SPEC-366 (F2, extension items 4, 7, 8, 14 and 15): the staff agenda, the departure checklist, the visa board,`; if so record Already Applied when its Git blob is dfa3af0a59657de4b023c2d0eaef728bf3e1eeed, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the staff agenda, the departure checklist, the visa board, the lead conversion report and customer segments), and change nothing else:

   ```text
   -- SPEC-366 (F2, extension items 4, 7, 8, 14 and 15): the staff agenda, the departure checklist, the visa board,
   -- the lead conversion report and customer segments.
   --
   -- FOUND. Tasks, travel dates, deadlines and expiries each sit in their own table: nobody could see one day of
   -- work, or what a booking still lacks before it travels. No report joins a lead to the money it brought, and
   -- a campaign had no way to say "families who went to Saudi Arabia in spring".
   --
   -- THE SHAPE.
   --   * Four read functions (agenda, checklist, visa board, conversion report). All run as the caller, so row
   --     level security decides what is seen. They return codes and data, never sentences: the screen translates.
   --   * customer_segments holds the question, not the answer: app.segment_customers asks it again each time, so
   --     a list never goes stale. Nothing is sent to a customer from here.
   --   * Dates are Cairo dates. Amounts of different currencies are never added together.
   --
   -- PERMISSIONS. The conversion report is the first advanced dashboard, so VIEW_ADVANCED_DASHBOARDS gets its first
   -- holders: owner and ceo, on a plan with advanced_dashboards. Segments use MANAGE_MARKETING_CAMPAIGN, because an
   -- employee sees only part of the bookings and would get a wrong list.

   insert into public.role_permissions (role_id, permission_id)
   select r.id, p.id
   from public.roles r
   cross join public.permissions p
   where r.code in ('owner', 'ceo')
     and p.key = 'VIEW_ADVANCED_DASHBOARDS'
   on conflict do nothing;

   -- ---------------------------------------------------------------------------------------------------------------
   -- What a booking still lacks before it travels.
   -- ---------------------------------------------------------------------------------------------------------------
   create or replace function app.booking_departure_checklist(p_booking_id uuid)
   returns table (
       check_code text,
       is_ok boolean,
       reason_code text,
       booking_item_id uuid,
       passenger_id uuid,
       passenger_name text,
       reference text,
       relevant_on date,
       amount numeric,
       currency_code text
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_start date;
       v_end date;
       v_destination text;
       v_return date;
       v_items uuid[];
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       select b.travel_start_date, b.travel_end_date, b.destination_country_code into v_start, v_end, v_destination
       from public.bookings b
       where b.id = p_booking_id and b.tenant_id = v_tenant;
       if not found then
           raise exception 'booking is not in your tenant' using errcode = 'P0001';
       end if;

       select coalesce(array_agg(i.id), '{}') into v_items
       from public.booking_items i
       where i.booking_id = p_booking_id and i.tenant_id = v_tenant and not i.is_archived
         and i.base_status_code not in ('cancelled', 'no_show');

       -- The last day of the trip that anything in the file states.
       v_return := greatest(v_start, v_end,
           (select max((s.departs_at at time zone 'Africa/Cairo')::date) from public.booking_item_flight_segments s
            where s.booking_item_id = any (v_items) and s.is_active),
           (select max(h.check_out_on) from public.booking_item_hotel_stays h
            where h.booking_item_id = any (v_items) and h.is_active));

       return query
       with traveller as (
           select ip.booking_item_id as item_id, ip.passenger_id as pax_id
           from public.booking_item_passengers ip where ip.booking_item_id = any (v_items)
           union
           select s.booking_item_id, s.passenger_id
           from public.booking_item_flight_segments s
           where s.booking_item_id = any (v_items) and s.is_active and s.passenger_id is not null
           union
           select v.booking_item_id, v.passenger_id
           from public.booking_item_visa_applications v where v.booking_item_id = any (v_items) and v.is_active
       ),
       passport as (
           -- A passenger the caller may not open is reported as such, never as fine.
           select t.pax_id, p.full_name, p.passport_expiry_date as expiry,
                  case when p.id is null then 'not_visible'
                       -- An Egyptian travelling inside Egypt needs no passport.
                       when v_destination = 'EG' and p.nationality_code = 'EG' then null
                       when p.passport_expiry_date is null then 'missing'
                       when v_return is null then 'no_return_date'
                       when p.passport_expiry_date < (v_return + interval '6 months')::date then 'expires_early'
                  end as reason
           from (select distinct x.pax_id from traveller x) t
           left join public.passengers p on p.id = t.pax_id
       ),
       visa as (
           -- Every passenger of a visa item, with the one live application the database allows for them.
           select n.item_id, n.pax_id, p.full_name, v.application_reference as ref, v.expires_on as expiry,
                  case when n.pax_id is null then 'no_passenger'
                       when v.id is null then 'no_application'
                       when v.issued_on is not null and v.expires_on < d.needed_on then 'expires_before_travel'
                       when v.issued_on is not null then null
                       when v.submitted_on is not null then 'awaiting_issue'
                       else 'not_submitted'
                  end as reason
           from (select i.id as item_id, t.pax_id
                 from public.booking_items i
                 left join traveller t on t.item_id = i.id
                 where i.id = any (v_items) and i.service_type_code = 'visa'
                 union
                 select a.booking_item_id, a.passenger_id
                 from public.booking_item_visa_applications a where a.booking_item_id = any (v_items) and a.is_active) n
           cross join (select coalesce(v_start, (now() at time zone 'Africa/Cairo')::date) as needed_on) d
           left join public.passengers p on p.id = n.pax_id
           left join public.booking_item_visa_applications v
                  on v.booking_item_id = n.item_id and v.passenger_id = n.pax_id and v.is_active
       ),
       invoice as (
           select i.currency_code as cur,
                  i.total_amount - coalesce((select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount))
                                             from public.payment_allocations pa where pa.invoice_id = i.id), 0) as owed
           from public.invoices i
           where i.tenant_id = v_tenant and i.voided_at is null and not i.is_archived
             and i.status_code not in ('draft', 'voided')
             and (i.booking_id = p_booking_id
                  or i.booking_item_id in (select bi.id from public.booking_items bi where bi.booking_id = p_booking_id))
       ),
       line as (
           select 1 as ord, 'passport'::text as code, x.reason, null::uuid as item_id, x.pax_id, x.full_name,
                  null::text as ref, x.expiry as d, null::numeric as amt, null::text as cur
           from passport x
           union all
           select 1, 'passport', 'no_passenger', null, null, null, null, null, null, null
           where not exists (select 1 from traveller)
           union all
           select 2, 'visa', x.reason, x.item_id, x.pax_id, x.full_name, x.ref, x.expiry, null, null
           from visa x
           union all
           select 3, 'ticket', case when s.ticket_number is null then 'no_ticket' end, s.booking_item_id, s.passenger_id, p.full_name,
                  s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code,
                  (s.departs_at at time zone 'Africa/Cairo')::date, null, null
           from public.booking_item_flight_segments s
           left join public.passengers p on p.id = s.passenger_id
           where s.booking_item_id = any (v_items) and s.is_active
           union all
           select 3, 'ticket', 'no_segment', i.id, null, null, null, null, null, null
           from public.booking_items i
           where i.id = any (v_items) and i.service_type_code = 'flight_ticket'
             and not exists (select 1 from public.booking_item_flight_segments s where s.booking_item_id = i.id and s.is_active)
           union all
           select 4, 'balance', case when sum(x.owed) > 0 then 'outstanding' end, null, null, null, null, null, sum(x.owed), x.cur
           from invoice x group by x.cur
           union all
           select 4, 'balance', 'no_invoice', null, null, null, null, null, null, null
           where not exists (select 1 from invoice)
       )
       select l.code, l.reason is null, l.reason, l.item_id, l.pax_id, l.full_name, l.ref, l.d, l.amt, l.cur
       from line l
       order by l.ord, l.full_name nulls last, l.d nulls last, l.ref, l.cur, l.item_id, l.pax_id;
   end;
   $$;
   revoke execute on function app.booking_departure_checklist(uuid) from public, anon;
   grant execute on function app.booking_departure_checklist(uuid) to authenticated;

   -- ---------------------------------------------------------------------------------------------------------------
   -- One list of everything that falls on a day.
   -- ---------------------------------------------------------------------------------------------------------------
   create or replace function app.staff_agenda(p_from date, p_to date)
   returns table (
       agenda_on date,
       starts_at timestamptz,
       kind text,
       title text,
       reference text,
       entity_type text,
       entity_id uuid,
       booking_id uuid,
       amount numeric,
       currency_code text,
       open_checks integer
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_today date := (now() at time zone 'Africa/Cairo')::date;
       v_lo timestamptz;
       v_hi timestamptz;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 61 then
           raise exception 'the agenda needs a first and a last day, at most 62 days in all' using errcode = '22023';
       end if;
       -- The window as instants: from the first Cairo midnight up to, not including, the one after the last day.
       v_lo := p_from::timestamp at time zone 'Africa/Cairo';
       v_hi := (p_to + 1)::timestamp at time zone 'Africa/Cairo';

       return query
       with live_booking as (
           select b.id, b.title, b.booking_reference, b.travel_start_date, b.travel_end_date, b.booking_status_code
           from public.bookings b
           where b.tenant_id = v_tenant and not b.is_archived and b.booking_status_code not in ('cancelled', 'void', 'refunded')
       ),
       live_item as (
           select i.id, b.id as booking_id, b.booking_reference
           from public.booking_items i
           join live_booking b on b.id = i.booking_id
           where i.tenant_id = v_tenant and not i.is_archived and i.base_status_code not in ('cancelled', 'no_show')
       ),
       entry as (
           select null::date as d, t.due_at as ts, 'task_due'::text as k, t.title as ttl, null::text as ref,
                  'task'::text as et, t.id as eid, null::uuid as bid, null::numeric as amt, null::text as cur, null::integer as checks
           from public.tasks t
           where t.tenant_id = v_tenant and not t.is_archived and t.task_status_code in ('open', 'in_progress', 'overdue')
             and t.due_at >= v_lo and t.due_at < v_hi
           union all
           select b.travel_start_date, null, 'booking_start', b.title, b.booking_reference, 'booking', b.id, b.id, null, null,
                  -- Counted only while there is still time to act.
                  case when b.travel_start_date >= v_today and b.booking_status_code <> 'completed' then
                      (select count(*)::integer from app.booking_departure_checklist(b.id) c where not c.is_ok) end
           from live_booking b where b.travel_start_date between p_from and p_to
           union all
           select b.travel_end_date, null, 'booking_end', b.title, b.booking_reference, 'booking', b.id, b.id, null, null, null
           from live_booking b where b.travel_end_date between p_from and p_to
           union all
           -- One line per flight of a booking, however many passengers are on it.
           select null, f.departs_at, case when f.is_return then 'flight_return' else 'flight_departure' end,
                  f.airline_code || f.flight_number || ' ' || f.origin_airport_code || '-' || f.destination_airport_code,
                  f.booking_reference, 'booking', f.booking_id, f.booking_id, null, null, null
           from (
               select distinct s.departs_at, s.airline_code, s.flight_number, s.origin_airport_code, s.destination_airport_code,
                      i.booking_reference, i.booking_id,
                      -- Going back to an airport the same traveller left earlier on this booking.
                      exists (select 1 from public.booking_item_flight_segments o
                              join live_item oi on oi.id = o.booking_item_id
                              where oi.booking_id = i.booking_id and o.is_active
                                and o.passenger_id is not distinct from s.passenger_id
                                and o.departs_at < s.departs_at
                                and o.origin_airport_code = s.destination_airport_code) as is_return
               from public.booking_item_flight_segments s
               join live_item i on i.id = s.booking_item_id
               where s.is_active and s.departs_at >= v_lo and s.departs_at < v_hi
           ) f
           union all
           select h.day, null, h.k, h.hotel_name, i.booking_reference, 'booking', i.booking_id, i.booking_id, null, null, null
           from (
               select s.booking_item_id, s.hotel_name, e.k, e.day
               from public.booking_item_hotel_stays s
               cross join lateral (values ('hotel_check_in', s.check_in_on), ('hotel_check_out', s.check_out_on)) as e(k, day)
               where s.is_active and e.day between p_from and p_to
           ) h
           join live_item i on i.id = h.booking_item_id
           union all
           select null, l.pickup_at, 'transfer', l.pickup_location || ' - ' || l.dropoff_location, i.booking_reference,
                  'booking', i.booking_id, i.booking_id, null, null, null
           from public.booking_item_transfer_legs l
           join live_item i on i.id = l.booking_item_id
           where l.is_active and l.pickup_at >= v_lo and l.pickup_at < v_hi
           union all
           select distinct null::date, s.ticketing_deadline_at, 'ticketing_deadline',
                  s.airline_code || s.flight_number || ' ' || s.origin_airport_code || '-' || s.destination_airport_code,
                  i.booking_reference, 'booking', i.booking_id, i.booking_id, null::numeric, null::text, null::integer
           from public.booking_item_flight_segments s
           join live_item i on i.id = s.booking_item_id
           where s.is_active and s.ticket_number is null and s.ticketing_deadline_at >= v_lo and s.ticketing_deadline_at < v_hi
           union all
           select p.passport_expiry_date, null, 'passport_expiry', p.full_name, null, 'passenger', p.id, null, null, null, null
           from public.passengers p
           where p.tenant_id = v_tenant and not p.is_archived and p.passport_expiry_date between p_from and p_to
           union all
           -- The date on the passenger and the one on an application are often the same visa: one line per date.
           select v.day, null, 'visa_expiry', p.full_name, null, 'passenger', p.id, null, null, null, null
           from (
               select x.id as pax_id, x.visa_expiry_date as day from public.passengers x where x.tenant_id = v_tenant
               union
               select a.passenger_id, a.expires_on
               from public.booking_item_visa_applications a
               join live_item i on i.id = a.booking_item_id
               where a.is_active
           ) v
           join public.passengers p on p.id = v.pax_id and not p.is_archived
           where v.day between p_from and p_to
           union all
           select (d.expires_at at time zone 'Africa/Cairo')::date, null, 'document_expiry', d.title, null, 'document', d.id, null, null, null, null
           from public.documents d
           where d.tenant_id = v_tenant and not d.is_archived and d.lifecycle_status_code = 'active'
             and d.expires_at >= v_lo and d.expires_at < v_hi
           union all
           select i.due_date, null, 'payment_due', c.full_name, i.invoice_number, 'invoice', i.id, i.booking_id, o.owed, i.currency_code, null
           from public.invoices i
           left join public.customers c on c.id = i.customer_id
           cross join lateral (
               select i.total_amount - coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) as owed
               from public.payment_allocations pa where pa.invoice_id = i.id) o
           where i.tenant_id = v_tenant and not i.is_archived and i.voided_at is null
             and i.status_code in ('issued', 'partially_paid', 'overdue')
             and i.due_date between p_from and p_to and o.owed > 0
           union all
           select null, q.valid_until, 'quotation_expiry', c.full_name, q.quotation_number, 'quotation', q.id, null, null, null, null
           from public.quotations q
           left join public.customers c on c.id = q.customer_id
           where q.tenant_id = v_tenant and not q.is_archived and q.quotation_status_code = 'sent'
             and q.valid_until >= v_lo and q.valid_until < v_hi
           union all
           -- Somebody born on 29 February is greeted on the 28th in a common year.
           select g.day::date, null, 'birthday', p.full_name, null, 'passenger', p.id, null, null, null, null
           from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as g(day)
           join public.passengers p
             on p.date_of_birth < g.day::date
            and (to_char(p.date_of_birth, 'MMDD') = to_char(g.day, 'MMDD')
                 or (to_char(p.date_of_birth, 'MMDD') = '0229' and to_char(g.day, 'MMDD') = '0228'
                     and to_char(g.day + interval '1 day', 'MMDD') = '0301'))
           where p.tenant_id = v_tenant and not p.is_archived
       )
       select coalesce(e.d, (e.ts at time zone 'Africa/Cairo')::date), e.ts, e.k, e.ttl, e.ref, e.et, e.eid, e.bid, e.amt, e.cur, e.checks
       from entry e
       order by 1, e.ts nulls first, e.k, e.ttl, e.ref, e.eid;
   end;
   $$;
   revoke execute on function app.staff_agenda(date, date) from public, anon;
   grant execute on function app.staff_agenda(date, date) to authenticated;

   -- ---------------------------------------------------------------------------------------------------------------
   -- Every visa application still in work, with how long it has waited.
   -- ---------------------------------------------------------------------------------------------------------------
   create or replace function app.visa_application_board(p_branch_id uuid default null)
   returns table (
       visa_application_id uuid,
       board_status text,
       days_waiting integer,
       booking_id uuid,
       booking_reference text,
       booking_item_id uuid,
       branch_id uuid,
       passenger_id uuid,
       passenger_name text,
       destination_country_code text,
       visa_type_code text,
       application_reference text,
       submitted_on date,
       issued_on date,
       expires_on date,
       travel_start_date date
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_today date := (now() at time zone 'Africa/Cairo')::date;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       return query
       select a.id, s.st,
              case s.st when 'submitted' then v_today - a.submitted_on
                        when 'to_submit' then v_today - (a.created_at at time zone 'Africa/Cairo')::date end,
              b.id, b.booking_reference, i.id, b.branch_id, a.passenger_id, p.full_name, a.destination_country_code,
              a.visa_type_code, a.application_reference, a.submitted_on, a.issued_on, a.expires_on, b.travel_start_date
       from public.booking_item_visa_applications a
       join public.booking_items i on i.id = a.booking_item_id
       join public.bookings b on b.id = i.booking_id
       left join public.passengers p on p.id = a.passenger_id
       cross join lateral (select case when a.expires_on < v_today then 'expired'
                                       when a.issued_on is not null then 'issued'
                                       when a.submitted_on is not null then 'submitted'
                                       else 'to_submit' end as st) s
       where a.tenant_id = v_tenant and a.is_active
         and not i.is_archived and i.base_status_code not in ('completed', 'cancelled', 'no_show')
         and not b.is_archived and b.booking_status_code not in ('completed', 'cancelled', 'void', 'refunded')
         and (p_branch_id is null or b.branch_id = p_branch_id)
       order by b.travel_start_date nulls last, b.booking_reference, p.full_name nulls last, a.id;
   end;
   $$;
   revoke execute on function app.visa_application_board(uuid) from public, anon;
   grant execute on function app.visa_application_board(uuid) to authenticated;

   -- ---------------------------------------------------------------------------------------------------------------
   -- Which lead sources turn into bookings and money.
   -- ---------------------------------------------------------------------------------------------------------------
   create or replace function app.lead_conversion_report(p_from date, p_to date)
   returns table (
       month_start date,
       lead_source_code text,
       leads bigint,
       quoted_leads bigint,
       booked_leads bigint,
       conversion_rate numeric,
       paid_by_currency jsonb
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('VIEW_ADVANCED_DASHBOARDS');
       if p_from is null or p_to is null or p_from > p_to then
           raise exception 'the report needs a first and a last day' using errcode = '22023';
       end if;

       return query
       with lead as (
           -- The same enquiry entered twice is one lead.
           select l.id, date_trunc('month', l.created_at at time zone 'Africa/Cairo')::date as m, l.lead_source_code as src
           from public.leads l
           where l.tenant_id = v_tenant and l.lead_status_code <> 'duplicate'
             and l.created_at >= p_from::timestamp at time zone 'Africa/Cairo'
             and l.created_at < (p_to + 1)::timestamp at time zone 'Africa/Cairo'
       ),
       quoted as (
           select distinct q.lead_id
           from public.quotations q
           where q.tenant_id = v_tenant
             and (q.sent_at is not null or q.quotation_status_code not in ('draft', 'cancelled'))
       ),
       booked as (
           select b.id, coalesce(b.lead_id, q.lead_id) as lead_id
           from public.bookings b
           left join public.quotations q on q.id = b.quotation_id
           where b.tenant_id = v_tenant and b.booking_status_code not in ('cancelled', 'void', 'refunded')
       ),
       money as (
           select coalesce(p.booking_id, i.booking_id) as booking_id, p.currency_code as cur, p.amount as amt
           from public.payments p
           left join public.booking_items i on i.id = p.booking_item_id
           where p.tenant_id = v_tenant and p.payment_direction_code = 'customer_payment'
           union all
           -- A refund without a booking belongs to the booking of the payment it returns.
           select coalesce(r.booking_id, ri.booking_id, p.booking_id, pi.booking_id), r.currency_code, -r.amount
           from public.refunds r
           left join public.booking_items ri on ri.id = r.booking_item_id
           left join public.payments p on p.id = r.original_payment_id
           left join public.booking_items pi on pi.id = p.booking_item_id
           where r.tenant_id = v_tenant and r.payment_direction_code = 'customer_refund' and r.refund_status_code = 'completed'
       ),
       paid as (
           select x.m, x.src, jsonb_object_agg(x.cur, x.amt) as totals
           from (select l.m, l.src, y.cur, sum(y.amt) as amt
                 from lead l join booked b on b.lead_id = l.id join money y on y.booking_id = b.id
                 group by l.m, l.src, y.cur) x
           group by x.m, x.src
       ),
       tally as (
           select l.m, l.src, count(*) as n,
                  count(*) filter (where exists (select 1 from quoted q where q.lead_id = l.id)) as nq,
                  count(*) filter (where exists (select 1 from booked b where b.lead_id = l.id)) as nb
           from lead l group by l.m, l.src
       )
       select t.m, t.src, t.n, t.nq, t.nb, round(t.nb::numeric / t.n, 4), coalesce(p.totals, '{}'::jsonb)
       from tally t
       left join paid p on p.m = t.m and p.src = t.src
       order by t.m, t.n desc, t.src;
   end;
   $$;
   revoke execute on function app.lead_conversion_report(date, date) from public, anon;
   grant execute on function app.lead_conversion_report(date, date) to authenticated;

   -- ---------------------------------------------------------------------------------------------------------------
   -- Customer segments: a saved question about customers.
   -- ---------------------------------------------------------------------------------------------------------------
   create table public.customer_segments (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       name text not null,
       tag_codes text[] not null default '{}',
       last_trip_min_days_ago integer,
       last_trip_max_days_ago integer,
       destination_country_code text references public.countries (code) on delete restrict,
       season_months integer[] not null default '{}',
       min_spend numeric(19, 4),
       spend_currency_code text references public.currencies (code) on delete restrict,
       is_archived boolean not null default false,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_at timestamptz,
       constraint customer_segments_tenant_id_id_key unique (tenant_id, id),
       constraint customer_segments_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint customer_segments_name_check check (btrim(name) <> '' and length(name) <= 100),
       constraint customer_segments_last_trip_check check (
           last_trip_min_days_ago between 0 and 36500 and last_trip_max_days_ago between 0 and 36500
           and last_trip_min_days_ago <= last_trip_max_days_ago),
       constraint customer_segments_season_months_check check (
           array_position(season_months, null) is null
           and 1 <= all (season_months) and 12 >= all (season_months)),
       constraint customer_segments_min_spend_check check (min_spend >= 0 and min_spend is distinct from 'NaN'::numeric),
       constraint customer_segments_spend_currency_check check ((min_spend is null) = (spend_currency_code is null))
   );
   comment on table public.customer_segments is
       'A saved question about customers: tags, last trip, destination, season and spend. app.segment_customers answers it live. Written only by app.save_customer_segment and app.archive_customer_segment.';
   create unique index customer_segments_active_name_key on public.customer_segments (tenant_id, lower(name)) where not is_archived;
   create index customer_segments_created_by_idx on public.customer_segments (tenant_id, created_by);

   create or replace function app.guard_customer_segment_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $$
   begin
       if new.id is distinct from old.id
          or new.tenant_id is distinct from old.tenant_id
          or new.created_by is distinct from old.created_by
          or new.created_at is distinct from old.created_at then
           raise exception 'the tenant and origin of a segment cannot change' using errcode = '23514';
       end if;
       new.updated_at := now();
       return new;
   end;
   $$;
   revoke execute on function app.guard_customer_segment_change() from public;

   create trigger customer_segments_derive_created_by before insert or update on public.customer_segments
       for each row execute function app.derive_created_by();
   create trigger customer_segments_enforce_subscription_write_gate before insert or update or delete on public.customer_segments
       for each row execute function app.enforce_subscription_write_gate();
   create trigger customer_segments_guard_change before update on public.customer_segments
       for each row execute function app.guard_customer_segment_change();

   alter table public.customer_segments enable row level security;
   create policy marketing_read on public.customer_segments for select to authenticated
       using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('MANAGE_MARKETING_CAMPAIGN')));
   revoke all on table public.customer_segments from anon, authenticated;
   grant select on table public.customer_segments to authenticated;

   create or replace function app.save_customer_segment(
       p_segment_id uuid,
       p_name text,
       p_tag_codes text[] default '{}',
       p_last_trip_min_days integer default null,
       p_last_trip_max_days integer default null,
       p_destination_country_code text default null,
       p_season_months integer[] default '{}',
       p_min_spend numeric default null,
       p_spend_currency_code text default null
   )
   returns uuid
   language plpgsql
   volatile
   security definer
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_tags text[];
       v_months integer[];
       v_id uuid;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_MARKETING_CAMPAIGN');
       if nullif(btrim(p_name), '') is null then
           raise exception 'a segment needs a name' using errcode = '22023';
       end if;
       select coalesce(array_agg(distinct x.tag), '{}') into v_tags from unnest(p_tag_codes) as x(tag);
       if exists (select 1 from unnest(v_tags) as x(tag)
                  where not exists (select 1 from public.catalog_values cv
                                    where cv.catalog_type_code = 'record_tag' and cv.code = x.tag and cv.is_active
                                      and (cv.tenant_id is null or cv.tenant_id = v_tenant))) then
           raise exception 'unknown customer tag' using errcode = '22023';
       end if;
       select coalesce(array_agg(distinct x.m), '{}') into v_months from unnest(p_season_months) as x(m);

       if p_segment_id is null then
           insert into public.customer_segments as t
               (tenant_id, name, tag_codes, last_trip_min_days_ago, last_trip_max_days_ago, destination_country_code,
                season_months, min_spend, spend_currency_code)
           values
               (v_tenant, btrim(p_name), v_tags, p_last_trip_min_days, p_last_trip_max_days, p_destination_country_code,
                v_months, p_min_spend, p_spend_currency_code)
           returning t.id into v_id;
           return v_id;
       end if;

       update public.customer_segments t
          set name = btrim(p_name),
              tag_codes = v_tags,
              last_trip_min_days_ago = p_last_trip_min_days,
              last_trip_max_days_ago = p_last_trip_max_days,
              destination_country_code = p_destination_country_code,
              season_months = v_months,
              min_spend = p_min_spend,
              spend_currency_code = p_spend_currency_code
        where t.id = p_segment_id and t.tenant_id = v_tenant and not t.is_archived
       returning t.id into v_id;
       if v_id is null then
           raise exception 'segment is not in your tenant or is archived' using errcode = 'P0001';
       end if;
       return v_id;
   end;
   $$;
   revoke execute on function app.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) from public, anon;
   grant execute on function app.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) to authenticated;

   create or replace function app.archive_customer_segment(p_segment_id uuid)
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
       perform app.authorize('MANAGE_MARKETING_CAMPAIGN');
       update public.customer_segments t
          set is_archived = true
        where t.id = p_segment_id and t.tenant_id = v_tenant and not t.is_archived;
       if not found then
           raise exception 'segment is not in your tenant or is archived' using errcode = 'P0001';
       end if;
   end;
   $$;
   revoke execute on function app.archive_customer_segment(uuid) from public, anon;
   grant execute on function app.archive_customer_segment(uuid) to authenticated;

   create or replace function app.segment_customers(p_segment_id uuid)
   returns table (
       customer_id uuid,
       full_name text,
       primary_phone text,
       primary_email text,
       marketing_opt_in boolean,
       last_trip_on date,
       spend numeric,
       spend_currency_code text
   )
   language plpgsql
   stable
   set search_path = ''
   as $$
   #variable_conflict use_column
   declare
       v_tenant uuid := app.current_tenant_id();
       v_today date := (now() at time zone 'Africa/Cairo')::date;
       s public.customer_segments;
   begin
       if v_tenant is null then
           raise exception 'no active tenant for caller' using errcode = 'P0001';
       end if;
       perform app.authorize('MANAGE_MARKETING_CAMPAIGN');
       select t.* into s from public.customer_segments t
       where t.id = p_segment_id and t.tenant_id = v_tenant and not t.is_archived;
       if s.id is null then
           raise exception 'segment is not in your tenant or is archived' using errcode = 'P0001';
       end if;
       if s.min_spend is not null then
           perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
       end if;

       return query
       with trip as (
           -- A trip counts once it has started and was really sold.
           select b.customer_id, b.travel_start_date as day, b.destination_country_code as country
           from public.bookings b
           where b.tenant_id = v_tenant and b.travel_start_date <= v_today
             and b.booking_status_code not in ('draft', 'pending_approval', 'cancelled', 'void', 'refunded')
       ),
       last_trip as (
           select t.customer_id, max(t.day) as day from trip t group by t.customer_id
       ),
       spent as (
           select m.customer_id, sum(m.amt) as total
           from (select p.customer_id, p.amount as amt
                 from public.payments p
                 where p.tenant_id = v_tenant and p.payment_direction_code = 'customer_payment'
                   and p.currency_code = s.spend_currency_code
                 union all
                 select r.customer_id, -r.amount
                 from public.refunds r
                 where r.tenant_id = v_tenant and r.payment_direction_code = 'customer_refund'
                   and r.refund_status_code = 'completed' and r.currency_code = s.spend_currency_code) m
           group by m.customer_id
       )
       select c.id, c.full_name, c.primary_phone, c.primary_email, c.marketing_opt_in, l.day,
              case when s.min_spend is not null then coalesce(x.total, 0) end, s.spend_currency_code
       from public.customers c
       left join last_trip l on l.customer_id = c.id
       left join spent x on x.customer_id = c.id
       where c.tenant_id = v_tenant and not c.is_archived
         and (cardinality(s.tag_codes) = 0
              or exists (select 1 from public.customer_tags g
                         where g.customer_id = c.id and g.is_active and g.tag_code = any (s.tag_codes))
              or exists (select 1 from public.leads e join public.lead_tags g on g.lead_id = e.id
                         where e.customer_id = c.id and g.is_active and g.tag_code = any (s.tag_codes)))
         and (s.last_trip_min_days_ago is null or l.day <= v_today - s.last_trip_min_days_ago)
         and (s.last_trip_max_days_ago is null or l.day >= v_today - s.last_trip_max_days_ago)
         -- Destination and season describe one trip: Saudi Arabia in May and Turkey in June is not Turkey in May.
         and ((s.destination_country_code is null and cardinality(s.season_months) = 0)
              or exists (select 1 from trip t
                         where t.customer_id = c.id
                           and (s.destination_country_code is null or t.country = s.destination_country_code)
                           and (cardinality(s.season_months) = 0 or extract(month from t.day)::integer = any (s.season_months))))
         and (s.min_spend is null or coalesce(x.total, 0) >= s.min_spend)
       order by c.full_name, c.id;
   end;
   $$;
   revoke execute on function app.segment_customers(uuid) from public, anon;
   grant execute on function app.segment_customers(uuid) to authenticated;

   -- The API doors: each runs as the caller and adds nothing.
   create or replace function public.booking_departure_checklist(p_booking_id uuid)
   returns table (
       check_code text,
       is_ok boolean,
       reason_code text,
       booking_item_id uuid,
       passenger_id uuid,
       passenger_name text,
       reference text,
       relevant_on date,
       amount numeric,
       currency_code text
   )
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.booking_departure_checklist(p_booking_id);
   $$;
   revoke execute on function public.booking_departure_checklist(uuid) from public, anon;
   grant execute on function public.booking_departure_checklist(uuid) to authenticated;

   create or replace function public.staff_agenda(p_from date, p_to date)
   returns table (
       agenda_on date,
       starts_at timestamptz,
       kind text,
       title text,
       reference text,
       entity_type text,
       entity_id uuid,
       booking_id uuid,
       amount numeric,
       currency_code text,
       open_checks integer
   )
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.staff_agenda(p_from, p_to);
   $$;
   revoke execute on function public.staff_agenda(date, date) from public, anon;
   grant execute on function public.staff_agenda(date, date) to authenticated;

   create or replace function public.visa_application_board(p_branch_id uuid default null)
   returns table (
       visa_application_id uuid,
       board_status text,
       days_waiting integer,
       booking_id uuid,
       booking_reference text,
       booking_item_id uuid,
       branch_id uuid,
       passenger_id uuid,
       passenger_name text,
       destination_country_code text,
       visa_type_code text,
       application_reference text,
       submitted_on date,
       issued_on date,
       expires_on date,
       travel_start_date date
   )
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.visa_application_board(p_branch_id);
   $$;
   revoke execute on function public.visa_application_board(uuid) from public, anon;
   grant execute on function public.visa_application_board(uuid) to authenticated;

   create or replace function public.lead_conversion_report(p_from date, p_to date)
   returns table (
       month_start date,
       lead_source_code text,
       leads bigint,
       quoted_leads bigint,
       booked_leads bigint,
       conversion_rate numeric,
       paid_by_currency jsonb
   )
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.lead_conversion_report(p_from, p_to);
   $$;
   revoke execute on function public.lead_conversion_report(date, date) from public, anon;
   grant execute on function public.lead_conversion_report(date, date) to authenticated;

   create or replace function public.save_customer_segment(
       p_segment_id uuid,
       p_name text,
       p_tag_codes text[] default '{}',
       p_last_trip_min_days integer default null,
       p_last_trip_max_days integer default null,
       p_destination_country_code text default null,
       p_season_months integer[] default '{}',
       p_min_spend numeric default null,
       p_spend_currency_code text default null
   )
   returns uuid
   language sql
   set search_path = ''
   as $$
       select app.save_customer_segment(p_segment_id, p_name, p_tag_codes, p_last_trip_min_days, p_last_trip_max_days, p_destination_country_code, p_season_months, p_min_spend, p_spend_currency_code);
   $$;
   revoke execute on function public.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) from public, anon;
   grant execute on function public.save_customer_segment(uuid, text, text[], integer, integer, text, integer[], numeric, text) to authenticated;

   create or replace function public.archive_customer_segment(p_segment_id uuid)
   returns void
   language sql
   set search_path = ''
   as $$
       select app.archive_customer_segment(p_segment_id);
   $$;
   revoke execute on function public.archive_customer_segment(uuid) from public, anon;
   grant execute on function public.archive_customer_segment(uuid) to authenticated;

   create or replace function public.segment_customers(p_segment_id uuid)
   returns table (
       customer_id uuid,
       full_name text,
       primary_phone text,
       primary_email text,
       marketing_opt_in boolean,
       last_trip_on date,
       spend numeric,
       spend_currency_code text
   )
   language sql
   stable
   set search_path = ''
   as $$
       select * from app.segment_customers(p_segment_id);
   $$;
   revoke execute on function public.segment_customers(uuid) from public, anon;
   grant execute on function public.segment_customers(uuid) to authenticated;
   ```

   The resulting file's Git blob is dfa3af0a59657de4b023c2d0eaef728bf3e1eeed.

4. Check whether `supabase/tests/221_tenant_settings_and_reminder_choices_test.sql` contains `-- F2 extension items 5 and 2 (2026-12-21): the settings a company chooses for itself, and which reminders`; if so record Already Applied when its Git blob is 61b93e6e5052fa859f3563eb5ffa411801b62f87, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 221: the settings and the reminder choices), and change nothing else:

   ```text
   -- F2 extension items 5 and 2 (2026-12-21): the settings a company chooses for itself, and which reminders
   -- each employee wants.
   -- FOUND (local stack at 57bd5f1): no tenant settings row, no reminder choice, lead days fixed or absent.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(41);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   -- One line per settings row the caller can read: logo:licence:expiry:payment:quotation.
   create function pg_temp.settings() returns text language sql as $$
     select string_agg(coalesce(s.logo_path, '-') || ':' || coalesce(s.licence_number, '-') || ':' || s.expiry_lead_days::text || ':'
                       || s.payment_lead_days || ':' || s.quotation_lead_days, ' | ')
     from public.tenant_settings s;
   $$;
   create function pg_temp.choices() returns text language sql as $$
     select string_agg(p.notification_type_code || ':' || p.is_enabled, ' | ' order by p.notification_type_code)
     from public.user_reminder_preferences p;
   $$;
   grant execute on function pg_temp.settings() to authenticated;
   grant execute on function pg_temp.choices() to authenticated;

   insert into auth.users (id, email) values
     ('c2210000-0000-0000-0000-0000000000a1','owner221@example.com'),
     ('c2210000-0000-0000-0000-0000000000a2','empa221@example.com'),
     ('c2210000-0000-0000-0000-0000000000a3','empb221@example.com'),
     ('c2210000-0000-0000-0000-0000000000b1','rival221@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     ('c2210000-0000-0000-0000-000000000001','Settings Travel','settings-travel-221','active','EGP'),
     ('c2210000-0000-0000-0000-000000000002','Rival Travel','rival-travel-221','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2210000-0000-0000-0000-00000000000a','c2210000-0000-0000-0000-000000000001','Cairo','cairo'),
     ('c2210000-0000-0000-0000-00000000000c','c2210000-0000-0000-0000-000000000002','Siwa','siwa');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2210000-0000-0000-0000-0000000000c1','c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-00000000000a','sales','Cairo Sales'),
     ('c2210000-0000-0000-0000-0000000000c3','c2210000-0000-0000-0000-000000000002','c2210000-0000-0000-0000-00000000000c','sales','Siwa Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2210000-0000-0000-0000-000000000011','c2210000-0000-0000-0000-000000000001','Owner','owner221@example.com',true,'c2210000-0000-0000-0000-0000000000a1'),
     ('c2210000-0000-0000-0000-000000000012','c2210000-0000-0000-0000-000000000001','Emp A','empa221@example.com',true,'c2210000-0000-0000-0000-0000000000a2'),
     ('c2210000-0000-0000-0000-000000000013','c2210000-0000-0000-0000-000000000001','Emp B','empb221@example.com',true,'c2210000-0000-0000-0000-0000000000a3'),
     ('c2210000-0000-0000-0000-000000000021','c2210000-0000-0000-0000-000000000002','Rival','rival221@example.com',true,'c2210000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary, starts_at, ends_at)
   select v.tid, v.uid, v.bid, v.did, true, now() - interval '90 days', null
   from (values ('c2210000-0000-0000-0000-000000000001'::uuid,'c2210000-0000-0000-0000-000000000011'::uuid,'c2210000-0000-0000-0000-00000000000a'::uuid,'c2210000-0000-0000-0000-0000000000c1'::uuid),
                ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000012','c2210000-0000-0000-0000-00000000000a','c2210000-0000-0000-0000-0000000000c1'),
                ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000013','c2210000-0000-0000-0000-00000000000a','c2210000-0000-0000-0000-0000000000c1'),
                ('c2210000-0000-0000-0000-000000000002','c2210000-0000-0000-0000-000000000021','c2210000-0000-0000-0000-00000000000c','c2210000-0000-0000-0000-0000000000c3')) as v(tid, uid, bid, did);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values ('c2210000-0000-0000-0000-000000000001'::uuid,'c2210000-0000-0000-0000-000000000011'::uuid,'owner'),
                ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000012','employee'),
                ('c2210000-0000-0000-0000-000000000001','c2210000-0000-0000-0000-000000000013','employee'),
                ('c2210000-0000-0000-0000-000000000002','c2210000-0000-0000-0000-000000000021','owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   -- The surface.
   select ok((select bool_and(p.prosecdef) from pg_proc p
              where p.oid in ('app.set_tenant_settings(text,text,integer[],integer,integer)'::regprocedure,
                              'app.set_my_reminder_preference(text,boolean)'::regprocedure))
             and not (select bool_or(p.prosecdef) from pg_proc p
              where p.oid in ('public.set_tenant_settings(text,text,integer[],integer,integer)'::regprocedure,
                              'public.set_my_reminder_preference(text,boolean)'::regprocedure)),
             'the two app functions are SECURITY DEFINER and their public wrappers SECURITY INVOKER');
   select ok(has_function_privilege('authenticated', 'public.set_tenant_settings(text,text,integer[],integer,integer)', 'execute')
             and has_function_privilege('authenticated', 'public.set_my_reminder_preference(text,boolean)', 'execute')
             and not has_function_privilege('anon', 'public.set_tenant_settings(text,text,integer[],integer,integer)', 'execute')
             and not has_function_privilege('anon', 'public.set_my_reminder_preference(text,boolean)', 'execute')
             and not has_function_privilege('anon', 'app.set_tenant_settings(text,text,integer[],integer,integer)', 'execute')
             and not has_function_privilege('anon', 'app.set_my_reminder_preference(text,boolean)', 'execute'),
             'authenticated may call both and anon neither');
   select ok((select bool_and(c.relrowsecurity
                              and has_table_privilege('authenticated', c.oid, 'select')
                              and not has_table_privilege('authenticated', c.oid, 'insert')
                              and not has_table_privilege('authenticated', c.oid, 'update')
                              and not has_table_privilege('authenticated', c.oid, 'delete')
                              and not has_table_privilege('anon', c.oid, 'select'))
              from pg_class c where c.oid in ('public.tenant_settings'::regclass, 'public.user_reminder_preferences'::regclass)),
             'both tables have RLS, authenticated reads only, anon nothing: every write goes through the RPC');
   select is((select count(*) from public.catalog_values v
              where v.catalog_type_code = 'notification_type' and v.is_active and v.tenant_id is null
                and v.code in ('passport_expiry','document_expiry','payment_due','ticketing_deadline','quotation_expiry')), 5::bigint,
             'every reminder kind is an active notification type');

   -- No session.
   select set_config('request.jwt.claims', '', true);
   set local role authenticated;
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody changes settings');
   select throws_ok($$ select public.set_my_reminder_preference('payment_due', false) $$,
                    'P0001', 'no active tenant for caller', 'without a session nobody makes a reminder choice');
   reset role;

   -- An employee.
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                    '42501', 'permission denied: MANAGE_TENANT_SETTINGS', 'an employee cannot change the company settings');
   select throws_ok($$ insert into public.tenant_settings (tenant_id) values ('c2210000-0000-0000-0000-000000000001') $$,
                    '42501', 'permission denied for table tenant_settings', 'no direct write to the settings');
   select throws_ok($$ insert into public.user_reminder_preferences (tenant_id, user_id, notification_type_code, is_enabled)
                       values ('c2210000-0000-0000-0000-000000000001', 'c2210000-0000-0000-0000-000000000013', 'payment_due', false) $$,
                    '42501', 'permission denied for table user_reminder_preferences', 'no direct write to the choices, so no choice for somebody else');
   reset role;

   -- The owner without the second factor.
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a1', 'aal1');
   set local role authenticated;
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                    '42501', 'multi-factor authentication required for this role', 'the settings need the second factor');
   reset role;

   -- The owner with it.
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.set_tenant_settings(null, null, null, 7, 2) $$,
                    '22023', 'the reminder lead days are required', 'the expiry days are required');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{}', 7, 2) $$,
                    '22023', 'at least one expiry reminder day is required', 'an empty list of expiry days is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30,0}', 7, 2) $$, '23514', null, 'a zero expiry day is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{366}', 7, 2) $$, '23514', null, 'an expiry day beyond a year is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, array[30,null], 7, 2) $$, '23514', null, 'an empty expiry day is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{1,2,3,4,5,6}', 7, 2) $$, '23514', null, 'six expiry days are refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 0, 2) $$, '23514', null, 'a zero payment day is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 31) $$, '23514', null, 'a quotation day beyond a month is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 91, 2) $$, '23514', null, 'a payment day beyond ninety is refused');
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 0) $$, '23514', null, 'a zero quotation day is refused');
   select throws_ok($$ select public.set_tenant_settings(repeat('x', 501), null, '{30}', 7, 2) $$, '23514', null, 'a logo path beyond 500 characters is refused');
   select throws_ok($$ select public.set_tenant_settings(null, repeat('9', 101), '{30}', 7, 2) $$, '23514', null, 'a licence number beyond 100 characters is refused');
   select is(pg_temp.settings(), null, 'nothing was stored by the refused calls');
   select public.set_tenant_settings('  ', ' EG-1234 ', '{7,60,30,60}', 5, 3);
   select is(pg_temp.settings(), '-:EG-1234:{60,30,7}:5:3', 'days are stored once each, longest first; text is trimmed and blank text is empty');
   select is(public.set_tenant_settings('logos/a.png', null, '{45}', 10, 1), (select s.id from public.tenant_settings s),
             'saving again changes the same row');
   select is(pg_temp.settings(), 'logos/a.png:-:{45}:10:1', 'and replaces the whole set');
   select public.set_tenant_settings(null, null, '{1,2,3,4,365}', 90, 30);
   select is(pg_temp.settings(), '-:-:{365,4,3,2,1}:90:30', 'the largest allowed values are accepted');
   select public.set_tenant_settings('logos/a.png', null, '{45}', 10, 1);
   select is((select s.created_by from public.tenant_settings s), 'c2210000-0000-0000-0000-000000000011'::uuid, 'the row names who first saved it');
   reset role;

   -- Employees read the settings and keep their own choices.
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(pg_temp.settings(), 'logos/a.png:-:{45}:10:1', 'an employee reads the company settings');
   select throws_ok($$ select public.set_my_reminder_preference('payment_due', null) $$,
                    '22023', 'the reminder kind and the choice are required', 'the choice is required');
   select throws_ok($$ select public.set_my_reminder_preference('security_alert', false) $$,
                    '23514', null, 'a security alert cannot be switched off');
   select public.set_my_reminder_preference('payment_due', false);
   select public.set_my_reminder_preference('passport_expiry', false);
   select is(public.set_my_reminder_preference('passport_expiry', true),
             (select p.id from public.user_reminder_preferences p where p.notification_type_code = 'passport_expiry'), 'choosing again changes the same row');
   select is(pg_temp.choices(), 'passport_expiry:true | payment_due:false', 'an employee sees their own choices');
   reset role;
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select is(pg_temp.choices(), null, 'a colleague does not see them');
   reset role;

   -- The rival tenant.
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is(pg_temp.settings(), null, 'another tenant sees no settings of this one');
   select public.set_tenant_settings(null, 'RIVAL-9', '{15}', 4, 4);
   select is(pg_temp.settings(), '-:RIVAL-9:{15}:4:4', 'and saves only its own');
   reset role;
   select is((select s.licence_number from public.tenant_settings s where s.tenant_id = 'c2210000-0000-0000-0000-000000000001'), null,
             'the first tenant''s row is untouched');

   -- The rows keep their identity, and an expired subscription stops writes.
   select throws_ok($$ update public.tenant_settings set created_at = now() - interval '1 day' where tenant_id = 'c2210000-0000-0000-0000-000000000001' $$,
                    '23514', 'the tenant and origin of the settings cannot change', 'the origin of the settings is fixed');
   select throws_ok($$ update public.user_reminder_preferences set user_id = 'c2210000-0000-0000-0000-000000000013'
                       where tenant_id = 'c2210000-0000-0000-0000-000000000001' and notification_type_code = 'payment_due' $$,
                    '23514', 'the employee and kind of a reminder choice cannot change', 'a choice cannot be moved to a colleague');
   update public.subscriptions set subscription_status_code = 'read_only' where tenant_id = 'c2210000-0000-0000-0000-000000000001';
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select throws_ok($$ select public.set_my_reminder_preference('payment_due', true) $$,
                    '42501', 'subscription state "read_only" does not permit writes on public.user_reminder_preferences (reads remain available so the tenant can inspect and export its own data)',
                    'a read-only subscription stops the choice');
   reset role;
   select pg_temp.as_user('c2210000-0000-0000-0000-0000000000a1');
   set local role authenticated;
   select throws_ok($$ select public.set_tenant_settings(null, null, '{30}', 7, 2) $$,
                    '42501', 'subscription state "read_only" does not permit writes on public.tenant_settings (reads remain available so the tenant can inspect and export its own data)',
                    'and the settings');
   reset role;

   select finish();
   rollback;
   ```

   The resulting file's Git blob is 61b93e6e5052fa859f3563eb5ffa411801b62f87.

5. Check whether `supabase/tests/222_staff_reminders_fire_once_per_window_test.sql` contains `-- F2 plan rows 1, 9, 12, 13 (2026-12-21): staff are reminded of passports, visas, documents, payments, ticketing`; if so record Already Applied when its Git blob is 08927506bd0a0c2a390dce1c56194fc8954de160, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 222: reminders fire once per window, and quotation renewal), and change nothing else:

   ```text
   -- F2 plan rows 1, 9, 12, 13 (2026-12-21): staff are reminded of passports, visas, documents, payments, ticketing
   -- deadlines and quotations, once per window, and a sent quotation can be renewed.
   -- FOUND (local stack at 144b361): an expiry list a person must open; no reminder, no ticketing deadline, no renewal.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(57);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.u(p text) returns uuid language sql immutable as $$
     select ('c2220000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
   $$;
   -- The Cairo calendar date n days from now.
   create function pg_temp.d(n integer) returns date language sql stable as $$
     select (now() at time zone 'Africa/Cairo')::date + n;
   $$;
   -- What is due for one entity: kind and window, a date written as days from today and an instant as T.
   create function pg_temp.due(p text) returns text language sql as $$
     select string_agg(r.kind || ':' || case when r.window_key ~ '^\d{4}-' then (left(r.window_key, 10)::date - pg_temp.d(0))::text || substr(r.window_key, 11)
                                             else regexp_replace(r.window_key, '^\d+', 'T') end, ' | ' order by r.kind, r.window_key)
     from app.reminders_due() r where r.entity_id = pg_temp.u(p);
   $$;
   -- Who was told about one entity, and how often.
   create function pg_temp.told(p text) returns text language sql as $$
     select string_agg(x.full_name || 'x' || x.n, ',' order by x.full_name)
     from (select u.full_name, count(*) as n from public.notifications n join public.users u on u.id = n.target_user_id
           where n.related_entity_id = pg_temp.u(p) group by u.full_name) x;
   $$;

   insert into auth.users (id, email) values
     (pg_temp.u('a1'),'mgr222@example.com'), (pg_temp.u('a2'),'emp222@example.com'), (pg_temp.u('b1'),'rival222@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.u('1'),'Reminder Travel','reminder-travel-222','active','EGP'),
     (pg_temp.u('2'),'Rival Travel','rival-travel-222','active','EGP'),
     (pg_temp.u('3'),'Lapsed Travel','lapsed-travel-222','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active' from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise' and t.id in (pg_temp.u('1'), pg_temp.u('2'), pg_temp.u('3'));
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa'),
     (pg_temp.u('b03'),pg_temp.u('3'),'Luxor','luxor'), (pg_temp.u('b04'),pg_temp.u('1'),'Giza','giza');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'),
     (pg_temp.u('c04'),pg_temp.u('1'),pg_temp.u('b04'),'sales','Giza Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     (pg_temp.u('11'),pg_temp.u('1'),'Mgr','mgr222@example.com',true,pg_temp.u('a1')),
     (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp222@example.com',true,pg_temp.u('a2')),
     (pg_temp.u('13'),pg_temp.u('1'),'Left','left222@example.com',false,null),
     (pg_temp.u('14'),pg_temp.u('1'),'GizaMgr','giza222@example.com',true,null),
     (pg_temp.u('15'),pg_temp.u('1'),'LeftMgr','leftmgr222@example.com',false,null),
     (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival222@example.com',true,pg_temp.u('b1')),
     (pg_temp.u('31'),pg_temp.u('3'),'Lapsed','lapsed222@example.com',true,null);
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     (pg_temp.u('1'),pg_temp.u('11'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('1'),pg_temp.u('14'),pg_temp.u('b04'),pg_temp.u('c04'),true),
     (pg_temp.u('1'),pg_temp.u('15'),pg_temp.u('b01'),pg_temp.u('c01'),true),
     (pg_temp.u('3'),pg_temp.u('31'),pg_temp.u('b03'),null,true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values (pg_temp.u('1'),pg_temp.u('11'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
                (pg_temp.u('1'),pg_temp.u('14'),'branch_manager'), (pg_temp.u('1'),pg_temp.u('15'),'branch_manager'),
                (pg_temp.u('2'),pg_temp.u('21'),'owner'), (pg_temp.u('3'),pg_temp.u('31'),'branch_manager')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name) values
     (pg_temp.u('d1'),pg_temp.u('1'),pg_temp.u('b01'),'person','Customer'),
     (pg_temp.u('d2'),pg_temp.u('2'),pg_temp.u('b02'),'person','Rival Customer'),
     (pg_temp.u('d3'),pg_temp.u('3'),pg_temp.u('b03'),'person','Lapsed Customer');
   -- f1 open, f2 cancelled, f3 owned by somebody who left, f4 travels in 3 days, f5 travels in 8 days.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id, travel_start_date) values
     (pg_temp.u('f1'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B1','R222-1',pg_temp.u('12'),pg_temp.d(60)),
     (pg_temp.u('f2'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B2','R222-2',pg_temp.u('12'),pg_temp.d(3)),
     (pg_temp.u('f3'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B3','R222-3',pg_temp.u('13'),pg_temp.d(60)),
     (pg_temp.u('f4'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B4','R222-4',pg_temp.u('12'),pg_temp.d(3)),
     (pg_temp.u('f5'),pg_temp.u('1'),pg_temp.u('b01'),pg_temp.u('c01'),pg_temp.u('d1'),'confirmed','B5','R222-5',pg_temp.u('12'),pg_temp.d(8));
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), v.st, 'confirmed', 'EGP', pg_temp.u(v.ow), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('401','f1','flight_ticket','12'), ('402','f3','flight_ticket','13'), ('403','f1','flight_ticket','12'),
                ('404','f1','visa','12'), ('405','f2','flight_ticket','12'), ('406','f1','flight_ticket','12'),
                ('407','f1','flight_ticket','12')) as v(id, bk, st, ow);

   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code, passport_expiry_date, visa_expiry_date)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.c), 'P', v.id, 'P ' || v.id, 'adult', pg_temp.d(v.pass), pg_temp.d(v.visa)
   from (values ('501','1','d1',25,null::int), ('502','1','d1',91,null), ('503','1','d1',90,null), ('504','1','d1',-1,null), ('505','1','d1',0,null),
                ('506','1','d1',7,null), ('507','1','d1',8,null), ('508','1','d1',null,10), ('509','1','d1',null,10), ('510','1','d1',20,null),
                ('511','1','d1',20,null), ('512','2','d2',20,null), ('513','3','d3',20,null)) as v(id, t, c, pass, visa);
   update public.passengers set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('511');
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
     (pg_temp.u('1'),pg_temp.u('401'),pg_temp.u('501')), (pg_temp.u('1'),pg_temp.u('404'),pg_temp.u('508')),
     (pg_temp.u('1'),pg_temp.u('402'),pg_temp.u('510')), (pg_temp.u('1'),pg_temp.u('405'),pg_temp.u('509'));
   -- The visa on the application of 508 has another date than the one on the passenger.
   insert into public.booking_item_visa_applications (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, expires_on) values
     (pg_temp.u('1'),pg_temp.u('404'),pg_temp.u('508'),'SA',(select min(code) from public.catalog_values where catalog_type_code = 'visa_type'),pg_temp.d(40));

   insert into public.documents (id, tenant_id, document_type_code, title, lifecycle_status_code, is_confidential, expires_at, created_by)
   select pg_temp.u(v.id), pg_temp.u('1'), (select min(code) from public.catalog_values where catalog_type_code = 'document_type'), v.title, v.st, v.conf,
          (pg_temp.d(5) + time '12:00') at time zone 'Africa/Cairo', pg_temp.u(v.by)
   from (values ('601','Licence copy','active',false,'12'), ('602','Secret paper','active',true,'12'), ('603','Old copy','superseded',false,'12'),
                ('604','Orphan paper','active',false,'13')) as v(id, title, st, conf, by);
   insert into public.document_links (tenant_id, document_id, booking_id) values (pg_temp.u('1'),pg_temp.u('604'),pg_temp.u('f1'));

   insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u(v.bk), 'I222-' || v.id, pg_temp.d(-5), pg_temp.d(v.due), v.cur, v.amt, v.st, pg_temp.u('11')
   from (values ('301','f1',7,'EGP',1500::numeric,'issued'), ('302','f1',8,'EGP',100,'issued'), ('303','f1',5,'EGP',100,'draft'), ('304','f1',5,'EGP',100,'issued'),
                ('305','f1',5,'EGP',100,'issued'), ('306','f4',30,'EGP',400,'issued'), ('307','f4',30,'USD',50,'issued'), ('308','f5',30,'EGP',10,'issued'),
                ('309','f2',30,'EGP',10,'issued'), ('310','f1',-1,'EGP',10,'issued'), ('311',null,3,'EGP',70,'issued')) as v(id, bk, due, cur, amt, st);
   update public.invoices set voided_at = now() where id = pg_temp.u('304');
   insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at) values
     (pg_temp.u('701'),pg_temp.u('1'),pg_temp.u('d1'),pg_temp.u('f1'),'customer_payment','cash','EGP',400,now()),
     (pg_temp.u('702'),pg_temp.u('1'),pg_temp.u('d1'),pg_temp.u('f1'),'customer_payment','cash','EGP',100,now());
   insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code) values
     (pg_temp.u('1'),pg_temp.u('701'),pg_temp.u('301'),400,'EGP'), (pg_temp.u('1'),pg_temp.u('702'),pg_temp.u('305'),100,'EGP');

   -- 401: two open segments share one deadline, a third has its ticket, a fourth is removed. 402: 30 hours. 403: 49 hours. 406: passed.
   insert into public.booking_item_flight_segments (tenant_id, booking_item_id, segment_number, airline_code, flight_number, origin_airport_code,
       destination_airport_code, departs_at, ticketing_deadline_at, ticket_number)
   select pg_temp.u('1'), pg_temp.u(v.item), v.n, 'MS', '90' || v.n, 'CAI', 'JED', now() + interval '20 days', now() + make_interval(hours => v.h), v.tk
   from (values ('401',1,24,null), ('401',2,24,null), ('401',3,24,'0771234567890'), ('401',4,20,null),
                ('402',1,30,null), ('403',1,49,null), ('406',1,-1,null), ('405',1,10,null), ('407',1,10,null)) as v(item, n, h, tk);
   update public.booking_item_flight_segments set is_active = false where booking_item_id = pg_temp.u('401') and segment_number = 4;
   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('407');
   update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('f2');

   insert into public.quotations (id, tenant_id, customer_id, owner_user_id, owner_branch_id, owner_department_id, quotation_status_code, quotation_number, currency_code, total_amount, valid_until)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.c), pg_temp.u(v.ow), pg_temp.u(v.br), case v.t when '1' then pg_temp.u('c01') end, v.st, 'Q222-' || v.id, 'EGP', 10, v.vu
   from (values ('801','1','d1','12','b01','sent', (pg_temp.d(3)::timestamp at time zone 'Africa/Cairo') - interval '1 minute'),
                ('802','1','d1','12','b01','sent', pg_temp.d(3)::timestamp at time zone 'Africa/Cairo'),
                ('803','1','d1','12','b01','draft', now() + interval '1 day'),
                ('804','1','d1','12','b01','sent', now() - interval '1 hour'),
                ('805','1','d1','12','b01','sent', null::timestamptz),
                ('806','2','d2','21','b02','sent', now() + interval '30 days')) as v(id, t, c, ow, br, st, vu);

   -- The surface.
   select ok(not has_function_privilege('authenticated', 'app.process_reminders()', 'execute')
             and not has_function_privilege('authenticated', 'app.reminders_due()', 'execute')
             and not has_function_privilege('anon', 'app.reminders_due()', 'execute')
             and has_function_privilege('service_role', 'app.process_reminders()', 'execute'),
             'only the job runner may list or send reminders: both cross tenants');
   select ok(has_function_privilege('authenticated', 'public.renew_quotation(uuid,timestamptz)', 'execute')
             and not has_function_privilege('anon', 'public.renew_quotation(uuid,timestamptz)', 'execute')
             and not has_function_privilege('anon', 'app.renew_quotation(uuid,timestamptz)', 'execute'),
             'authenticated may renew a quotation and anon may not');
   select ok(not has_table_privilege('authenticated', 'public.reminder_log', 'select, insert, update, delete')
             and not has_table_privilege('anon', 'public.reminder_log', 'select, insert, update, delete'), 'the log is closed to every client');
   select is((select schedule || ' ' || command from cron.job where jobname = 'staff-reminders'), '5 * * * * select app.process_reminders()',
             'the reminder job runs every hour');
   select throws_ok($$ update public.booking_item_flight_segments set ticketing_deadline_at = departs_at + interval '1 minute' where booking_item_id = pg_temp.u('403') $$,
                    '23514', null, 'a ticketing deadline after departure is refused');

   -- What is due.
   select is(pg_temp.due('501'), 'passport_expiry:25/30', 'a passport 25 days out is in the 30 day window only');
   select is(pg_temp.due('502'), null, 'a passport 91 days out is not due');
   select is(pg_temp.due('503'), 'passport_expiry:90/90', 'a passport 90 days out opens the first window');
   select is(pg_temp.due('504'), null, 'a passport that expired yesterday is no longer a reminder');
   select is(pg_temp.due('505'), 'passport_expiry:0/7', 'a passport that expires today still is');
   select is(pg_temp.due('506') || ' ' || pg_temp.due('507'), 'passport_expiry:7/7 passport_expiry:8/30', 'the last window opens at exactly 7 days');
   select is(pg_temp.due('511'), null, 'an archived passenger is left out');
   select is(pg_temp.due('508'), 'document_expiry:10/30 | document_expiry:40/90', 'both visa dates of a traveller are reminded');
   select is(pg_temp.due('509'), null, 'a visa on a cancelled booking is not');
   select is(pg_temp.due('601') || ' ' || pg_temp.due('602'), 'document_expiry:5/7 document_expiry:5/7', 'an active document with an expiry is reminded');
   select is(pg_temp.due('603'), null, 'a superseded document is not');
   select is((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('602')), 'A confidential document expires on ' || pg_temp.d(5) || '.',
             'a confidential document is reminded without its title');
   select is((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('301')),
             'Invoice I222-301 has 1,100.00 EGP outstanding, due on ' || pg_temp.d(7) || '.', 'an invoice due in 7 days is reminded with what is still owed');
   select is(pg_temp.due('302'), null, 'an invoice due in 8 days is not due yet');
   select is(coalesce(pg_temp.due('303'), pg_temp.due('304'), pg_temp.due('305'), pg_temp.due('310')), null, 'a draft, voided, paid or past due invoice is left out');
   select is((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('f4')),
             'Booking R222-4 travels on ' || pg_temp.d(3) || ' with 400.00 EGP and 50.00 USD outstanding.', 'a balance before travel is listed per currency, never added up');
   select is(coalesce(pg_temp.due('f5'), pg_temp.due('f2'), pg_temp.due('f1')), null, 'travel in 8 days, or a cancelled booking, is not reminded');
   select is(pg_temp.due('401'), 'ticketing_deadline:T/24', 'segments that share a deadline give one reminder, in the 24 hour window');
   select matches((select r.body from app.reminders_due() r where r.entity_id = pg_temp.u('401')), 'has 2 flight segment', 'a ticketed or removed segment is not counted');
   select is(pg_temp.due('402'), 'ticketing_deadline:T/48', '30 hours out is in the 48 hour window');
   select is(coalesce(pg_temp.due('403'), pg_temp.due('406'), pg_temp.due('405'), pg_temp.due('407')), null,
             '49 hours out, a passed deadline, a cancelled booking or a cancelled item is not due');
   select is(pg_temp.due('801'), 'quotation_expiry:T', 'a sent quotation is reminded when its last Cairo day is 2 days away');
   select is(coalesce(pg_temp.due('802'), pg_temp.due('803'), pg_temp.due('804'), pg_temp.due('805')), null,
             'a later, draft, lapsed or open-ended quotation is not');

   -- The company's own lead days replace the defaults.
   insert into public.tenant_settings (tenant_id, expiry_lead_days, payment_lead_days, quotation_lead_days) values (pg_temp.u('1'), '{95}', 9, 3);
   select is(concat_ws(' ', pg_temp.due('502'), pg_temp.due('302'), pg_temp.due('f5'), pg_temp.due('802')),
             'passport_expiry:91/95 payment_due:8 payment_due:8 quotation_expiry:T', 'the lead days of the company decide');
   delete from public.tenant_settings where tenant_id = pg_temp.u('1');

   -- The first pass. Emp wants no payment reminder; tenant 3 has lapsed.
   insert into public.user_reminder_preferences (tenant_id, user_id, notification_type_code, is_enabled) values
     (pg_temp.u('1'), pg_temp.u('12'), 'payment_due', false), (pg_temp.u('1'), pg_temp.u('12'), 'passport_expiry', true);
   update public.subscriptions set subscription_status_code = 'expired' where tenant_id = pg_temp.u('3');
   select cmp_ok(app.process_reminders(), '>=', 14, 'the first pass handles what is due');
   select is(pg_temp.told('501'), 'Empx1', 'the owner of the booking is told, and nobody else');
   select is(pg_temp.told('506'), 'Mgrx1', 'a passenger with no open booking goes to the active manager of that branch only');
   select is(concat_ws(' ', pg_temp.told('510'), pg_temp.told('402'), pg_temp.told('604')), 'Mgrx1 Mgrx1 Mgrx1', 'work of somebody who left goes to the branch manager');
   select is(pg_temp.told('301'), null, 'an employee who switched a kind off is not told');
   select is((select recipient_count from public.reminder_log where entity_id = pg_temp.u('301')), 0, 'and the window is still closed');
   select is(pg_temp.told('311'), 'Mgrx1', 'an invoice without a booking goes to whoever issued it');
   select is((select string_agg(d.channel_code || ':' || d.delivery_status_code, ',') from public.notification_deliveries d
              join public.notifications n on n.id = d.notification_id where n.related_entity_id = pg_temp.u('501')), 'email:pending', 'each notice queues one email');
   select is((select string_agg(right(e.entity_id::text, 3) || ' ' || e.event_type_code || ':' || e.severity_code, ',' order by e.entity_id) from public.events e
              where e.entity_id in (pg_temp.u('501'), pg_temp.u('601'), pg_temp.u('401')) and e.event_type_code ~ 'warning|deadline'),
             '501 passenger_passport_expiry_warning:warning,601 document_expiry_warning:warning', 'an expiring passport and document are events; a ticketing reminder is not');
   select is((select count(*)::int from public.notifications where tenant_id = pg_temp.u('3')) + (select count(*)::int from public.reminder_log where tenant_id = pg_temp.u('3'))
             + (select count(*)::int from public.scheduled_job_findings where tenant_id = pg_temp.u('3')), 0, 'a lapsed company is left untouched');
   select is((select f.finding_type_code from public.scheduled_job_findings f where f.entity_id = pg_temp.u('512') and f.resolved_at is null), 'item_deferred',
             'a reminder nobody can receive is recorded, not lost');
   select is((select count(*)::int from public.notifications n join public.users u on u.id = n.target_user_id where n.tenant_id <> u.tenant_id), 0, 'no notice crosses a tenant');

   -- The second pass repeats nothing.
   select is(app.process_reminders(), 0, 'a second pass sends nothing');
   select is(pg_temp.told('501'), 'Empx1', 'and nobody is told twice');
   select is((select count(*)::int from public.scheduled_job_findings where job_name like 'process\_reminders/%' and finding_type_code = 'item_failed'), 0,
             'because it reads the log, not because a duplicate fails');

   -- A new date is a new window; a deferred reminder is retried and its finding closed.
   update public.passengers set passport_expiry_date = pg_temp.d(26) where id = pg_temp.u('501');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, is_primary) values (pg_temp.u('2'), pg_temp.u('21'), pg_temp.u('b02'), true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select pg_temp.u('2'), pg_temp.u('21'), r.id, 'tenant' from public.roles r where r.code = 'branch_manager';
   update public.scheduled_job_findings set last_seen_at = now() - interval '1 hour' where entity_id = pg_temp.u('512');
   select is(app.process_reminders(), 2, 'a changed date and a retried reminder are the only work of the next pass');
   select is(pg_temp.told('501') || ' ' || pg_temp.told('512'), 'Empx2 Rivalx1', 'both people are told');
   select isnt((select f.resolved_at from public.scheduled_job_findings f where f.entity_id = pg_temp.u('512')), null, 'the finding is closed once handled');

   -- One bad row does not stop the others.
   update public.passengers set passport_expiry_date = pg_temp.d(27) where id in (pg_temp.u('501'), pg_temp.u('506'));
   create function pg_temp.fail_one() returns trigger language plpgsql as $$
   begin
     if new.related_entity_id = 'c2220000-0000-0000-0000-000000000501' then raise exception 'planted'; end if;
     return new;
   end;
   $$;
   create trigger planted before insert on public.notifications for each row execute function pg_temp.fail_one();
   select is(app.process_reminders(), 1, 'a failing reminder does not stop the next one');
   select is((select string_agg(f.finding_type_code || ':' || f.message, ',') from public.scheduled_job_findings f where f.entity_id = pg_temp.u('501') and f.resolved_at is null),
             'item_failed:planted', 'and it is recorded');
   drop trigger planted on public.notifications;

   -- Renewal.
   select pg_temp.as_user(pg_temp.u('a2'));
   set local role authenticated;
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000806', now() + interval '60 days') $$,
                    'P0001', 'quotation is not in your tenant', 'another company''s quotation is out of reach');
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000803', now() + interval '60 days') $$,
                    '23514', 'only a sent quotation can be renewed, this one is draft', 'a draft is not renewed');
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', now() + interval '1 hour') $$,
                    '22023', 'the new validity must be a future date later than the current one', 'an earlier date is refused');
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000804', now() - interval '1 minute') $$,
                    '22023', 'the new validity must be a future date later than the current one', 'a past date is refused, even when it is later than the old one');
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', null) $$,
                    '22023', 'the new validity must be a future date later than the current one', 'a renewal needs a date');
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', 'infinity') $$,
                    '22023', 'the new validity must be a future date later than the current one', 'and a real one');
   reset role;
   create temporary table kept on commit drop as select * from public.role_permissions;
   delete from public.role_permissions rp using public.permissions p where p.id = rp.permission_id and p.key = 'SEND_QUOTATION';
   set local role authenticated;
   select throws_ok($$ select public.renew_quotation('c2220000-0000-0000-0000-000000000801', now() + interval '60 days') $$,
                    '42501', null, 'renewing needs the permission to send quotations');
   reset role;
   insert into public.role_permissions select * from kept on conflict do nothing;

   select pg_temp.as_user(pg_temp.u('a2'));
   set local role authenticated;
   select public.renew_quotation(q.id, q.valid_until + interval '1 day') from public.quotations q where q.id = 'c2220000-0000-0000-0000-000000000801';
   reset role;
   select is((select e.actor_user_id::text || ' ' || ((e.payload ->> 'valid_until')::timestamptz - (e.payload ->> 'previous_valid_until')::timestamptz)::text || ' ' || q.quotation_status_code
              from public.events e join public.quotations q on q.id = e.entity_id and q.valid_until = (e.payload ->> 'valid_until')::timestamptz
              where e.event_type_code = 'quotation_renewed' and e.entity_id = pg_temp.u('801')),
             pg_temp.u('12') || ' 1 day sent', 'a renewal is stored and names who did it, from when and to when');
   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is 08927506bd0a0c2a390dce1c56194fc8954de160.

6. Check whether `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` contains `-- F2 plan rows 4, 7, 8, 14, 15 (2026-12-21): one agenda of the day, what a booking lacks before it travels, the visa`; if so record Already Applied when its Git blob is feaf13730dda2932c04822bfb58fa62910d3a012, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (test 223: the agenda, the checklist, the board, the report and the segments), and change nothing else:

   ```text
   -- F2 plan rows 4, 7, 8, 14, 15 (2026-12-21): one agenda of the day, what a booking lacks before it travels, the visa
   -- board, which lead sources bring money, and saved customer segments.
   -- FOUND (local stack at a053c20): each date sat in its own table, and no list joined a lead to its payments.
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE INPUT BUSINESS STATE
   create extension if not exists pgtap with schema extensions;
   begin;
   select plan(121);

   create function pg_temp.as_user(p_sub uuid, p_aal text default 'aal2') returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', p_aal)::text, true);
   $$;
   create function pg_temp.u(p text) returns uuid language sql immutable as $$
     select ('c2230000-0000-0000-0000-' || lpad(p, 12, '0'))::uuid;
   $$;
   -- The Cairo calendar date n days from now, and a Cairo wall-clock time on it.
   create function pg_temp.d(n integer) returns date language sql stable as $$
     select (now() at time zone 'Africa/Cairo')::date + n;
   $$;
   create function pg_temp.t(n integer, p text) returns timestamptz language sql stable as $$
     select (pg_temp.d(n) + p::time) at time zone 'Africa/Cairo';
   $$;
   -- Six months past the last day of trip f1, which is its hotel check-out.
   create function pg_temp.trip_end() returns date language sql stable as $$ select (pg_temp.d(19) + interval '6 months')::date; $$;
   -- One check of a booking: "passenger:reason, ..." in the order returned.
   create function pg_temp.chk(p text, p_check text) returns text language sql as $$
     select string_agg(coalesce(c.passenger_name, '-') || ':' || coalesce(c.reason_code, 'ok'), ', ' order by c.n)
     from app.booking_departure_checklist(pg_temp.u(p)) with ordinality
          as c(check_code, is_ok, reason_code, item, pax, passenger_name, reference, relevant_on, amount, currency_code, n)
     where c.check_code = p_check and c.is_ok = (c.reason_code is null);
   $$;
   -- The agenda of one kind between two days from today: "day title".
   create function pg_temp.ag(p_kind text, p_from integer, p_to integer) returns text language sql as $$
     select string_agg((a.agenda_on - pg_temp.d(0)) || ' ' || a.title, ' | ' order by a.agenda_on, a.title)
     from app.staff_agenda(pg_temp.d(p_from), pg_temp.d(p_to)) a where a.kind = p_kind;
   $$;
   create function pg_temp.seg(p text) returns text language sql as $$
     select string_agg(s.full_name, ',') from app.segment_customers(pg_temp.u(p)) s;
   $$;

   insert into auth.users (id, email) values
     (pg_temp.u('a1'),'owner223@example.com'), (pg_temp.u('a2'),'emp223@example.com'),
     (pg_temp.u('b1'),'rival223@example.com'), (pg_temp.u('e1'),'small223@example.com');
   insert into public.tenants (id, name, slug, status, default_currency_code) values
     (pg_temp.u('1'),'Agenda Travel','agenda-travel-223','active','EGP'),
     (pg_temp.u('2'),'Rival Travel','rival-travel-223','active','EGP'),
     (pg_temp.u('3'),'Small Travel','small-travel-223','active','EGP');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select v.t, sp.id, 'active'
   from (values (pg_temp.u('1'),'enterprise'), (pg_temp.u('2'),'enterprise'), (pg_temp.u('3'),'professional')) as v(t, plan)
   join public.subscription_plans sp on sp.plan_code = v.plan;
   insert into public.branches (id, tenant_id, name, slug) values
     (pg_temp.u('b01'),pg_temp.u('1'),'Cairo','cairo'), (pg_temp.u('b02'),pg_temp.u('2'),'Siwa','siwa'), (pg_temp.u('b04'),pg_temp.u('1'),'Giza','giza');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     (pg_temp.u('c01'),pg_temp.u('1'),pg_temp.u('b01'),'sales','Cairo Sales'), (pg_temp.u('c02'),pg_temp.u('2'),pg_temp.u('b02'),'sales','Siwa Sales'),
     (pg_temp.u('c04'),pg_temp.u('1'),pg_temp.u('b04'),'sales','Giza Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     (pg_temp.u('11'),pg_temp.u('1'),'Owner','owner223@example.com',true,pg_temp.u('a1')),
     (pg_temp.u('12'),pg_temp.u('1'),'Emp','emp223@example.com',true,pg_temp.u('a2')),
     (pg_temp.u('21'),pg_temp.u('2'),'Rival','rival223@example.com',true,pg_temp.u('b1')),
     (pg_temp.u('31'),pg_temp.u('3'),'Small','small223@example.com',true,pg_temp.u('e1'));
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     (pg_temp.u('1'),pg_temp.u('12'),pg_temp.u('b01'),pg_temp.u('c01'),true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
   select v.tid, v.uid, r.id, 'tenant'
   from (values (pg_temp.u('1'),pg_temp.u('11'),'owner'), (pg_temp.u('1'),pg_temp.u('12'),'employee'),
                (pg_temp.u('2'),pg_temp.u('21'),'owner'), (pg_temp.u('3'),pg_temp.u('31'),'owner')) as v(tid, uid, role_code)
   join public.roles r on r.code = v.role_code;

   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.b), 'person', v.name
   from (values ('d1','1','b01','Amal'), ('d2','1','b04','Giza Guest'), ('d3','1','b01','Badr'), ('d4','1','b01','Celine'), ('d5','1','b01','Dina'),
                ('d6','1','b01','Gone'), ('d7','1','b01','Essam'), ('d9','2','b02','Rival Guest')) as v(id, t, b, name);

   -- Leads: the month is the Cairo month. e2 came in on 31 March UTC but 1 April in Cairo, e6 on 28 February UTC but 1 March.
   insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title, created_at, customer_id)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u('b0' || v.t), pg_temp.u('c0' || v.t), v.src, 'new', v.id, v.at::timestamptz, pg_temp.u(v.c)
   from (values ('e1','1','whatsapp','2026-03-10 10:00+00',null), ('e2','1','whatsapp','2026-03-31 22:30+00',null), ('e3','1','whatsapp','2026-03-11 10:00+00','d4'),
                ('e4','1','whatsapp','2026-03-12 10:00+00',null), ('e5','1','whatsapp','2026-03-12 10:00+00',null), ('e6','1','referral','2026-02-28 22:30+00',null),
                ('e7','1','whatsapp','2026-02-28 21:30+00',null), ('e8','2','whatsapp','2026-03-12 10:00+00',null)) as v(id, t, src, at, c);
   update public.leads set lead_status_code = 'duplicate' where id = pg_temp.u('e5');
   insert into public.quotations (id, tenant_id, customer_id, lead_id, owner_user_id, owner_branch_id, owner_department_id, quotation_status_code, quotation_number, currency_code, total_amount, valid_until, sent_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u(v.ld), pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'), v.st, 'Q223-' || v.id, 'EGP', 10, v.vu, v.sa
   from (values ('801','e1','sent',pg_temp.t(14,'00:30'),now()), ('802','e3','accepted',pg_temp.t(14,'10:00'),null), ('803','e4','draft',pg_temp.t(14,'10:00'),null),
                ('804','e6','rejected',null,null)) as v(id, ld, st, vu, sa);

   -- f1 the full trip, f2 cancelled, f3 in Giza with nothing on it, f4 inside Egypt, f5 already completed, f6 to fc other trips, fa a rival's.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id,
                                travel_start_date, travel_end_date, destination_country_code, lead_id, quotation_id)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.b), pg_temp.u(replace(v.b, 'b', 'c')), pg_temp.u(v.c), v.st, 'Trip ' || v.id, 'R223-' || v.id, pg_temp.u(v.ow),
          v.s, v.e, v.dest, pg_temp.u(v.ld), pg_temp.u(v.q)
   from (values ('f1','1','b01','d1','confirmed','12',pg_temp.d(10),pg_temp.d(17),'SA','e1',null), ('f2','1','b01','d1','confirmed','12',pg_temp.d(10),null,'SA','e4',null),
                ('f3','1','b04','d2','confirmed','11',pg_temp.d(10),null,'SA',null,null), ('f4','1','b01','d1','confirmed','12',pg_temp.d(40),null,'EG',null,'802'),
                ('f5','1','b01','d3','confirmed','12',pg_temp.d(11),null,'TR',null,null), ('f6','1','b01','d1','confirmed','12','2025-04-10','2025-04-20','SA',null,null),
                ('f7','1','b01','d1','confirmed','12','2025-06-10',null,'TR',null,null), ('f8','1','b01','d4','confirmed','12','2025-04-11',null,'TR',null,null),
                ('f9','1','b01','d5','draft','12','2025-04-12',null,'SA',null,null), ('fb','1','b01','d7','confirmed','12',pg_temp.d(-30),null,'FR',null,null),
                ('fc','1','b01','d6','confirmed','12','2025-04-13',null,'SA',null,null), ('fa','2','b02','d9','confirmed','21',pg_temp.d(10),null,'SA','e8',null)
        ) as v(id, t, b, c, st, ow, s, e, dest, ld, q);
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), v.st, 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('401','f1','flight_ticket'), ('402','f1','hotel'), ('403','f1','transport'), ('404','f1','visa'), ('405','f1','flight_ticket'), ('406','f1','visa'),
                ('407','f1','flight_ticket'), ('408','f1','visa'), ('409','f4','custom_service'), ('410','f2','visa'), ('411','f2','flight_ticket')) as v(id, bk, st);

   -- 501 good to the last day, 502 one day short, 503 none, 504 of a Giza customer, 505 no application, 506 visa too short, 507 good.
   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code, nationality_code, passport_expiry_date, visa_expiry_date, date_of_birth)
   select pg_temp.u(v.id), pg_temp.u(v.t), pg_temp.u(v.c), 'P', v.id, 'P' || v.id, 'adult', v.nat, v.pass, v.visa, v.dob::date
   from (values ('501','1','d1','EG',pg_temp.trip_end(),null::date,'2000-02-29'), ('502','1','d1','EG',pg_temp.trip_end() - 1,null,'1990-05-05'), ('503','1','d1','EG',null,null,null),
                ('504','1','d2','EG',pg_temp.trip_end(),null,'1991-05-05'), ('505','1','d1','EG',pg_temp.trip_end(),null,null), ('506','1','d1','EG',pg_temp.trip_end(),null,null),
                ('507','1','d1','EG',pg_temp.trip_end(),pg_temp.d(13),null), ('508','1','d1','EG',pg_temp.d(12),pg_temp.d(13),'1992-05-05'), ('509','1','d1','EG',pg_temp.d(12),null,null),
                ('511','1','d1','EG',null,null,null), ('512','1','d1','SA',null,null,null), ('599','2','d9','EG',pg_temp.d(12),null,null)) as v(id, t, c, nat, pass, visa, dob);
   update public.passengers set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('508');
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
   select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p)
   from (values ('401','501'), ('401','502'), ('401','503'), ('403','503'), ('404','501'), ('404','502'), ('404','503'), ('404','504'), ('404','505'), ('404','506'), ('404','507'),
                ('405','501'), ('405','509'), ('408','501'), ('409','511'), ('409','512'), ('410','501'), ('411','501')) as v(i, p);

   insert into public.booking_item_visa_applications (id, tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, submitted_on, issued_on, expires_on, created_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), 'SA', 'umrah',
          pg_temp.d(v.su), pg_temp.d(v.iss), pg_temp.d(v.ex), now() - interval '3 days'
   from (values ('701','404','501',-20,-5,60), ('702','404','502',-9,null::int,null::int), ('703','404','503',null,null,null), ('704','404','504',-4,-2,10),
                ('706','404','506',-20,-10,9), ('707','404','507',-20,-10,13), ('708','408','501',-90,-80,-1), ('709','410','501',-9,null,null), ('710','404','505',-9,null,null)
        ) as v(id, i, p, su, iss, ex);
   update public.booking_item_visa_applications set is_active = false where id = pg_temp.u('710');

   -- Both travellers fly out together just after a Cairo midnight, which is still the day before in UTC. Only 501 has tickets.
   insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, segment_number, airline_code, flight_number, origin_airport_code,
       destination_airport_code, departs_at, ticketing_deadline_at, ticket_number)
   select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), v.n, 'MS', v.f, v.o, v.dest, pg_temp.t(v.day, v.h), pg_temp.t(v.dl, '00:30'), v.tk
   from (values ('401','501',1,'901','CAI','JED',10,'00:30',null::int,'0771111111111'), ('401','502',2,'901','CAI','JED',10,'00:30',5,null),
                ('401','501',3,'902','JED','CAI',18,'12:00',5,'0772222222222'), ('401','502',4,'902','JED','CAI',18,'12:00',5,null),
                ('401','503',5,'904','JED','CAI',18,'14:00',null,null), ('401','501',6,'905','CAI','LXR',18,'15:00',5,null),
                ('405','501',1,'906','CAI','JED',10,'09:00',5,null), ('411','501',1,'907','CAI','JED',10,'09:00',5,null)) as v(i, p, n, f, o, dest, day, h, dl, tk);
   update public.booking_item_flight_segments set is_active = false where booking_item_id = pg_temp.u('401') and segment_number = 6;
   insert into public.booking_item_hotel_stays (id, tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on) values
     (pg_temp.u('601'),pg_temp.u('1'),pg_temp.u('402'),'Hilton',pg_temp.d(10),pg_temp.d(19)), (pg_temp.u('602'),pg_temp.u('1'),pg_temp.u('402'),'Dropped Inn',pg_temp.d(10),pg_temp.d(25));
   update public.booking_item_hotel_stays set is_active = false where id = pg_temp.u('602');
   insert into public.booking_item_transfer_legs (id, tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at) values
     (pg_temp.u('611'),pg_temp.u('1'),pg_temp.u('403'),'Airport','Hilton',pg_temp.t(10,'00:30')), (pg_temp.u('612'),pg_temp.u('1'),pg_temp.u('403'),'Hilton','Mall',pg_temp.t(11,'05:00'));
   update public.booking_item_transfer_legs set is_active = false where id = pg_temp.u('612');

   insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title, due_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.ow), pg_temp.u(v.dep), pg_temp.u(replace(v.dep, 'c', 'b')),
          'call_customer', 'open', v.title, pg_temp.t(v.day, v.h)
   from (values ('901','12','c01','Call Amal',10,'00:00'), ('902','12','c01','Done',10,'09:00'), ('903','12','c01','Next day',11,'00:00'), ('904','11','c04','Giza task',10,'12:00')) as v(id, ow, dep, title, day, h);
   update public.tasks set task_status_code = 'completed' where id = pg_temp.u('902');
   insert into public.documents (id, tenant_id, document_type_code, title, lifecycle_status_code, is_confidential, expires_at, created_by)
   select pg_temp.u(v.id), pg_temp.u('1'), 'contract', v.title, v.st, false, pg_temp.t(14, '00:30'), pg_temp.u('12')
   from (values ('621','Licence','active'), ('622','Old licence','superseded')) as v(id, title, st);

   -- f1 owes 1,100 EGP; the USD invoice sits on its item and is paid; a draft and a voided invoice never count.
   insert into public.invoices (id, tenant_id, customer_id, booking_id, booking_item_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d1'), pg_temp.u(v.bk), pg_temp.u(v.bi), 'I223-' || v.id, pg_temp.d(-5), pg_temp.d(12), v.cur, v.amt, v.st, pg_temp.u('11')
   from (values ('301','f1',null,'EGP',1500::numeric,'issued'), ('302',null,'402','USD',50,'issued'), ('303','f1',null,'EGP',7,'draft'), ('304','f1',null,'EGP',7,'issued')) as v(id, bk, bi, cur, amt, st);
   update public.invoices set voided_at = now() where id = pg_temp.u('304');
   insert into public.payments (id, tenant_id, customer_id, booking_id, booking_item_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.c), pg_temp.u(v.bk), pg_temp.u(v.bi), v.dir, 'cash', v.cur, v.amt, now()
   from (values ('751','d1','f1',null,'customer_payment','EGP',400::numeric), ('752','d1',null,'402','customer_payment','USD',50), ('753','d1',null,'409','customer_payment','EGP',200),
                ('754','d1','f1',null,'supplier_payment','EGP',999), ('755','d1','f2',null,'customer_payment','EGP',5), ('756','d4',null,null,'customer_payment','EGP',563)) as v(id, c, bk, bi, dir, cur, amt);
   insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code) values
     (pg_temp.u('1'),pg_temp.u('751'),pg_temp.u('301'),400,'EGP'), (pg_temp.u('1'),pg_temp.u('752'),pg_temp.u('302'),50,'USD');
   insert into public.refunds (id, tenant_id, payment_direction_code, original_payment_id, customer_id, booking_id, booking_item_id, currency_code, amount, refund_status_code)
   select pg_temp.u(v.id), pg_temp.u('1'), 'customer_refund', pg_temp.u(v.p), pg_temp.u('d1'), pg_temp.u(v.bk), pg_temp.u(v.bi), 'EGP', v.amt, v.st
   from (values ('761','753',null,null,30::numeric,'completed'), ('762','751','f1',null,8,'requested'), ('763',null,null,'401',10,'completed'), ('764','751',null,null,2,'completed')) as v(id, p, bk, bi, amt, st);

   insert into public.customer_tags (tenant_id, customer_id, tag_code, is_active) values
     (pg_temp.u('1'),pg_temp.u('d1'),'family',true), (pg_temp.u('1'),pg_temp.u('d3'),'family',true), (pg_temp.u('1'),pg_temp.u('d5'),'family',true),
     (pg_temp.u('1'),pg_temp.u('d6'),'family',true), (pg_temp.u('1'),pg_temp.u('d7'),'vip',true);
   update public.customer_tags set is_active = false where customer_id = pg_temp.u('d3');
   insert into public.lead_tags (tenant_id, lead_id, tag_code) values (pg_temp.u('1'),pg_temp.u('e3'),'vip');
   update public.customers set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('d6');
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label) values
     (pg_temp.u('1'),'record_tag','diver223','Diver'), (pg_temp.u('2'),'record_tag','rival223','Rival only');

   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('405');
   update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('f2');
   update public.bookings set booking_status_code = 'in_progress' where id = pg_temp.u('f5');
   update public.bookings set booking_status_code = 'completed' where id = pg_temp.u('f5');

   -- The surface.
   select is((select count(*)::int from unnest(array['staff_agenda(date,date)','booking_departure_checklist(uuid)','visa_application_board(uuid)','lead_conversion_report(date,date)',
                'save_customer_segment(uuid,text,text[],integer,integer,text,integer[],numeric,text)','archive_customer_segment(uuid)','segment_customers(uuid)']) as f(sig)
              cross join unnest(array['app.','public.']) as s(sch)
              where has_function_privilege('authenticated', s.sch || f.sig, 'execute') and not has_function_privilege('anon', s.sch || f.sig, 'execute')), 14,
             'signed-in staff may call the seven doors and anon may call none');
   select ok(has_table_privilege('authenticated', 'public.customer_segments', 'select')
             and not has_table_privilege('authenticated', 'public.customer_segments', 'insert, update, delete')
             and not has_table_privilege('anon', 'public.customer_segments', 'select, insert, update, delete'), 'segments are written only through their functions');
   select is((select string_agg(r.code, ',' order by r.code) from public.role_permissions rp join public.roles r on r.id = rp.role_id
              join public.permissions p on p.id = rp.permission_id where p.key = 'VIEW_ADVANCED_DASHBOARDS'), 'ceo,owner', 'only owner and ceo hold the advanced dashboards');
   select is((select string_agg(p.proname, ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'app' and p.prosecdef and p.proname in ('staff_agenda','booking_departure_checklist','visa_application_board','lead_conversion_report','segment_customers')), null,
             'every read runs as the caller, so row level security decides');

   -- The checklist, seen by the owner.
   select pg_temp.as_user(pg_temp.u('a1'));
   set local role authenticated;
   select is(pg_temp.chk('f1','passport'), 'P501:ok, P502:expires_early, P503:missing, P504:ok, P505:ok, P506:ok, P507:ok',
             'a passport must last six months past the last day of the trip, which here is the hotel check-out');
   select is(pg_temp.chk('f1','visa'), 'P501:expires_before_travel, P501:ok, P502:awaiting_issue, P503:not_submitted, P504:ok, P505:no_application, P506:expires_before_travel, P507:ok, -:no_passenger',
             'each traveller of a visa item shows how far the visa is');
   select is(pg_temp.chk('f1','ticket'), 'P501:ok, P501:ok, P502:no_ticket, P502:no_ticket, P503:no_ticket, -:no_segment', 'each live flight needs a ticket, and a flight item needs a flight');
   select is((select string_agg(coalesce(c.reason_code, 'ok') || ' ' || c.amount || ' ' || c.currency_code, ', ' order by c.currency_code)
              from app.booking_departure_checklist(pg_temp.u('f1')) c where c.check_code = 'balance'), 'outstanding 1100.0000 EGP, ok 0.0000 USD',
             'the balance is per currency, and includes an invoice on an item');
   select is((select c.reference || ' ' || (c.relevant_on - pg_temp.d(0)) from app.booking_departure_checklist(pg_temp.u('f1')) c where c.reason_code = 'no_ticket' order by c.reference limit 1),
             'MS901 CAI-JED 10', 'a flight is named by its number, route and Cairo date');
   select is(pg_temp.chk('f3','passport') || ' ' || coalesce(pg_temp.chk('f3','visa'), 'none') || ' ' || coalesce(pg_temp.chk('f3','ticket'), 'none') || ' ' || pg_temp.chk('f3','balance'),
             '-:no_passenger none none -:no_invoice', 'an empty booking says that it has no traveller and no invoice');
   select is(pg_temp.chk('f4','passport'), 'P511:ok, P512:missing', 'an Egyptian needs no passport inside Egypt, a foreigner does');
   select throws_ok($$ select * from app.booking_departure_checklist(pg_temp.u('fa')) $$, 'P0001', null, 'a booking of another company is refused');

   -- The agenda, seen by the owner.
   select is(pg_temp.ag('task_due',10,10), '10 Call Amal | 10 Giza task', 'an open task is listed from Cairo midnight to midnight, a finished one is not');
   select is(pg_temp.ag('booking_start',0,12), '10 Trip f1 | 10 Trip f3 | 11 Trip f5', 'every live trip that starts is listed, a cancelled one is not');
   select is(pg_temp.ag('booking_end',0,20), '17 Trip f1', 'and every one that ends');
   select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',' order by a.title) from app.staff_agenda(pg_temp.d(10), pg_temp.d(11)) a where a.kind = 'booking_start'), '13,2,none',
             'a trip that is still to come shows how many checks are open, a completed one does not');
   select is((select count(*)::int from app.booking_departure_checklist(pg_temp.u('f1')) c where not c.is_ok), 13, 'and the number is the one the checklist gives');
   select is((select string_agg(coalesce(a.open_checks::text, 'none'), ',') from app.staff_agenda(pg_temp.d(-30), pg_temp.d(-30)) a where a.kind = 'booking_start'), 'none',
             'nothing is counted once the trip has started');
   select is(pg_temp.ag('flight_departure',10,10), '10 MS901 CAI-JED', 'one line per flight however many fly, on its Cairo day');
   select is(pg_temp.ag('flight_departure',9,9), null, 'and not on the UTC day before');
   select is(pg_temp.ag('flight_return',10,18), '18 MS902 JED-CAI', 'flying back to where the traveller started is a return');
   select is(pg_temp.ag('flight_departure',11,18), '18 MS904 JED-CAI', 'the same route is no return for somebody who never flew out');
   select is(coalesce(pg_temp.ag('hotel_check_in',0,30), '') || ' / ' || coalesce(pg_temp.ag('hotel_check_out',0,30), ''), '10 Hilton / 19 Hilton', 'a live hotel stay gives its two days');
   select is(pg_temp.ag('transfer',0,30), '10 Airport - Hilton', 'a live transfer is listed');
   select is(pg_temp.ag('ticketing_deadline',0,30), '5 MS901 CAI-JED | 5 MS902 JED-CAI', 'a deadline is listed while a ticket is missing');
   select is(pg_temp.ag('passport_expiry',0,30), '12 P509', 'a passport of a kept passenger is listed, an archived one is not');
   select is(pg_temp.ag('visa_expiry',11,30), '13 P507', 'the same visa date on the passenger and the application is one line');
   select is(pg_temp.ag('visa_expiry',0,10), '9 P506 | 10 P504', 'a visa known only from its application is listed');
   select is(pg_temp.ag('document_expiry',0,30), '14 Licence', 'an active document that expires is listed on its Cairo day');
   select is((select string_agg((a.agenda_on - pg_temp.d(0)) || ' ' || a.reference || ' ' || a.amount || ' ' || a.currency_code, ',') from app.staff_agenda(pg_temp.d(0), pg_temp.d(30)) a where a.kind = 'payment_due'),
             '12 I223-301 1100.0000 EGP', 'an issued invoice is listed with what is still owed; paid, draft and voided ones are not');
   select is((select string_agg((a.agenda_on - pg_temp.d(0)) || ' ' || a.reference, ',') from app.staff_agenda(pg_temp.d(0), pg_temp.d(30)) a where a.kind = 'quotation_expiry'), '14 Q223-801',
             'a sent quotation is listed on the Cairo day it ends');
   select is((select string_agg(a.title, ',' order by a.title) from app.staff_agenda(make_date(2027, 5, 5), make_date(2027, 5, 5)) a where a.kind = 'birthday'), 'P502,P504', 'a birthday is listed, not that of an archived passenger');
   select is((select string_agg(a.title, ',') from app.staff_agenda('1991-05-05', '1991-05-05') a where a.kind = 'birthday'), 'P502', 'the day of birth itself is no birthday');
   select is((select string_agg(a.agenda_on || ' ' || a.title, ',') from app.staff_agenda(make_date(2027, 2, 27), make_date(2027, 3, 1)) a where a.kind = 'birthday'), make_date(2027, 2, 28) || ' P501', 'somebody born on 29 February has it on the 28th');
   select is((select string_agg(a.agenda_on || ' ' || a.title, ',') from app.staff_agenda(make_date(2028, 2, 27), make_date(2028, 3, 1)) a where a.kind = 'birthday'), make_date(2028, 2, 29) || ' P501', 'and on the 29th in a leap year, once');
   select is((select count(*)::int from (select a.agenda_on, lag(a.agenda_on) over (order by a.n) as prev
                from app.staff_agenda(pg_temp.d(0), pg_temp.d(61)) with ordinality as a(agenda_on, starts_at, kind, title, reference, entity_type, entity_id, booking_id, amount, currency_code, open_checks, n)) x
              where x.agenda_on < x.prev), 0, 'the list runs day by day, and 62 days are allowed');
   select throws_ok($$ select * from app.staff_agenda(pg_temp.d(0), pg_temp.d(62)) $$, '22023', null, '63 days are refused');
   select throws_ok($$ select * from app.staff_agenda(pg_temp.d(1), pg_temp.d(0)) $$, '22023', null, 'a window that runs backwards is refused');
   select throws_ok($$ select * from app.staff_agenda(null, pg_temp.d(0)) $$, '22023', null, 'a window without a first day is refused');

   -- The visa board.
   select is((select string_agg(v.passenger_name || ':' || v.board_status || coalesce(' ' || v.days_waiting, ''), ', ' order by v.passenger_name, v.board_status) from app.visa_application_board() v),
             'P501:expired, P501:issued, P502:submitted 9, P503:to_submit 3, P504:issued, P506:issued, P507:issued', 'the board shows each live application, its state and how long it has waited');
   select is((select count(*)::int from app.visa_application_board(pg_temp.u('b04'))) || ' ' || (select count(*)::int from app.visa_application_board(pg_temp.u('b01'))), '0 7', 'the board can be narrowed to one branch');

   -- The conversion report.
   select is((select string_agg(r.month_start || ' ' || r.lead_source_code || ' ' || r.leads || '/' || r.quoted_leads || '/' || r.booked_leads || ' ' || r.conversion_rate || ' ' || r.paid_by_currency, ' | ' order by r.lead_source_code desc)
              from app.lead_conversion_report('2026-03-01', '2026-03-31') r),
             '2026-03-01 whatsapp 3/2/2 0.6667 {"EGP": 558.0000, "USD": 50.0000} | 2026-03-01 referral 1/1/0 0.0000 {}',
             'leads, quotations, bookings and net money by month and source: no duplicate, no cancelled booking, a booking made from a quotation included');
   select is((select string_agg(r.month_start || ' ' || r.leads, ',' order by r.month_start) from app.lead_conversion_report('2026-02-01', '2026-04-30') r where r.lead_source_code = 'whatsapp'),
             '2026-02-01 1,2026-03-01 3,2026-04-01 1', 'the month of a lead is its Cairo month');
   select throws_ok($$ select * from app.lead_conversion_report('2026-03-02', '2026-03-01') $$, '22023', null, 'a report that runs backwards is refused');
   select throws_ok($$ select * from app.lead_conversion_report('2026-03-02', null) $$, '22023', null, 'a report without a last day is refused');

   -- Segments: what may be saved.
   select lives_ok($$ select set_config('t.s1', app.save_customer_segment(null, '  Families  ', array['family','family'])::text, true) $$, 'the owner saves a segment');
   select is((select s.name || ' ' || s.tag_codes::text || ' ' || s.season_months::text from public.customer_segments s where s.id = current_setting('t.s1')::uuid), 'Families {family} {}', 'the name is trimmed and a tag is kept once');
   select throws_ok($$ select app.save_customer_segment(null, 'families') $$, '23505', null, 'a second live segment with the same name is refused');
   select throws_ok($$ select app.save_customer_segment(null, '  ') $$, '22023', null, 'a blank name is refused');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', array['nope']) $$, '22023', null, 'an unknown tag is refused');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', array[null]::text[]) $$, '22023', null, 'so is an empty one');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', array['rival223']) $$, '22023', null, 'so is a tag of another company');
   select lives_ok($$ select app.save_customer_segment(null, 'T0', array['diver223']) $$, 'a tag of the company itself is accepted');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_season_months => array[4,13]) $$, '23514', null, 'there is no month 13');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_season_months => array[0]) $$, '23514', null, 'nor a month 0');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_last_trip_min_days => 5, p_last_trip_max_days => 4) $$, '23514', null, 'a last trip range that runs backwards is refused');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_min_spend => 5) $$, '23514', null, 'a spend without a currency is refused');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_min_spend => 'NaN', p_spend_currency_code => 'EGP') $$, '23514', null, 'a spend that is not a number is refused');

   -- Segments: who they find. These rows are fixtures, so nobody is signed in while they are written.
   reset role;
   select set_config('request.jwt.claims', '', true);
   insert into public.customer_segments (id, tenant_id, name, tag_codes, last_trip_min_days_ago, last_trip_max_days_ago, destination_country_code, season_months, min_spend, spend_currency_code)
   select pg_temp.u(v.id), pg_temp.u(v.t), 'S' || v.id, v.tags::text[], v.lo, v.hi, v.dest, v.mon::integer[], v.spend, v.cur
   from (values ('5a1','1','{}',null::int,null::int,'SA','{4}',null::numeric,null), ('5a2','1','{}',null,null,'TR','{4}',null,null), ('5a3','1','{vip}',null,null,null,'{}',null,null),
                ('5a4','1','{}',30,30,null,'{}',null,null), ('5a5','1','{}',31,null,null,'{}',null,null), ('5a6','1','{}',null,29,null,'{}',null,null),
                ('5a7','1','{}',null,null,null,'{}',563,'EGP'), ('5a8','1','{}',null,null,null,'{}',564,'EGP'), ('5a9','1','{}',null,null,'TR','{}',50,'USD'),
                ('5aa','1','{family}',null,null,'FR','{}',null,null), ('5ab','2','{}',null,null,null,'{}',null,null), ('5ac','1','{}',null,null,null,'{}',0,'EGP')) as v(id, t, tags, lo, hi, dest, mon, spend, cur);
   select pg_temp.as_user(pg_temp.u('a1'));
   set local role authenticated;
   select is((select string_agg(s.full_name, ',') from app.segment_customers(current_setting('t.s1')::uuid) s), 'Amal,Dina', 'a tag finds the customers who carry it: not a removed tag, not an archived customer');
   select is(pg_temp.seg('5a1'), 'Amal', 'Saudi Arabia in April: a draft booking is no trip');
   select is(pg_temp.seg('5a2'), 'Celine', 'Turkey in April: April in Saudi Arabia and June in Turkey do not add up to it');
   select is(pg_temp.seg('5a3'), 'Celine,Essam', 'a tag on the customer''s lead counts too');
   select is((select string_agg(s.full_name || ' ' || (s.last_trip_on - pg_temp.d(0)), ',') from app.segment_customers(pg_temp.u('5a4')) s), 'Essam -30', 'both ends of the last trip range are included');
   select is(pg_temp.seg('5a5'), 'Amal,Celine', 'longer ago than that: a trip still to come is not the last trip');
   select is(coalesce(pg_temp.seg('5a6'), 'none'), 'none', 'and more recent than that');
   select is((select string_agg(s.full_name || ' ' || s.spend || ' ' || s.spend_currency_code, ',') from app.segment_customers(pg_temp.u('5a7')) s), 'Amal 563.0000 EGP,Celine 563.0000 EGP',
             'spend is money received less money returned, in one currency, from exactly the amount asked');
   select is(coalesce(pg_temp.seg('5a8'), 'none'), 'none', 'one more and nobody qualifies');
   select is(pg_temp.seg('5a9') || ' ' || coalesce(pg_temp.seg('5aa'), 'none'), 'Amal none', 'all conditions of a segment must hold together');
   select is(pg_temp.seg('5ac'), 'Amal,Badr,Celine,Dina,Essam,Giza Guest', 'nobody of another company is ever found, and no payment is a spend of zero');

   -- Segments: change and archive.
   select lives_ok($$ select app.save_customer_segment(pg_temp.u('5a1'), 'Spring', array['vip'], 1, 2, 'TR', array[5,4,5], 9, 'USD') $$, 'a segment can be changed');
   select is((select concat_ws(' ', s.name, s.tag_codes, s.last_trip_min_days_ago, s.last_trip_max_days_ago, s.destination_country_code, s.season_months, s.min_spend, s.spend_currency_code)
              from public.customer_segments s where s.id = pg_temp.u('5a1')), 'Spring {vip} 1 2 TR {4,5} 9.0000 USD', 'every part of it');
   select lives_ok($$ select app.archive_customer_segment(pg_temp.u('5a1')) $$, 'a segment can be archived');
   select throws_ok($$ select * from app.segment_customers(pg_temp.u('5a1')) $$, 'P0001', null, 'an archived segment finds nobody');
   select throws_ok($$ select app.save_customer_segment(pg_temp.u('5a1'), 'Again') $$, 'P0001', null, 'nor can it be changed');
   select throws_ok($$ select app.archive_customer_segment(pg_temp.u('5ab')) $$, 'P0001', null, 'a segment of another company cannot be archived');
   select throws_ok($$ select * from app.segment_customers(pg_temp.u('5ab')) $$, 'P0001', null, 'or read');

   -- Who else may look.
   select pg_temp.as_user(pg_temp.u('a2'));
   select is(pg_temp.ag('booking_start',10,10) || ' / ' || pg_temp.ag('task_due',10,10) || ' / ' || pg_temp.chk('f1','passport'),
             '10 Trip f1 / 10 Call Amal / P501:ok, P502:expires_early, P503:missing, P505:ok, P506:ok, P507:ok, -:not_visible',
             'an employee sees their own branch only, and a traveller they may not open is reported, not hidden');
   select is((select count(*)::int from public.customer_segments), 0, 'an employee sees no segment');
   select throws_ok($$ select app.save_customer_segment(null, 'Mine') $$, '42501', null, 'or saves one');
   select pg_temp.as_user(pg_temp.u('b1'));
   select is((select string_agg(a.title, ',' order by a.agenda_on) from app.staff_agenda(pg_temp.d(0), pg_temp.d(30)) a) || ' ' || (select count(*)::int from app.visa_application_board())
             || ' ' || (select sum(r.leads) from app.lead_conversion_report(make_date(2026, 1, 1), make_date(2026, 12, 31)) r) || ' ' || (select string_agg(s.name, ',') from public.customer_segments s),
             'Trip fa,P599 0 1 S5ab', 'another company sees only its own work, leads and segments');
   select pg_temp.as_user(pg_temp.u('e1'));
   select throws_ok($$ select * from app.lead_conversion_report(make_date(2026, 1, 1), make_date(2026, 12, 31)) $$, '42501', null, 'a plan without advanced dashboards has no conversion report');
   reset role;
   select throws_ok($$ update public.customer_segments set tenant_id = pg_temp.u('2') where id = pg_temp.u('5a2') $$, '23514', null, 'a segment never moves to another company');

   -- The edges. A second set of trips from day 100 on, written while nobody is signed in: what is archived, void, refunded, removed
   -- or on another booking must change nothing.
   select set_config('request.jwt.claims', '', true);
   insert into public.customers (id, tenant_id, branch_id, customer_type_code, full_name)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), 'person', v.name
   from (values ('d11','Kamal'), ('d12','Laila'), ('d13','Mona'), ('d14','Nada')) as v(id, name);
   insert into public.leads (id, tenant_id, branch_id, department_id, lead_source_code, lead_status_code, title, created_at, customer_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), 'whatsapp', 'new', v.id, v.at::timestamptz, pg_temp.u(v.c)
   from (values ('e11','2026-05-31 10:00+00','d14'), ('e12','2026-05-10 10:00+00',null), ('e13','2026-05-11 10:00+00',null), ('e14','2026-06-10 10:00+00',null)) as v(id, at, c);
   insert into public.lead_tags (tenant_id, lead_id, tag_code) values (pg_temp.u('1'),pg_temp.u('e11'),'vip');
   update public.lead_tags set is_active = false where lead_id = pg_temp.u('e11');
   insert into public.quotations (id, tenant_id, customer_id, lead_id, owner_user_id, owner_branch_id, owner_department_id, quotation_status_code, quotation_number, currency_code, total_amount, valid_until, sent_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.c), pg_temp.u(v.ld), pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01'), v.st, 'Q223-' || v.id, 'EGP', 10, v.vu, v.sa
   from (values ('811','d11','e11','cancelled',null::timestamptz,null::timestamptz), ('812','d11','e12','cancelled',null,now()), ('813','d11',null,'sent',pg_temp.t(100,'23:59'),now()),
                ('814','d12',null,'sent',pg_temp.t(101,'00:00'),now()), ('815','d13',null,'sent',pg_temp.t(100,'09:00'),now())) as v(id, c, ld, st, vu, sa);
   update public.quotations set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('815');
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, booking_status_code, title, booking_reference, owner_user_id,
                                travel_start_date, travel_end_date, destination_country_code, lead_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('b01'), pg_temp.u('c01'), pg_temp.u(v.c), v.st, 'Trip ' || v.id, 'R223-' || v.id, pg_temp.u('12'), v.s, v.e, 'SA', pg_temp.u(v.ld)
   from (values ('1f1','d11','confirmed',pg_temp.d(100),null::date,null), ('1f2','d11','confirmed',pg_temp.d(100),null,null), ('1f3','d11','confirmed',pg_temp.d(100),pg_temp.d(107),null),
                ('1f4','d11','confirmed',null,null,null), ('1f5','d11','confirmed',pg_temp.d(100),null,null), ('1f6','d11','confirmed',pg_temp.d(100),null,null),
                ('1f7','d11','confirmed',pg_temp.d(100),null,'e12'), ('1f8','d12','confirmed',pg_temp.d(0),null,null), ('1f9','d11','confirmed',pg_temp.d(110),null,null),
                ('1fa','d11','confirmed',pg_temp.d(120),null,null), ('1fb','d12','confirmed',pg_temp.d(-60),null,null), ('1fc','d11','confirmed',pg_temp.d(130),null,'e13'),
                ('1fd','d11','confirmed',pg_temp.d(130),null,'e14'), ('1fe','d13','pending_approval',pg_temp.d(0),null,null), ('1ff','d14','confirmed',pg_temp.d(0),null,null)
        ) as v(id, c, st, s, e, ld);
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, currency_code, owner_user_id, owner_branch_id, owner_department_id)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.bk), v.st, 'confirmed', 'EGP', pg_temp.u('12'), pg_temp.u('b01'), pg_temp.u('c01')
   from (values ('4a1','1f1','flight_ticket'), ('4a2','1f1','visa'), ('4a3','1f1','visa'), ('4a4','1f1','flight_ticket'), ('4a5','1f1','hotel'), ('4a6','1f1','hotel'), ('4a7','1f1','hotel'),
                ('4a8','1f1','visa'), ('4a9','1f2','custom_service'), ('4aa','1f3','umrah'), ('4ab','1f4','visa'), ('4ac','1f5','visa'), ('4ad','1fa','visa'), ('4ae','1f9','flight_ticket'),
                ('4af','1f9','visa'), ('4b0','1f1','visa'), ('4b1','1f1','visa')) as v(id, bk, st);
   -- 521 is one day short of six months after the flight of day 105, 522 is just long enough, 525 and 526 are one day short.
   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code, nationality_code, passport_expiry_date, visa_expiry_date)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d11'), 'P', v.id, 'P' || v.id, 'adult', 'EG', v.pass, v.visa
   from (values ('521',(pg_temp.d(105) + interval '6 months')::date - 1,null::date), ('522',(pg_temp.d(105) + interval '6 months')::date,null), ('523',null::date,null), ('524',null,null),
                ('525',(pg_temp.d(100) + interval '6 months')::date - 1,null), ('526',(pg_temp.d(107) + interval '6 months')::date - 1,null), ('527',pg_temp.d(300),null),
                ('528',pg_temp.d(300),pg_temp.d(100))) as v(id, pass, visa);
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id)
   select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p)
   from (values ('4a1','521'), ('4a2','523'), ('4a3','524'), ('4a4','521'), ('4a4','522'), ('4a8','521'), ('4a9','525'), ('4aa','526'), ('4ab','527'), ('4ab','528'), ('4ac','521'), ('4ad','521'),
                ('4ae','521'), ('4ae','522'), ('4af','522'), ('4b0','521'), ('4b1','521')) as v(i, p);
   insert into public.booking_item_visa_applications (id, tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, submitted_on, issued_on, expires_on, created_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), 'SA', 'umrah', pg_temp.d(v.su), pg_temp.d(v.iss), pg_temp.d(v.ex), pg_temp.t(-2, '00:30')
   from (values ('721','4a2','523',null::int,null::int,null::int), ('722','4a3','524',null,null,null), ('723','4a8','521',null,null,null), ('724','4aa','526',null,null,null), ('725','4ab','527',-20,-10,-1),
                ('726','4ab','528',-20,-10,101), ('727','4ac','521',null,null,null), ('728','4ad','521',null,null,null), ('729','4af','522',-20,-10,0), ('730','4b0','521',null,null,null),
                ('731','4b1','521',null,null,null)) as v(id, i, p, su, iss, ex);
   update public.booking_item_visa_applications set is_active = false where id = pg_temp.u('726');
   insert into public.booking_item_flight_segments (tenant_id, booking_item_id, passenger_id, segment_number, airline_code, flight_number, origin_airport_code,
       destination_airport_code, departs_at, ticketing_deadline_at, ticket_number)
   select pg_temp.u('1'), pg_temp.u(v.i), pg_temp.u(v.p), v.n, 'MS', v.f, v.o, v.dest, pg_temp.t(v.day, '00:30'), pg_temp.t(v.dl, '00:30'), v.tk
   from (values ('4a1','521',1,'930','CAI','JED',140,null::int,null), ('4a4','521',1,'920','CAI','JED',105,null,'0773333333333'), ('4ae','521',1,'923','CAI','JED',109,null,null),
                ('4ae','521',2,'921','JED','CAI',111,103,'0774444444444'), ('4ae','521',3,'922','CAI','DXB',112,104,null), ('4ae','522',4,'922','CAI','DXB',112,104,null)) as v(i, p, n, f, o, dest, day, dl, tk);
   update public.booking_item_flight_segments set is_active = false where flight_number in ('930','923');
   insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
   select pg_temp.u('1'), pg_temp.u(v.i), v.name, pg_temp.d(100), pg_temp.d(101) from (values ('4a5','Archived Inn'), ('4a6','No Show Inn'), ('4a7','Done Inn')) as v(i, name);
   update public.booking_items set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id in (pg_temp.u('4a2'), pg_temp.u('4a5'));
   update public.booking_items set base_status_code = 'no_show' where id in (pg_temp.u('4a3'), pg_temp.u('4a6'));
   update public.booking_items set base_status_code = 'in_progress' where id in (pg_temp.u('4a7'), pg_temp.u('4b0'));
   update public.booking_items set base_status_code = 'completed' where id in (pg_temp.u('4a7'), pg_temp.u('4b0'));
   update public.booking_items set base_status_code = 'cancelled' where id = pg_temp.u('4b1');
   update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('1f5');
   update public.bookings set booking_status_code = 'in_progress' where id = pg_temp.u('1fa');
   update public.bookings set booking_status_code = 'completed' where id = pg_temp.u('1fa');
   update public.bookings set booking_status_code = 'issued' where id in (pg_temp.u('1f6'), pg_temp.u('1f7'));
   update public.bookings set booking_status_code = 'void' where id = pg_temp.u('1f6');
   update public.bookings set booking_status_code = 'refunded' where id = pg_temp.u('1f7');
   update public.bookings set booking_status_code = 'cancelled' where id = pg_temp.u('1ff');
   insert into public.tasks (id, tenant_id, owner_user_id, owner_department_id, owner_branch_id, task_type_code, task_status_code, title, due_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('12'), pg_temp.u('c01'), pg_temp.u('b01'), 'call_customer', v.st, v.title, pg_temp.t(100, '09:00')
   from (values ('905','open','Dropped task'), ('906','overdue','Late task')) as v(id, st, title);
   update public.tasks set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('905');
   insert into public.documents (id, tenant_id, document_type_code, title, lifecycle_status_code, is_confidential, expires_at, created_by)
   values (pg_temp.u('623'), pg_temp.u('1'), 'contract', 'Dropped licence', 'active', false, pg_temp.t(100, '09:00'), pg_temp.u('12'));
   update public.documents set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('623');
   -- 311 is archived, 312 is paid in dollars at 50, 313 asks for nothing.
   insert into public.invoices (id, tenant_id, customer_id, booking_id, invoice_number, invoice_date, due_date, currency_code, total_amount, status_code, created_by)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d11'), pg_temp.u(v.bk), 'I223-' || v.id, pg_temp.d(-5), pg_temp.d(100), 'EGP', v.amt, 'issued', pg_temp.u('11')
   from (values ('311','1f2',9::numeric), ('312','1f3',1200), ('313','1f3',0)) as v(id, bk, amt);
   update public.invoices set is_archived = true, archived_at = now(), archive_reason = 'fixture' where id = pg_temp.u('311');
   insert into public.exchange_rates (id, tenant_id, from_currency_code, to_currency_code, rate, effective_at) values (pg_temp.u('a0a'), pg_temp.u('1'), 'USD', 'EGP', 50, now() - interval '1 day');
   insert into public.payments (id, tenant_id, customer_id, booking_id, payment_direction_code, payment_method_code, currency_code, amount, paid_at)
   select pg_temp.u(v.id), pg_temp.u('1'), pg_temp.u('d11'), pg_temp.u(v.bk), 'customer_payment', 'cash', v.cur, v.amt, now()
   from (values ('771','1f3','USD',10::numeric), ('772','1fc','EGP',100), ('773','1fd','EGP',7)) as v(id, bk, cur, amt);
   insert into public.payment_allocations (tenant_id, payment_id, invoice_id, allocated_amount, currency_code, exchange_rate_id)
   values (pg_temp.u('1'), pg_temp.u('771'), pg_temp.u('312'), 10, 'USD', pg_temp.u('a0a'));
   insert into public.refunds (id, tenant_id, payment_direction_code, customer_id, booking_id, currency_code, amount, refund_status_code)
   values (pg_temp.u('781'), pg_temp.u('1'), 'customer_refund', pg_temp.u('d11'), pg_temp.u('1fc'), 'EGP', 10, 'completed'),
          (pg_temp.u('782'), pg_temp.u('1'), 'supplier_refund', pg_temp.u('d11'), pg_temp.u('1fc'), 'EGP', 5, 'completed');
   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, is_active) values (pg_temp.u('1'),'record_tag','old223','Old',false);
   insert into public.customer_segments (id, tenant_id, name, last_trip_min_days_ago, last_trip_max_days_ago, min_spend, spend_currency_code) values
     (pg_temp.u('5b1'), pg_temp.u('1'), 'S5b1', 0, 0, null, null), (pg_temp.u('5b2'), pg_temp.u('1'), 'S5b2', null, null, 97, 'EGP');

   select pg_temp.as_user(pg_temp.u('a1'));
   set local role authenticated;
   select is(pg_temp.chk('1f1','passport'), 'P521:expires_early, P522:ok', 'the last flight counts on its Cairo day, a removed flight does not count, nor do the travellers of an archived or no-show item');
   select is(pg_temp.chk('1f1','ticket'), 'P521:ok, -:no_segment', 'a flight item whose only flight was removed has no flight');
   select is(pg_temp.chk('1f2','passport') || ' ' || pg_temp.chk('1f3','passport'), 'P525:expires_early P526:expires_early', 'without flights the travel dates decide, the last day when there is one');
   select is(pg_temp.chk('1f4','passport') || ' / ' || pg_temp.chk('1f4','visa'), 'P527:no_return_date, P528:no_return_date / P527:expires_before_travel, P528:no_application',
             'without travel dates a passport cannot be judged, and a visa must be good today');
   select is(pg_temp.chk('1f3','visa'), 'P526:not_submitted', 'an application on an umrah item is checked too');
   select is(pg_temp.chk('1f2','balance') || ' ' || (select sum(c.amount) from app.booking_departure_checklist(pg_temp.u('1f3')) c), '-:no_invoice 700.0000',
             'an archived invoice is none, and a payment in another currency counts at its rate');
   select is(pg_temp.ag('booking_start',100,100), '100 Trip 1f1 | 100 Trip 1f2 | 100 Trip 1f3', 'an archived, void or refunded trip is not on the agenda');
   select is((select a.open_checks from app.staff_agenda(pg_temp.d(0), pg_temp.d(0)) a where a.title = 'Trip 1f8'), 2, 'a trip that starts today still shows its open checks');
   select is(pg_temp.ag('hotel_check_in',100,100), '100 Done Inn', 'a finished service stays on the agenda, an archived or no-show one does not');
   select is(pg_temp.ag('task_due',100,100), '100 Late task', 'an overdue task is listed, an archived one is not');
   select is(pg_temp.ag('flight_departure',105,112) || coalesce(pg_temp.ag('flight_return',105,112), ''), '105 MS920 CAI-JED | 111 MS921 JED-CAI | 112 MS922 CAI-DXB',
             'a flight is a return only to where the traveller left from, on a live flight of the same booking');
   select is(pg_temp.ag('ticketing_deadline',100,112), '104 MS922 CAI-DXB', 'two travellers without a ticket are one deadline, a ticketed flight has none');
   select is(pg_temp.ag('visa_expiry',100,101), '100 P528', 'a visa known only from the passenger is listed, a removed application is not');
   select is(coalesce(pg_temp.ag('document_expiry',100,100), 'none') || ' ' || pg_temp.ag('quotation_expiry',100,100), 'none 100 Kamal', 'archived papers are not listed, nor a quotation that ends at the next midnight');
   select is((select string_agg(a.reference || ' ' || a.amount, ',') from app.staff_agenda(pg_temp.d(100), pg_temp.d(100)) a where a.kind = 'payment_due'), 'I223-312 700.0000', 'nor an archived invoice or one with nothing to pay');
   select is((select string_agg(v.passenger_name || ':' || v.board_status || coalesce(' ' || v.days_waiting, ''), ', ' order by v.n)
              from app.visa_application_board() with ordinality as v(visa_application_id, board_status, days_waiting, booking_id, booking_reference, booking_item_id, branch_id, passenger_id, passenger_name,
                   destination_country_code, visa_type_code, application_reference, submitted_on, issued_on, expires_on, travel_start_date, n) where v.booking_reference <> 'R223-f1'),
             'P521:to_submit 2, P526:to_submit 2, P522:issued, P527:expired', 'the board runs by travel date, undated last; a visa is good through its last day, and only live work is shown');
   select is((select string_agg(r.month_start || ' ' || r.leads || '/' || r.quoted_leads || '/' || r.booked_leads || ' ' || r.paid_by_currency, ' | ' order by r.month_start)
              from app.lead_conversion_report('2026-05-01', '2026-06-30') r), '2026-05-01 3/1/1 {"EGP": 90.0000} | 2026-06-01 1/0/1 {"EGP": 7.0000}',
             'a quotation cancelled after it was sent still quoted, a refunded booking is none, and each month has its own money');
   select is((select r.leads from app.lead_conversion_report('2026-05-01', '2026-05-31') r), 3::bigint, 'the last day of a report is included');
   select is((select string_agg(s.full_name || ' ' || (s.last_trip_on - pg_temp.d(0)), ',') from app.segment_customers(pg_temp.u('5b1')) s), 'Laila 0', 'the latest trip counts from the day it starts, a pending or cancelled one does not');
   select is((select string_agg(s.full_name || ' ' || s.spend, ',') from app.segment_customers(pg_temp.u('5b2')) s), 'Amal 563.0000,Celine 563.0000,Kamal 97.0000', 'money that a supplier returned is not taken off what a customer spent');
   select is((select s.spend from app.segment_customers(pg_temp.u('5ac')) s where s.full_name = 'Badr'), 0::numeric, 'a customer who paid nothing shows a spend of zero');
   select is(pg_temp.seg('5a3'), 'Celine,Essam', 'a tag removed from a lead finds nobody');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', array['old223']) $$, '22023', null, 'a retired tag is refused');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', array['transit']) $$, '22023', null, 'so is a code of another list');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_last_trip_min_days => -1) $$, '23514', null, 'days ago cannot be negative');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_season_months => array[null]::integer[]) $$, '23514', null, 'an empty month is refused');
   select throws_ok($$ select app.save_customer_segment(null, 'T1', p_min_spend => -1, p_spend_currency_code => 'EGP') $$, '23514', null, 'a negative spend is refused');
   select throws_ok($$ select app.save_customer_segment(null, repeat('x', 101)) $$, '23514', null, 'a name has at most 100 characters');
   select lives_ok($$ select app.save_customer_segment(null, 'Spring') $$, 'the name of an archived segment is free again');
   select throws_ok($$ select app.save_customer_segment(pg_temp.u('5ab'), 'Taken') $$, 'P0001', null, 'a segment of another company cannot be changed');
   select throws_ok($$ select app.archive_customer_segment(pg_temp.u('5a1')) $$, 'P0001', null, 'a segment is archived once');
   select is((select string_agg((s.updated_at is not null)::text, ',' order by s.id) from public.customer_segments s where s.id in (pg_temp.u('5a1'), pg_temp.u('5a2'))), 'true,false', 'a change is dated');
   select pg_temp.as_user(pg_temp.u('a2'));
   select throws_ok($$ select app.archive_customer_segment(pg_temp.u('5a2')) $$, '42501', null, 'an employee may not archive a segment');
   select throws_ok($$ select * from app.segment_customers(pg_temp.u('5a2')) $$, '42501', null, 'or read who is in it');
   reset role;
   select set_config('request.jwt.claims', '', true);
   select throws_ok($$ update public.customer_segments set id = pg_temp.u('5af') where id = pg_temp.u('5a2') $$, '23514', null, 'a segment keeps its id');
   select throws_ok($$ update public.customer_segments set created_by = pg_temp.u('12') where id = pg_temp.u('5a2') $$, '23514', null, 'its author');
   select throws_ok($$ update public.customer_segments set created_at = now() - interval '1 day' where id = pg_temp.u('5a2') $$, '23514', null, 'and its date');
   delete from public.role_permissions rp using public.roles r, public.permissions p
    where r.id = rp.role_id and p.id = rp.permission_id and r.code = 'owner' and p.key = 'VIEW_FINANCIAL_DOCUMENTS';
   update public.subscriptions set subscription_status_code = 'expired' where tenant_id = pg_temp.u('1');
   select pg_temp.as_user(pg_temp.u('a1'));
   set local role authenticated;
   select throws_ok($$ select * from app.segment_customers(pg_temp.u('5a7')) $$, '42501', null, 'a segment by spend needs the right to see money');
   select throws_like($$ select app.save_customer_segment(null, 'Unpaid') $$, '%does not permit writes%', 'an expired subscription saves nothing');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is feaf13730dda2932c04822bfb58fa62910d3a012.

7. Check whether `_ORVION_CANONICAL/10_notifications_model.md` contains `Staff reminders are not mandatory.`; if so record Already Applied when its Git blob is 365f94a1324ac7351ec170b4e45c986048ffd2c6, and otherwise stop and report. Otherwise make exactly these 2 edits (canon 10: each employee chooses which staff reminders to receive), each matched once, and change nothing else:

   a) replace the lines
   ```text
   - Finance approval result for relevant booking
   - Passport expiry where configured
   ```
   with
   ```text
   - Finance approval result for relevant booking
   ```

   b) immediately after the lines
   ```text
   - Subscription expiry and read-only warnings

   ```
   insert
   ```text
   Staff reminders are not mandatory. Each employee turns them on or off per kind (passport or visa expiry, document expiry, payment due, ticketing deadline, quotation expiry), and a kind without a choice is on. Owner decision of 2026-12-19; built in F2 on 2026-12-21.

   ```

   The resulting file's Git blob is 365f94a1324ac7351ec170b4e45c986048ffd2c6.

8. Check whether `_ORVION_CANONICAL/25_catalog_registry.md` contains `- quotation_expiry`; if so record Already Applied when its Git blob is f878a951dab6361480b27b26df3b929a454fefef, and otherwise stop and report. Otherwise make exactly this one edit (canon 25: the three new reminder kinds), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - security_alert
   ```
   insert
   ```text
   - payment_due
   - ticketing_deadline
   - quotation_expiry
   ```

   The resulting file's Git blob is f878a951dab6361480b27b26df3b929a454fefef.

9. Check whether `_ORVION_CANONICAL/26_state_machines.md` contains `- quotation_renewed`; if so record Already Applied when its Git blob is 97890844814de75f271d37cacf84f87c17081a22, and otherwise stop and report. Otherwise make exactly this one edit (canon 26: the quotation renewal event), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - quotation_revised
   ```
   insert
   ```text
   - quotation_renewed
   ```

   The resulting file's Git blob is 97890844814de75f271d37cacf84f87c17081a22.

10. Check whether `_ORVION_CANONICAL/27_event_catalog.md` contains `## quotation_renewed`; if so record Already Applied when its Git blob is fc99930ebce9d829a2395bcdeaa62af933fc3bed, and otherwise stop and report. Otherwise make exactly this one edit (canon 27: the quotation_renewed event), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   ## quotation_revised

   Severity: info

   ```
   insert
   ```text
   ## quotation_renewed

   Severity: info

   ```

   The resulting file's Git blob is fc99930ebce9d829a2395bcdeaa62af933fc3bed.

11. Check whether `apps/web/messages/ar.json` contains `"quotation_renewed":`; if so record Already Applied when its Git blob is a60bc8b6323d4ff2a8175f084de2701c2331cbd7, and otherwise stop and report. Otherwise make exactly these 3 edits (the Arabic labels of the four new catalog codes), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "quotation_revised": "تعديل عرض السعر",
   ```
   insert
   ```text
         "quotation_renewed": "تجديد عرض السعر",
   ```

   b) immediately after the line
   ```text
         "passport_expiry": "انتهاء جواز سفر",
   ```
   insert
   ```text
         "payment_due": "دفعة مستحقة",
         "quotation_expiry": "انتهاء عرض السعر",
   ```

   c) replace the line
   ```text
         "supplier_balance": "رصيد مورد"
   ```
   with
   ```text
         "supplier_balance": "رصيد مورد",
         "ticketing_deadline": "موعد إصدار التذكرة"
   ```

   The resulting file's Git blob is a60bc8b6323d4ff2a8175f084de2701c2331cbd7.

12. Check whether `apps/web/messages/en.json` contains `"quotation_renewed": "Quotation renewed"`; if so record Already Applied when its Git blob is e1ba9c954dd11df83c2cb7516f285108eab98ade, and otherwise stop and report. Otherwise make exactly these 3 edits (the English labels of the four new catalog codes), each matched once, and change nothing else:

   a) immediately after the line
   ```text
         "quotation_revised": "Quotation revised",
   ```
   insert
   ```text
         "quotation_renewed": "Quotation renewed",
   ```

   b) immediately after the line
   ```text
         "passport_expiry": "Passport expiry",
   ```
   insert
   ```text
         "payment_due": "Payment due",
         "quotation_expiry": "Quotation expiry",
   ```

   c) replace the line
   ```text
         "supplier_balance": "Supplier balance"
   ```
   with
   ```text
         "supplier_balance": "Supplier balance",
         "ticketing_deadline": "Ticketing deadline"
   ```

   The resulting file's Git blob is e1ba9c954dd11df83c2cb7516f285108eab98ade.

13. Check whether `apps/web/src/lib/database.types.ts` contains `foreignKeyName: "customer_segments_spend_currency_code_fkey"`; if so record Already Applied when its Git blob is 7865b2e0e0470fd76e19af7e7ded42daf8cd57e3, and otherwise stop and report. Otherwise make exactly these 17 edits (the generated database types), each matched once, and change nothing else:

   a) replace the line
   ```text
                       "airline_code": string,"arrives_at": string | null,"booking_item_id": string,"booking_reference": string | null,"cabin_class_code": string | null,"created_at": string,"created_by": string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id": string,"is_active": boolean,"origin_airport_code": string,"passenger_id": string | null,"removed_at": string | null,"removed_by": string | null,"segment_number": number,"tenant_id": string,"ticket_number": string | null,"updated_at": string | null,"updated_by": string | null
   ```
   with
   ```text
                       "airline_code": string,"arrives_at": string | null,"booking_item_id": string,"booking_reference": string | null,"cabin_class_code": string | null,"created_at": string,"created_by": string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id": string,"is_active": boolean,"origin_airport_code": string,"passenger_id": string | null,"removed_at": string | null,"removed_by": string | null,"segment_number": number,"tenant_id": string,"ticket_number": string | null,"ticketing_deadline_at": string | null,"updated_at": string | null,"updated_by": string | null
   ```

   b) replace the line
   ```text
                       "airline_code": string,"arrives_at"?: string | null,"booking_item_id": string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id"?: string,"is_active"?: boolean,"origin_airport_code": string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id": string,"ticket_number"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
   ```
   with
   ```text
                       "airline_code": string,"arrives_at"?: string | null,"booking_item_id": string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id"?: string,"is_active"?: boolean,"origin_airport_code": string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id": string,"ticket_number"?: string | null,"ticketing_deadline_at"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
   ```

   c) replace the line
   ```text
                       "airline_code"?: string,"arrives_at"?: string | null,"booking_item_id"?: string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at"?: string,"destination_airport_code"?: string,"flight_number"?: string,"id"?: string,"is_active"?: boolean,"origin_airport_code"?: string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id"?: string,"ticket_number"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
   ```
   with
   ```text
                       "airline_code"?: string,"arrives_at"?: string | null,"booking_item_id"?: string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at"?: string,"destination_airport_code"?: string,"flight_number"?: string,"id"?: string,"is_active"?: boolean,"origin_airport_code"?: string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id"?: string,"ticket_number"?: string | null,"ticketing_deadline_at"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
   ```

   d) immediately after the lines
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
                   },"customer_segments": {
                     Row: {
                       "created_at": string,"created_by": string | null,"destination_country_code": string | null,"id": string,"is_archived": boolean,"last_trip_max_days_ago": number | null,"last_trip_min_days_ago": number | null,"min_spend": number | null,"name": string,"season_months": (number)[],"spend_currency_code": string | null,"tag_codes": (string)[],"tenant_id": string,"updated_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"last_trip_max_days_ago"?: number | null,"last_trip_min_days_ago"?: number | null,"min_spend"?: number | null,"name": string,"season_months"?: (number)[],"spend_currency_code"?: string | null,"tag_codes"?: (string)[],"tenant_id": string,"updated_at"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"destination_country_code"?: string | null,"id"?: string,"is_archived"?: boolean,"last_trip_max_days_ago"?: number | null,"last_trip_min_days_ago"?: number | null,"min_spend"?: number | null,"name"?: string,"season_months"?: (number)[],"spend_currency_code"?: string | null,"tag_codes"?: (string)[],"tenant_id"?: string,"updated_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "customer_segments_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "customer_segments_destination_country_code_fkey"
         columns: ["destination_country_code"]
   isOneToOne: false
         referencedRelation: "countries"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "customer_segments_spend_currency_code_fkey"
         columns: ["spend_currency_code"]
   isOneToOne: false
         referencedRelation: "currencies"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "customer_segments_tenant_id_fkey"
         columns: ["tenant_id"]
   ```

   e) immediately after the lines
   ```text
         foreignKeyName: "refunds_tenant_id_fkey"
         columns: ["tenant_id"]
   ```
   insert
   ```text
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       }
                     ]
                   },"reminder_log": {
                     Row: {
                       "created_at": string,"entity_id": string,"entity_type": string,"id": string,"notification_type_code": string,"recipient_count": number,"tenant_id": string,"window_key": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"entity_id": string,"entity_type": string,"id"?: string,"notification_type_code": string,"recipient_count": number,"tenant_id": string,"window_key": string
                     }
                     Update: {
                       "created_at"?: string,"entity_id"?: string,"entity_type"?: string,"id"?: string,"notification_type_code"?: string,"recipient_count"?: number,"tenant_id"?: string,"window_key"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "reminder_log_tenant_id_fkey"
         columns: ["tenant_id"]
   ```

   f) immediately after the lines
   ```text
         foreignKeyName: "tenant_license_activations_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```
   insert
   ```text
       }
                     ]
                   },"tenant_settings": {
                     Row: {
                       "created_at": string,"created_by": string | null,"expiry_lead_days": (number)[],"id": string,"licence_number": string | null,"logo_path": string | null,"payment_lead_days": number,"quotation_lead_days": number,"tenant_id": string,"updated_at": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id": string,"updated_at"?: string | null
                     }
                     Update: {
                       "created_at"?: string,"created_by"?: string | null,"expiry_lead_days"?: (number)[],"id"?: string,"licence_number"?: string | null,"logo_path"?: string | null,"payment_lead_days"?: number,"quotation_lead_days"?: number,"tenant_id"?: string,"updated_at"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "tenant_settings_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "tenant_settings_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: true
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```

   g) immediately after the lines
   ```text
         foreignKeyName: "user_permission_grants_user_fkey"
         columns: ["tenant_id","user_id"]
   ```
   insert
   ```text
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"user_reminder_preferences": {
                     Row: {
                       "created_at": string,"id": string,"is_enabled": boolean,"notification_type_code": string,"tenant_id": string,"updated_at": string | null,"user_id": string
                     }
                     ComputedFields: never
                     Insert: {
                       "created_at"?: string,"id"?: string,"is_enabled": boolean,"notification_type_code": string,"tenant_id": string,"updated_at"?: string | null,"user_id": string
                     }
                     Update: {
                       "created_at"?: string,"id"?: string,"is_enabled"?: boolean,"notification_type_code"?: string,"tenant_id"?: string,"updated_at"?: string | null,"user_id"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "user_reminder_preferences_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "user_reminder_preferences_user_fkey"
         columns: ["tenant_id","user_id"]
   ```

   h) immediately after the lines
   ```text
   { Args: { "p_reason"?: string,"p_task_id": string,"p_to_status": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "archive_customer_segment":
   { Args: { "p_segment_id": string }; Returns: undefined
                              },
   ```

   i) immediately after the lines
   ```text
   { Args: { "p_branch_id"?: string,"p_department_id"?: string,"p_role_code": string,"p_scope_type"?: string,"p_user_id": string }; Returns: string
                              },
   ```
   insert
   ```text
   "booking_departure_checklist":
   { Args: { "p_booking_id": string }; Returns: {
                 "amount": number,"booking_item_id": string,"check_code": string,"currency_code": string,"is_ok": boolean,"passenger_id": string,"passenger_name": string,"reason_code": string,"reference": string,"relevant_on": string
               }[]
                              },
   ```

   j) immediately after the lines
   ```text
                 "assigned_user_id": string,"branch_id": string,"customer_id": string,"department_id": string,"expected_value": number,"is_ready": boolean,"lead_id": string,"lead_status_code": string,"reason": string,"reason_code": string,"requested_service_type_code": string,"title": string
               }[]
                              },
   ```
   insert
   ```text
   "lead_conversion_report":
   { Args: { "p_from": string,"p_to": string }; Returns: {
                 "booked_leads": number,"conversion_rate": number,"lead_source_code": string,"leads": number,"month_start": string,"paid_by_currency": Json,"quoted_leads": number
               }[]
                              },
   ```

   k) immediately after the lines
   ```text
   { Args: { "p_lead_id": string,"p_tag_code": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "renew_quotation":
   { Args: { "p_quotation_id": string,"p_valid_until": string }; Returns: string
                              },
   ```

   l) immediately after the lines
   ```text
                 "actual_amount": number,"currency_code": string,"employee_name": string,"item_count": number,"target_amount": number,"target_month": string,"user_id": string
               }[]
                              },
   ```
   insert
   ```text
   "save_customer_segment":
   { Args: { "p_destination_country_code"?: string,"p_last_trip_max_days"?: number,"p_last_trip_min_days"?: number,"p_min_spend"?: number,"p_name": string,"p_season_months"?: (number)[],"p_segment_id": string,"p_spend_currency_code"?: string,"p_tag_codes"?: (string)[] }; Returns: string
                              },
   ```

   m) immediately after the lines
   ```text
   { Args: Record<PropertyKey, never>; Returns: number
                              },
   ```
   insert
   ```text
   "segment_customers":
   { Args: { "p_segment_id": string }; Returns: {
                 "customer_id": string,"full_name": string,"last_trip_on": string,"marketing_opt_in": boolean,"primary_email": string,"primary_phone": string,"spend": number,"spend_currency_code": string
               }[]
                              },
   ```

   n) immediately after the lines
   ```text
   { Args: { "p_active": boolean,"p_document_id": string,"p_reason": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "set_my_reminder_preference":
   { Args: { "p_is_enabled": boolean,"p_kind": string }; Returns: string
                              },
   ```

   o) immediately after the lines
   ```text
   { Args: { "p_amount": number,"p_currency_code": string,"p_month": string,"p_user_id": string }; Returns: string
                              },
   ```
   insert
   ```text
   "set_tenant_settings":
   { Args: { "p_expiry_lead_days": (number)[],"p_licence_number": string,"p_logo_path": string,"p_payment_lead_days": number,"p_quotation_lead_days": number }; Returns: string
                              },
   ```

   p) immediately after the lines
   ```text
   { Args: { "p_is_active": boolean,"p_user_id": string }; Returns: undefined
                              },
   ```
   insert
   ```text
   "staff_agenda":
   { Args: { "p_from": string,"p_to": string }; Returns: {
                 "agenda_on": string,"amount": number,"booking_id": string,"currency_code": string,"entity_id": string,"entity_type": string,"kind": string,"open_checks": number,"reference": string,"starts_at": string,"title": string
               }[]
                              },
   ```

   q) immediately after the lines
   ```text
   { Args: { "p_file_name": string,"p_file_size"?: number,"p_file_type_code": string,"p_note"?: string }; Returns: string
                              },
   ```
   insert
   ```text
   "visa_application_board":
   { Args: { "p_branch_id"?: string }; Returns: {
                 "application_reference": string,"board_status": string,"booking_id": string,"booking_item_id": string,"booking_reference": string,"branch_id": string,"days_waiting": number,"destination_country_code": string,"expires_on": string,"issued_on": string,"passenger_id": string,"passenger_name": string,"submitted_on": string,"travel_start_date": string,"visa_application_id": string,"visa_type_code": string
               }[]
                              },
   ```

   The resulting file's Git blob is 7865b2e0e0470fd76e19af7e7ded42daf8cd57e3.

14. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `p_quotation_id uuid, p_valid_until timestamp with time zone`; if so record Already Applied when its Git blob is cd3c699748bf38af8fe06810f9ed6470d3cbb39d, and otherwise stop and report. Otherwise make exactly these 14 edits (the generated API contract), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `advance_task` | p_task_id uuid, p_to_status text, p_reason text | `void` | invoker | per transition: COMPLETE_TASK | - | tasks | 3 | yes |
   ```
   insert
   ```text
   | `archive_customer_segment` | p_segment_id uuid | `void` | invoker | MANAGE_MARKETING_CAMPAIGN | - | customer_segments | 2 | -- |
   ```

   b) immediately after the line
   ```text
   | `assign_user_role` | p_user_id uuid, p_role_code text, p_scope_type text, p_branch_id uuid, p_department_id ... | `uuid` | invoker | MANAGE_USERS | user_role_assignments | - | 3 | yes |
   ```
   insert
   ```text
   | `booking_departure_checklist` | p_booking_id uuid | `TABLE(check_code text, is_ok boolean, reason_code text, booking_item_id uuid, passenger_id uuid, passenger_name text, reference text, relevant_on date, amount numeric, currency_code text)` | invoker | - | - | - | 2 | -- |
   ```

   c) immediately after the line
   ```text
   | `lead_booking_readiness` | p_lead_id uuid | `TABLE(lead_id uuid, is_ready boolean, reason_code text, reason text, customer_id uuid, lead_status_code text, requested_service_type_code text, branch_id uuid, department_id uuid, assigned_user_id uuid, expected_value numeric, title text)` | invoker | - | - | - | 2 | yes |
   ```
   insert
   ```text
   | `lead_conversion_report` | p_from date, p_to date | `TABLE(month_start date, lead_source_code text, leads bigint, quoted_leads bigint, booked_leads bigint, conversion_rate numeric, paid_by_currency jsonb)` | invoker | VIEW_ADVANCED_DASHBOARDS | - | - | 2 | -- |
   ```

   d) immediately after the line
   ```text
   | `remove_lead_tag` | p_lead_id uuid, p_tag_code text | `void` | invoker | assigned handler or ASSIGN_LEAD (TRANS-2) | - | lead_tags | 2 | yes |
   ```
   insert
   ```text
   | `renew_quotation` | p_quotation_id uuid, p_valid_until timestamp with time zone | `uuid` | invoker | SEND_QUOTATION | - | quotations | 4 | -- |
   ```

   e) immediately after the line
   ```text
   | `sales_target_progress` | p_month date | `TABLE(user_id uuid, employee_name text, target_month date, currency_code text, target_amount numeric, actual_amount numeric, item_count bigint)` | invoker | inline has_permission check | - | - | 1 | -- |
   ```
   insert
   ```text
   | `save_customer_segment` | p_segment_id uuid, p_name text, p_tag_codes text[], p_last_trip_min_days integer, p_las... | `uuid` | invoker | MANAGE_MARKETING_CAMPAIGN | customer_segments | customer_segments | 4 | -- |
   ```

   f) immediately after the line
   ```text
   | `seed_default_chart_of_accounts` |  | `integer` | invoker | CREATE_JOURNAL_ENTRY | chart_of_accounts | - | 1 | yes |
   ```
   insert
   ```text
   | `segment_customers` | p_segment_id uuid | `TABLE(customer_id uuid, full_name text, primary_phone text, primary_email text, marketing_opt_in boolean, last_trip_on date, spend numeric, spend_currency_code text)` | invoker | MANAGE_MARKETING_CAMPAIGN or VIEW_FINANCIAL_DOCUMENTS | - | - | 2 | -- |
   ```

   g) immediately after the line
   ```text
   | `set_document_legal_hold` | p_document_id uuid, p_active boolean, p_reason text | `void` | invoker | - | - | documents | 5 | yes |
   ```
   insert
   ```text
   | `set_my_reminder_preference` | p_kind text, p_is_enabled boolean | `uuid` | invoker | - | user_reminder_preferences | - | 2 | -- |
   ```

   h) immediately after the line
   ```text
   | `set_sales_target` | p_user_id uuid, p_month date, p_currency_code text, p_amount numeric | `uuid` | invoker | MANAGE_USERS | sales_targets | - | 3 | -- |
   ```
   insert
   ```text
   | `set_tenant_settings` | p_logo_path text, p_licence_number text, p_expiry_lead_days integer[], p_payment_lead_d... | `uuid` | invoker | MANAGE_TENANT_SETTINGS | tenant_settings | - | 3 | -- |
   ```

   i) immediately after the line
   ```text
   | `set_user_active` | p_user_id uuid, p_is_active boolean | `void` | invoker | MANAGE_USERS | - | users | 2 | yes |
   ```
   insert
   ```text
   | `staff_agenda` | p_from date, p_to date | `TABLE(agenda_on date, starts_at timestamp with time zone, kind text, title text, reference text, entity_type text, entity_id uuid, booking_id uuid, amount numeric, currency_code text, open_checks integer)` | invoker | - | - | - | 2 | -- |
   ```

   j) immediately after the line
   ```text
   | `upload_subscription_payment_proof` | p_file_name text, p_file_type_code text, p_file_size bigint, p_note text | `uuid` | invoker | MANAGE_TENANT_SETTINGS | document_links, document_versions, documents, subscription_payment_proofs | documents | 4 | yes |
   ```
   insert
   ```text
   | `visa_application_board` | p_branch_id uuid | `TABLE(visa_application_id uuid, board_status text, days_waiting integer, booking_id uuid, booking_reference text, booking_item_id uuid, branch_id uuid, passenger_id uuid, passenger_name text, destination_country_code text, visa_type_code text, application_reference text, submitted_on date, issued_on date, expires_on date, travel_start_date date)` | invoker | - | - | - | 1 | -- |
   ```

   k) replace the line
   ```text
   **106 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```
   with
   ```text
   **116 RPC endpoints executable by `authenticated`; 97 exercised over HTTP by a suite.**
   ```

   l) immediately after the line
   ```text
   | `customer_notes` | `SIU-` | yes | conditional | scope_isolation |
   ```
   insert
   ```text
   | `customer_segments` | `S---` | no | no | marketing_read |
   ```

   m) immediately after the line
   ```text
   | `tasks` | `SIU-` | yes | conditional | scope_isolation |
   ```
   insert
   ```text
   | `tenant_settings` | `S---` | no | no | tenant_read |
   ```

   n) immediately after the line
   ```text
   | `user_permission_grants` | `SIU-` | yes | conditional | scope_insert, scope_read, scope_update |
   ```
   insert
   ```text
   | `user_reminder_preferences` | `S---` | no | no | own_read |
   ```

   The resulting file's Git blob is cd3c699748bf38af8fe06810f9ed6470d3cbb39d.

15. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-21 (CRM SPEC-366`; if so record Already Applied when its Git blob is 6374c8cf14333e45fb654ef10f1cf83fc4da3d7c, and otherwise stop and report. Otherwise make exactly these 2 edits (the plan records SPEC-366), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-20 (CRM SPEC-365, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F1 finance group (Hajj and Umrah price cap, account statements, daily cash summary, sales targets and margin report, instalment plans, cancellation with supplier penalty) and BOOK-14 and TENANT-2. Migrations `20261219100000` to `20261220130000`, guard tests 214 to 220.)
   ```
   with
   ```text
   Last updated: 2026-12-21 (CRM SPEC-366, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F2 group (tenant settings, reminder choices, the reminder engine, quotation renewal, ticketing deadlines, staff agenda, departure checklist, visa board, lead conversion report and customer segments). Migrations `20261221090000` to `20261221110000`, guard tests 221 to 223.)

   Previously: 2026-12-20 (CRM SPEC-365, under the owner's order of 2026-12-19 to add features before the hosted launch and the standing Gate 2 of 2026-11-30: the F1 finance group (Hajj and Umrah price cap, account statements, daily cash summary, sales targets and margin report, instalment plans, cancellation with supplier penalty) and BOOK-14 and TENANT-2. Migrations `20261219100000` to `20261220130000`, guard tests 214 to 220.)
   ```

   b) replace the line
   ```text
   - **EC-2 (met at `B6-EXIT`, SPEC-339):** Tests 57/58 carry 54/17/3, and `MASTER_SURFACE_DISPOSITION.md` states each writable surface's rationale. PAX-4 is fixed and STEPUP-1 is resolved for its `B6-EXIT` members (SPEC-320/324, Tests 58/130/183). RPC-1 is resolved by SPEC-330: Test 186 pins the four permissions enforced nowhere (MANAGE_ROLES, whose role matrix no member may write, and ACCESS_API_FULL, ACCESS_API_READ_ONLY and VIEW_ADVANCED_DASHBOARDS, whose surfaces do not exist and which no role holds) as a set that can only shrink.
   ```
   with
   ```text
   - **EC-2 (met at `B6-EXIT`, SPEC-339):** Tests 57/58 carry 54/17/3, and `MASTER_SURFACE_DISPOSITION.md` states each writable surface's rationale. PAX-4 is fixed and STEPUP-1 is resolved for its `B6-EXIT` members (SPEC-320/324, Tests 58/130/183). RPC-1 is resolved by SPEC-330: Test 186 pins the four permissions enforced nowhere (MANAGE_ROLES, whose role matrix no member may write, and ACCESS_API_FULL, ACCESS_API_READ_ONLY and VIEW_ADVANCED_DASHBOARDS, whose surfaces do not exist and which no role holds) as a set that can only shrink. SPEC-366 shrank it to three: the lead conversion report charges VIEW_ADVANCED_DASHBOARDS, held by `owner` and `ceo`.
   ```

   The resulting file's Git blob is 6374c8cf14333e45fb654ef10f1cf83fc4da3d7c.

16. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Trigger met for one of the three, 2026-12-21 (CRM SPEC-366`; if so record Already Applied when its Git blob is 586938e9f913d4a45a622f9b01c570a91b994c8a, and otherwise stop and report. Otherwise make exactly these 2 edits (PERM-1 and RPC-1 updated: the lead conversion report uses VIEW_ADVANCED_DASHBOARDS), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-20 (CRM SPEC-365, F1 finance features: BOOK-14 registers and fixes that a booking item awaiting finance approval could reach `in_progress` or `completed` by a direct UPDATE, and TENANT-2 that a tenant could be provisioned with no currency, which made every quotation fail; migration `20261219100000`, guard test 214.)
   ```
   with
   ```text
   Last updated: 2026-12-21 (CRM SPEC-366, F2 features: no finding opened; PERM-1 and RPC-1 are updated because `VIEW_ADVANCED_DASHBOARDS` now has a surface, the lead conversion report, and is held by `owner` and `ceo`; migration `20261221110000`, guard tests 186 and 223.)

   Previously: 2026-12-20 (CRM SPEC-365, F1 finance features: BOOK-14 registers and fixes that a booking item awaiting finance approval could reach `in_progress` or `completed` by a direct UPDATE, and TENANT-2 that a tenant could be provisioned with no currency, which made every quotation fail; migration `20261219100000`, guard test 214.)
   ```

   b) immediately after the line
   ```text
   - **Trigger for revisiting:** the first tenant-facing API-key or service-account feature, or the first "advanced" dashboard. Either brings its own gating assertion.
   ```
   insert
   ```text
   - **Trigger met for one of the three, 2026-12-21 (CRM SPEC-366, `20261221110000`):** `app.lead_conversion_report` is the first advanced dashboard. It charges `VIEW_ADVANCED_DASHBOARDS`, granted to `owner` and `ceo`; only the enterprise plan carries the feature. Test 223 proves the refusal on a plan without it, and Test 186 now pins three unenforced permissions. `ACCESS_API_*` are unchanged.
   ```

   The resulting file's Git blob is 586938e9f913d4a45a622f9b01c570a91b994c8a.

17. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `93 of 93 recorded`; if so record Already Applied when its Git blob is 4579e78d7f8a1ca6aeeca69498c56d620a1cbaef, and otherwise stop and report. Otherwise make exactly these 7 edits (93 of 93 surfaces recorded, the four new tables included), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-20 (CRM SPEC-365: `pilgrimage_price_caps` and `sales_targets` are born `AUDITED` at `ADVERSARIAL` (tests 215 and 218); `booking_items` gains BOOK-14 and `tenants` TENANT-2, both fixed by `20261219100000` and proved by test 214.)
   ```
   with
   ```text
   Last updated: 2026-12-21 (CRM SPEC-366: `tenant_settings`, `user_reminder_preferences`, `reminder_log` and `customer_segments` are born `AUDITED` at `ADVERSARIAL`, proved by tests 221, 222 and 223.)

   Previously: 2026-12-20 (CRM SPEC-365: `pilgrimage_price_caps` and `sales_targets` are born `AUDITED` at `ADVERSARIAL` (tests 215 and 218); `booking_items` gains BOOK-14 and `tenants` TENANT-2, both fixed by `20261219100000` and proved by test 214.)
   ```

   b) replace the line
   ```text
   **89 of 89 recorded · 73 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **93 of 93 recorded · 77 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 89 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 93 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) immediately after the line
   ```text
   | `customer_notes` | **AUDITED** | ADVERSARIAL | `SPEC-310-a-customer-note-stays-with-its-customer-and-its-author` | CUST-15, CUST-16, BRANCH-3 | `173_a_customer_note_stays_with_its_customer_and_its_author_test.sql` (14 assertions; DOOR, INPUT and PRIVILEGE declared, the rest N/A) proves that the guard is installed and the grants are unchanged; that a note added at the table door has its text trimmed and a blank one is refused, as through the RPC; that the author may still correct their own note; that a note cannot be moved to another customer, even by its author; that an employee cannot rewrite or blank the `owner`'s note but may still pin it; that `created_at` is kept on update; and that `app.add_customer_note` still adds its trimmed note. Tests 10, 19, 53, 58, 67, 71, 85, 111, 142 and 144 pass unchanged, and test 71 (the merge) catches a guard that does not pass `postgres` through. **Swept and classified as non-defects:** the author is derived, never named; a confidential note is invisible to others and only its author may mark it (`scope_isolation`); no DELETE grant (an employee and an `owner` at `aal2`); archiving needs ARCHIVE_RECORD, so an employee is refused; a role without CREATE_CUSTOMER is refused on both doors; another tenant reads no note and cannot add one; anonymous REST is refused (401) and does not reach the RPC (404). **Recorded positions:** `created_at` is caller-supplied on INSERT (SPEC-216's schema-wide question); an archived note may be inserted at the door; archiving a note also needs CREATE_CUSTOMER, so a `finance_manager` holding ARCHIVE_RECORD is refused; notes record no event on any door, the RPC's included; pinning stays open to every writer in scope. 0 hosted notes. |
   ```
   insert
   ```text
   | `customer_segments` | **AUDITED** | ADVERSARIAL | `SPEC-366-reminders-agenda-segments-and-tenant-settings` | — | `223_staff_agenda_checklist_board_conversion_and_segments_test.sql` (121 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves only a `MANAGE_MARKETING_CAMPAIGN` holder saves, reads or archives a segment, through its RPC and never by a direct table write, another tenant sees only its own, an archived segment is neither read nor edited, and a minimum-spend rule also needs `VIEW_FINANCIAL_DOCUMENTS`. Born with the table (`20261221110000`), in the contract that adds it. |
   ```

   e) immediately after the line
   ```text
   | `refunds` | **AUDITED** | ADVERSARIAL | `SPEC-217-refund-door-integrity` | RFD-1, RFD-2, RFD-3 | `123_refund_door_integrity_test.sql` proves real-row visibility, absent RECORD_REFUND, unchanged balance after refused direction and currency changes, the RPC's three-event lifecycle, allowed direct customer and supplier paths, the requested positive entry rule, server-derived completion, MFA and tenant boundaries. SPEC-217 closes **RFD-1**, **RFD-2** and the `refunds` instance of **ENTRY-1** with one refund-local guard; catalog, subscription, status-transition and creator-attribution controls remain. **RFD-3 remains OPEN:** a legal authorized direct status progression still emits no refund event; changing event authority while retaining RPC `p_reason` is a separate repair. `authenticated` has no DELETE grant. **2026-11-21 (CRM SPEC-326):** `AUDITED`, because RFD-3 is fixed in the gap register: `20261121110000` and `184_refund_conversation_and_settlement_are_recorded_on_every_door_test.sql` prove that the table door records a refund's request, approval and completion once each under the caller, that the RPC door records the same three acts once each with its reasons, and that `completed_at` is server-stamped on both doors, verified on Platinum Primary. |
   ```
   insert
   ```text
   | `reminder_log` | **AUDITED** | ADVERSARIAL | `SPEC-366-reminders-agenda-segments-and-tenant-settings` | — | `222_staff_reminders_fire_once_per_window_test.sql` (57 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves each reminder is recorded once per item and window, and only by the reminder job; no client role holds any grant on the table. Born with the table (`20261221100000`), in the contract that adds it. |
   ```

   f) immediately after the line
   ```text
   | `tenant_license_activations` | **AUDITED** | ADVERSARIAL | `SPEC-247-an-activation-code-carries-the-platforms-current-decision` | LIC-4, LIC-5 | `147_an_activation_code_carries_the_platforms_current_decision_test.sql` proves that the Platform Owner's suspension revokes a tenant's outstanding code, audited once with its reason, that the tenant `owner` at aal2 is then refused the old code with the generic message and the tenant stays suspended, and that cancellation does the same; that `grace_period` and `read_only` keep the code, a code issued after the suspension restores the tenant, and another tenant's code is untouched; and that a second live code for one tenant is refused at the statement while sequential rotation and issuance after a consumed code are unchanged. `verify_journey_branches.ps1` proves the pre-cancellation code refused over HTTP and the tenant left cancelled. Installed/restored mutations dropping the index, narrowing it to revocation only, revoking on no transition, on suspension only or on every transition reopen each attack; revoking on no transition reopens the two HTTP checks. Two live sessions proved the concurrent issuance refused and the suspension-versus-redemption race resolved in both orders without deadlock. Swept and classified as non-defects: no signed-in privilege on the table and a `platform_only` policy; an aal1 owner, an employee and a rival tenant's owner holding a live code refused; revoked, expired, replayed and unknown codes refused with one generic message; LIC-2's compare-and-swap; only the SHA-256 is stored and no event carries the plaintext; a plan retired after issuance refused inside activation with nothing consumed; a revocation committing mid-redemption refused by the consumed-xor-revoked CHECK with a constraint-named message, visible only to the holder of the real code. LIC-1 (a refused redemption is not audited) stays an accepted residual; SUB-4 is the `subscriptions` surface's |
   ```
   insert
   ```text
   | `tenant_settings` | **AUDITED** | ADVERSARIAL | `SPEC-366-reminders-agenda-segments-and-tenant-settings` | — | `221_tenant_settings_and_reminder_choices_test.sql` (41 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves only a `MANAGE_TENANT_SETTINGS` holder changes the settings, through its RPC and never by a direct table write, members read their own tenant's row and another tenant's is invisible. Born with the table (`20261221090000`), in the contract that adds it. |
   ```

   g) immediately after the line
   ```text
   | `user_permission_grants` | **AUDITED** | ADVERSARIAL | `SPEC-307-rates-grants-and-catalog-values-change-only-with-step-up-and-a-record` | USR-3, RBAC-7, ADMIN-4, USR-6 | `167_a_permission_grant_changes_only_with_step_up_and_every_move_is_recorded_test.sql` (10 assertions, ten attack classes declared, TENANT, STATE, INPUT, CONCURRENCY, REPLAY and BUSINESS N/A) proves that a ceo grants only at `aal2` and an employee cannot grant itself `MANAGE_PERMISSIONS`; that a live grant moved to another user is recorded as revoked from the first and granted to the second, a grant turned into a deny as the grant leaving and the deny taking effect, and a reason edit records nothing; and that a session-less platform write lands. Tests 10 (MEAS-2: seventeen tables), 92, 96 and 99 (a leftover claim cleared before a system-path grant write, as test 38 since SPEC-300; test 92's foreign-key proof by the owner at `aal2`) moved for those reasons; 35, 83, 98, 103, 106, 116, 120, 126, 131, 134, 141 and 150 pass unchanged. **Swept and classified as non-defects:** an employee is refused by RLS; the platform-permission guard (SUB-3) is unchanged. **Recorded positions:** `created_at` is caller-supplied on INSERT and read by nothing that decides (SPEC-216's schema-wide question); the grant events keep the `warning` severity they have carried since `202607059800`, where canon 27 lists `security`. 0 hosted grants. **2026-12-07 (CRM SPEC-353): ADMIN-4** fixed: `app.guard_permission_grant_authority` refuses a grant of a key the caller does not hold and any grant or deny on an owner by a non-owner; `public.grant_user_permission` and `public.revoke_user_permission` are the bounded doors. Tests 204 and 205 pin it. |
   ```
   insert
   ```text
   | `user_reminder_preferences` | **AUDITED** | ADVERSARIAL | `SPEC-366-reminders-agenda-segments-and-tenant-settings` | — | `221_tenant_settings_and_reminder_choices_test.sql` (41 assertions; TENANT, AUTH, PRIVILEGE, INPUT, BUSINESS and STATE declared) proves a user reads and changes only the own choices, through the RPC and never by a direct table write. Born with the table (`20261221090000`), in the contract that adds it. |
   ```

   The resulting file's Git blob is 4579e78d7f8a1ca6aeeca69498c56d620a1cbaef.

18. Check whether `scripts/verify_database.sql` contains `if n <> 93 then raise exception 'CHECK 2 FAILED: expected 93 public tables`; if so record Already Applied when its Git blob is 85502a081c4ed4a463a4b54b2598cdcb742e21fd, and otherwise stop and report. Otherwise make exactly these 4 edits (the DATABASE smoke expects 93 public tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 89 public base tables, 82 catalog types, 686 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 93 public base tables, 82 catalog types, 690 catalog
   ```

   b) replace the line
   ```text
       if n <> 89 then raise exception 'CHECK 2 FAILED: expected 89 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 91 since 20261221090000 (F2 extension items 5+2): `tenant_settings` holds one row of company choices per
       -- tenant and `user_reminder_preferences` one choice per employee and reminder kind, each written only by its RPC.
       -- 92 since 20261221100000 (F2 items 1, 9, 12): `reminder_log` holds one row per reminder already sent.
       if n <> 93 then raise exception 'CHECK 2 FAILED: expected 93 public tables, found %', n; end if;
   ```

   c) replace the line
   ```text
       if n <> 686 then raise exception 'CHECK 6b FAILED: expected 686 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 686 -> 689: F2 (20261221090000) registered payment_due, ticketing_deadline and quotation_expiry on
       -- notification_type; `enforce_catalog_codes` refuses a notification of an unregistered kind.
       -- 689 -> 690: F2 (20261221100000) registered quotation_renewed on event_type.
       if n <> 690 then raise exception 'CHECK 6b FAILED: expected 690 catalog_values, found %', n; end if;
   ```

   d) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (89 tables, RLS + policies, resolver + read-scope model, 82/686 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (93 tables, RLS + policies, resolver + read-scope model, 82/690 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is 85502a081c4ed4a463a4b54b2598cdcb742e21fd.

19. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `'PRIVILEGE (measured, not a defect): all 93 tables enable RLS`; if so record Already Applied when its Git blob is 62065493c8ae53987bed65bbb4b19d8703a9920e, and otherwise stop and report. Otherwise make exactly this one edit (test 102 counts 93 tables with RLS), each matched once, and change nothing else:

   a) replace the lines
   ```text
     89,  -- 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 89 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     93,  -- 92 -> 93: F2 (20261221110000) added customer_segments, RLS-enabled; 91 -> 92: F2 (20261221100000) added reminder_log, RLS-enabled; 89 -> 91: F2 (20261221090000) added tenant_settings and user_reminder_preferences, each RLS-enabled; 88 -> 89: F1 (20261220110000) added sales_targets, RLS-enabled; 87 -> 88: F1 (20261219110000) added pilgrimage_price_caps, RLS-enabled; 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 93 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is 62065493c8ae53987bed65bbb4b19d8703a9920e.

20. Check whether `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` contains `'booking_departure_checklist (invoker), correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker)',`; if so record Already Applied when its Git blob is 1a060b9d0953d15b0ff0f915e44b3d8124a70541, and otherwise stop and report. Otherwise make exactly these 2 edits (test 104 names the read-only departure checklist beside the two manifest doors), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- door, and both of these are INVOKER. A definer function naming this table and executable by
   ```
   with
   ```text
   -- door, and all of these are INVOKER (F2, 2026-12-21, added the read-only departure checklist). A definer function naming this table and executable by
   ```

   b) replace the lines
   ```text
     'correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker)',
     'PRIVILEGE: exactly TWO functions naming this table are executable by authenticated -- the manifest writer and PAX-5''s correction path -- and NEITHER is SECURITY DEFINER. A definer door here would be a path around RLS and cannot appear without failing this assertion');
   ```
   with
   ```text
     'booking_departure_checklist (invoker), correct_passenger_manifest (invoker), link_passenger_to_booking_item (invoker)',
     'PRIVILEGE: exactly THREE functions naming this table are executable by authenticated -- the manifest writer, PAX-5''s correction path and the read-only departure checklist -- and NONE is SECURITY DEFINER. A definer door here would be a path around RLS and cannot appear without failing this assertion');
   ```

   The resulting file's Git blob is 1a060b9d0953d15b0ff0f915e44b3d8124a70541.

21. Check whether `supabase/tests/186_every_permission_is_enforced_and_every_table_states_its_isolation_basis_test.sql` contains `$$values ('ACCESS_API_FULL'),('ACCESS_API_READ_ONLY'),('MANAGE_ROLES')$$,`; if so record Already Applied when its Git blob is 5026d92203851f1679aaf35af3e61a942feb102d, and otherwise stop and report. Otherwise make exactly these 10 edits (test 186: three permissions enforced nowhere, down from four, and reminder_log on the platform-only basis), each matched once, and change nothing else:

   a) replace the line
   ```text
   --   predicate except four, each with a recorded reason:
   ```
   with
   ```text
   --   predicate except three, each with a recorded reason:
   ```

   b) replace the lines
   ```text
   --     ACCESS_API_READ_ONLY,
   --     VIEW_ADVANCED_DASHBOARDS -- the surfaces they name do not exist yet; no role holds them, so they grant nothing.
   --   Assertion 1 is a set equality: a fifth unenforced permission fails it, and closing one of the four must remove it
   ```
   with
   ```text
   --     ACCESS_API_READ_ONLY  -- the surfaces they name do not exist yet; no role holds them, so they grant nothing.
   --   VIEW_ADVANCED_DASHBOARDS was the fourth until F2 (20261221110000) gave it the lead conversion report.
   --   Assertion 1 is a set equality: a fourth unenforced permission fails it, and closing one of the three must remove it
   ```

   c) replace the line
   ```text
            when c.relname in ('document_storage_findings','integration_cursors','scheduled_job_findings',
   ```
   with
   ```text
            when c.relname in ('document_storage_findings','integration_cursors','reminder_log','scheduled_job_findings',
   ```

   d) replace the line
   ```text
   -- 1. RPC-1 ceiling: exactly four permissions are enforced nowhere.
   ```
   with
   ```text
   -- 1. RPC-1 ceiling: exactly three permissions are enforced nowhere.
   ```

   e) replace the lines
   ```text
     $$values ('ACCESS_API_FULL'),('ACCESS_API_READ_ONLY'),('MANAGE_ROLES'),('VIEW_ADVANCED_DASHBOARDS')$$,
     'RPC-1: only the four reasoned permissions are enforced nowhere -- the set can only shrink');
   ```
   with
   ```text
     $$values ('ACCESS_API_FULL'),('ACCESS_API_READ_ONLY'),('MANAGE_ROLES')$$,
     'RPC-1: only the three reasoned permissions are enforced nowhere -- the set can only shrink');
   ```

   f) replace the line
   ```text
   -- 2. The three that gate absent surfaces are held by no role.
   ```
   with
   ```text
   -- 2. The two that gate absent surfaces are held by no role.
   ```

   g) replace the line
   ```text
       where pe.key in ('ACCESS_API_FULL','ACCESS_API_READ_ONLY','VIEW_ADVANCED_DASHBOARDS')),
   ```
   with
   ```text
       where pe.key in ('ACCESS_API_FULL','ACCESS_API_READ_ONLY')),
   ```

   h) replace the line
   ```text
   -- 5. Every table has a stated basis, and the named bases are exactly the seventeen that are not TENANT.
   ```
   with
   ```text
   -- 5. Every table has a stated basis, and the named bases are exactly the eighteen that are not TENANT.
   ```

   i) replace the line
   ```text
              ('document_storage_findings'),('integration_cursors'),('scheduled_job_findings'),('tenant_license_activations'),
   ```
   with
   ```text
              ('document_storage_findings'),('integration_cursors'),('reminder_log'),('scheduled_job_findings'),('tenant_license_activations'),
   ```

   j) replace the line
   ```text
     'EC-3: exactly seventeen tables rest on a basis other than the tenant predicate');
   ```
   with
   ```text
     'EC-3: exactly eighteen tables rest on a basis other than the tenant predicate');
   ```

   The resulting file's Git blob is 5026d92203851f1679aaf35af3e61a942feb102d.

22. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `'EC-7: the 36 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'`; if so record Already Applied when its Git blob is 09f0157ca1f6446745b11300e0fe9b3b087b1a1a, and otherwise stop and report. Otherwise make exactly these 4 edits (test 187: 36 reserved event codes, down from 38), each matched once, and change nothing else:

   a) replace the line
   ```text
   --     Test 07 `<= 42`  -- 38 `event_type` codes named by no `app` function and no trigger (reserved vocabulary;
   ```
   with
   ```text
   --     Test 07 `<= 42`  -- 36 `event_type` codes named by no `app` function and no trigger (reserved vocabulary;
   ```

   b) replace the line
   ```text
              ('document_expiry_warning'),('exchange_rate_adjustment_created'),('finance_approval_resubmitted'),
   ```
   with
   ```text
              ('exchange_rate_adjustment_created'),('finance_approval_resubmitted'),
   ```

   c) replace the line
   ```text
              ('otp_requested'),('otp_verified'),('passenger_document_added'),('passenger_passport_expiry_warning'),
   ```
   with
   ```text
              ('otp_requested'),('otp_verified'),('passenger_document_added'),
   ```

   d) replace the line
   ```text
     'EC-7: the 38 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```
   with
   ```text
     'EC-7: the 36 event codes no function or trigger emits are exactly the reserved vocabulary (Test 07 <= 42)'
   ```

   The resulting file's Git blob is 09f0157ca1f6446745b11300e0fe9b3b087b1a1a.

23. Check whether `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` contains `select plan(93);`; if so record Already Applied when its Git blob is 6c38b0a84a03f36bc2ea54afd93bf43deb7ec989, and otherwise stop and report. Otherwise make exactly these 10 edits (test 195: ten new no-tenant refusals, plan 93), each matched once, and change nothing else:

   a) replace the line
   ```text
   select plan(83);
   ```
   with
   ```text
   select plan(93);
   ```

   b) immediately after the line
   ```text
   select throws_ok($q$select app.advance_task(null::uuid, null::text, null::text)$q$,'P0001','no active tenant for caller','app.advance_task refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.archive_customer_segment(null::uuid)$q$,'P0001','no active tenant for caller','app.archive_customer_segment refuses a caller with no active tenant');
   ```

   c) immediately after the line
   ```text
   select throws_ok($q$select app.assign_user_role(null::uuid, null::text, null::text, null::uuid, null::uuid)$q$,'P0001','no active tenant for caller','app.assign_user_role refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.booking_departure_checklist(null::uuid)$q$,'P0001','no active tenant for caller','app.booking_departure_checklist refuses a caller with no active tenant');
   ```

   d) immediately after the line
   ```text
   select throws_ok($q$select * from app.lead_booking_readiness(null::uuid)$q$,'P0001','no active tenant for caller','app.lead_booking_readiness refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.lead_conversion_report(null::date, null::date)$q$,'P0001','no active tenant for caller','app.lead_conversion_report refuses a caller with no active tenant');
   ```

   e) immediately after the line
   ```text
   select throws_ok($q$select app.redeem_license_token(null::text)$q$,'P0001','no active tenant for caller','app.redeem_license_token refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.renew_quotation(null::uuid, null::timestamptz)$q$,'P0001','no active tenant for caller','app.renew_quotation refuses a caller with no active tenant');
   ```

   f) immediately after the line
   ```text
   select throws_ok($q$select * from app.sales_target_progress(null::date)$q$,'P0001','no active tenant for caller','app.sales_target_progress refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.save_customer_segment(null::uuid, null::text)$q$,'P0001','no active tenant for caller','app.save_customer_segment refuses a caller with no active tenant');
   ```

   g) immediately after the line
   ```text
   select throws_ok($q$select app.seed_default_chart_of_accounts()$q$,'P0001','no active tenant for caller','app.seed_default_chart_of_accounts refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.segment_customers(null::uuid)$q$,'P0001','no active tenant for caller','app.segment_customers refuses a caller with no active tenant');
   ```

   h) immediately after the line
   ```text
   select throws_ok($q$select app.set_document_legal_hold(null::uuid, null::boolean, null::text)$q$,'P0001','no active tenant for caller','app.set_document_legal_hold refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.set_my_reminder_preference(null::text, null::boolean)$q$,'P0001','no active tenant for caller','app.set_my_reminder_preference refuses a caller with no active tenant');
   ```

   i) immediately after the line
   ```text
   select throws_ok($q$select app.set_sales_target(null::uuid, null::date, null::text, null::numeric)$q$,'P0001','no active tenant for caller','app.set_sales_target refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select app.set_tenant_settings(null::text, null::text, null::integer[], null::integer, null::integer)$q$,'P0001','no active tenant for caller','app.set_tenant_settings refuses a caller with no active tenant');
   select throws_ok($q$select * from app.staff_agenda(null::date, null::date)$q$,'P0001','no active tenant for caller','app.staff_agenda refuses a caller with no active tenant');
   ```

   j) immediately after the line
   ```text
   select throws_ok($q$select app.upload_subscription_payment_proof(null::text, null::text, null::bigint, null::text)$q$,'P0001','no active tenant for caller','app.upload_subscription_payment_proof refuses a caller with no active tenant');
   ```
   insert
   ```text
   select throws_ok($q$select * from app.visa_application_board(null::uuid)$q$,'P0001','no active tenant for caller','app.visa_application_board refuses a caller with no active tenant');
   ```

   The resulting file's Git blob is 6c38b0a84a03f36bc2ea54afd93bf43deb7ec989.

24. Check whether `supabase/tests/53_api_surface_test.sql` contains `('set_my_reminder_preference'),`; if so record Already Applied when its Git blob is 59ce81d9e7b9406c3303b093fc7806a5657856a8, and otherwise stop and report. Otherwise make exactly these 3 edits (test 53: ten new endpoints, positive control 120), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
       ('cancellation_settlement');

   ```
   insert
   ```text
   -- F2 (2026-12-21): the company settings and each employee's reminder choices. SECURITY INVOKER wrappers: the
   -- settings need MANAGE_TENANT_SETTINGS with MFA; a choice is always the caller's own row, with no user argument.
   insert into _expected_endpoints (name) values
       ('set_my_reminder_preference'),
       ('set_tenant_settings');

   -- F2 (2026-12-21): a sent quotation gets a later validity in one action; SECURITY INVOKER wrapper, SEND_QUOTATION.
   insert into _expected_endpoints (name) values
       ('renew_quotation');

   -- F2 (2026-12-21): the agenda, the checklist before departure, the visa board, the lead conversion report and the customer
   -- segments; SECURITY INVOKER wrappers.
   insert into _expected_endpoints (name) values
       ('archive_customer_segment'),
       ('booking_departure_checklist'),
       ('lead_conversion_report'),
       ('save_customer_segment'),
       ('segment_customers'),
       ('staff_agenda'),
       ('visa_application_board');

   ```

   b) replace the line
   ```text
     110,
   ```
   with
   ```text
     120,
   ```

   c) replace the line
   ```text
     'POSITIVE CONTROL: 110 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```
   with
   ```text
     'POSITIVE CONTROL: 120 public functions are pinned, so the two zeros above are not drawn from an empty set');
   ```

   The resulting file's Git blob is 59ce81d9e7b9406c3303b093fc7806a5657856a8.

25. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: **Repository and local stack at 298 migrations**`; if so record Already Applied when its Git blob is f3648e7dbd902ae1260ddce066bbc6255d858195, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state and the suite count: repository and local stack at 298, Platinum Primary at 295), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 295 migrations** (latest `20261220130000`), ledger `7cdaf2d3bdca0bcb8df8c2d60f5e0389`. full-function-surface hash `9ff4df1d8d7bacb83b65821b5edc682e` (444 functions), structural-surface hash `333780f1beb5e9c1cba65230b3d197ca` (3,735 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-20. **106 client RPCs**. Suite **220 files / 4635 assertions**.
   ```
   with
   ```text
   Live state: **Repository and local stack at 298 migrations** (latest `20261221110000`), ledger `143b5a4db00dbbeee746ab6e2dbcd809`. Platinum Primary `vrvtsxexkiiiivlkdxzp` is at 295 (`20261220130000`) until SPEC-366 is applied; at that state: full-function-surface hash `9ff4df1d8d7bacb83b65821b5edc682e` (444 functions), structural-surface hash `333780f1beb5e9c1cba65230b3d197ca` (3,735 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-20. **116 client RPCs**. Suite **223 files / 4864 assertions**.
   ```

   The resulting file's Git blob is f3648e7dbd902ae1260ddce066bbc6255d858195.

26. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 93 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 298 migrations, latest `20261221110000`, fingerprint `143b5a4db00dbbeee746ab6e2dbcd809`, 223 files and 4864 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 295, `20261220130000` and `7cdaf2d3bdca0bcb8df8c2d60f5e0389`; the three versions, `tenant_settings`, `user_reminder_preferences`, `reminder_log`, `customer_segments`, the column `ticketing_deadline_at`, the `staff-reminders` job and the F2 functions absent; certified Primary parity. Preserve the scoped baseline row counts for `tenants`, `quotations`, `bookings`, `booking_item_flight_segments` and `role_permissions`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify each migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 25. The unchanged consistency guard reports only the missing exact Primary rows under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

27. **Apply the three exact migrations once, in order, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5s, active Draft, lock window and recovery readiness immediately before the write. Apply `20261221090000`, `20261221100000` and `20261221110000`. Afterward verify the three ledger rows; `public.tenant_settings` with `tenant_read` and its three triggers; `public.user_reminder_preferences` with `own_read` and its three triggers; `public.reminder_log` with `platform_only`, no client grant and its three triggers; `public.customer_segments` with `marketing_read`, its two indexes and three triggers; the three guard functions; `booking_item_flight_segments.ticketing_deadline_at`; `app.reminders_due` and `app.process_reminders` executable by the service role only; the active hourly job `staff-reminders`; `set_tenant_settings`, `set_my_reminder_preference`, `renew_quotation`, `booking_departure_checklist`, `staff_agenda`, `visa_application_board`, `lead_conversion_report`, `save_customer_segment`, `archive_customer_segment` and `segment_customers` in `app` and `public`, with execute revoked from `public` and `anon` and granted to `authenticated`; 93 public tables, 82 catalog types, 690 values and 321 role permissions; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

28. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 25. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

29. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 27. Set `Last Completed: **SPEC-366: Reminders, agenda, segments and tenant settings.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [x] A company keeps its own settings, and each employee turns each reminder kind on or off. `check: blob supabase/migrations/20261221090000_tenant_settings_and_reminder_choices.sql 814703ef98b584bdef095d921ded1381cb84515f`
- [x] Staff are reminded once per window before a date costs them something, and a sent quotation is renewed in one action. `check: blob supabase/migrations/20261221100000_reminder_engine_and_quotation_renewal.sql 9752803b7bebc440fd33aa8acdab0ffffc9e1885`
- [x] Staff read the agenda, the departure checklist and the visa board; management reads the conversion report and keeps customer segments. `check: blob supabase/migrations/20261221110000_agenda_checklist_visa_board_conversion_and_segments.sql dfa3af0a59657de4b023c2d0eaef728bf3e1eeed`
- [x] Test 221 proves the settings, the reminder choices and their refusals. `check: blob supabase/tests/221_tenant_settings_and_reminder_choices_test.sql 61b93e6e5052fa859f3563eb5ffa411801b62f87`
- [x] Test 222 proves each reminder kind, its window, its recipient and quotation renewal. `check: blob supabase/tests/222_staff_reminders_fire_once_per_window_test.sql 08927506bd0a0c2a390dce1c56194fc8954de160`
- [x] Test 223 proves the five reads, the segments and their refusals. `check: blob supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql feaf13730dda2932c04822bfb58fa62910d3a012`
- [x] Canon 10 records the employee's reminder choice. `check: blob _ORVION_CANONICAL/10_notifications_model.md 365f94a1324ac7351ec170b4e45c986048ffd2c6`
- [x] Canon 25 lists the three new reminder kinds. `check: blob _ORVION_CANONICAL/25_catalog_registry.md f878a951dab6361480b27b26df3b929a454fefef`
- [x] Canon 26 lists the quotation renewal event. `check: blob _ORVION_CANONICAL/26_state_machines.md 97890844814de75f271d37cacf84f87c17081a22`
- [x] Canon 27 defines the quotation_renewed event. `check: blob _ORVION_CANONICAL/27_event_catalog.md fc99930ebce9d829a2395bcdeaa62af933fc3bed`
- [x] The Arabic messages label the new catalog codes. `check: blob apps/web/messages/ar.json a60bc8b6323d4ff2a8175f084de2701c2331cbd7`
- [x] The English messages label the new catalog codes. `check: blob apps/web/messages/en.json e1ba9c954dd11df83c2cb7516f285108eab98ade`
- [x] The generated database types match the migrations. `check: blob apps/web/src/lib/database.types.ts 7865b2e0e0470fd76e19af7e7ded42daf8cd57e3`
- [x] The generated API contract matches the migrations. `check: blob reports/master/MASTER_API_CONTRACT.md cd3c699748bf38af8fe06810f9ed6470d3cbb39d`
- [x] The plan records SPEC-366. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 6374c8cf14333e45fb654ef10f1cf83fc4da3d7c`
- [x] PERM-1 and RPC-1 record the first advanced dashboard. `check: blob reports/master/MASTER_GAP_REGISTER.md 586938e9f913d4a45a622f9b01c570a91b994c8a`
- [x] The disposition records 93 of 93 surfaces. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md 4579e78d7f8a1ca6aeeca69498c56d620a1cbaef`
- [x] The DATABASE smoke expects 93 public tables. `check: blob scripts/verify_database.sql 85502a081c4ed4a463a4b54b2598cdcb742e21fd`
- [x] Test 102 counts 93 tables with RLS. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 62065493c8ae53987bed65bbb4b19d8703a9920e`
- [x] Test 104 names the three invoker functions of the passenger manifest. `check: blob supabase/tests/104_booking_item_passenger_manifest_surface_test.sql 1a060b9d0953d15b0ff0f915e44b3d8124a70541`
- [x] Test 186 holds the unenforced permissions at three and names reminder_log. `check: blob supabase/tests/186_every_permission_is_enforced_and_every_table_states_its_isolation_basis_test.sql 5026d92203851f1679aaf35af3e61a942feb102d`
- [x] Test 187 names 36 reserved event codes. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql 09f0157ca1f6446745b11300e0fe9b3b087b1a1a`
- [x] Test 195 refuses a caller with no active tenant on the ten new functions. `check: blob supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql 6c38b0a84a03f36bc2ea54afd93bf43deb7ec989`
- [x] Test 53 lists the ten new endpoints. `check: blob supabase/tests/53_api_surface_test.sql 59ce81d9e7b9406c3303b093fc7806a5657856a8`
- [x] The governance pins are unchanged. `check: same GOVERNANCE.md @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The root package manifest is unchanged. `check: same package.json @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The root lockfile is unchanged. `check: same package-lock.json @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The web lockfile is unchanged. `check: same apps/web/package-lock.json @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @57bd5f1d0a06ed6d7158a55aa45f329e680f47a2`
- [x] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **223 files / 4864 assertions**"`
- [x] Verified Primary and local ledger and all ten surfaces agree; PERM-1 and RPC-1 record the first advanced dashboard; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-21 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 57bd5f1d0a06ed6d7158a55aa45f329e680f47a2 and every source anchor matched there; Draft allocated as 6ed99c5 and approved as 06e662b with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261221090000_tenant_settings_and_reminder_choices.sql` edited exactly as the step states; blob 814703ef98b584bdef095d921ded1381cb84515f (240 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/migrations/20261221100000_reminder_engine_and_quotation_renewal.sql` edited exactly as the step states; blob 9752803b7bebc440fd33aa8acdab0ffffc9e1885 (391 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/migrations/20261221110000_agenda_checklist_visa_board_conversion_and_segments.sql` edited exactly as the step states; blob dfa3af0a59657de4b023c2d0eaef728bf3e1eeed (867 insertions, 0 deletions (created)).
- Step 5 Applied: `supabase/tests/221_tenant_settings_and_reminder_choices_test.sql` edited exactly as the step states; blob 61b93e6e5052fa859f3563eb5ffa411801b62f87 (198 insertions, 0 deletions (created)).
- Step 6 Applied: `supabase/tests/222_staff_reminders_fire_once_per_window_test.sql` edited exactly as the step states; blob 08927506bd0a0c2a390dce1c56194fc8954de160 (274 insertions, 0 deletions (created)).
- Step 7 Applied: `supabase/tests/223_staff_agenda_checklist_board_conversion_and_segments_test.sql` edited exactly as the step states; blob feaf13730dda2932c04822bfb58fa62910d3a012 (477 insertions, 0 deletions (created)).
- Step 8 Applied: `_ORVION_CANONICAL/10_notifications_model.md` edited exactly as the step states; blob 365f94a1324ac7351ec170b4e45c986048ffd2c6 (2 insertions, 1 deletions).
- Step 9 Applied: `_ORVION_CANONICAL/25_catalog_registry.md` edited exactly as the step states; blob f878a951dab6361480b27b26df3b929a454fefef (3 insertions, 0 deletions).
- Step 10 Applied: `_ORVION_CANONICAL/26_state_machines.md` edited exactly as the step states; blob 97890844814de75f271d37cacf84f87c17081a22 (1 insertions, 0 deletions).
- Step 11 Applied: `_ORVION_CANONICAL/27_event_catalog.md` edited exactly as the step states; blob fc99930ebce9d829a2395bcdeaa62af933fc3bed (4 insertions, 0 deletions).
- Step 12 Applied: `apps/web/messages/ar.json` edited exactly as the step states; blob a60bc8b6323d4ff2a8175f084de2701c2331cbd7 (5 insertions, 1 deletions).
- Step 13 Applied: `apps/web/messages/en.json` edited exactly as the step states; blob e1ba9c954dd11df83c2cb7516f285108eab98ade (5 insertions, 1 deletions).
- Step 14 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 7865b2e0e0470fd76e19af7e7ded42daf8cd57e3 (153 insertions, 3 deletions).
- Step 15 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob cd3c699748bf38af8fe06810f9ed6470d3cbb39d (14 insertions, 1 deletions).
- Step 16 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 6374c8cf14333e45fb654ef10f1cf83fc4da3d7c (4 insertions, 2 deletions).
- Step 17 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 586938e9f913d4a45a622f9b01c570a91b994c8a (4 insertions, 1 deletions).
- Step 18 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob 4579e78d7f8a1ca6aeeca69498c56d620a1cbaef (9 insertions, 3 deletions).
- Step 19 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob 85502a081c4ed4a463a4b54b2598cdcb742e21fd (10 insertions, 4 deletions).
- Step 20 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob 62065493c8ae53987bed65bbb4b19d8703a9920e (2 insertions, 2 deletions).
- Step 21 Applied: `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` edited exactly as the step states; blob 1a060b9d0953d15b0ff0f915e44b3d8124a70541 (3 insertions, 3 deletions).
- Step 22 Applied: `supabase/tests/186_every_permission_is_enforced_and_every_table_states_its_isolation_basis_test.sql` edited exactly as the step states; blob 5026d92203851f1679aaf35af3e61a942feb102d (13 insertions, 13 deletions).
- Step 23 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob 09f0157ca1f6446745b11300e0fe9b3b087b1a1a (4 insertions, 4 deletions).
- Step 24 Applied: `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` edited exactly as the step states; blob 6c38b0a84a03f36bc2ea54afd93bf43deb7ec989 (11 insertions, 1 deletions).
- Step 25 Applied: `supabase/tests/53_api_surface_test.sql` edited exactly as the step states; blob 59ce81d9e7b9406c3303b093fc7806a5657856a8 (23 insertions, 2 deletions).
- Step 26 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 25, pre-deploy Live state, blob f3648e7dbd902ae1260ddce066bbc6255d858195); Draft Step 28 then replaced that Live state with the verified 298 state, committed blob f7329f213715e0a641ca6fb3ee0e0c4951562854 (1 insertions, 1 deletions against the Approve commit).
- Draft Step 26 Applied: native DATABASE readiness passed on files blob-identical to this implementation (pgTAP 223 files / 4864 assertions twice, Result PASS; native HTTP 86 passed, 0 failed; smoke ALL CHECKS PASSED at 93 tables and 82/690 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec366/runtime/original-readiness.log, SHA-256 270788445597a53d528631d5dd5157105353221f316ecec7734d4c57411e4ea3); local ledger 298 / 20261221110000 / 143b5a4db00dbbeee746ab6e2dbcd809, migration blobs and the generated API contract PASS (original-step26-local-full.log, SHA-256 e754309a6ec6fcbe77ce1536e02dfa2449287ea1077cf401eb69513222d81cb6; consistency reported only RECOVER-1); local parity 298 recorded (original-local-parity-298.log, local-target-facts-298.json); Primary read-only preflight 295 / 20261220130000 / 7cdaf2d3bdca0bcb8df8c2d60f5e0389, all three targets absent, MATCH (primary-preflight-step26.log, SHA-256 4e32b14206740309b3c1a74f8966f6f7556262c4e2b7d4b6aeef159732ca0bbe).
- Draft Step 27 Applied: under the recorded delegated Gate 2 (GATE2-SPEC-366-DELEGATED.md, SHA-256 c1923e6e80496c1cbd3054dcf5306601d1b578b9a07e207705f628536dc38f82; not repeated), the three migrations 20261221090000, 20261221100000 and 20261221110000 applied once each, in order, to Platinum Primary vrvtsxexkiiiivlkdxzp; after each, the stored statements MD5 and bytes equalled the file (3/3 MATCH, gate2-transcription-md5.log, SHA-256 acacae63fed5c7eaa3d010199abfab60ef260b12f1e1cfccd99f5cd7135d8cd2); temporary connector versions renamed by the guarded block original-primary-rename.sql (SHA-256 f7f883928b666c78c8f067202049156c0e06475f3b68b68cc6295ed87941a291), guards passed; post-deploy ledger 298 / 20261221110000 / 143b5a4db00dbbeee746ab6e2dbcd809, the target facts equal local-target-facts-298.json in every field but read time and rows (Primary rows 0), and all ten ACL parity surfaces plus combined 117f37aa374e1d5250905d5942f3a5b1 (3864) and functions 31d0e1db319984036632deb6e95322d7 (469) equal the local 298 state (original-primary-postdeploy-read.log, SHA-256 30ff5ee1a97c6fde6171e3cf62146df006844d194701eeff08ccd5613982ecce, PRIMARY POST-DEPLOY READ PASS). Founder Secondary untouched.
- Draft Step 28 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 298-entry ledger read from Primary at 2026-12-21 12:12:04 UTC at the Approve commit (fingerprint 143b5a4db00dbbeee746ab6e2dbcd809), function surface 31d0e1db319984036632deb6e95322d7 (469) and structural surface 117f37aa374e1d5250905d5942f3a5b1 (3864) with all ten section hashes, blob 35a6d8cc3aa414cf953b1323ca325e536fbb3922 (13 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count 223 / 4864; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN, API contract blob unchanged (original-step28.log, SHA-256 f86b0459ffd98df948899c4e51dc3479c8d5c34eec83f2efb9ec67dd71e591d9); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-21 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-366 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the owner order to add the features before the hosted launch (owner-2026-12-19-features-before-hosted-launch.txt, SHA-256 4E1D906D07B9315BC811F7210550B4CDD1CE28050D4B46CB58091149BC6D0823) with more-features (SHA-256 87621D048C529B44363C2167C845508E23F5B2BBB547F1B5D03E7EC2F827EC0F), more-features-worth-it (SHA-256 CBC9D8346B4E9829DA927FF30172FCEA1FBC7AFC145B0E8FA04D8B20A6230763), features-improve-refine (SHA-256 FDE568863F1D7E3B9EA88CFAB61B52A3933826C0077AD37AF705DC2EF8703A95), ok-go-ahead (SHA-256 924D9DE2D86DC28AEC4FE7EBAC913F9D7C6138A868283A0D7C1FEB14BAC1BB41) and the simplicity rule set-aside-heavy-keep-simple (SHA-256 7E7F3E15EC3FC897CAC6623953E7E33C98107722C4ACB7291406FE5A9E4C5932), the owner words of 2026-12-21 trusting the agent's own assessment (SHA-256 8AECAB1FA87C8C58A7D72C0CB9C574341B38E075E9A9FC8366B84F15D8A65174), then the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0); design decisions DECISION-SPEC-366.md (SHA-256 9C5BBF5FF20869EC0F4447D866A0E0B627519A1E95D8CE62D1C77A372B5594D5). Exact Draft SHA-256 B2883A821D623088E3ED755D9ADA9EAE920FB82DB9E31B3EE170BF536F730386, Git blob a6539c21c775901de89964ce7301821fcf125fc5, CRM baseline 57bd5f1 (SPEC-365 Complete). Three migrations 20261221090000, 20261221100000 and 20261221110000: tenant settings and reminder choices, staff reminder engine and quotation renewal, staff agenda with departure checklist, visa board, lead conversion report and customer segments; VIEW_ADVANCED_DASHBOARDS granted to owner and ceo; no new permission key, no secret. Fresh-reset suite 223 files 4864 assertions twice; verify_database PASS; verify_api_end_to_end 86 of 86; final-tree consistency RECOVER-1 and four named pointer lines accepted as SPEC-357; native isolated Approve b893163, implement refused only by RECOVER-1, criterion checks 36 of 36 on the rehearsal tree (sandbox-criteria.log SHA-256 D1897479629533E09B7AD490803FED147FB7F1DC83FDD75FD160ECFA97EDBFA3). Gate 1 only; Gate 2 is decided in its own record under the standing Gate 2 words (SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE) only after the Step 26 readiness passes. Immediately before allocation the hash, the Draft blob a6539c21c775901de89964ce7301821fcf125fc5, all 19 source anchors, the baseline HEAD 57bd5f1d0a06ed6d7158a55aa45f329e680f47a2 against refreshed origin/main 57bd5f1d0a06ed6d7158a55aa45f329e680f47a2 and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as 6ed99c5. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft B2883A821D623088E3ED755D9ADA9EAE920FB82DB9E31B3EE170BF536F730386, allocated blob a6539c21c775901de89964ce7301821fcf125fc5, the 25 literal outputs (three F2 migrations: company settings and reminder choices; the hourly staff reminder engine, the ticketing deadline and quotation renewal; the staff agenda, the departure checklist, the visa board, the lead conversion report and customer segments; the three new pgTAP tests 221 to 223 and the six updated tests 53, 102, 104, 186, 187 and 195; scripts/verify_database.sql; the regenerated database types and generated API contract; the English and Arabic messages; canon 10, 25, 26 and 27; three master registers and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 11 unchanged files and the declared scope verified; the three migrations applied once to Platinum Primary under the recorded Gate 2 with their ledger evidence; the five guards, the readiness self-test, the API end-to-end check and the nine apps/web npm commands ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 6a8b123cd6fd15e2203484a74809b2f5992d823d5617b9bcb3f92eccebf55977, finishHead 54653393ff5b47f8ae78ace0f578bf00f4d262fc, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.


Local original native verification and truthful Review complete. Preserve this root's receipt 6a8b123cd6fd15e2203484a74809b2f5992d823d5617b9bcb3f92eccebf55977 and selected bytes. Candidate binding follows Complete; publication/promotion remain separately governed.

## Review Gate

- [x] Exact approved payload and allowed scope.
- [x] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [x] Verified Primary identity, ledger, parity and per-item registry changes.
- [x] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 57bd5f1d0a06ed6d7158a55aa45f329e680f47a2 (SPEC-365 Complete and released; CRM main at 57bd5f1).

Authority: DELEGATED under the owner's frontend delegation and AFK Mode, answered by the constitution; never typed by the owner. Gate 2 for this exact Draft rests on the owner's standing Gate 2 words below and is recorded separately, with the agent's and the constitution's joint yes, before any Primary write. This contract grants nothing beyond the following owner's words:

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

The decisions are Workbench `data/records/batch6/fe4/spec366/DECISION-SPEC-366.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec366/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `_ORVION_CANONICAL/10_notifications_model.md` | `034b1b65e117a07e7a28ee68e80103159da25204` |
| `_ORVION_CANONICAL/25_catalog_registry.md` | `8de65a0c1908b2d2169bcb94fc31e61aa69650e4` |
| `_ORVION_CANONICAL/26_state_machines.md` | `b482dacef85205e92560b24e66fd5b4fdfd15e6e` |
| `_ORVION_CANONICAL/27_event_catalog.md` | `4980cdfc42b8f28cd73631923ed82e6f638c20fc` |
| `apps/web/messages/ar.json` | `ddb4c12397368b5cd4fd8ba02748d3f71d6e5872` |
| `apps/web/messages/en.json` | `474e1c4bea4286f099e7b56a26a129ae64dca217` |
| `apps/web/src/lib/database.types.ts` | `952c9e2dbef9bbe8fd77c0efd02b1554318ef0f1` |
| `reports/master/MASTER_API_CONTRACT.md` | `ebc0c9d1d6804add75a53e668d86714354bef8ea` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `962c88cb1b5da40fc516fe2f638676041fe20561` |
| `reports/master/MASTER_GAP_REGISTER.md` | `47d126c8fe68790e0b119e3c68d2de41a747bc7e` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `7025157ac8543b03887ea29e69572fa183b8218d` |
| `scripts/verify_database.sql` | `75f98ff2ab27fb6d5e46ac66f08b40ea6cbdb3b6` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `a719a5f00d574f13a77bb75f3cc1e524ed9dc7e8` |
| `supabase/tests/104_booking_item_passenger_manifest_surface_test.sql` | `840b8ed5be5f86ea13bbdc4fdaaf653523b77497` |
| `supabase/tests/186_every_permission_is_enforced_and_every_table_states_its_isolation_basis_test.sql` | `167a93e4abbb497b2856c323b193a449480489e3` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `387710db4af13236411550402e8bfb932922655a` |
| `supabase/tests/195_every_tenant_function_refuses_a_caller_with_no_active_tenant_test.sql` | `b6faa7ecc714413ca10e5d86b3df10b3ac645531` |
| `supabase/tests/53_api_surface_test.sql` | `93fc2a8cf919e3d6aca0f300b2f9b715d47d5cbd` |
| `_ORVION_CANONICAL/manifest.md` | `2e607baa7975ecef401d4e48813737728e5c6e2c` |
