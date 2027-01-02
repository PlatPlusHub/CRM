-- pgTAP: an invoice, a payment, a supplier payment, a refund, a quotation, a document and a document version are written
-- once however often a form is sent, and a document version is current only when its file is in storage (SPEC-378).
-- ATTACK-CLASSES: TENANT AUTH STATE INPUT BUSINESS
-- DC-3: each of the seven keyed writes replayed with the same key and request returns the first record and writes
--   nothing more; EVERY argument counts, read from the function itself; another member's same key is another request; a
--   mapping cannot be forged onto a record the caller did not create; a null key is the old behaviour.
-- DOC-11: a document whose file has not arrived has no current version and no upload event; a new version leaves the
--   working one in place; only the uploader confirms and only the uploader stores; confirming twice writes once; an older
--   version never replaces a newer one; neither the table door nor an archived document lets a waiting version through;
--   retention never proposes a waiting version. The stored file must have the declared size and type; a member's own
--   INSERT waits like any other; the clock starts at the arrival; a link and a repeat need the right as it is now; a
--   document without its file is in no expiry list, agenda, reminder or list of financial documents. Every door to
--   publication asks what the member may do and see at that moment; unconfirmed bytes are for their sender alone; a
--   repeat is not answered once its record is out of the member's sight.
create extension if not exists pgtap with schema extensions;

begin;
select plan(122);

create function pg_temp.e(p_call text) returns text language plpgsql as $t$
declare v text;
begin
  begin
    execute p_call;
    raise exception using errcode = 'OK257', message = 'SUCCESS';
  exception when others then v := sqlstate || '|' || sqlerrm;
  end;
  return v;
end $t$;
create function pg_temp.as_user(p_sub text) returns void language sql as $a$
  select set_config('request.jwt.claims', json_build_object('sub', p_sub, 'aal', 'aal2')::text, true);
$a$;
-- What the storage service records about an object it received.
create function pg_temp.store(p_version uuid, p_meta jsonb) returns void language sql as $s$
  insert into storage.objects (bucket_id, name, metadata) select 'documents', storage_path, p_meta from public.document_versions where id = p_version;
$s$;
create function pg_temp.pdf(p_size bigint) returns jsonb language sql as $p$ select jsonb_build_object('size', p_size, 'mimetype', 'application/pdf') $p$;
create function pg_temp.id(p_name text) returns uuid language sql as $i$ select current_setting('s257.' || p_name)::uuid $i$;

insert into auth.users (id, email, email_confirmed_at) values
  ('c2570000-0000-0000-0000-0000000000b1','owner-a@spec378.test',now()),
  ('c2570000-0000-0000-0000-0000000000b2','second-a@spec378.test',now()),
  ('c2570000-0000-0000-0000-0000000000b3','owner-b@spec378.test',now());
insert into public.tenants (id, name, slug, status) values
  ('c2570000-0000-0000-0000-00000000000a','Spec378 A','spec378-a','active'),
  ('c2570000-0000-0000-0000-00000000000b','Spec378 B','spec378-b','active');
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t, sp.id, 'active' from public.subscription_plans sp,
  unnest(array['c2570000-0000-0000-0000-00000000000a'::uuid,'c2570000-0000-0000-0000-00000000000b'::uuid]) t
where sp.plan_code='enterprise';
insert into public.branches (id, tenant_id, name, slug) values
  ('c2570000-0000-0000-0000-0000000000e1','c2570000-0000-0000-0000-00000000000a','HQ A','spec378-hq-a'),
  ('c2570000-0000-0000-0000-0000000000e2','c2570000-0000-0000-0000-00000000000b','HQ B','spec378-hq-b');
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ('c2570000-0000-0000-0000-0000000000f1','c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-0000000000e1','sales','Sales A'),
  ('c2570000-0000-0000-0000-0000000000f2','c2570000-0000-0000-0000-00000000000b','c2570000-0000-0000-0000-0000000000e2','sales','Sales B');
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ('c2570000-0000-0000-0000-000000000021','c2570000-0000-0000-0000-00000000000a','Owner A','owner-a@spec378.test',true,'c2570000-0000-0000-0000-0000000000b1'),
  ('c2570000-0000-0000-0000-000000000022','c2570000-0000-0000-0000-00000000000a','Second A','second-a@spec378.test',true,'c2570000-0000-0000-0000-0000000000b2'),
  ('c2570000-0000-0000-0000-000000000023','c2570000-0000-0000-0000-00000000000b','Owner B','owner-b@spec378.test',true,'c2570000-0000-0000-0000-0000000000b3');
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary) values
  ('c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-000000000021','c2570000-0000-0000-0000-0000000000e1','c2570000-0000-0000-0000-0000000000f1',true),
  ('c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-000000000022','c2570000-0000-0000-0000-0000000000e1','c2570000-0000-0000-0000-0000000000f1',true),
  ('c2570000-0000-0000-0000-00000000000b','c2570000-0000-0000-0000-000000000023','c2570000-0000-0000-0000-0000000000e2','c2570000-0000-0000-0000-0000000000f2',true);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select u.tenant_id, u.id, r.id, 'tenant' from public.users u, public.roles r
