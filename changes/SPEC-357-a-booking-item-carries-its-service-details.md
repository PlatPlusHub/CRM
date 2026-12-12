# Change Request — SPEC-357

## Status

[ ] Draft
[ ] Approved
[ ] In Progress
[ ] Complete
[x] Cancelled

## Objective

Give a booking item its typed service details (flight segments, hotel stays, visa applications, transfer legs, insurance policies and pilgrimages), held at the database door, in one forward migration, delegated under the owner's frontend delegation and the SPEC-356 order of 2026-12-12 (G7).

## Business Reason

Operations must record what was actually sold: a booking item today carries only its type, statuses, money and owners, so flight numbers, hotel dates, visa numbers and policy numbers live in free text that no check, report or later screen can trust (SVC-1). G23 and the G7 screens build on these tables.

## Risks

The migration adds six tables (`booking_item_flight_segments`, `booking_item_hotel_stays`, `booking_item_visa_applications`, `booking_item_transfer_legs`, `booking_item_insurance_policies`, `booking_item_pilgrimages`), one INVOKER guard function `app.guard_service_detail_change()` with its triggers, their row security and five catalog types (`cabin_class`, `board_basis`, `visa_type`, `transfer_vehicle_type`, `pilgrimage_category`). It moves pinned counts:
- the public table count is 87 (tests 102 and the DATABASE smoke CHECK 2);
- the member-insertable tables are 60 (tests 10 and 187);
- the DATABASE smoke pins 82 catalog types and 686 values;
- `authenticated` gets SELECT, INSERT and UPDATE on the six tables, never DELETE, and no cost or price column exists.

Deferred, owner Claude, each with its trigger and containment in Workbench `data/records/batch6/fe4/spec357/DECISION-SPEC-357.md`: change events on the six tables (trigger: the first report that needs them) and the G7 screens (trigger: the next sandbox slice).

The rollback path is a separately authorized corrective migration. Every review is a self-review, never independent (the owner ended Codex reviews on 2026-11-29).

## Supersedes / Depends On

Supersedes: none.

Depends on SPEC-356 (Complete and released at 83464d96b142abe97e6096de7484cc43f563b92d), SPEC-353 (the tag-table pattern of direct writes held by triggers and row security), the `booking_items` row security, `app.authorize` and `app.enforce_catalog_codes`. Those terminal contracts and migrations are immutable.

## Write Scope

