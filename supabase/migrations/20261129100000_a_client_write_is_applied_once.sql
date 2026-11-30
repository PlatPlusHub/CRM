-- FE-3: a client write is applied once, and a customer's credit ceiling is read only through its door.
--
-- FOUND / MEASURED (local stack at f8fac95, 277 migrations):
--   * DC-2: `public.create_lead` and `public.record_lead_interaction` are the two writes the FE-3
--     screens send. A browser retry, a double submit or a replayed request calls the RPC again and
--     writes a second lead or a second interaction: neither carries any request identity, so the
--     server cannot tell a retry from a new request.
--   * CUST-18: `authenticated` holds table-level SELECT on `public.customers`, so any member
--     whose role passes the row policy reads `credit_limit_amount` and `credit_limit_currency_code`
--     directly, beside `public.customer_credit`, which returns them only under
--     VIEW_FINANCIAL_DOCUMENTS. Holder parity of the two charges (MANAGE_CUSTOMER_CREDIT and
--     VIEW_FINANCIAL_DOCUMENTS) was read for the system roles: ceo, finance_manager and owner hold
--     both, so the column revoke removes no read a system role was meant to have.
--
-- THE SHAPE. One append-only table, `idempotency_keys`, keyed by (tenant, user, key), records which
-- result a client key produced and a digest of the request that produced it. Two SECURITY DEFINER
-- helpers with no tenant argument own every write to it: `claim_idempotency_key` takes a transaction
-- advisory lock on the caller's (tenant, user, key), refuses a key reused with a different operation
-- or request (22023), and returns the earlier result or null; `record_idempotency_key` records a
-- result only when the caller's own tenant holds it under the caller's own attribution, so a forged
-- mapping cannot point a key at another member's row. Two invoker functions, `create_lead_once` and
-- `record_lead_interaction_once`, wrap the unchanged `app.create_lead` and
-- `app.record_lead_interaction`: a null key calls the original exactly as before; a key returns the
-- earlier result, or calls the original and records it, in the caller's own transaction. The public
-- wrappers keep their names and gain `p_idempotency_key uuid default null` as the last argument, so
-- every existing named-argument call is unchanged. The customers fix is the supplier pattern of
-- 202607059200: table SELECT is replaced by a column grant of every column except the two credit
-- columns, derived from the catalog so no other column changes.
--
-- DERIVED: the table is a tenant table like any other -- RLS on, a tenant-and-user read policy, the
-- subscription write gate, `app.forbid_mutation` for UPDATE and DELETE on every door -- and no table
-- privilege for `anon` or `authenticated`, so the helpers are its only writers.
--
-- NOT CHANGED: `app.create_lead`, `app.record_lead_interaction` and every other function body; every
-- other grant, policy, trigger and permission charge; UPDATE on `public.customers` (the credit
-- ceiling is still written through its own door); `public.customer_credit`.

create table public.idempotency_keys (
    tenant_id uuid not null references public.tenants(id) on delete restrict,
    user_id uuid not null,
    idempotency_key uuid not null,
    operation_code text not null check (operation_code in ('create_lead', 'record_lead_interaction')),
    request_digest text not null check (request_digest ~ '^[0-9a-f]{64}$'),
    result_id uuid not null,
    created_at timestamptz not null default now(),
    primary key (tenant_id, user_id, idempotency_key),
    foreign key (tenant_id, user_id) references public.users(tenant_id, id) on delete restrict
);

alter table public.idempotency_keys enable row level security;
revoke all on public.idempotency_keys from anon, authenticated;

create policy scope_isolation on public.idempotency_keys
    for select to authenticated
    using (tenant_id = (select app.current_tenant_id()) and user_id = (select app.current_user_id()));

create trigger idempotency_keys_append_only
    before update or delete on public.idempotency_keys
    for each row execute function app.forbid_mutation();

