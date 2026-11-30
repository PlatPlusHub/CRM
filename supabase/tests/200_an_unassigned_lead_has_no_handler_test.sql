-- pgTAP: LEAD-7 -- an unassigned lead has no handler, so only ASSIGN_LEAD acts on it.
--
-- The rule is test 59's, stated by every lead RPC: "the assigned handler, OR ASSIGN_LEAD, and MFA
-- satisfied". Canon: 28_permissions_matrix.md gives the Employee no ASSIGN_LEAD; 15_permissions_roles.md
-- says sales employees see only their assigned leads by default.
--
-- FOUND by the FE-3 browser check (apps/web/e2e/writes.spec.ts): `v_actor = v_assigned` is NULL, not
-- false, when the lead is unassigned, so `if not (... and v_actor = v_assigned) and not ASSIGN_LEAD`
-- evaluated to NULL and the refusal was skipped. Test 59 only ever used ASSIGNED leads.
--
-- ATTACK-CLASSES: PRIVILEGE DOOR STATE BUSINESS AUTH=N/A TENANT=N/A INPUT=N/A CONCURRENCY=N/A REPLAY=N/A OBSERVABILITY=N/A
-- PRIVILEGE: broken function-level authorization (OWASP API5), a three-valued-logic bypass of a deny rule.
-- DOOR: the same rule on every path (RPC, client RPC, direct DML on both tables). STATE: no status moves.
-- BUSINESS: the canon rule that only the handler or ASSIGN_LEAD acts. The other classes are other files' (59, 199).
--
-- Every denial is paired with a permit on the SAME lead and the SAME call, by ASSIGN_LEAD, so the pair
-- differs in exactly one variable: who is acting. Then the assigned handler is shown to be unaffected.
create extension if not exists pgtap with schema extensions;

begin;
select plan(20);

insert into auth.users (id, email) values
  ('20000000-0000-0000-0000-0000000000a1','employee@nh.test'),
  ('20000000-0000-0000-0000-0000000000a3','manager@nh.test');
insert into public.tenants (id, name, slug, status) values
  ('20000000-0000-0000-0000-000000000001','NH Travel','nh-travel','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select '20000000-0000-0000-0000-000000000001', sp.id, 'active'
from public.subscription_plans sp where sp.plan_code = 'enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('20000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-000000000001','Cairo','nh-cairo');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a','sales','Sales');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('20000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000001','Employee','employee@nh.test',true,'20000000-0000-0000-0000-0000000000a1'),
  ('20000000-0000-0000-0000-000000000013','20000000-0000-0000-0000-000000000001','Manager','manager@nh.test',true,'20000000-0000-0000-0000-0000000000a3');
-- Same department, so the employee SEES the queue: every denial below is about authority, not reach.
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select '20000000-0000-0000-0000-000000000001', u, '20000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-0000000000c1', true
from unnest(array['20000000-0000-0000-0000-000000000011'::uuid,'20000000-0000-0000-0000-000000000013'::uuid]) u;
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select '20000000-0000-0000-0000-000000000001', v.u, r.id, 'tenant'
from (values ('20000000-0000-0000-0000-000000000011'::uuid,'employee'),
             ('20000000-0000-0000-0000-000000000013'::uuid,'branch_manager')) v(u,rc)
join public.roles r on r.code = v.rc;

insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
  ('20000000-0000-0000-0000-0000000000d1','20000000-0000-0000-0000-000000000001','person','NH Customer','+201000000200');
-- e1 and e2 stay UNASSIGNED. Their statuses are set session-less, the platform path the guard exempts.
insert into public.leads (id, tenant_id, branch_id, department_id, customer_id, lead_source_code, title, lead_status_code) values
  ('20000000-0000-0000-0000-0000000000e1','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a',
   '20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-0000000000d1','direct_call','Unassigned open lead','new'),
  ('20000000-0000-0000-0000-0000000000e2','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a',
   '20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-0000000000d1','direct_call','Unassigned won lead','new'),
  ('20000000-0000-0000-0000-0000000000e3','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a',
   '20000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-0000000000d1','direct_call','Employee''s own lead','new');
update public.leads set lead_status_code = 'contacted' where id = '20000000-0000-0000-0000-0000000000e1';
update public.leads set lead_status_code = 'won' where id = '20000000-0000-0000-0000-0000000000e2';

-- =============================================================================================
-- 1-9. THE EMPLOYEE, ON AN UNASSIGNED LEAD, IS REFUSED ON EVERY PATH.
-- =============================================================================================
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);

select is(
  (select count(*)::int from public.leads where id in ('20000000-0000-0000-0000-0000000000e1','20000000-0000-0000-0000-0000000000e2') and assigned_user_id is null),
  2,
  'POSITIVE CONTROL: the employee SEES both unassigned leads -- the denials below are authority, not reach');

select ok(not app.has_permission('ASSIGN_LEAD'), 'CONTROL: the employee does not hold ASSIGN_LEAD (canon: Employee No)');