where u.tenant_id in ('c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-00000000000b') and r.code='owner';
insert into public.customers (id, tenant_id, customer_type_code, full_name, primary_phone) values
  ('c2570000-0000-0000-0000-0000000000d1','c2570000-0000-0000-0000-00000000000a','person','Buyer A','+201000378001');
insert into public.suppliers (id, tenant_id, name, supplier_type_code)
select 'c2570000-0000-0000-0000-0000000000d2','c2570000-0000-0000-0000-00000000000a','Supplier A', code
from public.catalog_values where catalog_type_code='supplier_type' order by code limit 1;
insert into public.leads (id, tenant_id, branch_id, department_id, customer_id, lead_source_code, title, lead_status_code)
values ('c2570000-0000-0000-0000-0000000000d3','c2570000-0000-0000-0000-00000000000a','c2570000-0000-0000-0000-0000000000e1',
        'c2570000-0000-0000-0000-0000000000f1','c2570000-0000-0000-0000-0000000000d1','whatsapp','Trip A','new');

-- Owner A, with a booking to charge.
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
set local role authenticated;
select set_config('s257.booking', public.create_booking(p_customer_id => 'c2570000-0000-0000-0000-0000000000d1', p_title => 'Trip A',
  p_lead_id => 'c2570000-0000-0000-0000-0000000000d3')::text, true);
select set_config('s257.due', public.create_invoice('c2570000-0000-0000-0000-0000000000d1','EGP',9000,pg_temp.id('booking'))::text, true);
select public.issue_invoice(pg_temp.id('due'));

-- The seven writes, each as one request with every argument that has no default.
create temp table w257 (op text primary key, args jsonb, tbl text) on commit drop;
insert into w257 values
  ('create_invoice', jsonb_build_object('p_customer_id','c2570000-0000-0000-0000-0000000000d1','p_currency_code','EGP','p_total_amount',500,'p_booking_id',pg_temp.id('booking')), 'invoices'),
  ('record_payment', jsonb_build_object('p_invoice_id',pg_temp.id('due'),'p_amount',100,'p_payment_method_code','cash'), 'payments'),
  ('record_supplier_payment', jsonb_build_object('p_supplier_id','c2570000-0000-0000-0000-0000000000d2','p_amount',70,'p_currency_code','EGP','p_payment_method_code','cash'), 'payments'),
  ('record_refund', jsonb_build_object('p_customer_id','c2570000-0000-0000-0000-0000000000d1','p_amount',30,'p_currency_code','EGP',
     'p_refund_reason_code','customer_cancelled','p_booking_id',pg_temp.id('booking')), 'refunds'),
  ('create_quotation', jsonb_build_object('p_customer_id','c2570000-0000-0000-0000-0000000000d1','p_currency_code','EGP','p_lead_id','c2570000-0000-0000-0000-0000000000d3'), 'quotations'),
  ('upload_document', jsonb_build_object('p_document_type_code','contract','p_title','Terms','p_file_name','terms.pdf','p_file_type_code','pdf','p_link_target_type','booking','p_link_target_id',pg_temp.id('booking')), 'documents'),
  ('add_document_version', jsonb_build_object('p_document_id',null,'p_file_name','terms-2.pdf','p_file_type_code','pdf'), 'document_versions');