create trigger idempotency_keys_enforce_subscription_write_gate
    before insert or delete or update on public.idempotency_keys
    for each row execute function app.enforce_subscription_write_gate();

create or replace function app.claim_idempotency_key(p_operation_code text, p_idempotency_key uuid, p_request_digest text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_user uuid := app.current_user_id();
    v_row record;
begin
    if v_tenant is null or v_user is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_idempotency_key is null then
        raise exception 'idempotency key is required' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(v_tenant::text || ':' || v_user::text || ':' || p_idempotency_key::text, 0));
    select k.operation_code, k.request_digest, k.result_id into v_row
    from public.idempotency_keys k
    where k.tenant_id = v_tenant and k.user_id = v_user and k.idempotency_key = p_idempotency_key;
    if not found then
        return null;
    end if;
    if v_row.operation_code is distinct from p_operation_code or v_row.request_digest is distinct from p_request_digest then
        raise exception 'idempotency key reused with a different request' using errcode = '22023';
    end if;
    return v_row.result_id;
end;
$function$;

create or replace function app.record_idempotency_key(p_operation_code text, p_idempotency_key uuid, p_request_digest text, p_result_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_tenant uuid := app.current_tenant_id();
    v_user uuid := app.current_user_id();
begin
    if v_tenant is null or v_user is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_operation_code = 'create_lead' then
        if not exists (select 1 from public.leads l
                        where l.id = p_result_id and l.tenant_id = v_tenant and l.created_by = v_user) then
            raise exception 'idempotency result is not a lead you created' using errcode = '22023';
        end if;
    elsif p_operation_code = 'record_lead_interaction' then
        if not exists (select 1 from public.lead_interactions i
                        where i.id = p_result_id and i.tenant_id = v_tenant and i.user_id = v_user) then
            raise exception 'idempotency result is not an interaction you recorded' using errcode = '22023';
        end if;
    else
        raise exception 'unknown idempotency operation: %', p_operation_code using errcode = '22023';
    end if;
    insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
    values (v_tenant, v_user, p_idempotency_key, p_operation_code, p_request_digest, p_result_id);
end;
$function$;

revoke execute on function app.claim_idempotency_key(text, uuid, text) from public;
revoke execute on function app.record_idempotency_key(text, uuid, text, uuid) from public;
grant execute on function app.claim_idempotency_key(text, uuid, text) to authenticated;
grant execute on function app.record_idempotency_key(text, uuid, text, uuid) to authenticated;

create or replace function app.create_lead_once(
    p_branch_id uuid, p_department_id uuid, p_lead_source_code text, p_title text,
    p_priority_code text default null, p_requested_service_type_code text default null,
    p_customer_id uuid default null, p_customer_phone text default null, p_customer_name text default null,
    p_expected_value numeric default null, p_source_payload jsonb default null,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is null then
        return app.create_lead(p_branch_id => p_branch_id, p_department_id => p_department_id,
            p_lead_source_code => p_lead_source_code, p_title => p_title, p_priority_code => p_priority_code,
            p_requested_service_type_code => p_requested_service_type_code, p_customer_id => p_customer_id,
            p_customer_phone => p_customer_phone, p_customer_name => p_customer_name,
            p_expected_value => p_expected_value, p_source_payload => p_source_payload);
    end if;
    v_digest := encode(sha256(convert_to(jsonb_build_array(
        p_branch_id, p_department_id, p_lead_source_code, p_title, p_priority_code,
        p_requested_service_type_code, p_customer_id, p_customer_phone, p_customer_name,
        p_expected_value, p_source_payload)::text, 'UTF8')), 'hex');
    v_result := app.claim_idempotency_key('create_lead', p_idempotency_key, v_digest);
    if v_result is not null then
        return v_result;
    end if;
    v_result := app.create_lead(p_branch_id => p_branch_id, p_department_id => p_department_id,
        p_lead_source_code => p_lead_source_code, p_title => p_title, p_priority_code => p_priority_code,
        p_requested_service_type_code => p_requested_service_type_code, p_customer_id => p_customer_id,
        p_customer_phone => p_customer_phone, p_customer_name => p_customer_name,
        p_expected_value => p_expected_value, p_source_payload => p_source_payload);
    perform app.record_idempotency_key('create_lead', p_idempotency_key, v_digest, v_result);
    return v_result;
end;
$function$;

create or replace function app.record_lead_interaction_once(
    p_lead_id uuid, p_interaction_type_code text, p_summary text default null, p_metadata jsonb default null,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is null then
        return app.record_lead_interaction(p_lead_id => p_lead_id, p_interaction_type_code => p_interaction_type_code,
            p_summary => p_summary, p_metadata => p_metadata);
    end if;
    v_digest := encode(sha256(convert_to(jsonb_build_array(
        p_lead_id, p_interaction_type_code, p_summary, p_metadata)::text, 'UTF8')), 'hex');
    v_result := app.claim_idempotency_key('record_lead_interaction', p_idempotency_key, v_digest);
    if v_result is not null then
        return v_result;
    end if;
    v_result := app.record_lead_interaction(p_lead_id => p_lead_id, p_interaction_type_code => p_interaction_type_code,
        p_summary => p_summary, p_metadata => p_metadata);
    perform app.record_idempotency_key('record_lead_interaction', p_idempotency_key, v_digest, v_result);
    return v_result;
end;
$function$;

revoke execute on function app.create_lead_once(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) from public;
revoke execute on function app.record_lead_interaction_once(uuid, text, text, jsonb, uuid) from public;
grant execute on function app.create_lead_once(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) to authenticated;
grant execute on function app.record_lead_interaction_once(uuid, text, text, jsonb, uuid) to authenticated;

drop function public.create_lead(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb);
drop function public.record_lead_interaction(uuid, text, text, jsonb);

create function public.create_lead(
    p_branch_id uuid, p_department_id uuid, p_lead_source_code text, p_title text,
    p_priority_code text default null, p_requested_service_type_code text default null,
    p_customer_id uuid default null, p_customer_phone text default null, p_customer_name text default null,
    p_expected_value numeric default null, p_source_payload jsonb default null,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select app.create_lead_once(p_branch_id => p_branch_id, p_department_id => p_department_id, p_lead_source_code => p_lead_source_code, p_title => p_title, p_priority_code => p_priority_code, p_requested_service_type_code => p_requested_service_type_code, p_customer_id => p_customer_id, p_customer_phone => p_customer_phone, p_customer_name => p_customer_name, p_expected_value => p_expected_value, p_source_payload => p_source_payload, p_idempotency_key => p_idempotency_key); $function$;

create function public.record_lead_interaction(
    p_lead_id uuid, p_interaction_type_code text, p_summary text default null, p_metadata jsonb default null,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select app.record_lead_interaction_once(p_lead_id => p_lead_id, p_interaction_type_code => p_interaction_type_code, p_summary => p_summary, p_metadata => p_metadata, p_idempotency_key => p_idempotency_key); $function$;

revoke execute on function public.create_lead(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) from public, anon, authenticated;
revoke execute on function public.record_lead_interaction(uuid, text, text, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.create_lead(uuid, uuid, text, text, text, text, uuid, text, text, numeric, jsonb, uuid) to authenticated;
grant execute on function public.record_lead_interaction(uuid, text, text, jsonb, uuid) to authenticated;

-- CUST-18: the supplier pattern of 202607059200.
revoke select on public.customers from authenticated;
revoke select on public.customers from anon;
do $grant$
declare
    v_cols text;
begin
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into v_cols
    from information_schema.columns
    where table_schema = 'public' and table_name = 'customers'
      and column_name not in ('credit_limit_amount', 'credit_limit_currency_code');
    execute format('grant select (%s) on public.customers to authenticated', v_cols);
end
$grant$;