select throws_ok(
  $$select app.record_lead_interaction('20000000-0000-0000-0000-0000000000e1','note','not my lead')$$,
  '42501', null,
  'LEAD-7: app.record_lead_interaction refuses the employee on an unassigned lead');

select throws_ok(
  $$select public.record_lead_interaction('20000000-0000-0000-0000-0000000000e1','note','not my lead',null,gen_random_uuid())$$,
  '42501', null,
  '...and so does the client path, public.record_lead_interaction with its idempotency key');

select throws_ok(
  $$insert into public.lead_interactions (tenant_id, lead_id, user_id, interaction_type_code, summary)
    values ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-0000000000e1',
            '20000000-0000-0000-0000-000000000011','note','direct insert')$$,
  '42501', null,
  '...and so does direct DML on lead_interactions (the handler-authority guard trigger)');

select throws_ok(
  $$select app.advance_lead('20000000-0000-0000-0000-0000000000e1','qualified')$$,
  '42501', null,
  'app.advance_lead (non-closure) refuses the employee on an unassigned lead');

select throws_ok(
  $$update public.leads set lead_status_code = 'qualified' where id = '20000000-0000-0000-0000-0000000000e1'$$,
  '42501', null,
  '...and so does direct DML on leads (enforce_status_transition''s handler fallback)');

select throws_ok(
  $$select app.convert_lead('20000000-0000-0000-0000-0000000000e2')$$,
  '42501', null,
  'app.convert_lead refuses the employee on an unassigned won lead');

reset role;
select set_config('request.jwt.claims', null, true);

select is(
  (select count(*)::int from public.lead_interactions where lead_id in ('20000000-0000-0000-0000-0000000000e1','20000000-0000-0000-0000-0000000000e2'))
  || '/' || (select lead_status_code from public.leads where id = '20000000-0000-0000-0000-0000000000e1')
  || '/' || (select lead_status_code from public.leads where id = '20000000-0000-0000-0000-0000000000e2'),
  '0/contacted/won',
  'nothing was written: no interaction, neither status moved');

-- =============================================================================================
-- 10-14. ASSIGN_LEAD, THE RULE'S OTHER HALF, STILL ACTS ON THE SAME UNASSIGNED LEADS.
-- =============================================================================================
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-0000000000a3","aal":"aal2"}', true);

select ok(app.has_permission('ASSIGN_LEAD'), 'CONTROL: the branch manager holds ASSIGN_LEAD');

select lives_ok(
  $$select app.record_lead_interaction('20000000-0000-0000-0000-0000000000e1','note','queue triage')$$,
  'POSITIVE CONTROL: ASSIGN_LEAD logs on the same unassigned lead');

select lives_ok(
  $$insert into public.lead_interactions (tenant_id, lead_id, user_id, interaction_type_code, summary)
    values ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-0000000000e1',
            '20000000-0000-0000-0000-000000000013','note','direct insert by the manager')$$,
  '...and by direct DML');

select lives_ok(
  $$select app.advance_lead('20000000-0000-0000-0000-0000000000e1','qualified')$$,
  '...and advances it (non-closure)');

select lives_ok(
  $$select app.convert_lead('20000000-0000-0000-0000-0000000000e2')$$,
  '...and converts the unassigned won lead');

-- =============================================================================================
-- 15-18. THE ASSIGNED HANDLER IS UNAFFECTED.
-- =============================================================================================
select app.assign_lead('20000000-0000-0000-0000-0000000000e3','20000000-0000-0000-0000-000000000011','the employee''s own');
reset role;
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
set local role authenticated;

select lives_ok(
  $$select app.record_lead_interaction('20000000-0000-0000-0000-0000000000e3','phone_call','my own lead')$$,
  'POSITIVE CONTROL: the assigned handler logs on their own lead');

select lives_ok(
  $$select public.record_lead_interaction('20000000-0000-0000-0000-0000000000e3','note','client path',null,gen_random_uuid())$$,
  '...and through the client path');

select lives_ok(
  $$select app.advance_lead('20000000-0000-0000-0000-0000000000e3','qualified')$$,
  '...and advances it (the phone call moved it to contacted)');

reset role;
select set_config('request.jwt.claims', null, true);

select is(
  (select count(*)::int from public.lead_interactions where lead_id = '20000000-0000-0000-0000-0000000000e3' and user_id = '20000000-0000-0000-0000-000000000011'),
  2,
  '...and both of the handler''s interactions persisted');

-- =============================================================================================
-- 19-20. THE CLASS IS PINNED.
-- =============================================================================================
select is(
  (select count(*)::int from pg_proc where prosrc ~ 'v_actor is not null and v_actor = (v_assigned|p_assigned_user_id)'),
  0,
  'no function compares the actor to an assignee that may be NULL without naming the NULL case');

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname in ('require_lead_handler','record_lead_interaction','advance_lead','convert_lead')
      and p.prosrc ~ '(v_assigned|p_assigned_user_id) is not null and v_actor = '),
  4,
  'the four handler checks each name the unassigned case');

select finish();
rollback;