- `changes/SPEC-357-a-booking-item-carries-its-service-details.md`
- `supabase/migrations/20261210100000_typed_service_details.sql`
- `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql`
- `supabase/tests/10_grant_model_test.sql`
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`
- `scripts/verify_database.sql`
- `scripts/verify_api_end_to_end.ps1`
- `apps/web/src/lib/database.types.ts`
- `reports/master/MASTER_API_CONTRACT.md`
- `reports/master/MASTER_EXECUTION_PLAN.md`
- `reports/master/MASTER_GAP_REGISTER.md`
- `reports/master/MASTER_SURFACE_DISPOSITION.md`
- `reports/master/MASTER_DOMAIN_CATALOG.md`
- `_ORVION_CANONICAL/25_catalog_registry.md`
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
- `changes/SPEC-356-account-control-follows-the-org-chart.md`: the pinned public surface this change extends.
- `reports/master/MASTER_GAP_REGISTER.md`: SVC-1.
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the `booking_items` row and the six new rows.
- `_ORVION_CANONICAL/25_catalog_registry.md` and `_ORVION_CANONICAL/28_permissions_matrix.md`.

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
Pass 1 Design: Sixteen literal steps, each file bound by its exact Git blob, then four closing steps:
- `supabase/migrations/20261210100000_typed_service_details.sql`: the G7 migration: six service detail tables, their guard, row security and five catalog types (`9c913f77845da132b6bbd2be4a0a635b73330a80`).
- `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql`: the test that service details hold at the door (`f14266b5485f045724e0e553cfb0d8ea1e97d579`).
- `supabase/tests/10_grant_model_test.sql`: the grant model counts the six new member-insertable tables (`bb53228b33282c019860d7488a2c322a95058e14`).
- `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql`: the public table count moves from 81 to 87 (`6467541b893cec9d874261ba2096a4e6a3b1423e`).
- `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql`: the ceiling membership names the six new tables (`ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf`).
- `scripts/verify_database.sql`: the DATABASE smoke pins the six new tables (`c485ef5da8026d92a67fc377e82651590ff6be20`).
- `scripts/verify_api_end_to_end.ps1`: the HTTP check covers the direct table write door (`faa8444a995a20baefd268fbee4186b48fc84e26`).
- `apps/web/src/lib/database.types.ts`: the generated database types (`71f77c2e6832debeb1035495c5636bde83a65830`).
- `reports/master/MASTER_API_CONTRACT.md`: the generated API contract (`e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d`).
- `reports/master/MASTER_EXECUTION_PLAN.md`: the plan records SPEC-357 (`7660fe9e3a5efb4d3a01a8f7929531daf4beb7d9`).
- `reports/master/MASTER_GAP_REGISTER.md`: SVC-1 registered and fixed (`22a1856c72bd77029bbdee592c60c67db3a5e418`).
- `reports/master/MASTER_SURFACE_DISPOSITION.md`: the six new tables recorded and audited (`a3b41198578d966b93ca387d220c812ecbf9711e`).
- `reports/master/MASTER_DOMAIN_CATALOG.md`: the per-vertical detail tables are built (`439490869b0ada7895e5a61e286ece5ce2b496dd`).
- `_ORVION_CANONICAL/25_catalog_registry.md`: the five new catalog types (`8de65a0c1908b2d2169bcb94fc31e61aa69650e4`).
- `_ORVION_CANONICAL/28_permissions_matrix.md`: the permissions of the six service detail tables (`9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da`).
- `_ORVION_CANONICAL/manifest.md`: the pre-deploy Live state: repository and local stack at 286, Platinum Primary verified separately at 285 (`085a59cdf0ea6a9a1501f7c38ee238730478be4e`).

The manifest carries the pre-deploy Live state until the Primary readback. The decisions and their reasons are Workbench `data/records/batch6/fe4/spec357/DECISION-SPEC-357.md`.

Pass 2 Adversarial Review: The rejected alternatives:
- an RPC door per detail type: six more definer functions to pin and audit, where the SPEC-353 pattern of direct writes held by triggers and row security already proves the boundary;
- one JSON column on `booking_items`: no format check, no catalog code check and no typed report;
- guarding in `apps/web`: a client check is not a control;
- freezing the passenger manifest to hold the named passenger: it would block normal booking edits;
- cost or price columns on the detail tables: money stays on the booking item and its existing column privileges.

Other design choices:
- removal is soft through `is_active`, and a removed detail is frozen;
- the guard is SECURITY INVOKER with an empty search_path, so row security still decides what the caller sees;
- the name `booking_item_pilgrimages` keeps every trigger name within 63 bytes;
- test 12 is unchanged.

Every review is a self-review: the owner decided on 2026-11-29 to continue without Codex reviews.

Pass 3 Evidence Refresh: 2026-12-12.

At the baseline, on the local stack at 285 migrations (Workbench `data/records/batch6/fe4/spec357/`):
- test 211 fails 51 of its 53 assertions before the migration (`pgtap211-red.log`), and passes after it (`pgtap211-green.log`).

On a fresh reset of `proto357` at 83464d96b142abe97e6096de7484cc43f563b92d with the 16-path payload (Workbench `data/records/batch6/fe4/spec357/runtime/run3/`, summary `runtime/proof-run-3.out`):
- the reset exits 0 and both full pgTAP runs exit 0 (`test-db-1.log`, `test-db-2.log`);
- the HTTP end-to-end check reports 80 passed and 0 failed (`verify-api-e2e-1.log`);
- the DATABASE smoke passes at 87 tables and 82 catalog types with 686 values (`verify-database-1.log`);
- the ledger reads 286, `20261210100000`, `1e81daf88bb06caab082c5bdfec2880f` (`proto-ledger.log`);
- the regenerated types equal the payload (`proto-types-db-diff-final.log`);
- repository consistency reports only RECOVER-1 and the expected pointer (`consistency-proto357-final.log`);
- the suite is 211 files and 4374 assertions.
- the web checks were not run here; the native Finish runs them.

Primary `vrvtsxexkiiiivlkdxzp` was read separately on 2026-12-12 at 11:01 UTC (`primary-preflight-read.log`):
- the ledger reads 285, `20261209100000`, `cfed5e78c8751e4d6ac739a98a98c62c`;
- 81 public tables, the six new tables absent;
- 77 catalog types and 660 values, the five new types absent;
- 0 rows in `booking_items`, `bookings` and `tenants`; 97 client RPCs.

Recheck live at the deployment boundary.

Selected Version: SPEC-357; selected: the next free number after SPEC-356, Complete and released.

### Consumer Closure

Applicability: APPLICABLE

| Changed fact or surface | Relevant consumer | Disposition | Evidence / preserved behavior |
| --- | --- | --- | --- |
| Six new tables and their row security | Members writing service details through the REST door | WRITE | Test 211 and the HTTP check prove reads, writes and refusals by tenant, archive state, service type and passenger. |
| `booking_items` and `bookings` | Existing booking flows and their RPCs | UNAFFECTED | No column, grant or function of either changes; the full suite passes. |
| Five catalog types | `app.enforce_catalog_codes` and the catalog screens | WRITE | The DATABASE smoke pins 82 types and 686 values. |
| Public table and member-insertable counts | Tests 10, 102, 187 and the DATABASE smoke | WRITE | Each pin moves by exactly the six tables, with the reason in the file. |
| Generated types and API contract | `apps/web` and the contract consumers | WRITE | Regenerated by the native method; the diff check exits 0. |
| Tenant isolation, column privileges and every other refusal | All tables | UNAFFECTED | The full suite passes 211 files and 4374 assertions. |
| Repository root tooling and the web dependencies | npm installs and the lockfiles | UNAFFECTED | The root and `apps/web` manifests and lockfiles keep their baseline blobs. |
| Gap register, disposition and plan | Check 21, the native registry and agent cold start | WRITE | SVC-1 registered and fixed, the changed disposition rows updated, dated headers with the older kept. |
| Contract evidence | Generated API, Primary ledger and parity, manifest and discovery | WRITE | Reuse the native generation and evidence methods; the Primary ledger evidence and Live state are recorded only from the post-apply readback. |
| Manifest `Active Change Request` and `Last Completed` lines | Agent cold start and the native lifecycle | WRITE | Written only by the native Approve and Complete. |
| `GOVERNANCE.md` §6 pins, scripts, workflows | Check 846 and `Validate-PinnedAuthority` | UNAFFECTED | Same blobs as the baseline. |

Unresolved Material Consumers: None

### Execution-Boundary Satisfiability

Applicability: APPLICABLE

Irreversible Action Step: Step 18 (Platinum Primary deployment)

| Invariant | Required At | Red Opens After Step | Restored By Step | Mandatory Gate Before Step |
| --- | --- | --- | --- | --- |
| Exact approved payload, local functional proof, fresh target identity and recovery evidence | BEFORE_IRREVERSIBLE_ACTION | NONE | NONE | Step 17 |
| Recorded ledger reflects the actual Platinum Primary ledger | BEFORE_COMPLETION | Step 1 | Step 19 | Step 20 |
| Repository and local figures match the pre-deploy payload | BEFORE_IRREVERSIBLE_ACTION | Step 1 | Step 17 | Step 18 |
| Generated evidence agrees with the deployed structure | BEFORE_COMPLETION | Step 18 | Step 19 | Step 20 |

### Permanent-Control Admission

Applicability: APPLICABLE

Existing Mechanism Reusable: YES

Existing Mechanism: row security on the parent booking item, `app.authorize` with `CREATE_BOOKING_ITEM`, `app.enforce_catalog_codes`, and the SPEC-353 trigger-held direct write pattern.

Added Property: a service detail exists only on a readable, live booking item whose service type fits the table, names only passengers on its manifest, keeps its identity columns unchanged and is never deleted.

Causal Negative: at the baseline test 211 fails 51 of 53 assertions (`pgtap211-red.log`); with the migration it passes.

Positive Test Design: a member with `CREATE_BOOKING_ITEM` writes, reads and updates each of the six detail types on a fitting live item.

Negative Test Design:
- another tenant's item is refused;
- an archived, cancelled or no-show item, or an archived, completed or cancelled booking, is refused;
- a table that does not fit the service type is refused;
- a passenger not on the manifest is refused;
- a changed identity column, a removed detail's edit and a DELETE are refused;
- each malformed format (airline code, flight number, airports, dates, ticket number, counts) is refused;
- an unknown catalog code is refused.

Non-Empty Population Obligation: Before testing the refusals, the tests establish:
- two tenants, each with a booking, a live item of each fitting type and a manifest passenger;
- at least one row in each of the six tables.

Mutation Obligation: removing the guard trigger or the row security policy makes test 211 fail.

Post-Implementation Proof Obligation: All of the following must hold:
- the full local suite, the HTTP check and the DATABASE smoke pass on a fresh reset;
- the Primary readback shows the ledger row, the six tables, their policies, grants, guard and triggers;
- repository consistency and parity evidence pass before Complete.

## Implementation Steps

1. Check whether `supabase/migrations/20261210100000_typed_service_details.sql` contains `-- SPEC-357 G7: typed service details on a booking item.`; if so record Already Applied when its Git blob is 9c913f77845da132b6bbd2be4a0a635b73330a80, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the G7 migration: six service detail tables, their guard, row security and five catalog types), and change nothing else:

   ```text
   -- SPEC-357 G7: typed service details on a booking item.
   --
   -- FOUND (local stack at 20261209100000, information_schema.columns): a booking item carried its service type,
   -- statuses, money and owners, but no place for the facts of the service itself. Flight segments and ticket numbers,
   -- hotel stays, visa applications, transfers, insurance policies and pilgrimage programmes lived in free text or
   -- outside the system.
   --
   -- THE SHAPE:
   --   * Six detail tables hang on public.booking_items through (tenant_id, booking_item_id). A detail fits the item's
   --     service type (a package or a pilgrimage carries several kinds; a custom service carries none). No money
   --     column: cost and price stay on the item and its existing guards.
   --   * One guard, app.guard_service_detail_change(), runs as the caller. Integrity first, for every writer including
   --     a session-less seed: a removed detail never changes; identity and creation columns are immutable; removal
   --     changes only the flag and is stamped; a new detail is live; the item is visible, open (not archived,
   --     cancelled or no_show) and on an open booking (not archived, completed or cancelled); the service type fits;
   --     a named passenger is on the item's manifest. Then a session writer must hold CREATE_BOOKING_ITEM.
   --   * Row level security follows the parent item: a detail is seen and written only where the item is seen.
   --   * authenticated holds select, insert and update; no delete, so a removal is a stamped flag.
   --   * Five dropdowns: cabin_class and board_basis (system); visa_type, transfer_vehicle_type and
   --     pilgrimage_category (an agency may add its own).
   -- Deferred with reason (DECISION-SPEC-357.md): events and the screens follow once the store holds.

   -- ---------------------------------------------------------------------------------------------------
   -- A. Dropdowns
   -- ---------------------------------------------------------------------------------------------------
   insert into public.catalog_types (code, name, ownership_type, description, is_active)
   select v.code, v.name, v.ownership, v.description, true
   from (values
       ('cabin_class', 'Cabin Class', 'system', 'Cabin of a flight segment.'),
       ('board_basis', 'Board Basis', 'system', 'Meals included in a hotel stay.'),
       ('visa_type', 'Visa Type', 'tenant_extendable_system', 'Kind of visa applied for.'),
       ('transfer_vehicle_type', 'Transfer Vehicle Type', 'tenant_extendable_system', 'Vehicle of a transfer leg.'),
       ('pilgrimage_category', 'Pilgrimage Category', 'tenant_extendable_system', 'Category of an umrah or hajj programme.')
   ) v(code, name, ownership, description)
   where not exists (select 1 from public.catalog_types ct where ct.code = v.code);

   insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
   select null::uuid, v.t, v.c, v.l, v.s, true, true
   from (values
       ('cabin_class', 'economy', 'Economy', 1),
       ('cabin_class', 'premium_economy', 'Premium Economy', 2),
       ('cabin_class', 'business', 'Business', 3),
       ('cabin_class', 'first', 'First', 4),
       ('board_basis', 'room_only', 'Room Only', 1),
       ('board_basis', 'bed_breakfast', 'Bed and Breakfast', 2),
       ('board_basis', 'half_board', 'Half Board', 3),
       ('board_basis', 'full_board', 'Full Board', 4),
       ('board_basis', 'all_inclusive', 'All Inclusive', 5),
       ('visa_type', 'tourist', 'Tourist', 1),
       ('visa_type', 'business', 'Business', 2),
       ('visa_type', 'transit', 'Transit', 3),
       ('visa_type', 'umrah', 'Umrah', 4),
       ('visa_type', 'hajj', 'Hajj', 5),
       ('visa_type', 'work', 'Work', 6),
       ('visa_type', 'family_visit', 'Family Visit', 7),
       ('visa_type', 'study', 'Study', 8),
       ('transfer_vehicle_type', 'sedan', 'Sedan', 1),
       ('transfer_vehicle_type', 'suv', 'SUV', 2),
       ('transfer_vehicle_type', 'van', 'Van', 3),
       ('transfer_vehicle_type', 'minibus', 'Minibus', 4),
       ('transfer_vehicle_type', 'bus', 'Bus', 5),
       ('pilgrimage_category', 'economy', 'Economy', 1),
       ('pilgrimage_category', 'standard', 'Standard', 2),
       ('pilgrimage_category', 'premium', 'Premium', 3),
       ('pilgrimage_category', 'vip', 'VIP', 4)
   ) v(t, c, l, s)
   where not exists (select 1 from public.catalog_values cv
                     where cv.tenant_id is null and cv.catalog_type_code = v.t and cv.code = v.c);

   -- ---------------------------------------------------------------------------------------------------
   -- B. The six detail tables
   -- ---------------------------------------------------------------------------------------------------
   create table public.booking_item_flight_segments (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_item_id uuid not null,
       passenger_id uuid,
       segment_number integer not null default 1 check (segment_number > 0),
       airline_code text not null check (airline_code ~ '^[A-Z0-9]{2,3}$'),
       flight_number text not null check (flight_number ~ '^[0-9]{1,4}[A-Z]?$'),
       origin_airport_code text not null check (origin_airport_code ~ '^[A-Z]{3}$'),
       destination_airport_code text not null check (destination_airport_code ~ '^[A-Z]{3}$'),
       departs_at timestamptz not null,
       arrives_at timestamptz,
       cabin_class_code text,
       booking_reference text check (booking_reference is null or length(btrim(booking_reference)) between 1 and 64),
       ticket_number text check (ticket_number is null or ticket_number ~ '^[0-9]{3}-?[0-9]{10}$'),
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_by uuid,
       updated_at timestamptz,
       removed_at timestamptz,
       removed_by uuid,
       constraint booking_item_flight_segments_route_check check (origin_airport_code <> destination_airport_code),
       constraint booking_item_flight_segments_times_check check (arrives_at is null or arrives_at >= departs_at),
       constraint booking_item_flight_segments_booking_item_fkey foreign key (tenant_id, booking_item_id)
           references public.booking_items (tenant_id, id) on delete restrict,
       constraint booking_item_flight_segments_passenger_fkey foreign key (tenant_id, passenger_id)
           references public.passengers (tenant_id, id) on delete restrict,
       constraint booking_item_flight_segments_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_flight_segments_updated_by_fkey foreign key (tenant_id, updated_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_flight_segments_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.booking_item_flight_segments is 'SPEC-357 G7: a flight segment of a booking item; removal is a stamped flag, never a delete.';
   create index booking_item_flight_segments_tenant_id_idx on public.booking_item_flight_segments (tenant_id);
   create index booking_item_flight_segments_booking_item_id_idx on public.booking_item_flight_segments (booking_item_id);
   create index booking_item_flight_segments_passenger_id_idx on public.booking_item_flight_segments (passenger_id);

   create table public.booking_item_hotel_stays (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_item_id uuid not null,
       hotel_name text not null check (length(btrim(hotel_name)) between 1 and 200),
       city text check (city is null or length(btrim(city)) between 1 and 120),
       country_code text references public.countries (code) on delete restrict,
       check_in_on date not null,
       check_out_on date not null,
       room_type text check (room_type is null or length(btrim(room_type)) between 1 and 120),
       room_count integer not null default 1 check (room_count > 0),
       board_basis_code text,
       confirmation_number text check (confirmation_number is null or length(btrim(confirmation_number)) between 1 and 64),
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_by uuid,
       updated_at timestamptz,
       removed_at timestamptz,
       removed_by uuid,
       constraint booking_item_hotel_stays_dates_check check (check_out_on > check_in_on),
       constraint booking_item_hotel_stays_booking_item_fkey foreign key (tenant_id, booking_item_id)
           references public.booking_items (tenant_id, id) on delete restrict,
       constraint booking_item_hotel_stays_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_hotel_stays_updated_by_fkey foreign key (tenant_id, updated_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_hotel_stays_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.booking_item_hotel_stays is 'SPEC-357 G7: a hotel stay of a booking item; removal is a stamped flag, never a delete.';
   create index booking_item_hotel_stays_tenant_id_idx on public.booking_item_hotel_stays (tenant_id);
   create index booking_item_hotel_stays_booking_item_id_idx on public.booking_item_hotel_stays (booking_item_id);

   create table public.booking_item_visa_applications (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_item_id uuid not null,
       passenger_id uuid not null,
       destination_country_code text not null references public.countries (code) on delete restrict,
       visa_type_code text not null,
       application_reference text check (application_reference is null or length(btrim(application_reference)) between 1 and 64),
       submitted_on date,
       visa_number text check (visa_number is null or length(btrim(visa_number)) between 1 and 64),
       barcode_or_sticker_reference text check (barcode_or_sticker_reference is null or length(btrim(barcode_or_sticker_reference)) between 1 and 128),
       issued_on date,
       expires_on date,
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_by uuid,
       updated_at timestamptz,
       removed_at timestamptz,
       removed_by uuid,
       constraint booking_item_visa_applications_validity_check check (expires_on is null or issued_on is null or expires_on >= issued_on),
       constraint booking_item_visa_applications_booking_item_fkey foreign key (tenant_id, booking_item_id)
           references public.booking_items (tenant_id, id) on delete restrict,
       constraint booking_item_visa_applications_passenger_fkey foreign key (tenant_id, passenger_id)
           references public.passengers (tenant_id, id) on delete restrict,
       constraint booking_item_visa_applications_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_visa_applications_updated_by_fkey foreign key (tenant_id, updated_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_visa_applications_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.booking_item_visa_applications is 'SPEC-357 G7: a visa application of a booking item; removal is a stamped flag, never a delete.';
   create index booking_item_visa_applications_tenant_id_idx on public.booking_item_visa_applications (tenant_id);
   create index booking_item_visa_applications_booking_item_id_idx on public.booking_item_visa_applications (booking_item_id);
   create index booking_item_visa_applications_passenger_id_idx on public.booking_item_visa_applications (passenger_id);

   create table public.booking_item_transfer_legs (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_item_id uuid not null,
       pickup_location text not null check (length(btrim(pickup_location)) between 1 and 200),
       dropoff_location text not null check (length(btrim(dropoff_location)) between 1 and 200),
       pickup_at timestamptz not null,
       vehicle_type_code text,
       passenger_count integer check (passenger_count is null or passenger_count > 0),
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_by uuid,
       updated_at timestamptz,
       removed_at timestamptz,
       removed_by uuid,
       constraint booking_item_transfer_legs_booking_item_fkey foreign key (tenant_id, booking_item_id)
           references public.booking_items (tenant_id, id) on delete restrict,
       constraint booking_item_transfer_legs_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_transfer_legs_updated_by_fkey foreign key (tenant_id, updated_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_transfer_legs_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.booking_item_transfer_legs is 'SPEC-357 G7: a transfer leg of a booking item; removal is a stamped flag, never a delete.';
   create index booking_item_transfer_legs_tenant_id_idx on public.booking_item_transfer_legs (tenant_id);
   create index booking_item_transfer_legs_booking_item_id_idx on public.booking_item_transfer_legs (booking_item_id);

   create table public.booking_item_insurance_policies (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_item_id uuid not null,
       passenger_id uuid,
       insurer_name text not null check (length(btrim(insurer_name)) between 1 and 200),
       policy_number text check (policy_number is null or length(btrim(policy_number)) between 1 and 64),
       cover_starts_on date not null,
       cover_ends_on date not null,
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_by uuid,
       updated_at timestamptz,
       removed_at timestamptz,
       removed_by uuid,
       constraint booking_item_insurance_policies_cover_check check (cover_ends_on >= cover_starts_on),
       constraint booking_item_insurance_policies_booking_item_fkey foreign key (tenant_id, booking_item_id)
           references public.booking_items (tenant_id, id) on delete restrict,
       constraint booking_item_insurance_policies_passenger_fkey foreign key (tenant_id, passenger_id)
           references public.passengers (tenant_id, id) on delete restrict,
       constraint booking_item_insurance_policies_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_insurance_policies_updated_by_fkey foreign key (tenant_id, updated_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_insurance_policies_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.booking_item_insurance_policies is 'SPEC-357 G7: an insurance policy of a booking item; removal is a stamped flag, never a delete.';
   create index booking_item_insurance_policies_tenant_id_idx on public.booking_item_insurance_policies (tenant_id);
   create index booking_item_insurance_policies_booking_item_id_idx on public.booking_item_insurance_policies (booking_item_id);
   create index booking_item_insurance_policies_passenger_id_idx on public.booking_item_insurance_policies (passenger_id);

   create table public.booking_item_pilgrimages (
       id uuid primary key default gen_random_uuid(),
       tenant_id uuid not null references public.tenants (id) on delete restrict,
       booking_item_id uuid not null,
       passenger_id uuid,
       program_category_code text not null,
       program_name text check (program_name is null or length(btrim(program_name)) between 1 and 200),
       permit_reference text check (permit_reference is null or length(btrim(permit_reference)) between 1 and 64),
       is_active boolean not null default true,
       created_by uuid,
       created_at timestamptz not null default now(),
       updated_by uuid,
       updated_at timestamptz,
       removed_at timestamptz,
       removed_by uuid,
       constraint booking_item_pilgrimages_booking_item_fkey foreign key (tenant_id, booking_item_id)
           references public.booking_items (tenant_id, id) on delete restrict,
       constraint booking_item_pilgrimages_passenger_fkey foreign key (tenant_id, passenger_id)
           references public.passengers (tenant_id, id) on delete restrict,
       constraint booking_item_pilgrimages_created_by_fkey foreign key (tenant_id, created_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_pilgrimages_updated_by_fkey foreign key (tenant_id, updated_by)
           references public.users (tenant_id, id) on delete restrict,
       constraint booking_item_pilgrimages_removed_by_fkey foreign key (tenant_id, removed_by)
           references public.users (tenant_id, id) on delete restrict
   );
   comment on table public.booking_item_pilgrimages is 'SPEC-357 G7: a pilgrimage programme of a booking item; removal is a stamped flag, never a delete.';
   create index booking_item_pilgrimages_tenant_id_idx on public.booking_item_pilgrimages (tenant_id);
   create index booking_item_pilgrimages_booking_item_id_idx on public.booking_item_pilgrimages (booking_item_id);
   create index booking_item_pilgrimages_passenger_id_idx on public.booking_item_pilgrimages (passenger_id);

   create unique index booking_item_visa_applications_one_live_idx
       on public.booking_item_visa_applications (booking_item_id, passenger_id) where is_active;

   -- ---------------------------------------------------------------------------------------------------
   -- C. The guard
   -- ---------------------------------------------------------------------------------------------------
   create or replace function app.guard_service_detail_change()
   returns trigger
   language plpgsql
   set search_path = ''
   as $function$
   declare
       v_item_status text;
       v_item_archived boolean;
       v_service text;
       v_booking uuid;
       v_booking_status text;
       v_booking_archived boolean;
       v_passenger uuid;
       v_fits boolean;
   begin
       if tg_op = 'UPDATE' then
           if not old.is_active then
               raise exception 'a removed service detail does not change' using errcode = '23514';
           end if;
           if (new.id, new.tenant_id, new.booking_item_id, new.created_by, new.created_at)
              is distinct from (old.id, old.tenant_id, old.booking_item_id, old.created_by, old.created_at) then
               raise exception 'a service detail keeps its item and its creation' using errcode = '23514';
           end if;
           if not new.is_active then
               if (to_jsonb(new) - array['is_active', 'removed_at', 'removed_by', 'updated_at', 'updated_by'])
                  is distinct from (to_jsonb(old) - array['is_active', 'removed_at', 'removed_by', 'updated_at', 'updated_by']) then
                   raise exception 'removing a service detail changes nothing else' using errcode = '23514';
               end if;
               new.updated_at := old.updated_at;
               new.updated_by := old.updated_by;
               new.removed_at := now();
               new.removed_by := app.current_user_id();
           else
               if (new.removed_at, new.removed_by) is distinct from (old.removed_at, old.removed_by) then
                   raise exception 'a live service detail carries no removal stamp' using errcode = '23514';
               end if;
               new.updated_at := now();
               new.updated_by := app.current_user_id();
           end if;
       else
           if not new.is_active or new.removed_at is not null or new.removed_by is not null
              or new.updated_at is not null or new.updated_by is not null then
               raise exception 'a new service detail is live and unchanged' using errcode = '23514';
           end if;
       end if;

       -- The item, read as the caller: a detail is written only where its item is seen.
       select bi.base_status_code, bi.is_archived, bi.service_type_code, bi.booking_id
         into v_item_status, v_item_archived, v_service, v_booking
         from public.booking_items bi
        where bi.id = new.booking_item_id and bi.tenant_id = new.tenant_id;
       if not found then
           raise exception 'booking item is not visible to you' using errcode = '42501';
       end if;
       select b.booking_status_code, b.is_archived
         into v_booking_status, v_booking_archived
         from public.bookings b
        where b.id = v_booking and b.tenant_id = new.tenant_id;
       if not found then
           raise exception 'booking is not visible to you' using errcode = '42501';
       end if;
       if v_item_archived or v_item_status in ('cancelled', 'no_show')
          or v_booking_archived or v_booking_status in ('completed', 'cancelled') then
           raise exception 'the booking item is closed to new service details' using errcode = '23514';
       end if;

       v_fits := case tg_table_name
           when 'booking_item_flight_segments' then v_service in ('flight_ticket', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_hotel_stays' then v_service in ('hotel', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_visa_applications' then v_service in ('visa', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_transfer_legs' then v_service in ('transport', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_insurance_policies' then v_service in ('insurance', 'tour_package', 'umrah', 'hajj')
           when 'booking_item_pilgrimages' then v_service in ('umrah', 'hajj')
           else false
       end;
       if not v_fits then
           raise exception '% does not carry this detail (%)', v_service, tg_table_name using errcode = '23514';
       end if;

       v_passenger := nullif(to_jsonb(new) ->> 'passenger_id', '')::uuid;
       if v_passenger is not null and not exists (
           select 1 from public.booking_item_passengers bip
            where bip.booking_item_id = new.booking_item_id
              and bip.passenger_id = v_passenger
              and bip.tenant_id = new.tenant_id) then
           raise exception 'the passenger is not on this booking item' using errcode = '23514';
       end if;

       if (select auth.uid()) is null then
           return new;
       end if;
       perform app.authorize('CREATE_BOOKING_ITEM');
       return new;
   end;
   $function$;

   revoke execute on function app.guard_service_detail_change() from public, anon, authenticated;

   -- ---------------------------------------------------------------------------------------------------
   -- D. Triggers, row level security and grants
   -- ---------------------------------------------------------------------------------------------------
   create trigger booking_item_flight_segments_derive_created_by before insert or update on public.booking_item_flight_segments
       for each row execute function app.derive_created_by();
   create trigger booking_item_flight_segments_enforce_catalog_codes before insert or update on public.booking_item_flight_segments
       for each row execute function app.enforce_catalog_codes('cabin_class_code', 'cabin_class');
   create trigger booking_item_flight_segments_enforce_subscription_write_gate before insert or update or delete on public.booking_item_flight_segments
       for each row execute function app.enforce_subscription_write_gate();
   create trigger booking_item_flight_segments_guard_change before insert or update on public.booking_item_flight_segments
       for each row execute function app.guard_service_detail_change();

   alter table public.booking_item_flight_segments enable row level security;
   create policy scope_isolation on public.booking_item_flight_segments for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_flight_segments.booking_item_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_flight_segments.booking_item_id));
   revoke all on table public.booking_item_flight_segments from public, anon, authenticated;
   grant select, insert, update on table public.booking_item_flight_segments to authenticated;

   create trigger booking_item_hotel_stays_derive_created_by before insert or update on public.booking_item_hotel_stays
       for each row execute function app.derive_created_by();
   create trigger booking_item_hotel_stays_enforce_catalog_codes before insert or update on public.booking_item_hotel_stays
       for each row execute function app.enforce_catalog_codes('board_basis_code', 'board_basis');
   create trigger booking_item_hotel_stays_enforce_subscription_write_gate before insert or update or delete on public.booking_item_hotel_stays
       for each row execute function app.enforce_subscription_write_gate();
   create trigger booking_item_hotel_stays_guard_change before insert or update on public.booking_item_hotel_stays
       for each row execute function app.guard_service_detail_change();

   alter table public.booking_item_hotel_stays enable row level security;
   create policy scope_isolation on public.booking_item_hotel_stays for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_hotel_stays.booking_item_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_hotel_stays.booking_item_id));
   revoke all on table public.booking_item_hotel_stays from public, anon, authenticated;
   grant select, insert, update on table public.booking_item_hotel_stays to authenticated;

   create trigger booking_item_visa_applications_derive_created_by before insert or update on public.booking_item_visa_applications
       for each row execute function app.derive_created_by();
   create trigger booking_item_visa_applications_enforce_catalog_codes before insert or update on public.booking_item_visa_applications
       for each row execute function app.enforce_catalog_codes('visa_type_code', 'visa_type');
   create trigger booking_item_visa_applications_enforce_subscription_write_gate before insert or update or delete on public.booking_item_visa_applications
       for each row execute function app.enforce_subscription_write_gate();
   create trigger booking_item_visa_applications_guard_change before insert or update on public.booking_item_visa_applications
       for each row execute function app.guard_service_detail_change();

   alter table public.booking_item_visa_applications enable row level security;
   create policy scope_isolation on public.booking_item_visa_applications for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_visa_applications.booking_item_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_visa_applications.booking_item_id));
   revoke all on table public.booking_item_visa_applications from public, anon, authenticated;
   grant select, insert, update on table public.booking_item_visa_applications to authenticated;

   create trigger booking_item_transfer_legs_derive_created_by before insert or update on public.booking_item_transfer_legs
       for each row execute function app.derive_created_by();
   create trigger booking_item_transfer_legs_enforce_catalog_codes before insert or update on public.booking_item_transfer_legs
       for each row execute function app.enforce_catalog_codes('vehicle_type_code', 'transfer_vehicle_type');
   create trigger booking_item_transfer_legs_enforce_subscription_write_gate before insert or update or delete on public.booking_item_transfer_legs
       for each row execute function app.enforce_subscription_write_gate();
   create trigger booking_item_transfer_legs_guard_change before insert or update on public.booking_item_transfer_legs
       for each row execute function app.guard_service_detail_change();

   alter table public.booking_item_transfer_legs enable row level security;
   create policy scope_isolation on public.booking_item_transfer_legs for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_transfer_legs.booking_item_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_transfer_legs.booking_item_id));
   revoke all on table public.booking_item_transfer_legs from public, anon, authenticated;
   grant select, insert, update on table public.booking_item_transfer_legs to authenticated;

   create trigger booking_item_insurance_policies_derive_created_by before insert or update on public.booking_item_insurance_policies
       for each row execute function app.derive_created_by();
   create trigger booking_item_insurance_policies_enforce_subscription_write_gate before insert or update or delete on public.booking_item_insurance_policies
       for each row execute function app.enforce_subscription_write_gate();
   create trigger booking_item_insurance_policies_guard_change before insert or update on public.booking_item_insurance_policies
       for each row execute function app.guard_service_detail_change();

   alter table public.booking_item_insurance_policies enable row level security;
   create policy scope_isolation on public.booking_item_insurance_policies for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_insurance_policies.booking_item_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_insurance_policies.booking_item_id));
   revoke all on table public.booking_item_insurance_policies from public, anon, authenticated;
   grant select, insert, update on table public.booking_item_insurance_policies to authenticated;

   create trigger booking_item_pilgrimages_derive_created_by before insert or update on public.booking_item_pilgrimages
       for each row execute function app.derive_created_by();
   create trigger booking_item_pilgrimages_enforce_catalog_codes before insert or update on public.booking_item_pilgrimages
       for each row execute function app.enforce_catalog_codes('program_category_code', 'pilgrimage_category');
   create trigger booking_item_pilgrimages_enforce_subscription_write_gate before insert or update or delete on public.booking_item_pilgrimages
       for each row execute function app.enforce_subscription_write_gate();
   create trigger booking_item_pilgrimages_guard_change before insert or update on public.booking_item_pilgrimages
       for each row execute function app.guard_service_detail_change();

   alter table public.booking_item_pilgrimages enable row level security;
   create policy scope_isolation on public.booking_item_pilgrimages for all to authenticated
       using ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_pilgrimages.booking_item_id))
       with check ((tenant_id = (select app.current_tenant_id()))
              and exists (select 1 from public.booking_items p where p.id = booking_item_pilgrimages.booking_item_id));
   revoke all on table public.booking_item_pilgrimages from public, anon, authenticated;
   grant select, insert, update on table public.booking_item_pilgrimages to authenticated;
   ```

   The resulting file's Git blob is 9c913f77845da132b6bbd2be4a0a635b73330a80.

2. Check whether `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql` contains `-- pgTAP: typed service details hold at the door (SPEC-357, G7).`; if so record Already Applied when its Git blob is f14266b5485f045724e0e553cfb0d8ea1e97d579, and otherwise stop and report. Otherwise create this file with exactly the following UTF-8 content and one final newline (the test that service details hold at the door), and change nothing else:

   ```text
   -- pgTAP: typed service details hold at the door (SPEC-357, G7).
   --
   -- FOUND: a booking item carried only its service type, statuses, money and owners. Operations had no place for the
   -- facts of the service itself (flight segments and ticket numbers, hotel stays, visa applications, transfers,
   -- insurance policies, pilgrimage programmes), so they lived in free text or outside the system.
   --
   -- ATTACK-CLASSES: TENANT AUTH PRIVILEGE STATE BUSINESS
   -- G7: six detail tables hang on a booking item. A detail fits the item's service type; it is written only while the
   -- item and its booking are open; a named passenger must be on the item's manifest; formats and dates are checked;
   -- removal is soft, stamped and final; there is no delete; a session writer holds CREATE_BOOKING_ITEM; another branch
   -- and a rival tenant neither see nor write; the integrity rules bind a session-less seed too.
   --
   -- The trust-boundary refusals (42501) are throws_ok on the exact error code. pg_temp.try_exec keeps a missing table or column a failed check instead of an aborted run, so the red run reports
   -- every check.
   create extension if not exists pgtap with schema extensions;

   begin;
   select plan(53);

   create function pg_temp.as_user(p_sub uuid) returns void language sql as $$
     select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated', 'aal', 'aal2')::text, true);
   $$;
   create function pg_temp.try_exec(p_sql text) returns text language plpgsql as $$
   begin
     execute p_sql;
     return 'ok';
   exception when others then
     return 'ERROR ' || sqlstate;
   end $$;
   create function pg_temp.try_text(p_sql text) returns text language plpgsql as $$
   declare v text;
   begin
     execute p_sql into v;
     return coalesce(v, '<null>');
   exception when others then
     return 'ERROR ' || sqlstate || ': ' || sqlerrm;
   end $$;
   grant execute on function pg_temp.as_user(uuid), pg_temp.try_exec(text), pg_temp.try_text(text) to authenticated;

   insert into auth.users (id, email) values
     ('c2110000-0000-0000-0000-0000000000a1','empa211@example.com'),
     ('c2110000-0000-0000-0000-0000000000a2','denied211@example.com'),
     ('c2110000-0000-0000-0000-0000000000a3','empb211@example.com'),
     ('c2110000-0000-0000-0000-0000000000b1','rival211@example.com');
   insert into public.tenants (id, name, slug, status) values
     ('c2110000-0000-0000-0000-000000000001','Service Travel','service-travel-211','active'),
     ('c2110000-0000-0000-0000-000000000002','Rival Travel','rival-travel-211','active');
   insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
   select t.id, sp.id, 'active'
   from public.tenants t cross join public.subscription_plans sp
   where sp.plan_code = 'enterprise'
     and t.id in ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000002');
   insert into public.branches (id, tenant_id, name, slug) values
     ('c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-000000000001','Aswan','aswan-211'),
     ('c2110000-0000-0000-0000-00000000000b','c2110000-0000-0000-0000-000000000001','Luxor','luxor-211'),
     ('c2110000-0000-0000-0000-00000000000c','c2110000-0000-0000-0000-000000000002','Dahab','dahab-211');
   insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
     ('c2110000-0000-0000-0000-0000000000c1','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000a','sales','Aswan Sales'),
     ('c2110000-0000-0000-0000-0000000000c2','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000b','sales','Luxor Sales'),
     ('c2110000-0000-0000-0000-0000000000c3','c2110000-0000-0000-0000-000000000002','c2110000-0000-0000-0000-00000000000c','sales','Dahab Sales');
   insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
     ('c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-000000000001','Staff A','empa211@example.com',true,'c2110000-0000-0000-0000-0000000000a1'),
     ('c2110000-0000-0000-0000-000000000012','c2110000-0000-0000-0000-000000000001','Denied A','denied211@example.com',true,'c2110000-0000-0000-0000-0000000000a2'),
     ('c2110000-0000-0000-0000-000000000013','c2110000-0000-0000-0000-000000000001','Staff B','empb211@example.com',true,'c2110000-0000-0000-0000-0000000000a3'),
     ('c2110000-0000-0000-0000-000000000021','c2110000-0000-0000-0000-000000000002','Rival','rival211@example.com',true,'c2110000-0000-0000-0000-0000000000b1');
   insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1',true),
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000012','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1',true),
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000013','c2110000-0000-0000-0000-00000000000b','c2110000-0000-0000-0000-0000000000c2',true),
     ('c2110000-0000-0000-0000-000000000002','c2110000-0000-0000-0000-000000000021','c2110000-0000-0000-0000-00000000000c','c2110000-0000-0000-0000-0000000000c3',true);
   insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type, branch_id, department_id)
   select v.tid, v.uid, r.id, v.scope, v.bid, v.did
   from (values
     ('c2110000-0000-0000-0000-000000000001'::uuid,'c2110000-0000-0000-0000-000000000011'::uuid,'employee','department','c2110000-0000-0000-0000-00000000000a'::uuid,'c2110000-0000-0000-0000-0000000000c1'::uuid),
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000012','employee','department','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1'),
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-000000000013','employee','department','c2110000-0000-0000-0000-00000000000b','c2110000-0000-0000-0000-0000000000c2'),
     ('c2110000-0000-0000-0000-000000000002','c2110000-0000-0000-0000-000000000021','owner','tenant',null,null)
   ) as v(tid, uid, role_code, scope, bid, did)
   join public.roles r on r.code = v.role_code;
   -- Denied A sees what Staff A sees but carries a personal deny of the key, so the capability check proves the key.
   insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
   select 'c2110000-0000-0000-0000-000000000001', 'c2110000-0000-0000-0000-000000000012', p.id, 'deny', 'G7 fixture: no item key'
   from public.permissions p where p.key = 'CREATE_BOOKING_ITEM';

   insert into public.customers (id, tenant_id, customer_type_code, full_name, first_registered_branch_id) values
     ('c2110000-0000-0000-0000-0000000000d1','c2110000-0000-0000-0000-000000000001','person','Traveller A','c2110000-0000-0000-0000-00000000000a');
   -- e1 open booking in Aswan; e2 a booking archived after its item was added.
   insert into public.bookings (id, tenant_id, branch_id, department_id, customer_id, owner_user_id, owner_branch_id,
                                owner_department_id, booking_status_code, title, booking_reference) values
     ('c2110000-0000-0000-0000-0000000000e1','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','c2110000-0000-0000-0000-0000000000d1','c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','confirmed','Open trip','G7-211-OPEN'),
     ('c2110000-0000-0000-0000-0000000000e2','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','c2110000-0000-0000-0000-0000000000d1','c2110000-0000-0000-0000-000000000011','c2110000-0000-0000-0000-00000000000a','c2110000-0000-0000-0000-0000000000c1','confirmed','Archived trip','G7-211-ARCH');
   -- f1 flight, f2 hotel, f3 visa, f4 custom, f5 cancelled flight, f6 umrah, f7 flight on the archived booking.
   insert into public.booking_items (id, tenant_id, booking_id, service_type_code, base_status_code, owner_user_id,
                                     owner_branch_id, owner_department_id, currency_code)
   select v.id, 'c2110000-0000-0000-0000-000000000001', v.bk, v.st, 'confirmed', 'c2110000-0000-0000-0000-000000000011',
          'c2110000-0000-0000-0000-00000000000a', 'c2110000-0000-0000-0000-0000000000c1', 'EGP'
   from (values
     ('c2110000-0000-0000-0000-0000000000f1'::uuid,'c2110000-0000-0000-0000-0000000000e1'::uuid,'flight_ticket'),
     ('c2110000-0000-0000-0000-0000000000f2','c2110000-0000-0000-0000-0000000000e1','hotel'),
     ('c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-0000000000e1','visa'),
     ('c2110000-0000-0000-0000-0000000000f4','c2110000-0000-0000-0000-0000000000e1','custom_service'),
     ('c2110000-0000-0000-0000-0000000000f5','c2110000-0000-0000-0000-0000000000e1','flight_ticket'),
     ('c2110000-0000-0000-0000-0000000000f6','c2110000-0000-0000-0000-0000000000e1','umrah'),
     ('c2110000-0000-0000-0000-0000000000f7','c2110000-0000-0000-0000-0000000000e2','flight_ticket')
   ) as v(id, bk, st);
   update public.booking_items set base_status_code = 'cancelled' where id = 'c2110000-0000-0000-0000-0000000000f5';
   update public.bookings set is_archived = true, archived_at = now(), archive_reason = 'G7 fixture'
    where id = 'c2110000-0000-0000-0000-0000000000e2';
   insert into public.passengers (id, tenant_id, customer_id, first_name, family_name, full_name, passenger_type_code) values
     ('c2110000-0000-0000-0000-00000000aa01','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000d1','Nour','Aswan','Nour Aswan','adult'),
     ('c2110000-0000-0000-0000-00000000aa02','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000d1','Omar','Aswan','Omar Aswan','adult'),
     ('c2110000-0000-0000-0000-00000000aa03','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000d1','Laila','Aswan','Laila Aswan','adult');
   -- Nour and Laila are on the visa item's manifest; Omar is not.
   insert into public.booking_item_passengers (tenant_id, booking_item_id, passenger_id) values
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa01'),
     ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa03');

   -- =============================================================================================
   -- Shape.
   -- =============================================================================================
   select is((select count(*)::int from pg_tables where schemaname = 'public' and tablename in
              ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
               'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')),
             6, 'the six service detail tables exist');
   select is((select count(*)::int from public.catalog_types where
                (code, ownership_type) in (('cabin_class','system'),('board_basis','system'),
                                           ('visa_type','tenant_extendable_system'),
                                           ('transfer_vehicle_type','tenant_extendable_system'),
                                           ('pilgrimage_category','tenant_extendable_system')) and is_active),
             5, 'the five new dropdowns exist with their ownership');
   select is((select count(*)::int from public.catalog_values where tenant_id is null and is_active and catalog_type_code in
              ('cabin_class','board_basis','visa_type','transfer_vehicle_type','pilgrimage_category')),
             26, 'the five dropdowns carry their 26 global values');
   select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relname like 'booking\_item\_%' and c.relrowsecurity and c.relname in
              ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
               'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')),
             6, 'row level security is on for all six');
   select is(pg_temp.try_text($$ select count(*)::text from unnest(array['booking_item_flight_segments','booking_item_hotel_stays',
               'booking_item_visa_applications','booking_item_transfer_legs','booking_item_insurance_policies',
               'booking_item_pilgrimages']) t
              where has_table_privilege('authenticated', 'public.' || t, 'SELECT')
                and has_table_privilege('authenticated', 'public.' || t, 'INSERT')
                and has_table_privilege('authenticated', 'public.' || t, 'UPDATE') $$),
             '6', 'a member reads, adds and changes details on all six');
   select is(pg_temp.try_text($$ select count(*)::text from unnest(array['booking_item_flight_segments','booking_item_hotel_stays',
               'booking_item_visa_applications','booking_item_transfer_legs','booking_item_insurance_policies',
               'booking_item_pilgrimages']) t
              where has_table_privilege('authenticated', 'public.' || t, 'DELETE')
                 or has_table_privilege('anon', 'public.' || t, 'SELECT') $$),
             '0', 'no delete for a member and nothing for anon on any of the six');
   select is((select count(*)::int from pg_trigger t join pg_class c on c.oid = t.tgrelid
               where not t.tgisinternal and c.relname in
              ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
               'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')
                 and t.tgname in (c.relname || '_guard_change', c.relname || '_derive_created_by',
                                  c.relname || '_enforce_subscription_write_gate')),
             18, 'each table carries the guard, the creator stamp and the subscription gate');
   select is(pg_temp.try_text($$ select (p.prosecdef::text || ' ' || has_function_privilege('authenticated', p.oid, 'EXECUTE')::text)
                                 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                where n.nspname = 'app' and p.proname = 'guard_service_detail_change' $$),
             'false false', 'the guard runs as the caller and nobody calls it directly');
   select is((select count(*)::int from information_schema.columns where table_schema = 'public' and table_name in
              ('booking_item_flight_segments','booking_item_hotel_stays','booking_item_visa_applications',
               'booking_item_transfer_legs','booking_item_insurance_policies','booking_item_pilgrimages')
                and (column_name ~ '(cost|price|amount|fare)')),
             0, 'no money column: cost and price stay on the item and its guards');

   -- =============================================================================================
   -- Session-less: the capability is exempt, integrity is not.
   -- =============================================================================================
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','777','CAI','JED', now() + interval '30 days') $$),
             'ok', 'a session-less seed writes a flight segment');
   select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','Nile Hotel', current_date + 30, current_date + 33) $$),
             'ERROR 23514', 'a session-less seed still cannot put a hotel stay on a flight item');
   select is(pg_temp.try_exec($$ insert into public.catalog_values (tenant_id, catalog_type_code, code, label)
             values ('c2110000-0000-0000-0000-000000000001','visa_type','medical_211','Medical treatment') $$),
             'ok', 'an agency adds its own visa type');

   -- =============================================================================================
   -- Staff A, in the item's branch, holding the item key.
   -- =============================================================================================
   select pg_temp.as_user('c2110000-0000-0000-0000-0000000000a1');
   set local role authenticated;

   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (id, tenant_id, booking_item_id, segment_number, airline_code, flight_number, origin_airport_code,
                destination_airport_code, departs_at, arrives_at, cabin_class_code, booking_reference, ticket_number)
             values ('c2110000-0000-0000-0000-00000000bb01','c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1',
                     2,'MS','778','JED','CAI', now() + interval '40 days', now() + interval '40 days 3 hours','economy','ABC123','077-1234567890') $$),
             'ok', 'staff record a flight segment with its ticket number');
   select is(pg_temp.try_text($$ select created_by::text from public.booking_item_flight_segments where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'c2110000-0000-0000-0000-000000000011', 'the creator is stamped by the server');
   select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays
               (tenant_id, booking_item_id, hotel_name, city, country_code, check_in_on, check_out_on, room_type, room_count, board_basis_code, confirmation_number)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f2','Old Cataract','Aswan','EG',
                     current_date + 30, current_date + 33, 'Nile view', 2, 'half_board', 'HC-9921') $$),
             'ok', 'staff record a hotel stay');
   select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
               (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code, application_reference, submitted_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa01',
                     'SA','tourist','APP-1', current_date) $$),
             'ok', 'staff record a visa application for a traveller on the manifest');
   select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
               (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa01','SA','tourist') $$),
             'ERROR 23505', 'one live visa application per traveller per item');
   select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
               (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa02','SA','tourist') $$),
             'ERROR 23514', 'a visa for a traveller who is not on the item is refused');
   select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
               (tenant_id, booking_item_id, destination_country_code, visa_type_code)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','SA','tourist') $$),
             'ERROR 23502', 'a visa application names its traveller');
   select is(pg_temp.try_exec($$ insert into public.booking_item_visa_applications
               (tenant_id, booking_item_id, passenger_id, destination_country_code, visa_type_code)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f3','c2110000-0000-0000-0000-00000000aa03','SA','medical_211') $$),
             'ok', 'an agency''s own visa type is accepted');
   select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','Nile Hotel', current_date + 30, current_date + 33) $$),
             'ERROR 23514', 'a hotel stay on a flight item is refused');
   select is(pg_temp.try_exec($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f4','Airport','Hotel', now() + interval '30 days') $$),
             'ERROR 23514', 'a custom service carries no typed detail');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','SV','300','CAI','JED', now() + interval '50 days') $$),
             'ok', 'an umrah package carries its flight');
   select is(pg_temp.try_exec($$ insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, program_category_code, program_name, permit_reference)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','standard','Umrah 10 nights','PRM-77') $$),
             'ok', 'an umrah package carries its programme');
   select is(pg_temp.try_exec($$ insert into public.booking_item_pilgrimages (tenant_id, booking_item_id, program_category_code)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','standard') $$),
             'ERROR 23514', 'a pilgrimage programme on a flight item is refused');
   select is(pg_temp.try_exec($$ insert into public.booking_item_insurance_policies (tenant_id, booking_item_id, insurer_name, cover_starts_on, cover_ends_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Misr Insurance', current_date + 50, current_date + 60) $$),
             'ok', 'an umrah package carries its insurance');
   select is(pg_temp.try_exec($$ insert into public.booking_item_insurance_policies (tenant_id, booking_item_id, insurer_name, cover_starts_on, cover_ends_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Misr Insurance', current_date + 60, current_date + 50) $$),
             'ERROR 23514', 'cover cannot end before it starts');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','cai','JED', now() + interval '30 days') $$),
             'ERROR 23514', 'an airport code is three capital letters');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','CAI', now() + interval '30 days') $$),
             'ERROR 23514', 'a flight does not land where it took off');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, arrives_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','JED', now() + interval '30 days', now() + interval '29 days') $$),
             'ERROR 23514', 'a flight does not arrive before it departs');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, ticket_number)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','JED', now() + interval '30 days', 'TKT-1') $$),
             'ERROR 23514', 'a ticket number has the airline prefix and ten digits');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at, cabin_class_code)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f1','MS','779','CAI','JED', now() + interval '30 days', 'royal') $$),
             'ERROR 23514', 'a cabin class comes from its dropdown');
   select is(pg_temp.try_exec($$ insert into public.booking_item_hotel_stays (tenant_id, booking_item_id, hotel_name, check_in_on, check_out_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f2','Nile Hotel', current_date + 33, current_date + 33) $$),
             'ERROR 23514', 'a stay checks out after it checks in');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f5','MS','779','CAI','JED', now() + interval '30 days') $$),
             'ERROR 23514', 'a cancelled item takes no new detail');
   select is(pg_temp.try_exec($$ insert into public.booking_item_flight_segments
               (tenant_id, booking_item_id, airline_code, flight_number, origin_airport_code, destination_airport_code, departs_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f7','MS','779','CAI','JED', now() + interval '30 days') $$),
             'ERROR 23514', 'an item on an archived booking takes no new detail');
   select is(pg_temp.try_exec($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at, is_active)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Airport','Hotel', now() + interval '50 days', false) $$),
             'ERROR 23514', 'a detail is not born removed');

   -- Changing a detail.
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set flight_number = '780'
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ok', 'staff correct a flight number');
   select is(pg_temp.try_text($$ select updated_by::text || ' ' || (updated_at is not null)::text from public.booking_item_flight_segments
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'c2110000-0000-0000-0000-000000000011 true', 'the change is stamped by the server');
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set booking_item_id = 'c2110000-0000-0000-0000-0000000000f6'
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ERROR 23514', 'a detail does not move to another item');
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set created_at = now() - interval '9 days'
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ERROR 23514', 'the creation time does not change');
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set is_active = false, flight_number = '781'
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ERROR 23514', 'removing a detail changes nothing else');
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set is_active = false
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ok', 'staff remove a detail');
   select is(pg_temp.try_text($$ select removed_by::text || ' ' || (removed_at is not null)::text from public.booking_item_flight_segments
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'c2110000-0000-0000-0000-000000000011 true', 'the removal is stamped by the server');
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set is_active = true
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ERROR 23514', 'a removed detail does not come back');
   select is(pg_temp.try_exec($$ update public.booking_item_flight_segments set flight_number = '782'
                                  where id = 'c2110000-0000-0000-0000-00000000bb01' $$),
             'ERROR 23514', 'a removed detail is not edited');
   select throws_ok($$ delete from public.booking_item_hotel_stays where booking_item_id = 'c2110000-0000-0000-0000-0000000000f2' $$,
             '42501', null, 'a detail is never deleted');
   reset role;

   -- =============================================================================================
   -- Denied A: same branch, same view, no item key.
   -- =============================================================================================
   select pg_temp.as_user('c2110000-0000-0000-0000-0000000000a2');
   set local role authenticated;
   select is(pg_temp.try_text($$ select count(*)::text from public.booking_items where id = 'c2110000-0000-0000-0000-0000000000f6' $$),
             '1', 'POSITIVE CONTROL: Denied A sees the item, so the refusal below is the key');
   select throws_ok($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Airport','Hotel', now() + interval '50 days') $$,
             '42501', null, 'a member without CREATE_BOOKING_ITEM adds no detail');
   select throws_ok($$ update public.booking_item_hotel_stays set room_count = 3 where booking_item_id = 'c2110000-0000-0000-0000-0000000000f2' $$,
             '42501', null, 'nor changes one');
   reset role;

   -- =============================================================================================
   -- Staff B, the other branch.
   -- =============================================================================================
   select pg_temp.as_user('c2110000-0000-0000-0000-0000000000a3');
   set local role authenticated;
   select is(pg_temp.try_text($$ select count(*)::text from public.booking_item_hotel_stays $$),
             '0', 'another branch reads none of these details');
   select throws_ok($$ insert into public.booking_item_transfer_legs (tenant_id, booking_item_id, pickup_location, dropoff_location, pickup_at)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Airport','Hotel', now() + interval '50 days') $$,
             '42501', null, 'and writes no detail on another branch''s item');
   reset role;

   -- =============================================================================================
   -- The rival tenant.
   -- =============================================================================================
   select pg_temp.as_user('c2110000-0000-0000-0000-0000000000b1');
   set local role authenticated;
   select is(pg_temp.try_text($$ select (select count(*) from public.booking_item_flight_segments)
                                     + (select count(*) from public.booking_item_visa_applications)
                                     + (select count(*) from public.booking_item_pilgrimages) $$),
             '0', 'a rival tenant reads nothing');
   select throws_ok($$ insert into public.booking_item_insurance_policies (tenant_id, booking_item_id, insurer_name, cover_starts_on, cover_ends_on)
             values ('c2110000-0000-0000-0000-000000000001','c2110000-0000-0000-0000-0000000000f6','Rival Insurance', current_date + 50, current_date + 60) $$,
             '42501', null, 'and writes nothing into another tenant');
   reset role;

   select * from finish();
   rollback;
   ```

   The resulting file's Git blob is f14266b5485f045724e0e553cfb0d8ea1e97d579.

3. Check whether `supabase/tests/10_grant_model_test.sql` contains `54 + 6 = 60, no slack: Test 187 names every member.`; if so record Already Applied when its Git blob is bb53228b33282c019860d7488a2c322a95058e14, and otherwise stop and report. Otherwise make exactly these 5 edits (the grant model counts the six new member-insertable tables), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   --      SECOND number below rather than being caught by it.
   ```
   insert
   ```text
   --
   --      RAISED 56 -> 60 by `20261210100000` (SPEC-357, 2026-12-12), which added the six typed service
   --      detail tables of a booking item (flight segments, hotel stays, visa applications, transfer legs,
   --      insurance policies, pilgrimages). They joined the direct-write surface on purpose, in the tag
   --      tables' shape: each carries `app.guard_service_detail_change` (CREATE_BOOKING_ITEM, see MEAS-2
   --      below), so none of them raises the SECOND number. 54 + 6 = 60, no slack: Test 187 names every member.
   ```

   b) replace the lines
   ```text
     '<=', 56,
     'SEC-1 ceiling: at most 56 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy');
   ```
   with
   ```text
     '<=', 60,
     'SEC-1 ceiling: at most 60 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change');
   ```

   c) immediately after the line
   ```text
   -- by `206_...`.
   ```
   insert
   ```text
   --
   -- IT WENT FROM NINETEEN TO TWENTY-FIVE ON 2026-12-12 (SPEC-357, `20261210100000`). The six typed service
   -- detail tables (`booking_item_flight_segments`, `booking_item_hotel_stays`, `booking_item_insurance_policies`,
   -- `booking_item_pilgrimages`, `booking_item_transfer_legs`, `booking_item_visa_applications`) joined through
   -- `app.guard_service_detail_change`, which charges `app.authorize('CREATE_BOOKING_ITEM')`.
   -- `guard_write_capability` has no mapping for these tables. The charge is UNCONDITIONAL for every signed-in
   -- caller on INSERT and UPDATE; the guard's integrity refusals (removed rows frozen, identity immutable, open
   -- item, fitting service type, manifest passenger) come before the exemption and bind every writer; the one
   -- exemption, the SESSION-LESS platform write, is pinned by `211_...`.
   ```

   d) replace the line
   ```text
     array['catalog_values','chart_of_accounts','customer_tags','departments','document_retention_policies','document_versions','exchange_rates','invoices','lead_interactions','lead_tags','payment_allocations',
   ```
   with
   ```text
     array['booking_item_flight_segments','booking_item_hotel_stays','booking_item_insurance_policies','booking_item_pilgrimages','booking_item_transfer_legs','booking_item_visa_applications',
           'catalog_values','chart_of_accounts','customer_tags','departments','document_retention_policies','document_versions','exchange_rates','invoices','lead_interactions','lead_tags','payment_allocations',
   ```

   e) replace the line
   ```text
     'MEAS-2: exactly these NINETEEN tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql.');
   ```
   with
   ```text
     'MEAS-2: exactly these TWENTY-FIVE tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');
   ```

   The resulting file's Git blob is bb53228b33282c019860d7488a2c322a95058e14.

4. Check whether `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` contains `81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables`; if so record Already Applied when its Git blob is 6467541b893cec9d874261ba2096a4e6a3b1423e, and otherwise stop and report. Otherwise make exactly this one edit (the public table count moves from 81 to 87), each matched once, and change nothing else:

   a) replace the lines
   ```text
     81,
     'PRIVILEGE (measured, not a defect): all 81 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```
   with
   ```text
     87,  -- 81 -> 87: SPEC-357 (G7, 2026-12-12) added the six booking_item_* service detail tables, each RLS-enabled
     'PRIVILEGE (measured, not a defect): all 87 tables enable RLS and none FORCES it, so every SECURITY DEFINER function bypasses RLS -- the premise the next assertion exists to bound');
   ```

   The resulting file's Git blob is 6467541b893cec9d874261ba2096a4e6a3b1423e.

