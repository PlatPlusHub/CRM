-- pgTAP: API-1 -- the exposed surface is exactly what was classified, and nothing else.
--
-- THIS FILE IS THE GUARD THE OWNER DIRECTIVE ASKED FOR: "add a permanent guard preventing
-- accidental exposure of internal `app.*` helpers". It pins the exposed set BY NAME. Adding an
-- endpoint requires deliberately editing the list below, which is the point -- accidental exposure
-- becomes a failing test rather than a silent publication.
--
-- Assertions 4-6 matter most. ORVION grants many internal helpers to `authenticated` because its
-- own SECURITY INVOKER functions call them on the caller's behalf -- `record_event` above all,
-- which WP-00 made the audit spine's sole writer. If `record_event` ever gained a public wrapper,
-- any authenticated user could mint arbitrary registered event types about arbitrary entities in
-- their own tenant: audit forgery through the front door. That is why the exclusions are asserted
-- explicitly rather than left as an absence.
--
-- What this file cannot prove is HTTP reachability -- pgTAP never opens a socket, which is exactly
-- how API-1 stayed invisible for the whole programme. `scripts/verify_api_end_to_end.ps1` proves
-- that over the real door.
create extension if not exists pgtap with schema extensions;

begin;
select plan(12);

create temporary table _expected_endpoints (name text primary key) on commit drop;
insert into _expected_endpoints (name) values
    ('activate_membership'),
    ('add_customer_contact_method'),
    ('add_customer_note'),
    ('add_document_version'),
    ('add_quotation_item'),
    ('advance_booking'),
    ('advance_booking_item'),
    ('advance_complaint'),
    ('advance_conversation'),
    ('advance_lead'),
    ('advance_marketing_campaign'),
    ('advance_quotation'),
    ('advance_refund'),
    ('advance_service_request'),
    ('advance_task'),
    ('archive_document'),
    ('assign_lead'),
    ('assign_lead_round_robin'),
    ('assign_task'),
    ('assign_user_branch'),
    ('assign_user_role'),
    ('claim_storage_actions'),
    ('convert_lead'),
    ('correct_passenger_manifest'),
    ('create_booking'),
    ('create_booking_item'),
    ('create_branch'),
    ('create_complaint'),
    ('create_customer'),
    ('create_department'),
    ('create_invoice'),
    ('create_journal_entry'),
    ('create_lead'),
    ('create_marketing_campaign'),
    ('create_passenger'),
    ('create_quotation'),
    ('create_service_request'),
    ('create_supplier'),
    ('create_task'),
    ('create_tenant_user'),
    ('current_placement'),
    ('customer_timeline'),
    -- RBAC-4 (`202607060000`): the administration dashboard's "why does this user hold this?"
    -- surface. Tenant-facing on purpose and SELF-GATING -- a caller itemises THEMSELVES freely, and
    -- itemising another user costs MANAGE_PERMISSIONS, returning an empty set rather than raising.
    -- Deliberately NOT the same decision as `app.has_permission`, which stays unreachable so that no
    -- client can probe the authorization model with an arbitrary key (`verify_api_end_to_end.ps1`).
    ('effective_permissions'),
    ('expiring_documents'),
    ('financial_documents'),
    ('find_customer_duplicates'),
    ('issue_invoice'),
    ('issue_receipt'),
    ('lead_booking_readiness'),
    ('lead_origin'),
    ('lead_timeline'),
    ('link_internal_supplier'),
    ('link_passenger_to_booking_item'),
    ('merge_customer_identity'),
    ('my_commission_payouts'),
    ('open_work_counts'),
    ('hand_over_work'),
    ('correct_quotation_item'),
    ('my_memberships'),
    ('my_trusted_devices'),
    ('reassign_lead'),
    ('record_customer_consent'),
    ('record_lead_interaction'),
    ('record_offline_conversion'),
    ('record_payment'),
    ('record_refund'),
    ('record_supplier_payment'),
    ('record_trusted_device'),
    ('reassign_booking_item'),
    ('redeem_license_token'),
    ('request_finance_approval'),
    ('resolve_storage_finding'),
    -- SCHED-1: platform-only, service_role alone. How far behind the storage executor is must not
    -- be probeable by a tenant, let alone anonymously.
    ('storage_action_backlog'),
    -- SCHED-2: platform-only for the same reason. Which tenant's scheduled work is stuck, and for
    -- how long, is operational state about ORVION -- not a tenant-facing report.
    ('scheduled_job_health'),
    -- Platform-only: the invitation function removes a password from an account without an owner (test 230).
    ('clear_unclaimed_password'),
    ('review_finance_approval'),
    ('revoke_trusted_device'),
    ('revoke_user_role'),
    ('seed_default_chart_of_accounts'),
    ('send_conversation_message'),
    ('set_document_legal_hold'),
    ('start_conversation'),
    -- PD-24 / SUP-1: the gated reader for `suppliers.credit_limit_amount`, whose column grant was
    -- revoked from `authenticated` in the same migration. Tenant-facing on purpose -- it returns
    -- `permitted=false` rather than the amount when the caller lacks VIEW_FINANCIAL_DOCUMENTS,
    -- mirroring `app.item_financials`, so a UI can render the field as withheld.
    ('supplier_credit'),
    -- CUST-3 (2026-09-04): the customer receivable ceiling, its currency, converted exposure, the
    -- over-limit flag and any currencies that could not be converted. Same shape and same gate as
    -- `supplier_credit` -- `may_view=false` rather than the amount when the caller lacks
    -- VIEW_FINANCIAL_DOCUMENTS, so a UI renders the field as withheld rather than absent.
    ('customer_credit'),
    -- VOID-1 (2026-09-04): void an ORVION invoice INTERNALLY, with a required reason. Refused once
    -- payment is allocated and once the document has been externally accepted. Performs no
    -- external cancellation and asserts nothing about any tax authority.
    ('void_invoice'),
    ('tenant_capabilities'),
    ('upload_document'),
    ('upload_subscription_payment_proof');