-- One call of a public function from its arguments: `p_other` names one argument to send with another value.
create function pg_temp.call(p_op text, p_args jsonb, p_key uuid, p_other text default null) returns uuid language plpgsql as $c$
declare v_list text; v_id uuid;
begin
  select string_agg(format('%I => %s', a.name, case
           when a.name = 'p_idempotency_key' then coalesce(quote_literal(p_key) || '::uuid', 'null')
           when a.name = p_other then case a.type
             when 'uuid' then quote_literal(gen_random_uuid()) || '::uuid'
             when 'text' then quote_literal(coalesce(p_args ->> a.name, '') || 'x')
             when 'boolean' then 'true'
             when 'date' then quote_literal(current_date + 1500) || '::date'
             when 'timestamp with time zone' then quote_literal(date_trunc('day', now()) + interval '1500 days') || '::timestamptz'
             else (coalesce((p_args ->> a.name)::numeric, 0) + 1)::text || '::' || a.type end
           else quote_nullable(p_args ->> a.name) || '::' || a.type end), ', ')
    into v_list
  from (select unnest(p.proargnames) as name, format_type(unnest(p.proargtypes::oid[]), null) as type
          from pg_proc p where p.oid = ('public.' || p_op)::regproc) a
  where a.name in ('p_idempotency_key', p_other) or p_args ? a.name;
  execute format('select public.%I(%s)', p_op, v_list) into v_id;
  return v_id;
end $c$;
create function pg_temp.rows_of(p_tbl text) returns bigint language plpgsql as $r$
declare v bigint; begin execute format('select count(*) from public.%I', p_tbl) into v; return v; end $r$;
create function pg_temp.key(p_op text) returns uuid language sql as $k$ select md5('s257' || p_op)::uuid $k$;

select set_config('s257.doc', pg_temp.call('upload_document', args, gen_random_uuid())::text, true) from w257 where op='upload_document';
update w257 set args = args || jsonb_build_object('p_document_id', pg_temp.id('doc')) where op='add_document_version';

create temp table r257 (op text, first uuid, again uuid, before bigint, after bigint, other text) on commit drop;
do $d$
declare w record; v_first uuid; v_again uuid; v_before bigint; v_after bigint; v_missed text; a record;
begin
  for w in select * from w257 order by op loop
    v_first := pg_temp.call(w.op, w.args, pg_temp.key(w.op));
    v_before := pg_temp.rows_of(w.tbl);
    v_again := pg_temp.call(w.op, w.args, pg_temp.key(w.op));
    v_after := pg_temp.rows_of(w.tbl);
    v_missed := '';
    for a in select unnest(p.proargnames) as name from pg_proc p where p.oid = ('public.' || w.op)::regproc loop
      continue when a.name = 'p_idempotency_key';
      begin
        perform pg_temp.call(w.op, w.args, pg_temp.key(w.op), a.name);
        v_missed := v_missed || a.name || ' ';
      exception when others then
        if sqlerrm <> 'idempotency key reused with a different request' or sqlstate <> '22023' then v_missed := v_missed || a.name || '(' || sqlerrm || ') '; end if;
      end;
    end loop;
    insert into r257 values (w.op, v_first, v_again, v_before, v_after, v_missed);
  end loop;
end $d$;
select is(again, first, 'DC-3: ' || op || ' sent again returns the first record') from r257 order by op;
select is(after, before, 'DC-3: ' || op || ' sent again writes nothing more') from r257 order by op;
select is(other, '', 'DC-3: ' || op || ' with any one argument changed is refused, for every argument') from r257 order by op;
select isnt(pg_temp.call(op, args, null), pg_temp.call(op, args, null), 'DC-3: ' || op || ' without a key writes each time') from w257 where op in ('record_payment','record_refund') order by op;
select is((select count(*) from public.payment_allocations where payment_id = (select first from r257 where op='record_payment')), 1::bigint,
  'DC-3: the replayed payment is allocated once');

-- The second member of tenant A sends the same key: it is that member's own request.
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select isnt(pg_temp.call('record_refund', args, pg_temp.key('record_refund')), (select first from r257 where op='record_refund'),
  'DC-3: another member''s same key is another request') from w257 where op='record_refund';
select is(pg_temp.e(format('select app.record_idempotency_key(%L, gen_random_uuid(), repeat(''a'', 64), %L)', op, first)),
  '22023|idempotency result is not a record you created', 'DC-3: ' || op || ' cannot be mapped onto a colleague''s record') from r257 order by op;

-- Owner A again: a document without its file.
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
select set_config('s257.d1', (select first from r257 where op='upload_document')::text, true);
select set_config('s257.v1', (select id from public.document_versions where document_id = pg_temp.id('d1'))::text, true);
select results_eq($$select d.current_version_id is null, v.awaiting_file, v.is_current from public.documents d join public.document_versions v on v.document_id = d.id where d.id = pg_temp.id('d1')$$,
  $$values (true, true, false)$$, 'DOC-11: a document whose file has not arrived has no current version');
select is(public.confirm_document_file(pg_temp.id('v1')), 'waiting', 'DOC-11: without a file the answer is waiting');
reset role;
select is((select count(*) from public.events where entity_id = pg_temp.id('d1') and event_type_code = 'document_uploaded'), 0::bigint,
  'DOC-11: no upload is recorded before the file arrives');