5. Check whether `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` contains `EC-7: the 60 member-insertable tables are named (Test 10 <= 60)`; if so record Already Applied when its Git blob is ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf, and otherwise stop and report. Otherwise make exactly these 3 edits (the ceiling membership names the six new tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   --     Test 10 `<= 56`  -- 54 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`) `authenticated` may INSERT into;
   ```
   with
   ```text
   --     Test 10 `<= 60`  -- 60 `public` tables (52 at `23be9e2`; SPEC-353 added `customer_tags` and `lead_tags`; SPEC-357 the six
   --                         `booking_item_*` service detail tables) `authenticated` may INSERT into;
   ```

   b) replace the line
   ```text
     $$values ('approval_requests'),('booking_item_passengers'),('booking_items'),('bookings'),('branch_business_hours'),
   ```
   with
   ```text
     $$values ('approval_requests'),('booking_item_flight_segments'),('booking_item_hotel_stays'),
              ('booking_item_insurance_policies'),('booking_item_pilgrimages'),('booking_item_transfer_legs'),
              ('booking_item_visa_applications'),('booking_item_passengers'),('booking_items'),('bookings'),('branch_business_hours'),
   ```

   c) replace the line
   ```text
     'EC-7: the 54 member-insertable tables are named (Test 10 <= 56)'
   ```
   with
   ```text
     'EC-7: the 60 member-insertable tables are named (Test 10 <= 60)'
   ```

   The resulting file's Git blob is ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf.