insert into _expected_endpoints (name) values ('withdraw_finance_approval');
-- SPEC-378 (2026-12-27): a document's file arrives after its record. SECURITY INVOKER over
-- app.confirm_document_file, which answers only the member who started the upload and asks storage itself.
insert into _expected_endpoints (name) values ('confirm_document_file');
-- SPEC-353 (2026-12-07): the administration endpoints (G14) and the record tags (G15). Each wrapper is
-- SECURITY INVOKER over an app function that authorizes the caller: MANAGE_USERS for people and their
-- branch placements, MANAGE_BRANCHES for branches and departments, MANAGE_PERMISSIONS for direct grants,
-- and the record's own edit key for a tag.
insert into _expected_endpoints (name) values
    ('add_customer_tag'),
    ('add_lead_tag'),
    ('end_user_branch'),
    ('grant_user_permission'),
    ('remove_customer_tag'),
    ('remove_lead_tag'),
    ('revoke_user_permission'),
    ('set_branch_active'),
    ('set_department_active'),
    ('set_user_active'),
    ('update_branch'),
    ('update_department'),
    ('update_tenant_user');
-- SPEC-354 (2026-12-08): the team's sales and commission per seller and currency (G6), behind
-- VIEW_FINANCIAL_DOCUMENTS inside a SECURITY DEFINER app function, and the workspace figures in one
-- SECURITY INVOKER call over the same RLS as the four reads it replaces (G11).
insert into _expected_endpoints (name) values
    ('team_sales_performance'),
    ('workspace_dashboard');
-- SPEC-356 (2026-12-11): account control down the org chart and branch-owned customers (G25/G26).
-- Both wrappers are SECURITY INVOKER over app functions that authorize the caller: the security door
-- (suspend, restore, password and TOTP reset requests) checks MANAGE_USERS and the caller's reach over
-- the target and rate-limits itself; the reassignment needs company-wide read and EDIT_CUSTOMER.
insert into _expected_endpoints (name) values
    ('reassign_customer_branch'),
    ('request_user_security_action');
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

-- F2 (2026-12-21): the company settings and each employee's reminder choices. SECURITY INVOKER wrappers: the
-- settings need MANAGE_TENANT_SETTINGS with MFA; a choice is always the caller's own row, with no user argument.
insert into _expected_endpoints (name) values
    ('set_my_reminder_preference'),
    ('set_tenant_settings');

-- V1 step 2 (2026-12-26): trip readiness and the branch hours and holidays the lead clock follows. All SECURITY
-- INVOKER. booking_readiness and bookings_readiness show only bookings the caller may already see; set_branch_hours needs MANAGE_BRANCHES
-- and remove_holiday needs that key or MANAGE_TENANT_SETTINGS, both with the second sign-in step.
insert into _expected_endpoints (name) values
    ('booking_readiness'),
    ('bookings_readiness'),
    ('remove_holiday'),
    ('set_branch_hours');