select matches(pg_temp.e($$update public.document_versions set is_current = true where id = pg_temp.id('v1')$$),
  '^23514\|.*document_versions_awaiting_is_not_current', 'DOC-11: not even the owner of the tables makes a waiting version current');
set local role authenticated;
select is(pg_temp.e($$update public.document_versions set awaiting_file = false where id = pg_temp.id('v1')$$),
  '23514|the file of this version is not in storage', 'DOC-11: the table door refuses a version without its file');
select is(pg_temp.e($$update public.document_versions set is_current = true where id = pg_temp.id('v1')$$),
  '42501|a document version is published only by app.confirm_document_file', 'DOC-11: a waiting version cannot be made current');
select is(pg_temp.e($$update public.document_versions set is_current = true, awaiting_file = false where id = pg_temp.id('v1')$$),
  '42501|a document version is published only by app.confirm_document_file', 'DOC-11: nor both at once');

-- Only the uploader stores and confirms.
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select matches(pg_temp.e($$select pg_temp.store(pg_temp.id('v1'), pg_temp.pdf(10))$$),
  '^42501\|', 'DOC-11: a colleague who may read the document cannot store its file');
select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v1'))$$), 'it is not yours', 'DOC-11: a colleague cannot confirm the upload');
select is(pg_temp.e($$update public.document_versions set awaiting_file = false where id = pg_temp.id('v1')$$),
  '42501|the upload is not in your tenant, or it is not yours', 'DOC-11: nor at the table door');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b3');
select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v1'))$$), 'not in your tenant', 'DOC-11: another company cannot confirm the upload');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
select lives_ok($$select pg_temp.store(pg_temp.id('v1'), pg_temp.pdf(10))$$,
  'DOC-11: the uploader stores the file at the version''s own path');
create function pg_temp.bytes(p_name text) returns bigint language sql as $b$
  select count(*) from storage.objects o join public.document_versions v on v.storage_path = o.name where v.id = pg_temp.id(p_name);
$b$;
select is(pg_temp.bytes('v1'), 1::bigint, 'DOC-11: the sender reads the bytes before they are confirmed');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select is(pg_temp.bytes('v1'), 0::bigint, 'DOC-11: a colleague who may read the document does not');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
select is(public.confirm_document_file(pg_temp.id('v1')), 'current', 'DOC-11: once the file is there the version is current');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select is(pg_temp.bytes('v1'), 1::bigint, 'DOC-11: once confirmed the colleague reads them');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
select is(public.confirm_document_file(pg_temp.id('v1')), 'current', 'DOC-11: asked again the answer is the same');
select is((select current_version_id from public.documents where id = pg_temp.id('d1')), pg_temp.id('v1'), 'DOC-11: the document points at the arrived version');
select is(pg_temp.e($$update public.document_versions set is_current = false, awaiting_file = true where id = pg_temp.id('v1')$$),
  '42501|a document version is published only by app.confirm_document_file', 'DOC-11: an arrived version cannot go back to waiting');

-- A new version leaves the working one in place until its file arrives, and an older one never replaces a newer one.
select set_config('s257.v2', public.add_document_version(pg_temp.id('d1'), 'two.pdf', 'pdf', 20)::text, true);
select set_config('s257.v3', public.add_document_version(pg_temp.id('d1'), 'three.pdf', 'pdf', 30)::text, true);
select is(public.confirm_document_file(pg_temp.id('v2')), 'waiting', 'DOC-11: a new version without its file waits');
select is((select current_version_id from public.documents where id = pg_temp.id('d1')), pg_temp.id('v1'), 'DOC-11: the working version stays while the new one waits');
select pg_temp.store(pg_temp.id('v2'), pg_temp.pdf(20));
select pg_temp.store(pg_temp.id('v3'), pg_temp.pdf(30));
select is(public.confirm_document_file(pg_temp.id('v3')), 'current', 'DOC-11: the newest arrived version becomes current');
select is(public.confirm_document_file(pg_temp.id('v2')), 'earlier', 'DOC-11: a version confirmed after a newer one stays history');
select results_eq($$select version_number, is_current, awaiting_file from public.document_versions where document_id = pg_temp.id('d1') order by 1$$,
  $$values (1, false, false), (2, false, false), (3, true, false)$$, 'DOC-11: one current version, none waiting');