6. Check whether `scripts/verify_database.sql` contains `-- 87 since 20261210100000 (SPEC-357, G7): six booking_item_* service-detail tables`; if so record Already Applied when its Git blob is c485ef5da8026d92a67fc377e82651590ff6be20, and otherwise stop and report. Otherwise make exactly these 6 edits (the DATABASE smoke pins the six new tables), each matched once, and change nothing else:

   a) replace the line
   ```text
   -- Expected values track the frozen baseline: 81 public base tables, 77 catalog types, 660 catalog
   ```
   with
   ```text
   -- Expected values track the frozen baseline: 87 public base tables, 82 catalog types, 686 catalog
   ```

   b) replace the line
   ```text
       if n <> 81 then raise exception 'CHECK 2 FAILED: expected 81 public tables, found %', n; end if;
   ```
   with
   ```text
       -- 87 since 20261210100000 (SPEC-357, G7): six booking_item_* service-detail tables (flight segments,
       -- hotel stays, visa applications, transfer legs, insurance policies, pilgrimages) hold the typed
       -- details of a booking item, each scoped through its item and guarded by app.guard_service_detail_change.
       if n <> 87 then raise exception 'CHECK 2 FAILED: expected 87 public tables, found %', n; end if;
   ```

   c) replace the lines
   ```text
                               'customer_tags','lead_tags');
       if n <> 24 then raise exception 'CHECK 5c FAILED: expected 24 scope_isolation policies, found %', n; end if;
   ```
   with
   ```text
                               'customer_tags','lead_tags',
                               -- SPEC-357 (G7): the six service-detail tables read through their booking item
                               'booking_item_flight_segments','booking_item_hotel_stays',
                               'booking_item_visa_applications','booking_item_transfer_legs',
                               'booking_item_insurance_policies','booking_item_pilgrimages');
       if n <> 30 then raise exception 'CHECK 5c FAILED: expected 30 scope_isolation policies, found %', n; end if;
   ```

   d) replace the line
   ```text
       if n <> 77 then raise exception 'CHECK 6a FAILED: expected 77 catalog_types, found %', n; end if;
   ```
   with
   ```text
       -- 77 -> 82: SPEC-357 (G7) registered cabin_class, board_basis, visa_type, transfer_vehicle_type and
       -- pilgrimage_category, the lists the six service-detail tables' codes are checked against.
       if n <> 82 then raise exception 'CHECK 6a FAILED: expected 82 catalog_types, found %', n; end if;
   ```

   e) replace the line
   ```text
       if n <> 660 then raise exception 'CHECK 6b FAILED: expected 660 catalog_values, found %', n; end if;
   ```
   with
   ```text
       -- 660 -> 686: SPEC-357 (G7) registered 26 global values under its 5 new lists (cabin_class 4,
       -- board_basis 5, visa_type 8, transfer_vehicle_type 5, pilgrimage_category 4).
       if n <> 686 then raise exception 'CHECK 6b FAILED: expected 686 catalog_values, found %', n; end if;
   ```

   f) replace the line
   ```text
       raise notice 'ALL CHECKS PASSED (81 tables, RLS + policies, resolver + read-scope model, 77/660 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```
   with
   ```text
       raise notice 'ALL CHECKS PASSED (87 tables, RLS + policies, resolver + read-scope model, 82/686 catalog, FK standard, updated_at triggers, append-only audit, grant/schema-usage completeness)';
   ```

   The resulting file's Git blob is c485ef5da8026d92a67fc377e82651590ff6be20.