-- V1 step 3 (2026-12-26): the services of an accepted quotation become items of the booking made from it. SECURITY
-- INVOKER; needs CREATE_BOOKING_ITEM and writes only through create_booking_item's own rules and guards.
insert into _expected_endpoints (name) values
    ('add_quotation_lines_to_booking');

-- V1 step 3, trip packages (2026-12-26): save_trip_package writes a package with its lines, SECURITY DEFINER behind
-- MANAGE_TENANT_SETTINGS (staff have no direct write); add_package_to_quotation copies its lines into a draft
-- quotation, SECURITY INVOKER, needs CREATE_QUOTATION and writes only through add_quotation_item's own rules.
insert into _expected_endpoints (name) values
    ('add_package_to_quotation'),
    ('save_trip_package');

-- V1 step 3, customer trip link (2026-12-26): create_trip_link and stop_trip_links are SECURITY INVOKER wrappers behind
-- SHARE_TRIP_LINK; trip_by_link is the one door a signed-out visitor has, SECURITY DEFINER, read only, opened by a secret.
-- booking_message_number gives the one number a message about a booking may go to, only to a caller who can open the booking
-- and its customer, and null when another customer has the same number.
insert into _expected_endpoints (name) values
    ('booking_message_number'),
    ('create_trip_link'),
    ('stop_trip_links'),
    ('trip_by_link');

-- V1 step 3, copy a quotation (2026-12-26): chosen lines of an earlier quotation become one new draft. SECURITY INVOKER,
-- needs CREATE_QUOTATION and writes only through create_quotation's and add_quotation_item's own rules.
insert into _expected_endpoints (name) values
    ('copy_quotation');

-- V1 step 3, Hajj and Umrah season places (2026-12-26): the company's numbers beside what its bookings use. The wrapper is
-- SECURITY INVOKER over an app function that needs CREATE_QUOTATION, counts the whole company and returns numbers only.
insert into _expected_endpoints (name) values
    ('pilgrimage_season_board');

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

-- F4 (2026-12-22): feature groups and company switches, company lists, the activity log and the smallest profit over
-- cost; SECURITY INVOKER wrappers.
insert into _expected_endpoints (name) values
    ('activity_log'),
    ('feature_catalog'),
    ('financial_account_balances'),
    ('financial_account_movements'),
    ('feature_group_list'),
    ('list_values'),
    ('mark_statement_lines'),
    ('money_posting'),
    ('move_features'),
    ('remove_feature_group'),
    ('save_feature_group'),
    ('save_list_value'),
    ('set_member_features'),
    ('set_minimum_markup'),
    ('switch_features');
-- 2026-12-23: a person's own phone and the logged company details, both SECURITY INVOKER wrappers.
insert into _expected_endpoints (name) values
    ('set_my_phone'),
    ('update_company_details');

-- =============================================================================================
-- 1-3. THE EXPOSED SET IS EXACTLY THE CLASSIFIED SET.
-- =============================================================================================
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
      and not exists (select 1 from _expected_endpoints e where e.name = p.proname)),
  0,
  'no public function exists that is NOT on the classified endpoint list');

select is(
  (select count(*)::int from _expected_endpoints e
    where not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                       where n.nspname = 'public' and p.prokind = 'f' and p.proname = e.name)),
  0,
  '...and every classified endpoint actually exists');

select is(
  (select count(*)::int from _expected_endpoints),
  156,
  -- The prose said "75" while the assertion compared 76 -- a guard's description drifting from its
  -- own measurement, the MEAS-1 class in miniature. Corrected to 77 alongside RBAC-4's
  -- `effective_permissions`, and the number is now written once so the two cannot disagree again.
  'POSITIVE CONTROL: 156 public functions are pinned, so the two zeros above are not drawn from an empty set');

-- =============================================================================================
-- 4-6. THE EXCLUSIONS. Named explicitly, because an absence proves nothing on its own.
-- =============================================================================================
select is(
  (select count(*)::int from (values
      ('authorize'),('record_event'),('mfa_satisfied'),('requires_mfa'),
      ('normalize_email'),('normalize_phone'),('plan_allows'),('plan_limit'),
      ('sub_status_family'),('subscription_allows_write'),('subscription_transition_allowed'),
      ('commission_rate_default'),('document_bucket'),('document_storage_path'),
      ('is_my_booking_item')) as h(name)
    where exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                   where n.nspname = 'public' and p.proname = h.name)),
  0,
  'NO internal helper is exposed -- above all record_event, the audit spine''s only writer');