reset role;
select results_eq($$select event_type_code, count(*), count(*) filter (where payload ? 'overtaken') from public.events where entity_id = pg_temp.id('d1') and event_type_code in ('document_uploaded','document_version_created') group by 1 order by 1$$,
  $$values ('document_uploaded'::text, 1::bigint, 0::bigint), ('document_version_created'::text, 2::bigint, 1::bigint)$$, 'DOC-11: each file that arrived is recorded once, and the overtaken one says so');
set local role authenticated;

-- The stored file must be the declared one: its size and its type, as the storage service measured them.
select set_config('s257.doc2', pg_temp.call('upload_document', args || jsonb_build_object('p_title','Files','p_file_size',50,'p_expires_at',date_trunc('day', now()) + interval '1600 days'), gen_random_uuid())::text, true) from w257 where op='upload_document';
create temp table f257 (n int, what text, ext text, size bigint, meta jsonb, answer text) on commit drop;
insert into f257 values
  (1, 'another size', 'pdf', 50, '{"size":51,"mimetype":"application/pdf"}', 'refused'),
  (2, 'another type', 'pdf', 50, '{"size":50,"mimetype":"image/png"}', 'refused'),
  (3, 'no size recorded', 'pdf', 50, '{"mimetype":"application/pdf"}', 'refused'),
  (4, 'no type recorded', 'pdf', 50, '{"size":50}', 'refused'),
  (5, 'nothing recorded', 'pdf', 50, null, 'refused'),
  (6, 'a jpg photo', 'jpg', 50, '{"size":50,"mimetype":"image/jpeg"}', 'current'),
  (7, 'a jpeg photo', 'jpeg', 50, '{"size":50,"mimetype":"image/jpeg"}', 'current'),
  (8, 'a png picture', 'png', 50, '{"size":50,"mimetype":"image/png"}', 'current'),
  (9, 'a webp picture', 'webp', 50, '{"size":50,"mimetype":"image/webp"}', 'current'),
  (10, 'a type with parameters', 'pdf', 50, '{"size":50,"mimetype":"application/pdf; charset=binary"}', 'current');
create temp table g257 (n int, what text, answer text, got text) on commit drop;
do $g$
declare f record; v uuid; r text;
begin
  for f in select * from f257 order by n loop
    v := public.add_document_version(pg_temp.id('doc2'), 'f.' || f.ext, f.ext, f.size);
    perform pg_temp.store(v, f.meta);
    begin r := public.confirm_document_file(v);
    exception when others then r := case when sqlstate = '23514' and sqlerrm = 'the stored file is not the one this version describes' then 'refused' else sqlerrm end;
    end;
    insert into g257 values (f.n, f.what, f.answer, r);
  end loop;
end $g$;
select is(got, answer, 'DOC-11: the stored file is compared with the declared one: ' || what) from g257 order by n;
select is(pg_temp.e($$update public.document_versions set file_size = 51 where document_id = pg_temp.id('doc2') and version_number = 2$$),
  '42501|a document version''s identity is immutable: add a new version instead of rewriting one', 'DOC-11: the declared size cannot be rewritten to fit');
select set_config('s257.door', public.add_document_version(pg_temp.id('doc2'), 'door.pdf', 'pdf', 50)::text, true);
select pg_temp.store(pg_temp.id('door'), pg_temp.pdf(51));
select is(pg_temp.e($$update public.document_versions set awaiting_file = false where id = pg_temp.id('door')$$),
  '23514|the stored file is not the one this version describes', 'DOC-11: the table door compares the file too');

-- The table door: a member's own row waits, whatever it claims.
with n as (insert into public.document_versions (tenant_id, document_id, file_name, file_type_code, is_current, awaiting_file)
  select tenant_id, id, 'direct.pdf', 'pdf', true, false from public.documents where id = pg_temp.id('d1') returning id)
select set_config('s257.direct', id::text, true) from n;
select results_eq($$select is_current, awaiting_file from public.document_versions where id = pg_temp.id('direct')$$, $$values (false, true)$$,
  'DOC-11: a version written at the table door waits for its file');
select is((select current_version_id from public.documents where id = pg_temp.id('d1')), pg_temp.id('v3'), 'DOC-11: and the working version stays');