7. Check whether `scripts/verify_api_end_to_end.ps1` contains `# A direct table write over the REST door (SPEC-357 service details are written this way, held by`; if so record Already Applied when its Git blob is faa8444a995a20baefd268fbee4186b48fc84e26, and otherwise stop and report. Otherwise make exactly these 2 edits (the HTTP check covers the direct table write door), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
           -Headers @{ apikey = $ANON; Authorization = "Bearer $jwt" }
   }
   ```
   insert
   ```text
   # A direct table write over the REST door (SPEC-357 service details are written this way, held by
   # their triggers and row level security, not by an RPC).
   function Send-Rest($jwt, $method, $path, $body) {
       $req = @{ Uri = "$API/rest/v1/$path"; Method = $method; SkipHttpErrorCheck = $true
           Headers = @{ apikey = $ANON; Authorization = "Bearer $jwt"; Prefer = 'return=representation' } }
       if ($null -ne $body) { $req.ContentType = 'application/json'; $req.Body = ($body | ConvertTo-Json -Depth 6 -Compress) }
       Invoke-WebRequest @req
   }
   ```

   b) immediately after the lines
   ```text
   Check "moved back to Cairo, the employee sees it again" (($r.StatusCode -lt 300) -and ($r2.StatusCode -eq 200) -and @(Val $r2).Count -eq 1) "$($r.StatusCode)/$($r2.StatusCode) $($r2.Content)"

   ```
   insert
   ```text
   # =============================================================================================
   # 19d. SERVICE DETAILS (SPEC-357). The employee records a flight segment on their flight item over
   #      the REST door and the row really lands; a hotel stay on a flight item, the rival agency and a
   #      DELETE are refused; removal is a stamped flag, so the row stays as history.
   # =============================================================================================
   Write-Host "`n-- service details --"
   # Travel dates are computed from today, so the check never carries a fixed future date.
   $svcDay = (Get-Date).ToUniversalTime().Date
   $svcOut = $svcDay.AddDays(30).ToString('yyyy-MM-dd')
   $svcEnd = $svcDay.AddDays(32).ToString('yyyy-MM-dd')
   $svcBack = $svcDay.AddDays(40).ToString('yyyy-MM-dd')
   $r = Send-Rest $jwtEmp 'POST' 'booking_item_flight_segments' @{ tenant_id = $TA; booking_item_id = $itemId; passenger_id = $paxId; airline_code = 'MS'; flight_number = '915'; origin_airport_code = 'CAI'; destination_airport_code = 'JED'; departs_at = "${svcOut}T08:00:00Z"; cabin_class_code = 'economy'; ticket_number = '077-1234567890' }
   $segId = if ($r.StatusCode -eq 201) { @($r.Content | ConvertFrom-Json)[0].id } else { $null }
   $seen = if ($segId) { (Psql "select count(*) from public.booking_item_flight_segments where id = '$segId' and booking_item_id = '$itemId';").Trim() } else { '0' }
   Check "the employee records a flight segment on their item over REST, and it lands" (($r.StatusCode -eq 201) -and $seen -eq '1') "$($r.StatusCode) $($r.Content)"
   $r = Send-Rest $jwtEmp 'POST' 'booking_item_hotel_stays' @{ tenant_id = $TA; booking_item_id = $itemId; hotel_name = 'Wrong door'; check_in_on = $svcOut; check_out_on = $svcEnd }
   Check "...a hotel stay on a flight item is refused" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Get-Rest $jwtOther "booking_item_flight_segments?select=id&booking_item_id=eq.$itemId"
   Check "...the rival agency reads none of it" (($r.StatusCode -eq 200) -and @(Val $r).Count -eq 0) "$($r.StatusCode) $($r.Content)"
   $r = Send-Rest $jwtOther 'POST' 'booking_item_flight_segments' @{ tenant_id = $TA; booking_item_id = $itemId; airline_code = 'MS'; flight_number = '916'; origin_airport_code = 'JED'; destination_airport_code = 'CAI'; departs_at = "${svcBack}T08:00:00Z" }
   Check "...and cannot write a segment onto the other agency's item" ($r.StatusCode -ge 400) "$($r.StatusCode) $($r.Content)"
   $r = Send-Rest $jwtEmp 'DELETE' "booking_item_flight_segments?id=eq.$segId" $null
   $left = if ($segId) { (Psql "select count(*) from public.booking_item_flight_segments where id = '$segId';").Trim() } else { '0' }
   Check "...a DELETE is refused and the row stays" (($r.StatusCode -ge 400) -and $left -eq '1') "$($r.StatusCode) rows=$left"
   $r = Send-Rest $jwtEmp 'PATCH' "booking_item_flight_segments?id=eq.$segId" @{ is_active = $false }
   $stamp = if ($segId) { (Psql "select is_active::text || ':' || (removed_at is not null)::text || ':' || (removed_by is not null)::text from public.booking_item_flight_segments where id = '$segId';").Trim() } else { '' }
   Check "...removal is a stamped flag: inactive, with when and by whom" (($r.StatusCode -lt 300) -and $stamp -eq 'false:true:true') "$($r.StatusCode) $stamp"

   ```

   The resulting file's Git blob is faa8444a995a20baefd268fbee4186b48fc84e26.

8. Check whether `apps/web/src/lib/database.types.ts` contains `booking_item_flight_segments`; if so record Already Applied when its Git blob is 71f77c2e6832debeb1035495c5636bde83a65830, and otherwise stop and report. Otherwise make exactly these 2 edits (the generated database types), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
         foreignKeyName: "attribution_clicks_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```
   insert
   ```text
       }
                     ]
                   },"booking_item_flight_segments": {
                     Row: {
                       "airline_code": string,"arrives_at": string | null,"booking_item_id": string,"booking_reference": string | null,"cabin_class_code": string | null,"created_at": string,"created_by": string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id": string,"is_active": boolean,"origin_airport_code": string,"passenger_id": string | null,"removed_at": string | null,"removed_by": string | null,"segment_number": number,"tenant_id": string,"ticket_number": string | null,"updated_at": string | null,"updated_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "airline_code": string,"arrives_at"?: string | null,"booking_item_id": string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at": string,"destination_airport_code": string,"flight_number": string,"id"?: string,"is_active"?: boolean,"origin_airport_code": string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id": string,"ticket_number"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Update: {
                       "airline_code"?: string,"arrives_at"?: string | null,"booking_item_id"?: string,"booking_reference"?: string | null,"cabin_class_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"departs_at"?: string,"destination_airport_code"?: string,"flight_number"?: string,"id"?: string,"is_active"?: boolean,"origin_airport_code"?: string,"passenger_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"segment_number"?: number,"tenant_id"?: string,"ticket_number"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_flight_segments_booking_item_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_flight_segments_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_flight_segments_passenger_fkey"
         columns: ["tenant_id","passenger_id"]
   isOneToOne: false
         referencedRelation: "passengers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_flight_segments_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_flight_segments_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "booking_item_flight_segments_updated_by_fkey"
         columns: ["tenant_id","updated_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"booking_item_hotel_stays": {
                     Row: {
                       "board_basis_code": string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city": string | null,"confirmation_number": string | null,"country_code": string | null,"created_at": string,"created_by": string | null,"hotel_name": string,"id": string,"is_active": boolean,"removed_at": string | null,"removed_by": string | null,"room_count": number,"room_type": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "board_basis_code"?: string | null,"booking_item_id": string,"check_in_on": string,"check_out_on": string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"hotel_name": string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Update: {
                       "board_basis_code"?: string | null,"booking_item_id"?: string,"check_in_on"?: string,"check_out_on"?: string,"city"?: string | null,"confirmation_number"?: string | null,"country_code"?: string | null,"created_at"?: string,"created_by"?: string | null,"hotel_name"?: string,"id"?: string,"is_active"?: boolean,"removed_at"?: string | null,"removed_by"?: string | null,"room_count"?: number,"room_type"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_hotel_stays_booking_item_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_hotel_stays_country_code_fkey"
         columns: ["country_code"]
   isOneToOne: false
         referencedRelation: "countries"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "booking_item_hotel_stays_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_hotel_stays_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_hotel_stays_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "booking_item_hotel_stays_updated_by_fkey"
         columns: ["tenant_id","updated_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"booking_item_insurance_policies": {
                     Row: {
                       "booking_item_id": string,"cover_ends_on": string,"cover_starts_on": string,"created_at": string,"created_by": string | null,"id": string,"insurer_name": string,"is_active": boolean,"passenger_id": string | null,"policy_number": string | null,"removed_at": string | null,"removed_by": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_item_id": string,"cover_ends_on": string,"cover_starts_on": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"insurer_name": string,"is_active"?: boolean,"passenger_id"?: string | null,"policy_number"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Update: {
                       "booking_item_id"?: string,"cover_ends_on"?: string,"cover_starts_on"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"insurer_name"?: string,"is_active"?: boolean,"passenger_id"?: string | null,"policy_number"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_insurance_policies_booking_item_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_insurance_policies_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_insurance_policies_passenger_fkey"
         columns: ["tenant_id","passenger_id"]
   isOneToOne: false
         referencedRelation: "passengers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_insurance_policies_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_insurance_policies_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "booking_item_insurance_policies_updated_by_fkey"
         columns: ["tenant_id","updated_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```

   b) immediately after the lines
   ```text
         foreignKeyName: "booking_item_passengers_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
   ```
   insert
   ```text
       }
                     ]
                   },"booking_item_pilgrimages": {
                     Row: {
                       "booking_item_id": string,"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"passenger_id": string | null,"permit_reference": string | null,"program_category_code": string,"program_name": string | null,"removed_at": string | null,"removed_by": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"passenger_id"?: string | null,"permit_reference"?: string | null,"program_category_code": string,"program_name"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Update: {
                       "booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"passenger_id"?: string | null,"permit_reference"?: string | null,"program_category_code"?: string,"program_name"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_pilgrimages_booking_item_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_pilgrimages_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_pilgrimages_passenger_fkey"
         columns: ["tenant_id","passenger_id"]
   isOneToOne: false
         referencedRelation: "passengers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_pilgrimages_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_pilgrimages_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "booking_item_pilgrimages_updated_by_fkey"
         columns: ["tenant_id","updated_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"booking_item_transfer_legs": {
                     Row: {
                       "booking_item_id": string,"created_at": string,"created_by": string | null,"dropoff_location": string,"id": string,"is_active": boolean,"passenger_count": number | null,"pickup_at": string,"pickup_location": string,"removed_at": string | null,"removed_by": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null,"vehicle_type_code": string | null
                     }
                     ComputedFields: never
                     Insert: {
                       "booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"dropoff_location": string,"id"?: string,"is_active"?: boolean,"passenger_count"?: number | null,"pickup_at": string,"pickup_location": string,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null,"vehicle_type_code"?: string | null
                     }
                     Update: {
                       "booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"dropoff_location"?: string,"id"?: string,"is_active"?: boolean,"passenger_count"?: number | null,"pickup_at"?: string,"pickup_location"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null,"vehicle_type_code"?: string | null
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_transfer_legs_booking_item_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_transfer_legs_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_transfer_legs_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_transfer_legs_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "booking_item_transfer_legs_updated_by_fkey"
         columns: ["tenant_id","updated_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       }
                     ]
                   },"booking_item_visa_applications": {
                     Row: {
                       "application_reference": string | null,"barcode_or_sticker_reference": string | null,"booking_item_id": string,"created_at": string,"created_by": string | null,"destination_country_code": string,"expires_on": string | null,"id": string,"is_active": boolean,"issued_on": string | null,"passenger_id": string,"removed_at": string | null,"removed_by": string | null,"submitted_on": string | null,"tenant_id": string,"updated_at": string | null,"updated_by": string | null,"visa_number": string | null,"visa_type_code": string
                     }
                     ComputedFields: never
                     Insert: {
                       "application_reference"?: string | null,"barcode_or_sticker_reference"?: string | null,"booking_item_id": string,"created_at"?: string,"created_by"?: string | null,"destination_country_code": string,"expires_on"?: string | null,"id"?: string,"is_active"?: boolean,"issued_on"?: string | null,"passenger_id": string,"removed_at"?: string | null,"removed_by"?: string | null,"submitted_on"?: string | null,"tenant_id": string,"updated_at"?: string | null,"updated_by"?: string | null,"visa_number"?: string | null,"visa_type_code": string
                     }
                     Update: {
                       "application_reference"?: string | null,"barcode_or_sticker_reference"?: string | null,"booking_item_id"?: string,"created_at"?: string,"created_by"?: string | null,"destination_country_code"?: string,"expires_on"?: string | null,"id"?: string,"is_active"?: boolean,"issued_on"?: string | null,"passenger_id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"submitted_on"?: string | null,"tenant_id"?: string,"updated_at"?: string | null,"updated_by"?: string | null,"visa_number"?: string | null,"visa_type_code"?: string
                     }
                     Relationships: [
                       {
         foreignKeyName: "booking_item_visa_applications_booking_item_fkey"
         columns: ["tenant_id","booking_item_id"]
   isOneToOne: false
         referencedRelation: "booking_items"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_visa_applications_created_by_fkey"
         columns: ["tenant_id","created_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_visa_applications_destination_country_code_fkey"
         columns: ["destination_country_code"]
   isOneToOne: false
         referencedRelation: "countries"
         referencedColumns: ["code"]
       },{
         foreignKeyName: "booking_item_visa_applications_passenger_fkey"
         columns: ["tenant_id","passenger_id"]
   isOneToOne: false
         referencedRelation: "passengers"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_visa_applications_removed_by_fkey"
         columns: ["tenant_id","removed_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
       },{
         foreignKeyName: "booking_item_visa_applications_tenant_id_fkey"
         columns: ["tenant_id"]
   isOneToOne: false
         referencedRelation: "tenants"
         referencedColumns: ["id"]
       },{
         foreignKeyName: "booking_item_visa_applications_updated_by_fkey"
         columns: ["tenant_id","updated_by"]
   isOneToOne: false
         referencedRelation: "users"
         referencedColumns: ["tenant_id","id"]
   ```

   The resulting file's Git blob is 71f77c2e6832debeb1035495c5636bde83a65830.

