-- pgTAP invariant: the end-user table/function privilege model matches the model migration
-- 202607043400 decided and migration 202607050200 restored. Discovery-to-guard for the live-only
-- privilege drift found 2026-08-21 (SPEC-124): on the hosted project, Supabase's default ACL
-- (ALTER DEFAULT PRIVILEGES ... GRANT ALL ON TABLES TO anon, authenticated) silently gave anon full
-- DML on all 72 public tables and gave authenticated DELETE/TRUNCATE, contradicting both the
-- "anon: nothing (login required)" and the archive-not-delete decisions in 202607043400.
--
-- This test is the permanent guard. It is catalog-driven -- it introspects every public base table
-- rather than naming them -- so a table added by a future migration is covered automatically and
-- cannot silently re-introduce the defect. Critically, it fails on the LOCAL stack too: the
-- assertions are about the intended end state, not about which environment produced the drift.
create extension if not exists pgtap with schema extensions;

begin;
select plan(9);

-- 1. anon holds no DML of any kind on any public base table. ORVION has no anonymous flow; every
--    RLS policy is scoped to {authenticated}, so an anon grant is pure attack surface.
select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
     cross join lateral (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) as p(priv)
    where n.nspname = 'public' and c.relkind = 'r'
      and has_table_privilege('anon', c.oid, p.priv)),
  0,
  'anon holds no SELECT/INSERT/UPDATE/DELETE/TRUNCATE on any public base table');

-- 2. authenticated never holds DELETE or TRUNCATE: 30_database_conventions.md is archive-not-delete,
--    and no app.* RPC issues DELETE or TRUNCATE anywhere. A DELETE grant is reachable in practice
--    because the tenant_isolation policies are FOR ALL, so USING permits DELETE of in-tenant rows.
select is(
  (select count(*)::int
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
     cross join lateral (values ('DELETE'),('TRUNCATE')) as p(priv)
    where n.nspname = 'public' and c.relkind = 'r'
      and has_table_privilege('authenticated', c.oid, p.priv)),
  0,
  'authenticated holds no DELETE or TRUNCATE on any public base table');

-- 3. The ten global/reference config tables stay read-only for authenticated: they are
--    platform-managed, and a tenant user must never be able to mint a role, permission, plan,
--    currency or country.
select is(
  (select count(*)::int
     from unnest(array[
       'catalog_types','countries','currencies','feature_entitlements','languages',
       'nationalities','permissions','role_permissions','roles','subscription_plans'
     ]) as t(relname)
     cross join lateral (values ('INSERT'),('UPDATE')) as p(priv)
    where has_table_privilege('authenticated', ('public.' || quote_ident(t.relname))::regclass, p.priv)),
  0,
  'the ten global/reference tables are read-only for authenticated (no INSERT, no UPDATE)');

-- 4. The audit backbone is READ-ONLY at the privilege layer for end users, and append-only at the
--    trigger layer. Until WP-00 (202607053000) authenticated also held INSERT, and the only INSERT
--    policy checked tenant membership -- so an employee could write an event attributed to a
--    colleague, about a record they could not read, with an unregistered event type, backdated by
--    an explicit created_at, and the append-only trigger then made that forgery permanent.
--    app.record_event (SECURITY DEFINER) is now the sole writer; the grant is the gate.
select is(
  (select count(*)::int
     from unnest(array['events','security_events']) as t(relname)
    cross join lateral (values ('INSERT'),('UPDATE'),('DELETE')) as p(priv)
    where has_table_privilege('authenticated', ('public.' || quote_ident(t.relname))::regclass, p.priv)
       or not has_table_privilege('authenticated', ('public.' || quote_ident(t.relname))::regclass, 'SELECT')),
  0,
  'events and security_events grant authenticated SELECT only -- no INSERT, UPDATE or DELETE');