-- A member sends a new version of a colleague's document; it is made confidential before that file is confirmed.
select set_config('s257.shared', pg_temp.call('upload_document', args || '{"p_title":"Shared"}'::jsonb, gen_random_uuid())::text, true) from w257 where op='upload_document';
select set_config('s257.s1', (select id from public.document_versions where document_id = pg_temp.id('shared'))::text, true);
select pg_temp.store(pg_temp.id('s1'), pg_temp.pdf(10));
select public.confirm_document_file(pg_temp.id('s1'));
reset role;
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select 'c2570000-0000-0000-0000-00000000000a', 'c2570000-0000-0000-0000-000000000022', id, 'deny', 'Spec378'
from public.permissions where key in ('VIEW_ALL_BRANCHES','VIEW_FINANCIAL_DOCUMENTS');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
set local role authenticated;
select set_config('s257.s2', public.add_document_version(pg_temp.id('shared'), 's2.pdf', 'pdf', 10, pg_temp.key('shared'))::text, true);
select pg_temp.store(pg_temp.id('s2'), pg_temp.pdf(10));
select ok(pg_temp.id('shared') = any (app.documents_awaiting_file()), 'DOC-11: a colleague who sees the document is told that a version waits');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
update public.documents set is_confidential = true where id = pg_temp.id('shared');
select ok(pg_temp.id('shared') = any (app.documents_awaiting_file()), 'DOC-11: who still sees the confidential document is told, though another sent the version');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select is((select count(*) from public.documents where id = pg_temp.id('shared')), 0::bigint, 'DOC-11: the confidential document is out of the colleague''s sight');
select ok(not pg_temp.id('shared') = any (app.documents_awaiting_file()), 'DOC-11: and no longer says to them that a version waits, their own included');
select is(pg_temp.e($$select public.confirm_document_file(pg_temp.id('s2'))$$), 'P0001|the upload is not in your tenant, or it is not yours',
  'DOC-11: who can no longer see the document does not change the file others open');
select is(pg_temp.e($$select public.add_document_version(pg_temp.id('shared'), 's2.pdf', 'pdf', 10, pg_temp.key('shared'))$$),
  '42501|the record this request made is no longer visible to you', 'DC-3: nor is told again which version it was');
update public.document_versions set awaiting_file = false where id = pg_temp.id('s2');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
select is((select current_version_id from public.documents where id = pg_temp.id('shared')), pg_temp.id('s1'), 'DOC-11: and the table door changed nothing');
update public.documents set is_confidential = false where id = pg_temp.id('shared');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select is(public.confirm_document_file(pg_temp.id('s2')), 'current', 'DOC-11: visible again, the same upload is confirmed');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');

-- A document whose first file has not arrived is not one to act on yet.
select set_config('s257.bill', pg_temp.call('upload_document', args || '{"p_title":"Bill","p_document_type_code":"invoice"}'::jsonb, gen_random_uuid())::text, true) from w257 where op='upload_document';
select is((select count(*) from app.financial_documents() where document_id = pg_temp.id('bill')), 0::bigint, 'DOC-11: a financial document without its file is not listed');
select pg_temp.store(id, pg_temp.pdf(10)) from public.document_versions where document_id = pg_temp.id('bill');
select public.confirm_document_file(id) from public.document_versions where document_id = pg_temp.id('bill');
select is((select count(*) from app.financial_documents() where document_id = pg_temp.id('bill')), 1::bigint, 'DOC-11: and is once it arrived');
select set_config('s257.soon', pg_temp.call('upload_document', args || jsonb_build_object('p_title', 'Soon', 'p_expires_at', now() + interval '3 days'), gen_random_uuid())::text, true) from w257 where op='upload_document';
create function pg_temp.seen() returns text language sql as $n$
  select concat_ws(' ', (select count(*) from app.expiring_documents(30) where document_id = pg_temp.id('soon')),
    (select count(*) from app.staff_agenda(current_date, current_date + 10) where entity_id = pg_temp.id('soon')));