9. Check whether `reports/master/MASTER_API_CONTRACT.md` contains `booking_item_flight_segments`; if so record Already Applied when its Git blob is e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d, and otherwise stop and report. Otherwise make exactly these 2 edits (the generated API contract), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   | `attribution_clicks` | `S---` | no | no | scope_isolation |
   ```
   insert
   ```text
   | `booking_item_flight_segments` | `SIU-` | yes | conditional | scope_isolation |
   | `booking_item_hotel_stays` | `SIU-` | yes | conditional | scope_isolation |
   | `booking_item_insurance_policies` | `SIU-` | yes | conditional | scope_isolation |
   ```

   b) immediately after the line
   ```text
   | `booking_item_passengers` | `-IU-` | yes | conditional | scope_isolation |
   ```
   insert
   ```text
   | `booking_item_pilgrimages` | `SIU-` | yes | conditional | scope_isolation |
   | `booking_item_transfer_legs` | `SIU-` | yes | conditional | scope_isolation |
   | `booking_item_visa_applications` | `SIU-` | yes | conditional | scope_isolation |
   ```

   The resulting file's Git blob is e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d.

10. Check whether `reports/master/MASTER_EXECUTION_PLAN.md` contains `Last updated: 2026-12-12 (CRM SPEC-357`; if so record Already Applied when its Git blob is 7660fe9e3a5efb4d3a01a8f7929531daf4beb7d9, and otherwise stop and report. Otherwise make exactly this one edit (the plan records SPEC-357), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-356, gaps the FE vision assessment found, under the owner's instructions of 2026-12-09 and the standing Gate 2 of 2026-11-30: account control follows the org chart, so suspend, password reset and TOTP reset reach only people below the caller through one door and one Edge Function that alone holds the Auth admin key (USR-6); customers and six child tables are scoped to their branch, and only a holder of `VIEW_ALL_BRANCHES` sees or moves them across branches (BRANCH-3). Migration `20261209100000`, tests 209 and 210, and 97 of 97 client functions exercised over HTTP.)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-357, under the owner's order of 2026-12-08 (G7) and the standing Gate 2 of 2026-11-30: a booking item carries its service details in six typed tables (SVC-1). Migration `20261210100000`, test 211, and the HTTP section 19d.)

   Previously: 2026-12-12 (CRM SPEC-356, gaps the FE vision assessment found, under the owner's instructions of 2026-12-09 and the standing Gate 2 of 2026-11-30: account control follows the org chart, so suspend, password reset and TOTP reset reach only people below the caller through one door and one Edge Function that alone holds the Auth admin key (USR-6); customers and six child tables are scoped to their branch, and only a holder of `VIEW_ALL_BRANCHES` sees or moves them across branches (BRANCH-3). Migration `20261209100000`, tests 209 and 210, and 97 of 97 client functions exercised over HTTP.)
   ```

   The resulting file's Git blob is 7660fe9e3a5efb4d3a01a8f7929531daf4beb7d9.

11. Check whether `reports/master/MASTER_GAP_REGISTER.md` contains `Last updated: 2026-12-12 (CRM SPEC-357`; if so record Already Applied when its Git blob is 22a1856c72bd77029bbdee592c60c67db3a5e418, and otherwise stop and report. Otherwise make exactly these 2 edits (SVC-1 registered and fixed), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-356, gaps the FE vision assessment found, under the owner's instructions of 2026-12-09 that account control follows the org chart and that each branch is independent: USR-6 registers and fixes any holder of `MANAGE_USERS` changing any member of the tenant, so suspend, password reset and TOTP reset now reach only people below the caller; BRANCH-3 registers and fixes customers and six child tables being tenant-wide, so a branch employee no longer reads another branch's customers. Both in migration `20261209100000`.)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-357, under the owner's order of 2026-12-08 (G7, operations record service details): SVC-1 registers and fixes a booking item that could not carry the facts of its service; six detail tables and five catalog families in migration `20261210100000`, guarded by test 211.)

   Previously: 2026-12-12 (CRM SPEC-356, gaps the FE vision assessment found, under the owner's instructions of 2026-12-09 that account control follows the org chart and that each branch is independent: USR-6 registers and fixes any holder of `MANAGE_USERS` changing any member of the tenant, so suspend, password reset and TOTP reset now reach only people below the caller; BRANCH-3 registers and fixes customers and six child tables being tenant-wide, so a branch employee no longer reads another branch's customers. Both in migration `20261209100000`.)
   ```

   b) immediately after the line
   ```text
   | BRANCH-3 | **Customers and their child tables were tenant-wide, so a branch employee read every branch's customers** | security · tenancy | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-12 (CRM SPEC-356, `20261209100000`).** The owner's instruction of 2026-12-09: each branch is independent, and only the company manager sees both branches. `customers` gains `branch_id`, and branch-scoped RLS now covers `customers`, `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and `customer_identity_merges`; a holder of `VIEW_ALL_BRANCHES` sees all branches. A customer moves only through `reassign_customer_branch(p_customer_id, p_branch_id)`, which requires `VIEW_ALL_BRANCHES`, refuses a branch outside the tenant and records `customer_branch_reassigned`. `210_customers_stay_inside_their_branch_test.sql` (48 assertions) was red before the migration and green after; `verify_api_end_to_end.ps1` section 19c proves the move and the hidden row over HTTP. |
   ```
   insert
   ```text
   | SVC-1 | **No booking item could carry the facts of its service (flight segment, ticket, hotel stay, visa application, transfer, insurance policy, pilgrimage programme)** | product · data model | High | R | 6 | M | ✅ | **✅ FIXED 2026-12-12 (CRM SPEC-357, `20261210100000`).** The owner's order of 2026-12-08 (G7): operations record service details. MEASURED at `83464d9`: `booking_items` held only the service type, statuses, money and owners, so a PNR segment, a ticket number, a hotel stay or a visa application lived in free text or outside the system. Repair: six detail tables hang on a booking item, each with `tenant_id`, soft removal stamped by the server and no client DELETE, under one guard `app.guard_service_detail_change()`: the detail must fit the item's service type, its item and booking must be visible and open, a named passenger must be on the item's manifest, and a session writer holds `CREATE_BOOKING_ITEM`; formats (airline, flight number, airport, ticket) and date order are checked; five catalog families (`cabin_class`, `board_basis`, `visa_type`, `transfer_vehicle_type`, `pilgrimage_category`) name the codes. Guard: test 211 (53 assertions) and the HTTP section 19d. BF-1 is partly covered (segment booking reference and ticket number); its item-level references stay open. | — | SPEC-357-a-booking-item-carries-its-service-details | 12-12 | 12-12 |
   ```

   The resulting file's Git blob is 22a1856c72bd77029bbdee592c60c67db3a5e418.