-- 5. No ORVION function -- in `app` OR in `public` -- is executable by PUBLIC. Every RPC carries an
--    explicit grant to its intended role, so a PUBLIC EXECUTE only widens reach, and in `app` it
--    would become live exposure the moment anyone granted anon USAGE on the schema, since 13 of
--    those are SECURITY DEFINER.
--
--    WIDENED 2026-08-28 from `app` alone. `public` is where API-1 put the 74 HTTP endpoints and
--    where `pg_default_acl` grants anon/authenticated EXECUTE on new functions by default (SPEC-124's
--    class) -- so checking only `app` left the schema that is actually exposed unchecked. Same shape
--    of mistake as the transition guard that covered one function out of ten.
--
--    Extension-owned functions are excluded by `pg_depend`, not by name: `public.moddatetime` is
--    Supabase's, owned by supabase_admin, and its ACL is not ORVION's to manage. Excluding it by
--    membership means a future extension is handled too, and a future ORVION function is not.
select is(
  (select count(*)::int
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
     cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as g(grantor, grantee, privilege_type, is_grantable)
    where n.nspname in ('app', 'public') and p.prokind = 'f'
      and g.privilege_type = 'EXECUTE' and g.grantee = 0
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
  0,
  'no ORVION function in app or public grants EXECUTE to PUBLIC');

-- =============================================================================================
-- 6-7. SEC-1, MEASURED. RLS scopes WHICH ROWS a caller reaches; it does not enforce WHAT they may
--      do. Capability lives in the `app.*` RPCs -- which direct DML bypasses -- and in a partial set
--      of guard triggers covering archive, status transitions and financial columns. Creation and
--      ordinary field edits are unguarded on the direct path across most of the schema.
--
--      REPRODUCED 2026-08-28, not theorised: a role holding only VIEW_ALL_BRANCHES and
--      VIEW_ASSIGNED_LEADS (CREATE_BOOKING = false, CREATE_TASK = false) renamed a booking,
--      retitled a task, and INSERTED a customer -- all by direct DML, all accepted.
--
--      Resolving it is SEC-1, an open owner decision (revoke `authenticated` table writes and make
--      the RPCs the only door, or enforce canon 28's matrix on every table). Both are architectural
--      and neither may be invented here. What CAN be done now is stop the exposure growing: these
--      two assertions pin it, so a table added later without a capability guard fails the suite
--      instead of quietly widening the surface. The numbers may fall; they must never rise.
--
--      THE DETECTOR WAS WIDENED 2026-08-28, AND THE REASON IS A DEFECT IT CAUSED. It used to look
--      for `app.authorize` alone. `app.record_lead_interaction`, `app.convert_lead` and
--      `app.advance_lead` do not call it -- they enforce "the assigned handler, OR ASSIGN_LEAD, plus
--      MFA" inline with `app.has_permission` and an explicit raise. A permission-shaped search could
--      not see an assignment-shaped rule, so `202607056100` recorded that
--      `record_lead_interaction` "authorizes nothing" and left `lead_interactions` open as a
--      business question. It was not a question: it was the SEC-1 pattern, and `202607056200` closed
--      it. Measuring authorization by ONE function name is how a guard reports a hole that is not
--      there and misses one that is.
--
--      THE SECOND NUMBER COUNTS CAPABILITY TRIGGERS ONLY, and that is deliberate after a
--      measurement error of mine. A sweep that also credited "the policy mentions has_permission"
--      scored the money tables as guarded -- but the permission they named was
--      `VIEW_FINANCIAL_DOCUMENTS`, a READ permission, OR'd with a plain visibility test. Naming a
--      permission is not requiring the right one. FIN-3 (`202607055900`) then added real capability
--      triggers to payments, payment_allocations, receipts, refunds, invoices and quotation_items,
--      which is why this ceiling drops from 40 to 36 rather than rising.
--
--      RAISED 54 -> 55 by `202607059800` (RBAC-3), which added ONE administration table,
--      `user_permission_grants`. The ceiling is a deliberate speed bump, not a law: it exists so a
--      table cannot join the direct-write surface unnoticed. This one joined it on purpose, and its
--      capability requirement lives in its per-command RLS policies (MANAGE_PERMISSIONS), which is
--      the SPEC-138 shape `user_role_assignments` already uses -- which is also why it raises the
--      SECOND number below rather than being caught by it.
--
--      RAISED 56 -> 60 by `20261210100000` (SPEC-357, 2026-12-12), which added the six typed service
--      detail tables of a booking item (flight segments, hotel stays, visa applications, transfer legs,
--      insurance policies, pilgrimages). They joined the direct-write surface on purpose, in the tag
--      tables' shape: each carries `app.guard_service_detail_change` (CREATE_BOOKING_ITEM, see MEAS-2
--      below), so none of them raises the SECOND number. 54 + 6 = 60, no slack: Test 187 names every member.
--
--      RAISED 60 -> 61 by `20261219110000` (F1 item 2, 2026-12-20), which added `pilgrimage_price_caps`, the
--      ministry price cap per season and category. It joined on purpose: its guard
--      `app.guard_pilgrimage_price_cap_change` charges `app.authorize('MANAGE_TENANT_SETTINGS')` (MEAS-2 below),
--      so it does not raise the SECOND number. 61, no slack: Test 187 names every member.
--
--      RAISED 61 -> 62 by `20261227200000` (V1 step 3, 2026-12-26), which added `pilgrimage_season_places`, the
--      company's Hajj and Umrah places per season, in the price caps' own shape: the same guard charges
--      `app.authorize('MANAGE_TENANT_SETTINGS')`, so the SECOND number stays. 62, no slack: Test 187 names every member.
--
--      RAISED 62 -> 63 by `20261228120000` (V1 step 4, 2026-12-27), which added `expenses`, the office expenses. Its guard
--      `app.guard_expense_change` charges `app.authorize('RECORD_PAYMENT')` on every INSERT and UPDATE of a signed-in
--      caller, so the SECOND number stays. 63, no slack: Test 187 names every member.
-- =============================================================================================
select cmp_ok(
  (select count(*)::int
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and has_table_privilege('authenticated', c.oid, 'INSERT')),
  '<=', 63,
  'SEC-1 ceiling: at most 63 tables accept a direct INSERT from authenticated -- 55 + document_retention_policies (RET-1, 2026-09-04): a tenant configures its own retention, so the row must be insertable, and its authority is MANAGE_TENANT_SETTINGS in the RLS policy; + the six booking item service detail tables (SPEC-357, 2026-12-12), each guarded by app.guard_service_detail_change; + pilgrimage_price_caps (F1, 2026-12-20), guarded by app.guard_pilgrimage_price_cap_change');

select cmp_ok(
  (select count(*)::int
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and has_table_privilege('authenticated', c.oid, 'INSERT')
      -- SEC-1b (2026-08-29): `(t.tgtype & 4) <> 0` -- the trigger must fire ON INSERT. Without it
      -- this detector counted `enforce_status_transition` and `enforce_archive_authority`, which
      -- call app.authorize but are BEFORE **UPDATE** ONLY, so every status-bearing and every
      -- archivable table was credited with protection it did not have on the path being measured.
      -- Thirteen tables were credited that way; twelve of them had no INSERT-path check at all.
      and not exists (
        select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
         where t.tgrelid = c.oid and not t.tgisinternal and (t.tgtype & 4) <> 0
           and pg_get_functiondef(p.oid) ~
               '(app\.authorize|app\.has_permission|app\.require_lead_handler)')),
  '<=', 20,
  '...and at most 20 of them have NO capability trigger that FIRES ON INSERT -- 18 + user_permission_grants (RBAC-3) + document_retention_policies (RET-1), whose capability checks live in their RLS POLICIES like user_role_assignments, not in a trigger');

-- RBAC-3, 2026-09-03 (`202607059800`) -- BOTH ceilings above rose by exactly one, and the one table
-- is `user_permission_grants`. Raising a ceiling is the move this repository distrusts most, so the
-- justification is behavioural, not structural: an `employee` was proven NOT to hold
-- MANAGE_PERMISSIONS and was then REFUSED (`new row violates row-level security policy`) when
-- inserting a grant for themselves, while an `owner` holding it succeeded and the grant took effect
-- in `app.has_permission` on the next statement. The table is INSERT-able and carries no INSERT
-- TRIGGER because its authority lives in the per-command RLS policy `scope_insert`
-- (`has_permission('MANAGE_PERMISSIONS')`) -- the shape `user_role_assignments` already uses
-- (SPEC-138), which is why assertion 8's stricter residue ceiling did NOT move: that one counts
-- tables with NO capability enforcement of ANY kind, and this table has it, in a policy.

-- SEC-1b, 2026-08-29 -- READ THE NUMBERS CAREFULLY. The middle ceiling ROSE from 17 to 18 while the
-- exposure FELL. Both are the same correction: the detectors now require the trigger to fire ON
-- INSERT, which stopped crediting UPDATE-only guards. Under the corrected predicate the residue was
-- 15, not 3 -- twelve ordinary business tables (bookings, complaints, conversations, customer_notes,
-- customers, documents, leads, passengers, quotations, service_requests, suppliers, tasks) had no
-- capability check on their INSERT path, and a `trainee` holding NO write permission was proven to
-- insert a complaint and a conversation by direct DML in the same transaction that
-- `app.create_complaint` refused them. `202607057000` guards all twelve, returning the residue to 3.
--
-- The residue that matters: neither a capability trigger NOR a policy WITH CHECK naming a real
-- write permission. Thirteen tables when this was first measured; FOUR now, and each of the three
-- groups was closed by a different action rather than by one sweeping rule (`202607056100`):
--
--   * `attribution_clicks`, `notifications`, `notification_deliveries`,
--     `offline_conversion_deliveries`, `usage_counters` -- every writer is SECURITY DEFINER and none
--     is executable by `authenticated`, so the GRANT was revoked. They leave this count by leaving
--     the population above it: authenticated can no longer INSERT them at all.
--   * `branch_business_hours`, `holidays`, `financial_accounts`, `company_assets` -- no RPC writes
--     them, so the permission was read out of what ORVION already charges for the same object
--     (`branches` -> MANAGE_BRANCHES; `chart_of_accounts`/`journal_entries` -> CREATE_JOURNAL_ENTRY).
--
-- What remains is FOUR, and three of them are INTENTIONAL rather than residue: `otp_challenges`,
-- `totp_enrollments` and `trusted_devices` belong to the Human Identity, and canon 34 states that
-- row-ownership by `auth.uid()` IS their authorization model -- `58_...` proves that boundary holds
-- instead of asserting it. The genuine open item is `lead_interactions`, where
-- `app.record_lead_interaction` (SECURITY INVOKER, granted to authenticated) authorizes nothing:
-- there is no bypass to close, only an undecided question about what logging an interaction costs.
select cmp_ok(
  (select count(*)::int
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and has_table_privilege('authenticated', c.oid, 'INSERT')
      and not exists (
        select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
         where t.tgrelid = c.oid and not t.tgisinternal and (t.tgtype & 4) <> 0
           and pg_get_functiondef(p.oid) ~
               '(app\.authorize|app\.has_permission|app\.require_lead_handler)')
      and not exists (
        select 1 from pg_policies pp
         where pp.schemaname = 'public' and pp.tablename = c.relname
           and pp.cmd in ('INSERT','ALL')
           and coalesce(pp.with_check,'') ~ 'has_permission\(''(?!VIEW_|SEE_)[A-Z_]+''')),
  '<=', 3,
  '...and at most 3 have no capability enforcement of ANY kind -- all three INTENTIONAL by canon 34');

-- =============================================================================================
-- 9. MEAS-2 (2026-09-07, from Batch 6 slice 4) -- WHAT THE THREE CEILINGS ABOVE CANNOT SEE.
--
-- All three ask whether SOME trigger on the table mentions `app.authorize` / `app.has_permission`.
-- They cannot ask whether it CHARGES ON EVERY PATH, because that is a behavioural question and these
-- are text predicates (`AGENTS.md §6`: static analysis is a lead, never a verdict).
--
-- PAX-1 is the proof, and it is not hypothetical. `booking_item_passengers` was CREDITED by all three
-- ceilings on the strength of `guard_passenger_financials` -- which returns NEW immediately when both
-- override amounts are null. So the ceilings reported a guarded table while a `finance_manager`
-- holding no CREATE_BOOKING_ITEM inserted the manifest row directly and it persisted. A conditional
-- guard is indistinguishable from an unconditional one at the level of text.
--
-- This assertion cannot fix that -- nothing textual can. What it does is bound the population that has
-- to be checked BY HAND: every table whose only capability trigger is a bespoke one. `guard_write_-
-- capability` charges unconditionally by construction, so a table carrying it needs no manual review;
-- the nine below each have a purpose-written guard whose short-circuits must be read.
--
-- THE LIST WENT FROM TEN TO NINE ON 2026-09-07 (slice 5, `202607061500`), and how it moved is the
-- point of the assertion. `booking_items` was one of the two named short-circuits; BOOK-3 is now
-- CLOSED, the table carries `guard_write_capability`, and it therefore leaves this population by
-- construction rather than by anybody editing a list. That is the intended way for this number to
-- fall. It may fall further and must never rise.
--
-- One of them is still ALREADY KNOWN to short-circuit and is registered, not silently tolerated:
--   `lead_interactions`    already the named open item of assertion 8's comment above.
--
-- Adding a bespoke guard fails this assertion, which is the point: it forces the author to
-- state whether the new guard charges on every path, or to use `guard_write_capability` instead.
--
-- IT WENT FROM NINE TO TEN ON 2026-09-20 (SPEC-203, `20260920120000`), and the rule is "may fall
-- further, must never rise", so this is the case the assertion exists to make somebody justify.
-- `users` joined the population because it acquired `app.guard_membership_authority`, a bespoke
-- guard, and `guard_write_capability` was NOT available to it: that guard decides a full bypass
-- from `new.assigned_user_id` (the LEAD-1 defect) and `public.users` has no such column.
--
-- The justification this assertion demands, stated rather than implied: the new guard charges
-- `app.authorize('MANAGE_USERS')` UNCONDITIONALLY, on every path and every column -- there is no
-- relationship test, no ownership test and nothing read from the attacking statement's own image
-- that decides whether the check happens. It has exactly two exemptions, and each is pinned by a
-- named assertion in `118_membership_authority_and_audit_test.sql` rather than left to be read:
--   1. the SESSION-LESS platform write (`auth.uid()` is null), which provisioning depends on --
--      118 assertions 4-5, and mutation control (iii) at 40-41 removes only that branch;
--   2. the `app.activate_membership()` SELF-CLAIM, without which an ordinary employee could never
--      claim their own membership -- 118 assertions 30-32, and mutation control (iv) at 42-43.
-- Both exemptions are from the permission check and NEITHER is an exemption from the audit record.
--
-- IT WENT FROM TEN TO ELEVEN ON 2026-10-13 (SPEC-278, `20261013120000`). `chart_of_accounts`
-- joined because `app.guard_chart_account` charges `app.authorize('CREATE_JOURNAL_ENTRY')` (COA-2:
-- the door now asks for the step-up the seed RPC asks for). `guard_write_capability` WAS available
-- here, and was not used: it has no mapping for this table, so using it means replacing a 230-line
-- SECURITY DEFINER function that serves 28 tables to add one line. The justification, stated: the
-- charge is UNCONDITIONAL for every signed-in caller, on INSERT and UPDATE and every column, and
-- nothing read from the statement decides whether it happens. Its one exemption, the SESSION-LESS
-- platform write, is pinned by `157_...` assertion 20, and `157_...` assertions 21-22 inject the
-- guard's absence and re-assert it after the rollback.
--
-- IT WENT FROM ELEVEN TO TWELVE ON 2026-11-11 (SPEC-300, Batch 6 Slice 45, `20261111120000`).
-- `user_branch_assignments` joined because `app.guard_placement_authority` charges
-- `app.authorize('MANAGE_USERS')` (USR-3: the door now asks for the step-up `app.assign_user_branch`
-- asks for). `guard_write_capability` has no mapping for this table. The charge is UNCONDITIONAL for
-- every signed-in caller, on INSERT and UPDATE and every column; its one exemption, the SESSION-LESS
-- platform write, is pinned by `160_...` assertion 15, and the slice's mutants remove the guard.
--
-- IT WENT FROM TWELVE TO THIRTEEN ON 2026-11-11 (Batch 6 slice 4, `20261111130000`).
-- `departments` joined because `app.guard_department_write` charges
-- `app.authorize('MANAGE_DEPARTMENTS')` (DEP-1: the door now asks for the step-up
-- `app.create_department` asks for). `guard_write_capability` has no mapping for this table. The charge
-- is UNCONDITIONAL for every signed-in caller, on INSERT and UPDATE and every column; its one
-- exemption, the SESSION-LESS platform write, is pinned by `161_...`, and the slice's mutants remove
-- the guard.
--
-- IT WENT FROM THIRTEEN TO FOURTEEN ON 2026-11-11 (Batch 6 slice 7, `20261111150000`).
-- `document_retention_policies` joined because `app.guard_document_retention_policy_write` charges
-- `app.authorize('MANAGE_TENANT_SETTINGS')` (RET-3: the period that decides a file's destruction now
-- asks for the step-up the legal hold asks for). `guard_write_capability` has no mapping for this
-- table. The charge is UNCONDITIONAL for every signed-in caller, on INSERT and UPDATE and every column;
-- its one exemption, the SESSION-LESS platform write, is pinned by `164_...`, and the slice's mutants
-- remove the guard.
--
-- IT WENT FROM FOURTEEN TO SEVENTEEN ON 2026-11-14 (Batch 6 slice 51, `20261114120000`, `20261114130000`,
-- `20261114140000`). `exchange_rates` joined through `app.guard_exchange_rate_write` (SET_EXCHANGE_RATE),
-- `user_permission_grants` through `app.guard_permission_grant_authority` (MANAGE_PERMISSIONS, USR-3) and
-- `catalog_values` through `app.guard_catalog_value_write` (MANAGE_TENANT_SETTINGS): each door now asks for the
-- step-up its MFA-bound holders owe. `guard_write_capability` has no mapping for these tables. Each charge is
-- UNCONDITIONAL for every signed-in caller, on INSERT and UPDATE and every column; the one exemption, the
-- SESSION-LESS platform write, is pinned by `166_...`, `167_...` and `168_...`, and the slice's mutants remove
-- each guard. The exchange-rate guard's citation refusal comes before the exemption and binds every writer.
--
-- IT WENT FROM SEVENTEEN TO NINETEEN ON 2026-12-07 (SPEC-353, `20261207100000`). `customer_tags` and
-- `lead_tags` joined through `app.guard_record_tag_change`: a customer tag charges
-- `app.authorize('CREATE_CUSTOMER')`, a lead tag `app.require_lead_handler` (the lead's handler, or
-- ASSIGN_LEAD). `guard_write_capability` has no mapping for these tables. Each charge is UNCONDITIONAL for
-- every signed-in caller on INSERT and UPDATE; the tag's own immutability refusal comes before the
-- exemption and binds every writer; the one exemption, the SESSION-LESS platform write, is pinned per table
-- by `206_...`.
--
-- IT WENT FROM NINETEEN TO TWENTY-FIVE ON 2026-12-12 (SPEC-357, `20261210100000`). The six typed service
-- detail tables (`booking_item_flight_segments`, `booking_item_hotel_stays`, `booking_item_insurance_policies`,
-- `booking_item_pilgrimages`, `booking_item_transfer_legs`, `booking_item_visa_applications`) joined through
-- `app.guard_service_detail_change`, which charges `app.authorize('CREATE_BOOKING_ITEM')`.
-- `guard_write_capability` has no mapping for these tables. The charge is UNCONDITIONAL for every signed-in
-- caller on INSERT and UPDATE; the guard's integrity refusals (removed rows frozen, identity immutable, open
-- item, fitting service type, manifest passenger) come before the exemption and bind every writer; the one
-- exemption, the SESSION-LESS platform write, is pinned by `211_...`.
--
-- TWENTY-SIX SINCE 2026-12-20 (F1 item 2, `20261219110000`): `pilgrimage_price_caps` joined through
-- `app.guard_pilgrimage_price_cap_change`, which charges `app.authorize('MANAGE_TENANT_SETTINGS')` for every
-- signed-in caller on INSERT and UPDATE after its immutability refusal; the session-less exemption is pinned by `215_...`.
--
-- TWENTY-SEVEN SINCE 2026-12-26 (V1 step 3, `20261227200000`): `pilgrimage_season_places` joined through that same
-- guard; its refusals are pinned by `243_...`.
--
-- TWENTY-EIGHT SINCE 2026-12-27 (V1 step 4, `20261228120000`): `expenses` joined through `app.guard_expense_change`, which
-- charges `app.authorize('RECORD_PAYMENT')` before anything else; its refusals are pinned by `246_...`.
-- =============================================================================================
select set_eq(
  $$select c.relname::text
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and has_table_privilege('authenticated', c.oid, 'INSERT')
       and exists (
         select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
          where t.tgrelid = c.oid and not t.tgisinternal and (t.tgtype & 4) <> 0
            and pg_get_functiondef(p.oid) ~
                '(app\.authorize|app\.has_permission|app\.require_lead_handler)')
       and not exists (
         select 1 from pg_trigger t2 join pg_proc p2 on p2.oid = t2.tgfoid
          where t2.tgrelid = c.oid and not t2.tgisinternal and (t2.tgtype & 4) <> 0
            and p2.proname = 'guard_write_capability')$$,
  array['booking_item_flight_segments','booking_item_hotel_stays','booking_item_insurance_policies','booking_item_pilgrimages','booking_item_transfer_legs','booking_item_visa_applications',
        'catalog_values','chart_of_accounts','customer_tags','departments','document_retention_policies','document_versions','exchange_rates','expenses','invoices','lead_interactions','lead_tags','payment_allocations',
        'payments','pilgrimage_price_caps','pilgrimage_season_places','quotation_items','receipts','refunds','user_branch_assignments','user_permission_grants','user_role_assignments','users'],
  'MEAS-2: exactly these TWENTY-EIGHT tables are credited by a BESPOKE capability trigger rather than by guard_write_capability, so for each of them "credited" means "a human read its short-circuits". Nine until 2026-09-20, when SPEC-203 gave users app.guard_membership_authority -- admissible only because that guard charges app.authorize unconditionally on every path and every column, and its only two exemptions, the session-less platform write and the activate_membership self-claim, are each pinned by a named assertion in 118_membership_authority_and_audit_test.sql. Eleven since 2026-10-13, when SPEC-278 gave chart_of_accounts app.guard_chart_account -- the same unconditional charge, its one session-less exemption pinned by 157_a_used_ledger_account_keeps_its_meaning_test.sql. Twelve since 2026-11-11, when SPEC-300 gave user_branch_assignments app.guard_placement_authority -- the same unconditional charge, its one session-less exemption pinned by 160_a_placement_changes_only_with_authority_and_a_record_test.sql. Thirteen since 2026-11-11, when Batch 6 slice 4 gave departments app.guard_department_write -- the same unconditional charge, its one session-less exemption pinned by 161_a_department_stays_in_its_branch_and_changes_only_with_authority_and_a_record_test.sql. Fourteen since 2026-11-11, when Batch 6 slice 7 gave document_retention_policies app.guard_document_retention_policy_write -- the same unconditional charge, its one session-less exemption pinned by 164_a_retention_period_changes_only_with_step_up_and_a_record_test.sql. Seventeen since 2026-11-14, when Batch 6 slice 51 gave exchange_rates, user_permission_grants and catalog_values their own step-up guards -- the same unconditional charge, each session-less exemption pinned by tests 166, 167 and 168. Nineteen since 2026-12-07, when SPEC-353 gave customer_tags and lead_tags app.guard_record_tag_change -- the same unconditional charge, each session-less exemption pinned by 206_tags_department_types_and_sub_status_families_hold_at_the_door_test.sql. Twenty-five since 2026-12-12, when SPEC-357 gave the six booking item service detail tables app.guard_service_detail_change -- the same unconditional charge (CREATE_BOOKING_ITEM), its session-less exemption pinned by 211_typed_service_details_hold_at_the_door_test.sql.');

select * from finish();
rollback;