$n$;
select is(pg_temp.seen(), '0 0', 'DOC-11: a document without its file is in no expiry list and no agenda');
select ok(pg_temp.id('soon') = any (app.documents_awaiting_file()), 'DOC-11: the document says that it waits');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b2');
select is((select count(*) from public.documents where id = pg_temp.id('soon')) || ' ' || pg_temp.seen(), '1 0 0', 'DOC-11: nor in those of a colleague who sees the document');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b3');
select is(app.documents_awaiting_file(), '{}'::uuid[], 'DOC-11: and says nothing to another company');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000ff');
select is(app.documents_awaiting_file(), '{}'::uuid[], 'DOC-11: nor to a login that is no member');
select set_config('request.jwt.claims', '', true);
select is(app.documents_awaiting_file(), '{}'::uuid[], 'DOC-11: nor to a session without a login');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
reset role;
select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 0::bigint, 'DOC-11: nor in the reminders');
-- The clock: the upload was announced nine days ago and its file arrives now.
select set_config('request.jwt.claims', '', true);
update public.document_versions set uploaded_at = now() - interval '9 days' where document_id = pg_temp.id('soon');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
set local role authenticated;
select pg_temp.store(id, pg_temp.pdf(60)) from public.document_versions where document_id = pg_temp.id('soon');
select is(public.confirm_document_file(id), 'current', 'DOC-11: the late file is confirmed') from public.document_versions where document_id = pg_temp.id('soon');
select is((select uploaded_at from public.document_versions where document_id = pg_temp.id('soon')), now(), 'DOC-11: the retention clock starts when the file arrives');
select ok(not pg_temp.id('soon') = any (app.documents_awaiting_file()), 'DOC-11: and the document waits no more');
select is(pg_temp.seen(), '1 1', 'DOC-11: the arrived document is in the expiry list and the agenda');
reset role;
select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 1::bigint, 'DOC-11: and in the reminders');
set local role authenticated;
-- A newer version that still waits takes nothing out of the lists: the earlier version stays the document.
select public.add_document_version(pg_temp.id(k), 'newer.pdf', 'pdf', 70) from unnest(array['soon', 'bill']) k;
select is(concat_ws(' ', pg_temp.id('soon') = any (app.documents_awaiting_file()), pg_temp.id('bill') = any (app.documents_awaiting_file()), pg_temp.seen(),
  (select count(*) from app.financial_documents() where document_id = pg_temp.id('bill'))), 't t 1 1 1', 'DOC-11: a document whose newer version waits stays in all three lists');
reset role;
select is((select count(*) from app.reminders_due() where entity_id = pg_temp.id('soon')), 1::bigint, 'DOC-11: and in the reminders, once');
set local role authenticated;

-- An archived document takes no waiting version, and retention leaves a waiting version alone.
select set_config('s257.v4', public.add_document_version(pg_temp.id('d1'), 'four.pdf', 'pdf', 40)::text, true);
reset role;
insert into public.document_retention_policies (tenant_id, document_type_code, retention_days) values ('c2570000-0000-0000-0000-00000000000a', 'contract', 1);
select set_config('request.jwt.claims', '', true);
update public.document_versions set uploaded_at = now() - interval '9 days' where document_id = pg_temp.id('d1');
select app.reconcile_document_storage();
select results_eq($$select v.version_number from public.document_storage_findings f join public.document_versions v on v.id = f.document_version_id
  where f.finding_type_code = 'retention_expired' and v.document_id = pg_temp.id('d1') order by 1$$, $$values (1), (2)$$,
  'DOC-11: retention proposes the replaced versions, never a waiting one');
select pg_temp.store(pg_temp.id('v4'), pg_temp.pdf(40));
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
set local role authenticated;
select public.archive_document(pg_temp.id('d1'), 'Spec378 closed');
select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v4'))$$), 'cannot add a version to an archived document', 'DOC-11: an archived document takes no waiting version');

-- A repeat is answered from the record itself, so a member from whom the record is hidden gets no answer.
reset role;
do $h$ declare x text; begin
  for x in select distinct tbl from w257 loop execute format('create policy hide257 on public.%I as restrictive for select to authenticated using (false)', x); end loop;
end $h$;
set local role authenticated;
select is(pg_temp.e(format('select pg_temp.call(%L, %L::jsonb, pg_temp.key(%L))', op, args, op)),
  '42501|the record this request made is no longer visible to you', 'DC-3: ' || op || ' gives no earlier answer about a record out of sight') from w257 order by op;
reset role;
do $h$ declare x text; begin
  for x in select distinct tbl from w257 loop execute format('drop policy hide257 on public.%I', x); end loop;
end $h$;
set local role authenticated;