12. Check whether `reports/master/MASTER_SURFACE_DISPOSITION.md` contains `Last updated: 2026-12-12 (CRM SPEC-357`; if so record Already Applied when its Git blob is a3b41198578d966b93ca387d220c812ecbf9711e, and otherwise stop and report. Otherwise make exactly these 5 edits (the six new tables recorded and audited), each matched once, and change nothing else:

   a) replace the line
   ```text
   Last updated: 2026-12-12 (CRM SPEC-356: `users`, `user_role_assignments`, `user_branch_assignments` and `user_permission_grants` gain USR-6, and `customers`, `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and `customer_identity_merges` gain BRANCH-3, both fixed. The new request log `app.user_security_requests` is in the `app` schema, not a public table, so coverage stays 81 of 81; no disposition changes.)
   ```
   with
   ```text
   Last updated: 2026-12-12 (CRM SPEC-357: six new tables, `booking_item_flight_segments`, `booking_item_hotel_stays`, `booking_item_visa_applications`, `booking_item_transfer_legs`, `booking_item_insurance_policies` and `booking_item_pilgrimages`, are born `AUDITED` at `ADVERSARIAL` with SVC-1 fixed, proved by test 211.)

   Previously: 2026-12-12 (CRM SPEC-356: `users`, `user_role_assignments`, `user_branch_assignments` and `user_permission_grants` gain USR-6, and `customers`, `customer_contact_methods`, `customer_identity_signals`, `customer_notes`, `passengers`, `customer_consents` and `customer_identity_merges` gain BRANCH-3, both fixed. The new request log `app.user_security_requests` is in the `app` schema, not a public table, so coverage stays 81 of 81; no disposition changes.)
   ```

   b) replace the line
   ```text
   **81 of 81 recorded · 65 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```
   with
   ```text
   **87 of 87 recorded · 71 `AUDITED` · 15 `AUDITED-OPEN` · 1 `PARTIAL` · 0 `EXEMPT` · 0 `NOT-RECORDED`.**
   ```

   c) replace the line
   ```text
   **All 81 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```
   with
   ```text
   **All 87 recorded surfaces stand at `ADVERSARIAL`, and Check 24 (ADV-1) is what makes that word cost something**: a surface may not carry it unless a pgTAP file names it, declares which attack classes it aimed at (`-- ATTACK-CLASSES:`, closed vocabulary), and carries at least one negative assertion. A file of positive controls earns `TESTED` and no more.
   ```

   d) immediately after the line
   ```text
   | `attribution_clicks` | **AUDITED** | ADVERSARIAL | `SPEC-311-a-held-document-keeps-its-finding-and-a-click-stays-in-scope` | ATTR-5, ATTR-6 | `176_a_click_is_read_through_its_lead_and_anchors_only_its_lead_test.sql` (15 assertions; TENANT, DOOR, STATE, INPUT and PRIVILEGE declared, the rest N/A) proves that the `owner` (a marketing dashboard holder) reads every click of the tenant; that a `branch_manager` and an employee read only the clicks of leads their scope shows, not an unattached click and not another branch's click even by its gclid; that another tenant reads none; that a member cannot give a lead another lead's or an unattached click as its first touch, while an anchored or legacy lead is still edited; and that the platform capture anchors the lead to its own click. Tests 09, 10, 13, 26, 36, 58, 64, 137 and 143 pass unchanged. **Swept and classified as non-defects:** no client role inserts, rewrites or deletes a click (no grant); `app.capture_attribution_click` is executable by `orvion_integration` only and refuses another tenant's lead or campaign, an unknown tenant or source code, a consent value outside the set and a second gclid; the readers `app.lead_timeline` and `app.record_offline_conversion` are SECURITY INVOKER; anonymous REST is refused (401) and does not reach the RPC (404). **Recorded positions:** the capture accepts a future `clicked_at` and a null consent from its trusted platform caller; `offline_conversions` and `app.record_offline_conversion` are their own surfaces. 0 hosted clicks. |
   ```
   insert
   ```text
   | `booking_item_flight_segments` | **AUDITED** | ADVERSARIAL | `SPEC-357-a-booking-item-carries-its-service-details` | SVC-1 | `211_typed_service_details_hold_at_the_door_test.sql` (53 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves that a flight segment fits only a flight, tour, umrah or hajj item, that a named passenger must be on the item's manifest, and that airline, flight number, airport, ticket number, cabin class and arrival-after-departure are checked; that the table has row level security, no `anon` read and no client DELETE; that a session writer without `CREATE_BOOKING_ITEM` is refused; that a detail is written only while its item and booking are open; that removal is soft, stamped by the server and final; that another branch and a rival tenant neither read nor write; and that the integrity rules bind a session-less seed too. Born with the table, in the contract that adds it. |
   | `booking_item_hotel_stays` | **AUDITED** | ADVERSARIAL | `SPEC-357-a-booking-item-carries-its-service-details` | SVC-1 | `211_typed_service_details_hold_at_the_door_test.sql` (53 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves that a hotel stay fits only a hotel, tour, umrah or hajj item, that check-out falls after check-in, and that the board basis is a `board_basis` catalog code; that the table has row level security, no `anon` read and no client DELETE; that a session writer without `CREATE_BOOKING_ITEM` is refused; that a detail is written only while its item and booking are open; that removal is soft, stamped by the server and final; that another branch and a rival tenant neither read nor write; and that the integrity rules bind a session-less seed too. Born with the table, in the contract that adds it. |
   | `booking_item_insurance_policies` | **AUDITED** | ADVERSARIAL | `SPEC-357-a-booking-item-carries-its-service-details` | SVC-1 | `211_typed_service_details_hold_at_the_door_test.sql` (53 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves that a policy fits only an insurance item and that its cover ends on or after it starts; that the table has row level security, no `anon` read and no client DELETE; that a session writer without `CREATE_BOOKING_ITEM` is refused; that a detail is written only while its item and booking are open; that removal is soft, stamped by the server and final; that another branch and a rival tenant neither read nor write; and that the integrity rules bind a session-less seed too. Born with the table, in the contract that adds it. |
   ```

   e) immediately after the line
   ```text
   | `booking_item_passengers` | **AUDITED** | ADVERSARIAL | `session-2026-09-07-batch6-slice4-booking-item-passengers` | PAX-1, PAX-2, PAX-3, PAX-5, PAX-6 | `104_booking_item_passenger_manifest_surface_test.sql` and `114_passenger_manifest_freeze_and_events_test.sql`: PAX-5 is resolved (migration `20260909132000`; the manifest freezes at `issued`, and a correction needs `CORRECT_PASSENGER_MANIFEST`, a fresh reason and a server-derived actor and time). PAX-6 is resolved (migration `20260909133000`; link, replace and remove each emit exactly one immutable event on every path). Re-dispositioned 2026-11-22 by SPEC-331; superseded Next: PAX-5 (owner: manifest immutability after issuance) and PAX-6 (canon: no event vocabulary for a manifest change), both decisions, neither engineering |
   ```
   insert
   ```text
   | `booking_item_pilgrimages` | **AUDITED** | ADVERSARIAL | `SPEC-357-a-booking-item-carries-its-service-details` | SVC-1 | `211_typed_service_details_hold_at_the_door_test.sql` (53 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves that a pilgrimage fits only an umrah or hajj item and that its category is a `pilgrimage_category` catalog code; that the table has row level security, no `anon` read and no client DELETE; that a session writer without `CREATE_BOOKING_ITEM` is refused; that a detail is written only while its item and booking are open; that removal is soft, stamped by the server and final; that another branch and a rival tenant neither read nor write; and that the integrity rules bind a session-less seed too. Born with the table, in the contract that adds it. |
   | `booking_item_transfer_legs` | **AUDITED** | ADVERSARIAL | `SPEC-357-a-booking-item-carries-its-service-details` | SVC-1 | `211_typed_service_details_hold_at_the_door_test.sql` (53 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves that a transfer leg fits only a transfer, tour, umrah or hajj item and that its vehicle is a `transfer_vehicle_type` catalog code; that the table has row level security, no `anon` read and no client DELETE; that a session writer without `CREATE_BOOKING_ITEM` is refused; that a detail is written only while its item and booking are open; that removal is soft, stamped by the server and final; that another branch and a rival tenant neither read nor write; and that the integrity rules bind a session-less seed too. Born with the table, in the contract that adds it. |
   | `booking_item_visa_applications` | **AUDITED** | ADVERSARIAL | `SPEC-357-a-booking-item-carries-its-service-details` | SVC-1 | `211_typed_service_details_hold_at_the_door_test.sql` (53 assertions; TENANT, AUTH, PRIVILEGE, STATE and BUSINESS declared) proves that a visa application fits only a visa, umrah or hajj item, that it names a passenger on the item's manifest, and that its country and visa type are checked; that the table has row level security, no `anon` read and no client DELETE; that a session writer without `CREATE_BOOKING_ITEM` is refused; that a detail is written only while its item and booking are open; that removal is soft, stamped by the server and final; that another branch and a rival tenant neither read nor write; and that the integrity rules bind a session-less seed too. Born with the table, in the contract that adds it. |
   ```

   The resulting file's Git blob is a3b41198578d966b93ca387d220c812ecbf9711e.

13. Check whether `reports/master/MASTER_DOMAIN_CATALOG.md` contains `(the per-vertical detail tables are built: SPEC-357, SVC-1)`; if so record Already Applied when its Git blob is 439490869b0ada7895e5a61e286ece5ce2b496dd, and otherwise stop and report. Otherwise make exactly these 2 edits (the per-vertical detail tables are built), each matched once, and change nothing else:

   a) replace the line
   ```text
   - **Tables:** `[B]` bookings, booking_items, passengers, booking_item_passengers, internal_supplier_links · `[D]` booking_item_references, per-vertical extension tables (flight_segments/hotel_stays/visa_applications/insurance_policies/transport_segments), passenger_relationships.
   ```
   with
   ```text
   - **Tables:** `[B]` bookings, booking_items, passengers, booking_item_passengers, internal_supplier_links, booking_item_flight_segments, booking_item_hotel_stays, booking_item_visa_applications, booking_item_transfer_legs, booking_item_insurance_policies, booking_item_pilgrimages (SPEC-357) · `[D]` booking_item_references, passenger_relationships.
   ```

   b) replace the line
   ```text
   - **Gap:** per-vertical detail tables + product linkage + references.
   ```
   with
   ```text
   - **Gap:** product linkage + item-level references (the per-vertical detail tables are built: SPEC-357, SVC-1).
   ```

   The resulting file's Git blob is 439490869b0ada7895e5a61e286ece5ce2b496dd.

14. Check whether `_ORVION_CANONICAL/25_catalog_registry.md` contains `## pilgrimage_category`; if so record Already Applied when its Git blob is 8de65a0c1908b2d2169bcb94fc31e61aa69650e4, and otherwise stop and report. Otherwise make exactly this one edit (the five new catalog types), each matched once, and change nothing else:

   a) immediately after the lines
   ```text
   Allowed through the catalog screen once tenants can edit catalogs. Until then the five system tags are the vocabulary.

   ---

   ```
   insert
   ```text
   ## cabin_class

   Ownership: System Catalog

   Values:

   - economy
   - premium_economy
   - business
   - first

   Usage:

   - Cabin of a flight segment (`booking_item_flight_segments.cabin_class_code`) (SPEC-357, gap G7)

   ---

   ## board_basis

   Ownership: System Catalog

   Values:

   - room_only
   - bed_breakfast
   - half_board
   - full_board
   - all_inclusive

   Usage:

   - Meals included in a hotel stay (`booking_item_hotel_stays.board_basis_code`) (SPEC-357, gap G7)

   ---

   ## visa_type

   Ownership: Tenant-Extendable System Catalog

   Values (system):

   - tourist
   - business
   - transit
   - umrah
   - hajj
   - work
   - family_visit
   - study

   Usage:

   - Kind of visa applied for (`booking_item_visa_applications.visa_type_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through the catalog screen once tenants can edit catalogs. Until then the system values are the vocabulary.

   ---

   ## transfer_vehicle_type

   Ownership: Tenant-Extendable System Catalog

   Values (system):

   - sedan
   - suv
   - van
   - minibus
   - bus

   Usage:

   - Vehicle of a transfer leg (`booking_item_transfer_legs.vehicle_type_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through the catalog screen once tenants can edit catalogs. Until then the system values are the vocabulary.

   ---

   ## pilgrimage_category

   Ownership: Tenant-Extendable System Catalog

   Values (system):

   - economy
   - standard
   - premium
   - vip

   Usage:

   - Category of an umrah or hajj programme (`booking_item_pilgrimages.program_category_code`) (SPEC-357, gap G7)

   Tenant additions:

   Allowed through the catalog screen once tenants can edit catalogs. Until then the system values are the vocabulary.

   ---

   ```

   The resulting file's Git blob is 8de65a0c1908b2d2169bcb94fc31e61aa69650e4.

15. Check whether `_ORVION_CANONICAL/28_permissions_matrix.md` contains `The six service-detail tables of a booking item (flight segments, hotel stays, visa applications, transfer legs, insurance policies, pilgrimages; SPEC-357)`; if so record Already Applied when its Git blob is 9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da, and otherwise stop and report. Otherwise make exactly this one edit (the permissions of the six service detail tables), each matched once, and change nothing else:

   a) immediately after the line
   ```text
   - A passenger manifest freezes when its booking item reaches `issued`. A post-issue correction requires `CORRECT_PASSENGER_MANIFEST`, a fresh reason, and server-stamped actor/time; finance managers receive this authority because they already control issue/reissue paths.
   ```
   insert
   ```text
   - The six service-detail tables of a booking item (flight segments, hotel stays, visa applications, transfer legs, insurance policies, pilgrimages; SPEC-357) are written under `CREATE_BOOKING_ITEM`, only while the item and its booking are open; there is no client delete, and removal is soft and server-stamped.
   ```

   The resulting file's Git blob is 9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da.

16. Check whether `_ORVION_CANONICAL/manifest.md` contains `Live state: SPEC-357 pre-deploy verification.`; if so record Already Applied when its Git blob is 085a59cdf0ea6a9a1501f7c38ee238730478be4e, and otherwise stop and report. Otherwise make exactly this one edit (the pre-deploy Live state: repository and local stack at 286, Platinum Primary verified separately at 285), each matched once, and change nothing else:

   a) replace the line
   ```text
   Live state: **Repository, local stack and Platinum Primary `vrvtsxexkiiiivlkdxzp` at 285 migrations** (latest `20261209100000`), ledger `cfed5e78c8751e4d6ac739a98a98c62c`. full-function-surface hash `83d038d7f921a3353489eb9b16c8f2bb` (416 functions), structural-surface hash `5ce70fb318ea760f524bd3c95edc2ebc` (3,353 objects). All ten surfaces match. Ledger read FROM Primary 2026-12-12. **97 client RPCs**. Suite **210 files / 4321 assertions**.
   ```
   with
   ```text
   Live state: SPEC-357 pre-deploy verification. **Repository and local stack at 286 migrations** (latest `20261210100000`), ledger `1e81daf88bb06caab082c5bdfec2880f`. **Platinum Primary `vrvtsxexkiiiivlkdxzp` verified separately at 285 migrations** (latest `20261209100000`, ledger `cfed5e78c8751e4d6ac739a98a98c62c`), with the SPEC-357 migration absent; structural parity and the surface hashes are recorded after the Gate 2 apply. **97 client RPCs**. Suite **211 files / 4374 assertions**.
   ```

   The resulting file's Git blob is 085a59cdf0ea6a9a1501f7c38ee238730478be4e.

17. **Establish readiness and the exact Primary preflight.** Run the native DATABASE readiness: full SQL tests, HTTP and the smoke at 87 public tables, API generation, and the Git blob comparison with the baseline contract. Verify 286 migrations, latest `20261210100000`, fingerprint `1e81daf88bb06caab082c5bdfec2880f`, 211 files and 4374 assertions. Read live Primary `vrvtsxexkiiiivlkdxzp`: require 285, `20261209100000` and `cfed5e78c8751e4d6ac739a98a98c62c`; `20261210100000`, the six `booking_item_*` tables, `app.guard_service_detail_change` and the five catalog types (`cabin_class`, `board_basis`, `visa_type`, `transfer_vehicle_type`, `pilgrimage_category`) absent; certified Primary parity. Preserve the scoped baseline row counts for `booking_items`, `bookings` and `tenants`, fresh lock evidence, and the native exact-DDL and recovery prerequisites. Verify the migration file's tracked Git blob, its SHA-256 and the MD5 received by the intended connected Primary route. While these agree, the manifest keeps the pre-deploy Live state of Step 16. The unchanged consistency guard reports only the missing exact Primary row under RECOVER-1. In the isolated Sandbox, use native Approve and literal replay, and check only this expected refusal. The real implementation commit and DONE come after the Primary readback, parity and record updates.

18. **Apply the one exact migration once, after Gate 2 with separately recorded current authority.** Use the authorized CRM Platinum Primary path. Reconfirm the project, baseline, raw file MD5, active Draft, lock window and recovery readiness immediately before the write. Apply `20261210100000`. Afterward verify the expected ledger row; the six tables with row security on and their `scope_isolation` policies; SELECT, INSERT and UPDATE on them for `authenticated` only, with no DELETE, nothing for `anon` or `public`, and no cost or price column; `app.guard_service_detail_change` SECURITY INVOKER with an empty search_path, with its triggers and the catalog code triggers in place; 87 public tables, 82 catalog types and 686 values; and the scoped row counts. If the connector allocates a temporary ledger version, reconcile only that exact row in a guarded transaction once the stored migration statement digest and the intended version's absence are proven. On error or ambiguity preserve the actual database state and follow the native RECOVER-1 decision; no blind retry. A reversal requires a separately authorized corrective migration.

19. **Record verified closure and resolve RECOVER-1.** Record the ordered ledger and all ten parity surfaces in `reports/evidence/primary-ledger-evidence.json` by the native evidence method. Replace the pre-deploy Live state with the literal native fields `full-function-surface hash` and `structural-surface hash`, with the matched hashes and counts. Keep the suite count and regenerate discovery. No other payload file changes after Step 16. Repository consistency and parity evidence must PASS before Runtime Checkpoint DONE and the implementation commit.

20. **Verify and release through the native lifecycle.** Run the native repository guard and every Additional Verification command in a timed, watched Finish; then Review, Complete and bind with exact evidence. Forbidden files equal the baseline; exact scope; `git diff --check`. No Founder Secondary write, no `supabase config push`, no secret or key, and no deployment beyond Step 18. Set `Last Completed: **SPEC-357: A booking item carries its service details.**`, clear the active pointer, regenerate discovery and bind the exact candidate. Publish, hosted preflight, Promote, main checks and Remote Certify use separate native exact-candidate records and the current delegated authority.

## Acceptance Criteria
- [ ] The G7 migration exists exactly. `check: blob supabase/migrations/20261210100000_typed_service_details.sql 9c913f77845da132b6bbd2be4a0a635b73330a80`
- [ ] The service detail test exists exactly. `check: blob supabase/tests/211_typed_service_details_hold_at_the_door_test.sql f14266b5485f045724e0e553cfb0d8ea1e97d579`
- [ ] The grant model test counts the six new tables. `check: blob supabase/tests/10_grant_model_test.sql bb53228b33282c019860d7488a2c322a95058e14`
- [ ] The definer surface test pins 87 public tables. `check: blob supabase/tests/102_financial_account_identity_and_definer_surface_test.sql 6467541b893cec9d874261ba2096a4e6a3b1423e`
- [ ] The ceiling membership test names the six new tables. `check: blob supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf`
- [ ] The DATABASE smoke pins the six new tables. `check: blob scripts/verify_database.sql c485ef5da8026d92a67fc377e82651590ff6be20`
- [ ] The HTTP check covers the direct table write door. `check: blob scripts/verify_api_end_to_end.ps1 faa8444a995a20baefd268fbee4186b48fc84e26`
- [ ] The generated database types carry the six tables. `check: blob apps/web/src/lib/database.types.ts 71f77c2e6832debeb1035495c5636bde83a65830`
- [ ] The generated API contract carries the six tables. `check: blob reports/master/MASTER_API_CONTRACT.md e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d`
- [ ] The plan records SPEC-357. `check: blob reports/master/MASTER_EXECUTION_PLAN.md 7660fe9e3a5efb4d3a01a8f7929531daf4beb7d9`
- [ ] The gap register records SVC-1 fixed. `check: blob reports/master/MASTER_GAP_REGISTER.md 22a1856c72bd77029bbdee592c60c67db3a5e418`
- [ ] The disposition records the six new tables. `check: blob reports/master/MASTER_SURFACE_DISPOSITION.md a3b41198578d966b93ca387d220c812ecbf9711e`
- [ ] The domain catalog records the detail tables built. `check: blob reports/master/MASTER_DOMAIN_CATALOG.md 439490869b0ada7895e5a61e286ece5ce2b496dd`
- [ ] The catalog registry carries the five new types. `check: blob _ORVION_CANONICAL/25_catalog_registry.md 8de65a0c1908b2d2169bcb94fc31e61aa69650e4`
- [ ] The permissions matrix carries the six tables. `check: blob _ORVION_CANONICAL/28_permissions_matrix.md 9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da`
- [ ] The manifest carries the pre-deploy Live state. `check: blob _ORVION_CANONICAL/manifest.md 085a59cdf0ea6a9a1501f7c38ee238730478be4e`
- [ ] The governance pins are unchanged. `check: same GOVERNANCE.md @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The root package manifest is unchanged. `check: same package.json @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The root lockfile is unchanged. `check: same package-lock.json @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The web package manifest is unchanged. `check: same apps/web/package.json @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The web lockfile is unchanged. `check: same apps/web/package-lock.json @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The web check workflow is unchanged. `check: same .github/workflows/web-ci.yml @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The migration workflow is unchanged. `check: same .github/workflows/migration-ci.yml @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The repository guard is preserved. `check: same scripts/check_repository_consistency.ps1 @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The native evaluator is preserved. `check: same scripts/check_agent_continuity.ps1 @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The repository consistency workflow is preserved. `check: same .github/workflows/repository-consistency.yml @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The readiness population is preserved. `check: same scripts/readiness_population.ps1 @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The cold-start guard is preserved. `check: same scripts/test_cold_start_state_guard.ps1 @83464d96b142abe97e6096de7484cc43f563b92d`
- [ ] The measured manifest test count is present. `check: has _ORVION_CANONICAL/manifest.md "Suite **211 files / 4374 assertions**"`
- [ ] Verified Primary and local ledger and all ten surfaces agree; SVC-1 is fixed with evidence; repository consistency is CLEAN, and the five guard suites and the web checks pass in the native Finish.

## Execution Log

None.


### 2026-12-12 — Implementation checkpoint (governed automation)

Outcome: Complete (implementation steps; final verification pending)

- Step 1 Applied: native recorded Gate 1 evidence names this exact Draft's SHA-256; the baseline HEAD was 83464d96b142abe97e6096de7484cc43f563b92d and every source anchor matched there; Draft allocated as fe815a3 and approved as ce19826 with APPROVAL_EVIDENCE: PASS.
- Step 2 Applied: `supabase/migrations/20261210100000_typed_service_details.sql` edited exactly as the step states; blob 9c913f77845da132b6bbd2be4a0a635b73330a80 (488 insertions, 0 deletions (created)).
- Step 3 Applied: `supabase/tests/211_typed_service_details_hold_at_the_door_test.sql` edited exactly as the step states; blob f14266b5485f045724e0e553cfb0d8ea1e97d579 (353 insertions, 0 deletions (created)).
- Step 4 Applied: `supabase/tests/10_grant_model_test.sql` edited exactly as the step states; blob bb53228b33282c019860d7488a2c322a95058e14 (20 insertions, 4 deletions).
- Step 5 Applied: `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` edited exactly as the step states; blob 6467541b893cec9d874261ba2096a4e6a3b1423e (2 insertions, 2 deletions).
- Step 6 Applied: `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` edited exactly as the step states; blob ebf3b3ec51ce6068f1e7f938763b24b35ad2abdf (6 insertions, 3 deletions).
- Step 7 Applied: `scripts/verify_database.sql` edited exactly as the step states; blob c485ef5da8026d92a67fc377e82651590ff6be20 (18 insertions, 7 deletions).
- Step 8 Applied: `scripts/verify_api_end_to_end.ps1` edited exactly as the step states; blob faa8444a995a20baefd268fbee4186b48fc84e26 (36 insertions, 0 deletions).
- Step 9 Applied: `apps/web/src/lib/database.types.ts` edited exactly as the step states; blob 71f77c2e6832debeb1035495c5636bde83a65830 (300 insertions, 0 deletions).
- Step 10 Applied: `reports/master/MASTER_API_CONTRACT.md` edited exactly as the step states; blob e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d (6 insertions, 0 deletions).
- Step 11 Applied: `reports/master/MASTER_EXECUTION_PLAN.md` edited exactly as the step states; blob 7660fe9e3a5efb4d3a01a8f7929531daf4beb7d9 (3 insertions, 1 deletions).
- Step 12 Applied: `reports/master/MASTER_GAP_REGISTER.md` edited exactly as the step states; blob 22a1856c72bd77029bbdee592c60c67db3a5e418 (4 insertions, 1 deletions).
- Step 13 Applied: `reports/master/MASTER_SURFACE_DISPOSITION.md` edited exactly as the step states; blob a3b41198578d966b93ca387d220c812ecbf9711e (11 insertions, 3 deletions).
- Step 14 Applied: `reports/master/MASTER_DOMAIN_CATALOG.md` edited exactly as the step states; blob 439490869b0ada7895e5a61e286ece5ce2b496dd (2 insertions, 2 deletions).
- Step 15 Applied: `_ORVION_CANONICAL/25_catalog_registry.md` edited exactly as the step states; blob 8de65a0c1908b2d2169bcb94fc31e61aa69650e4 (103 insertions, 0 deletions).
- Step 16 Applied: `_ORVION_CANONICAL/28_permissions_matrix.md` edited exactly as the step states; blob 9f9d5dc1e98d8b8f3cda71fb07f49b906d8ec7da (1 insertions, 0 deletions).
- Step 17 Applied: `_ORVION_CANONICAL/manifest.md` edited exactly as the step states (Draft Step 17, pre-deploy Live state, blob 085a59cdf0ea6a9a1501f7c38ee238730478be4e); Draft Step 19 then replaced that Live state with the verified 286 state, committed blob eab1ef905d92603a68091ed7452ba603adbed7dc (1 insertions, 1 deletions against the Approve commit).
- Draft Step 17 Applied: native DATABASE readiness passed (pgTAP 211 files / 4374 assertions twice, Result PASS; native HTTP 80 passed, 0 failed, process exit 0; smoke ALL CHECKS PASSED at 87 tables and 82/686 catalog; DATABASE RUNTIME VERIFICATION PASSED) (Workbench spec357/runtime/original-readiness.log); local ledger 286 / 20261210100000 / 1e81daf88bb06caab082c5bdfec2880f MATCH, migration blob 9c913f77845da132b6bbd2be4a0a635b73330a80 MATCH, generated API contract blob e4e5aeee3e221aa3b23b77e8f4795e3fa04f727d equals the tracked file and the Draft output (step17-local.log); local parity 286 recorded (original-local-parity-286.log, local-target-facts-286.json); Primary read-only preflight 285 / 20261209100000 / cfed5e78c8751e4d6ac739a98a98c62c, the six booking_item_* tables and app.guard_service_detail_change absent, scoped rows 0, no scoped exclusive locks, no other client sessions, certified parity combined 5ce70fb318ea760f524bd3c95edc2ebc (3353) equal to the SPEC-356 post-deploy (primary-preflight-read-2.log, primary-preflight-step17.log); consistency guard reported only RECOVER-1 (original-implement-guard.log).
- Draft Step 18 Applied: under the recorded delegated Gate 2 on this exact Draft SHA-256 E36F81D455A3AE004C64B7F791F20BA72C6F7532633827D49C2AA87CCD80B5FE, 20261210100000 applied once to Platinum Primary vrvtsxexkiiiivlkdxzp (transmitted MD5 = file MD5 4444f5e8aa23e6a6deca9e978153724b, gate2-transcription-md5.log; connector version renamed by the guarded block original-primary-rename.sql, row count 1); post-deploy ledger 286 / 20261210100000 / 1e81daf88bb06caab082c5bdfec2880f, the target facts equal local-target-facts-286.json in every field but the row counts of Primary itself (0, equal to its pre-apply values), and all ten ACL parity surfaces plus combined 1614f96ce9e76c83cc628f7d89b9ffcd (3602) and functions cdca3add507b165cc578303e874902a0 (417) equal the local 286 state; no Edge Function deployed, user-security and storage-executor unchanged (original-primary-postdeploy-read.log). Founder Secondary untouched.
- Draft Step 19 Applied: `reports/evidence/primary-ledger-evidence.json` records the ordered 286-entry ledger read from Primary at 2026-12-12 16:15:41 UTC (fingerprint 1e81daf88bb06caab082c5bdfec2880f), function surface cdca3add507b165cc578303e874902a0 (417) and structural surface 1614f96ce9e76c83cc628f7d89b9ffcd (3602), blob f2540ed656ec8c259dcf6639611f08cd86286941 (11 insertions, 10 deletions); the manifest Live state carries the native fields and the suite count; check_primary_ledger RECOVER-1 CLEAN, parity evidence CLEAN, `generate-ai-map.ps1 -Check` exit 0, repository consistency CLEAN (original-step19.log); the change names only Write Scope paths. Fresh timed and watched Finish, Review, Complete and candidate binding remain.

## Verification Notes

None.


### 2026-12-12 — Gate 1 approval recorded

DELEGATED Original Gate 1 for CRM SPEC-357 only under DEC-02 in the owner AFK Mode (owner-2026-11-23-modes-any-session.txt, SHA-256 FE02A9FFFBDC408431E3FB59E944ADFED71B07F935BBB2291B7AA59B2A36CE73), first the SPEC-356 order naming G7 after sandbox slice S9 (owner-2026-12-08-order-spec356-s9-g7-g23-g24-release-review.txt, SHA-256 D1EEF4B8ECFF02A15A0AF84917E340EB86AC7A43CFE5A3ACEA73727240935D22) and that each branch is independent (owner-2026-12-08-branch-independence-and-key-question.txt, SHA-256 FDFD8FB4B75528E8E226F90228DE215BB1398873B5E69031D14CF56AC946D1D5), then the owner instruction of 2026-12-03 to fix backend gaps found during the front-end (SHA-256 425D82F861908BB9C37A89443C5F406E1BF0D4C89342E9B9B12EB220848A37DB), the owner order of 2026-11-30 to continue the whole frontend roadmap (SHA-256 38444F01A789CB167A50EE8D3B0570846A1FE2FE97D1D61968386F673198C546), the owner words of 2026-12-07 (SHA-256 6832ADFF04EBF6213C10018D7F71F405A36066F7012CF979E995D02DE1D982A3), the frontend delegation (SHA-256 4E02A40455F1493E6F410B7A6D1401A55153731DA3C42D04442FF4217F99F70F), the owner words to do whatever the constitution approves (SHA-256 56BADB78BA3E201BCF15106315263F7D44F787A237447E533A4F98C3A86434B2) and the constitution deciding in the owner's absence (SHA-256 DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0). Exact Draft SHA-256 E36F81D455A3AE004C64B7F791F20BA72C6F7532633827D49C2AA87CCD80B5FE, Git blob 6092416323124440b43a74ab9be860b9d8df4bbf, CRM baseline 83464d9 (SPEC-356 Complete, bound and released). Migration 20261210100000: a booking item carries its typed service details (six booking_item_* tables with RLS and scope isolation, SELECT/INSERT/UPDATE only and no cost or price column, the SECURITY INVOKER guard app.guard_service_detail_change, five catalog types) and adds no RPC (generated API contract equal to the baseline). pgTAP 211 red (51 of 53 failed) before and green (53 of 53) after; fresh-reset suite 211 files 4374 assertions twice; verify_database all checks passed at 87 tables and 82/686 catalog; verify_api_end_to_end 80 of 80; final-tree consistency RECOVER-1 plus the six accepted session pointers that the allocated contract resolves; native isolated Approve 74992fc, implement refused only by RECOVER-1, criterion checks 29 of 29 passed on the rehearsal tree. Gate 1 only; Gate 2 is decided in its own record under the standing Gate 2 words (SHA-256 A90AEFD261050BED9F8D813871350407D6098963FC0F6D62928DCA95DF8445EE) only after the Step 17 readiness passes. Immediately before allocation the hash, the Draft blob 6092416323124440b43a74ab9be860b9d8df4bbf, all 14 source anchors, the baseline HEAD 83464d96b142abe97e6096de7484cc43f563b92d against refreshed origin/main 83464d96b142abe97e6096de7484cc43f563b92d and a clean checkout were revalidated, and the pre-commit allocator admitted the identity; Draft allocated as fe815a3. No implementation performed before this transition.


Verdict: Confirmed Complete

Self-review by the implementing agent (not independent) of current Git evidence: selected Draft E36F81D455A3AE004C64B7F791F20BA72C6F7532633827D49C2AA87CCD80B5FE, allocated blob 6092416323124440b43a74ab9be860b9d8df4bbf, the 16 literal outputs (the typed service details migration, the new pgTAP test 211 and the three updated pgTAP tests 10, 102 and 187, the database smoke, the HTTP check, the regenerated database types and the unchanged generated API contract, the four master registers, canon 25 and 28 and the pre-deploy manifest, each Git blob equal to the Draft's except the manifest rewritten from the live Primary readback), regenerated discovery (ai-map.json, repository-index.md), the 12 unchanged files and the declared scope verified; the migration applied once to Platinum Primary under the recorded Gate 2 with its ledger evidence; the five guards, the API end-to-end check and the nine apps/web npm commands (lint, typecheck, unit tests, knip, build and the Playwright e2e suite among them) ran as Additional Verification inside the Finish. Before -Finish the stack was recreated by the project-local CLI (STACK READY: original root C:\Users\My Lab\Documents\GitHub\CRM, CLI 3.0.0, 10 containers, ports 553xx). This original root owns fresh receipt 6897e3d5210224f2610635177d69527254670b2490c1f0db29eec2734f3c770b, finishHead 8dbab1ab5d5fcb8ae29279ed01cb4ba74202b804, profiles DATABASE,REPOSITORY, in a native timed/watched Finish (npm offline) observed READY/END0. Native Complete/range/binder still own full receipt/criterion validation. No publication or hosted result asserted.

### 2026-12-12 — Cancelled (DELEGATED owner command)

- **Authority.** Run mode 2 as redefined by the owner on 2026-11-21 (Workbench `data/records/batch6/owner-words/owner-2026-11-21-run-modes-redefined.txt`, SHA-256 `35E35600BB9D2D69EBF0A85BE8E6256260617F9A8B47F74A091565BC53AF69DD`), the owner's delegation that the constitution decides in the owner's absence (`owner-2026-11-21-constitution-decides-in-my-absence.txt`, SHA-256 `DB34F67C2AF82D9A9751597247ABEEBD74B4BBB1CC6F47291D2572FE080EEAB0`) and the owner's live instruction "you can fix it & continue". Recorded as DELEGATED, never as typed by the owner; decision record Workbench `data/records/batch6/fe4/spec357/DELEGATED-CANCEL.md`.
- **Why.** Acceptance criterion 16 pins `_ORVION_CANONICAL/manifest.md` at blob `085a59cdf0ea6a9a1501f7c38ee238730478be4e`, but Complete itself rewrites the manifest, so that criterion can never hold at Complete. The native Complete refused with `CRITERION_CHECK_FAILED` on it and committed nothing. A frozen criterion may not be edited. The Review entry above confirmed over that criterion; that is withdrawn with this Cancel, and the Workbench lifecycle now refuses such criteria at rehearsal, approval and review.
- **What stands.** This Cancel is not a rollback. Primary `vrvtsxexkiiiivlkdxzp` holds migration `20261210100000_typed_service_details` (286 migrations, latest `20261210100000`, ledger fingerprint `1e81daf88bb06caab082c5bdfec2880f`; six new tables with RLS on). The implementation commit `8dbab1a` and its delivered files stay in history unchanged.
- **What remains.** One successor contract carries every delivered file of this contract at its implementation blob, verifies the deployed migration on Primary read-only as Already Applied without any further write, and names this file in its `Supersedes / Depends On` (as SPEC-279 carried SPEC-278 and SPEC-328 carried SPEC-327). The manifest's Active Change Request becomes `None`, with the AI map regenerated.
## Review Gate

- [ ] Exact approved payload and allowed scope.
- [ ] Isolated causal negatives and native SQL, smoke, HTTP, API and web evidence.
- [ ] Verified Primary identity, ledger, parity and per-item registry changes.
- [ ] Existing open items and governance gates retained; the Review is a self-review, never independent.

## Notes

Baseline: 83464d96b142abe97e6096de7484cc43f563b92d (SPEC-356 Complete and released; CRM main at 83464d9).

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

The decisions are Workbench `data/records/batch6/fe4/spec357/DECISION-SPEC-357.md`. Founder Secondary, production, hosting spend, paid services, production integrations, conversion transport, OD-5, the sign-in lockout policy and any choice beyond the delegation stay the owner's. The evidence is Workbench `data/records/batch6/fe4/spec357/` and its `runtime/`.

| Path | Baseline Git blob |
| --- | --- |
| `supabase/tests/10_grant_model_test.sql` | `4452b2e09140deed7cada5d44e947e1bba52113c` |
| `supabase/tests/102_financial_account_identity_and_definer_surface_test.sql` | `ac80648063f6c2d635eca6f646a93c504f7aa458` |
| `supabase/tests/187_every_ceiling_is_a_named_membership_and_no_mechanism_is_orphaned_test.sql` | `2c5a36bdfd614b98d063c081f8162a39df702bd1` |
| `scripts/verify_database.sql` | `1c81bab12d36d707e3ec9ff270cd0b2a41e3bbab` |
| `scripts/verify_api_end_to_end.ps1` | `a771c976517df0f50b3333ce4b139bb0939206ef` |
| `apps/web/src/lib/database.types.ts` | `04ac00ded6dd7e711ac2b88fe2e5609382a3abac` |
| `reports/master/MASTER_API_CONTRACT.md` | `2eee86472396361f7dfa06ced85ff22ed1a4f0e9` |
| `reports/master/MASTER_EXECUTION_PLAN.md` | `8e9932a24d9e9db6c7ce07f76bc1a46db5c76f8d` |
| `reports/master/MASTER_GAP_REGISTER.md` | `dfd63be4aaf6f52a62bbd6aa7ff44b7d52a66844` |
| `reports/master/MASTER_SURFACE_DISPOSITION.md` | `1305a1ad93619350516d9193295140a011f1c349` |
| `reports/master/MASTER_DOMAIN_CATALOG.md` | `10d5e5e41196d1f3019c0b3c3871db4394d5a0fc` |
| `_ORVION_CANONICAL/25_catalog_registry.md` | `39cabeba114eb59c38dd9528a3a186438d0510ae` |
| `_ORVION_CANONICAL/28_permissions_matrix.md` | `4cf0f2dd4e1723c58699dd4b6d51158f1f44f794` |
| `_ORVION_CANONICAL/manifest.md` | `2848a7edbf53b29cb4032ae57de8eb6ba8471d00` |