select is(
  (select count(*)::int from (values
      ('current_tenant_id'),('current_user_id'),('has_permission'),('has_tenant_wide_read'),
      ('is_financial_document_type'),('visible_branch_ids'),('visible_department_ids'),
      ('item_financials'),('customer_balance'),('supplier_balance')) as h(name)
    where exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                   where n.nspname = 'public' and p.prokind = 'f' and p.proname = h.name)),
  0,
  '...nor any RLS or reporting-view helper -- they would be a permission-probing oracle');

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and p.proname like 'platform\_%'),
  0,
  '...nor any platform_* function -- platform authority is never a tenant endpoint');

-- =============================================================================================
-- 7-9. THE GRANT MODEL ON THE SURFACE ITSELF.
-- =============================================================================================
select is(
  (select string_agg(p.oid::regprocedure::text, ', ' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
      and has_function_privilege('anon', p.oid, 'EXECUTE')),
  'trip_by_link(text)',
  'anon can execute ONE endpoint, the customer trip link -- ORVION has no other anonymous flow');

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and p.prosecdef
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
  0,
  'NO endpoint is SECURITY DEFINER -- that would bridge the caller into the private schema');

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
      and not exists (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%')),
  0,
  '...and every endpoint pins search_path');

-- =============================================================================================
-- 10-11. THE REPORTING VIEWS. `security_invoker` is the whole tenant-isolation property: without
--        it a view runs as its owner and every report becomes a cross-tenant read.
-- =============================================================================================
select is(
  (select count(*)::int from (values ('booking_item_profit'), ('booking_pipeline'), ('customer_outstanding'), ('lead_performance'), ('leads_with_follow_up'), ('my_sales_performance'), ('sales_activity'), ('subscription_state'), ('supplier_outstanding')) as v(name)
    where coalesce((select o.option_value from pg_class c join pg_namespace n on n.oid = c.relnamespace
                      cross join lateral pg_options_to_table(c.reloptions) o
                     where n.nspname='public' and c.relname = v.name and o.option_name='security_invoker'),
                   'false') <> 'true'),
  0,
  'every exposed reporting view is security_invoker, so RLS still filters as the caller');

select is(
  (select count(*)::int from (values ('booking_item_profit'), ('booking_pipeline'), ('customer_outstanding'), ('lead_performance'), ('leads_with_follow_up'), ('my_sales_performance'), ('sales_activity'), ('subscription_state'), ('supplier_outstanding')) as v(name)
    where has_table_privilege('anon', ('public.' || v.name)::regclass, 'SELECT')),
  0,
  '...and anon can read none of them');

-- =============================================================================================
-- 12. THE WRAPPER PRESERVES AUTHORIZATION -- behaviourally, not by inspection. A user holding no
--     role must be refused through the endpoint exactly as through the app function, because the
--     wrapper carries the caller's identity and adds no authority of its own.
-- =============================================================================================
insert into auth.users (id, email) values ('53000000-0000-0000-0000-0000000000a1','nobody@api.test');
insert into public.tenants (id, name, slug, status) values
  ('53000000-0000-0000-0000-000000000001','API Travel','api-travel','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select '53000000-0000-0000-0000-000000000001', sp.id, 'active'
from public.subscription_plans sp where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('53000000-0000-0000-0000-00000000000a','53000000-0000-0000-0000-000000000001','Cairo','api-cairo');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('53000000-0000-0000-0000-0000000000c1','53000000-0000-0000-0000-000000000001','53000000-0000-0000-0000-00000000000a','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('53000000-0000-0000-0000-000000000011','53000000-0000-0000-0000-000000000001','No Role','nobody@api.test',true,'53000000-0000-0000-0000-0000000000a1');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('53000000-0000-0000-0000-000000000001','53000000-0000-0000-0000-000000000011','53000000-0000-0000-0000-00000000000a','53000000-0000-0000-0000-0000000000c1',true);

select set_config('request.jwt.claims','{"sub":"53000000-0000-0000-0000-0000000000a1"}', true);
set local role authenticated;

select throws_ok(
  $q$select public.create_customer('person','Walk In', p_primary_phone => '+201000000001')$q$,
  '42501', null,
  'a user with no role is refused BY THE ENDPOINT -- the wrapper carries the caller, not the owner');

select finish();
rollback;