-- The second factor is asked again too: the link and the earlier answer are not for a session without it.
select set_config('s257.v5', public.add_document_version(pg_temp.id('doc2'), 'late.pdf', 'pdf', 70)::text, true);
select set_config('request.jwt.claims', '{"sub":"c2570000-0000-0000-0000-0000000000b1","aal":"aal1"}', true);
select matches(pg_temp.e($$select pg_temp.store(pg_temp.id('v5'), pg_temp.pdf(70))$$), '^42501\|', 'DOC-11: without the second factor no file is stored');
select matches(pg_temp.e(format('select pg_temp.call(%L, %L::jsonb, pg_temp.key(%L))', op, args, op)), '^42501\|multi-factor', 'DC-3: nor is an earlier answer given') from w257 where op = 'record_payment';
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
-- The right is asked again: a member who lost it after starting gets no link and no earlier answer.
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.user_permission_grants (tenant_id, user_id, permission_id, effect, reason)
select 'c2570000-0000-0000-0000-00000000000a', 'c2570000-0000-0000-0000-000000000021', id, 'deny', 'Spec378'
from public.permissions where key in ('CREATE_DOCUMENT_VERSION','UPLOAD_DOCUMENT','CREATE_INVOICE','RECORD_PAYMENT','RECORD_REFUND','CREATE_QUOTATION');
select pg_temp.as_user('c2570000-0000-0000-0000-0000000000b1');
set local role authenticated;
select is((select count(*) from public.document_versions where id = pg_temp.id('v5')), 1::bigint, 'DOC-11: the member still reads the document');
select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v5'))$$), '^42501\|', 'DOC-11: a waiting upload is not answered without the right');
select matches(pg_temp.e($$select public.confirm_document_file(pg_temp.id('v3'))$$), '^42501\|', 'DOC-11: nor an arrived one');
select matches(pg_temp.e($$select pg_temp.store(pg_temp.id('v5'), pg_temp.pdf(70))$$), '^42501\|.*row-level security', 'DOC-11: without the right no file is stored');
select matches(pg_temp.e(format('select pg_temp.call(%L, %L::jsonb, pg_temp.key(%L))', op, args, op)), '^42501\|', 'DC-3: ' || op || ' gives no earlier answer to a member who lost the right') from w257 order by op;
reset role;

select results_eq($$select p.proname::text collate "C", pg_get_function_identity_arguments(p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace
    and (p.proname::text = 'confirm_document_file' or p.proname::text in (select op from w257)) order by 1$$,
  $$values
    ('add_document_version'::text collate "C", 'p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint, p_idempotency_key uuid'::text),
    ('confirm_document_file', 'p_version_id uuid'),
    ('create_invoice', 'p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid, p_booking_item_id uuid, p_invoice_date date, p_due_date date, p_idempotency_key uuid'),
    ('create_quotation', 'p_customer_id uuid, p_currency_code text, p_lead_id uuid, p_valid_until timestamp with time zone, p_quotation_number text, p_idempotency_key uuid'),
    ('record_payment', 'p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid, p_financial_account_id uuid, p_exchange_rate_id uuid'),
    ('record_refund', 'p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text, p_booking_id uuid, p_original_payment_id uuid, p_idempotency_key uuid'),
    ('record_supplier_payment', 'p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text, p_booking_id uuid, p_paid_at timestamp with time zone, p_reference_number text, p_idempotency_key uuid, p_financial_account_id uuid, p_exchange_rate_id uuid'),
    ('upload_document', 'p_document_type_code text, p_title text, p_file_name text, p_file_type_code text, p_link_target_type text, p_link_target_id uuid, p_file_size bigint, p_expires_at timestamp with time zone, p_is_confidential boolean, p_idempotency_key uuid')$$, 'DC-3: the public doors keep exactly these arguments');
select ok((select prosecdef and prorettype = 'trigger'::regtype and not has_function_privilege('anon', oid, 'execute') and not has_function_privilege('authenticated', oid, 'execute')
    and (select count(*) = 1 from pg_trigger where tgfoid = p.oid and tgrelid = 'public.document_versions'::regclass and tgenabled = 'O') from pg_proc p where oid = 'app.publish_document_version'::regproc),
  'DOC-11: a version is published by one trigger that runs as its owner and that nobody can call');
select ok((select bool_and(has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute') and not p.prosecdef)
           and count(*) = 15
           from pg_proc p where p.oid in (select ('public.' || op)::regproc from w257 union select ('app.' || op || '_once')::regproc from w257
             union select 'public.confirm_document_file'::regproc)), 'DC-3, DOC-11: the doors are open to members only and run under their own rights');
select ok((select not prosecdef and proconfig = array['search_path=""'] and has_function_privilege('authenticated', oid, 'execute') and not has_function_privilege('anon', oid, 'execute')
    from pg_proc where oid = 'app.documents_awaiting_file'::regproc), 'DOC-11: which documents wait is asked by members only, under their own row rules');
-- These run under the member's row rules too: one more table with nested rules triples the work of planning them.
select is((select count(*) from pg_proc where oid in ('app.staff_agenda'::regproc, 'app.expiring_documents'::regproc, 'app.financial_documents'::regproc)
    and prosrc ~ '\(select app\.documents_awaiting_file\(\)\)' and prosrc !~ 'document_versions'), 3::bigint,
  'DOC-11: the member''s lists ask it once each, and do not read the versions table themselves');

select * from finish();
rollback;
