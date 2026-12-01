-- FE-4 database obligations: a task is created into someone else's hands only by an assigner, the task and
-- customer writes are applied once, and an offline conversion is read only by marketing.
--
-- FOUND / MEASURED (local stack at 98885f1, 279 migrations, the three defects SPEC-347 recorded):
--   * TASK hands at entry: `app.guard_task_reassignment` runs BEFORE UPDATE only, so moving a task's
--     hands (owner, department, branch; TASK-4) costs ASSIGN_TASK, but `app.create_task` and a direct
--     INSERT accept any owner, department and branch in the tenant from any CREATE_TASK holder: an
--     `employee` can create a task in another member's hands, or in another department's queue, which
--     the same member could not do by moving an existing task. `app.create_task` is the only function
--     that inserts into `public.tasks`.
--   * DC-2: `public.create_task`, `public.create_customer`, `public.add_customer_note` and
--     `public.record_customer_consent` carry no request identity, so a browser retry or double submit
--     writes a second row. The four writers insert one row each, attributed by the
--     `derive_created_by` trigger to `app.current_user_id()`.
--   * Conversions: `public.offline_conversions` has one policy, `tenant_isolation`, so every member of
--     the tenant reads every conversion, including the `customer_email` and `customer_phone` snapshots.
--     Its writes already cost MANAGE_MARKETING_CAMPAIGN (`app.guard_write_capability`). Its readers are
--     `app.lead_timeline` (invoker) and three SECURITY DEFINER functions owned by `postgres`
--     (BYPASSRLS), which this policy does not reach. VIEW_MARKETING_DASHBOARD and
--     MANAGE_MARKETING_CAMPAIGN are held by the system roles ceo and owner.
--
-- THE SHAPE.
--   (a) `app.guard_task_reassignment` gains an INSERT branch and its trigger fires BEFORE INSERT OR
--       UPDATE. At entry the hands are the caller's own when the owner is the caller and the
--       department and branch are one of the caller's open assignments (what `app.create_task`
--       defaults to); any other hands cost ASSIGN_TASK, exactly as moving them does. The UPDATE branch
--       is unchanged.
--   (b) DC-2 is extended to the four writes with the SPEC-346 shape: `idempotency_keys` accepts the four
--       operation codes, `app.record_idempotency_key` maps each to the caller's own row (created_by),
--       four invoker functions `app.*_once` wrap the unchanged originals, and each public wrapper keeps
--       its name and gains `p_idempotency_key uuid default null` as the last argument.
--   (c) `tenant_isolation` on `offline_conversions` is replaced by `scope_isolation`, the read-scope
--       pattern of 202607051400: the tenant, and VIEW_MARKETING_DASHBOARD or MANAGE_MARKETING_CAMPAIGN.
--
-- DERIVED: a keyed replay returns the first row and writes nothing more; a null key is the old
-- behaviour. `app.lead_timeline` no longer shows conversion events to a member without a marketing
-- charge, which is the intended read boundary (the event carries the snapshots' row).
--
-- NOT CHANGED: every original function body; `public.add_customer_contact_method` (it has no
-- attribution column, and a replay is already refused by its duplicate check and the unique index
-- `customer_contact_methods_unique_value_idx`); `public.offline_conversion_deliveries` (no personal
-- data); every other grant, policy, trigger and permission charge.

-- (a) TASK hands at entry.
create or replace function app.guard_task_reassignment()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
    -- Platform/system paths (canon 35 principle 6). This is authorization, so the exemption is the
    -- same one every other capability guard here takes.
    if (select auth.uid()) is null then
        return new;
    end if;

    -- At entry, the caller's own hands are the caller as owner in one of the caller's open
    -- assignments, which is what `app.create_task` defaults to. Any other hands are a hand-over at
    -- birth and cost ASSIGN_TASK, as moving the hands later does.
    if tg_op = 'INSERT' then
        if new.owner_user_id is distinct from (select app.current_user_id())
           or not exists (select 1 from public.user_branch_assignments uba
                          where uba.tenant_id = new.tenant_id
                            and uba.user_id = new.owner_user_id
                            and uba.branch_id = new.owner_branch_id
                            and uba.department_id = new.owner_department_id
                            and uba.ends_at is null) then
            perform app.authorize('ASSIGN_TASK');
        end if;
        return new;
    end if;

    -- Only a change of hands costs ASSIGN_TASK. Completing, re-prioritising or editing a task the
    -- caller already owns stays under CREATE_TASK, which is what `employee` legitimately holds.
    -- TASK-4: the hands are the owner, its department and its branch, which is exactly the set
    -- `app.assign_task` moves and the queue `scope_isolation` supervises by.
    if (new.owner_user_id, new.owner_department_id, new.owner_branch_id)
       is distinct from (old.owner_user_id, old.owner_department_id, old.owner_branch_id) then
        perform app.authorize('ASSIGN_TASK');
    end if;

    return new;
end
$function$;

drop trigger tasks_guard_reassignment on public.tasks;
create trigger tasks_guard_reassignment
    before insert or update on public.tasks
    for each row execute function app.guard_task_reassignment();

-- (b) DC-2 for the task and customer writes.
alter table public.idempotency_keys drop constraint idempotency_keys_operation_code_check;
alter table public.idempotency_keys add constraint idempotency_keys_operation_code_check
    check (operation_code in ('create_lead', 'record_lead_interaction', 'create_task', 'create_customer',
                              'add_customer_note', 'record_customer_consent'));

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
    elsif p_operation_code = 'create_task' then
        if not exists (select 1 from public.tasks t
                        where t.id = p_result_id and t.tenant_id = v_tenant and t.created_by = v_user) then
            raise exception 'idempotency result is not a task you created' using errcode = '22023';
        end if;
    elsif p_operation_code = 'create_customer' then
        if not exists (select 1 from public.customers c
                        where c.id = p_result_id and c.tenant_id = v_tenant and c.created_by = v_user) then
            raise exception 'idempotency result is not a customer you created' using errcode = '22023';
        end if;
    elsif p_operation_code = 'add_customer_note' then
        if not exists (select 1 from public.customer_notes n
                        where n.id = p_result_id and n.tenant_id = v_tenant and n.created_by = v_user) then
            raise exception 'idempotency result is not a note you added' using errcode = '22023';
        end if;
    elsif p_operation_code = 'record_customer_consent' then
        if not exists (select 1 from public.customer_consents c
                        where c.id = p_result_id and c.tenant_id = v_tenant and c.created_by = v_user) then
            raise exception 'idempotency result is not a consent you recorded' using errcode = '22023';
        end if;
    else
        raise exception 'unknown idempotency operation: %', p_operation_code using errcode = '22023';
    end if;
    insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
    values (v_tenant, v_user, p_idempotency_key, p_operation_code, p_request_digest, p_result_id);
end;
$function$;

create or replace function app.create_task_once(
    p_title text, p_task_type_code text, p_owner_user_id uuid default null, p_owner_department_id uuid default null,
    p_owner_branch_id uuid default null, p_priority_code text default 'normal', p_description text default null,
    p_due_at timestamptz default null, p_related_entity_type text default null, p_related_entity_id uuid default null,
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
        return app.create_task(p_title => p_title, p_task_type_code => p_task_type_code,
            p_owner_user_id => p_owner_user_id, p_owner_department_id => p_owner_department_id,
            p_owner_branch_id => p_owner_branch_id, p_priority_code => p_priority_code,
            p_description => p_description, p_due_at => p_due_at,
            p_related_entity_type => p_related_entity_type, p_related_entity_id => p_related_entity_id);
    end if;
    v_digest := encode(sha256(convert_to(jsonb_build_array(
        p_title, p_task_type_code, p_owner_user_id, p_owner_department_id, p_owner_branch_id, p_priority_code,
        p_description, p_due_at, p_related_entity_type, p_related_entity_id)::text, 'UTF8')), 'hex');
    v_result := app.claim_idempotency_key('create_task', p_idempotency_key, v_digest);
    if v_result is not null then
        return v_result;
    end if;
    v_result := app.create_task(p_title => p_title, p_task_type_code => p_task_type_code,
        p_owner_user_id => p_owner_user_id, p_owner_department_id => p_owner_department_id,
        p_owner_branch_id => p_owner_branch_id, p_priority_code => p_priority_code,
        p_description => p_description, p_due_at => p_due_at,
        p_related_entity_type => p_related_entity_type, p_related_entity_id => p_related_entity_id);
    perform app.record_idempotency_key('create_task', p_idempotency_key, v_digest, v_result);
    return v_result;
end;
$function$;

create or replace function app.create_customer_once(
    p_customer_type_code text, p_full_name text, p_first_name text default null, p_family_name text default null,
    p_company_name text default null, p_primary_phone text default null, p_primary_email text default null,
    p_whatsapp text default null, p_preferred_language_code text default null,
    p_preferred_contact_method_code text default null, p_marketing_opt_in boolean default false,
    p_branch_id uuid default null, p_allow_duplicate boolean default false,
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
        return app.create_customer(p_customer_type_code => p_customer_type_code, p_full_name => p_full_name,
            p_first_name => p_first_name, p_family_name => p_family_name, p_company_name => p_company_name,
            p_primary_phone => p_primary_phone, p_primary_email => p_primary_email, p_whatsapp => p_whatsapp,
            p_preferred_language_code => p_preferred_language_code,
            p_preferred_contact_method_code => p_preferred_contact_method_code,
            p_marketing_opt_in => p_marketing_opt_in, p_branch_id => p_branch_id,
            p_allow_duplicate => p_allow_duplicate);
    end if;
    v_digest := encode(sha256(convert_to(jsonb_build_array(
        p_customer_type_code, p_full_name, p_first_name, p_family_name, p_company_name, p_primary_phone,
        p_primary_email, p_whatsapp, p_preferred_language_code, p_preferred_contact_method_code,
        p_marketing_opt_in, p_branch_id, p_allow_duplicate)::text, 'UTF8')), 'hex');
    v_result := app.claim_idempotency_key('create_customer', p_idempotency_key, v_digest);
    if v_result is not null then
        return v_result;
    end if;
    v_result := app.create_customer(p_customer_type_code => p_customer_type_code, p_full_name => p_full_name,
        p_first_name => p_first_name, p_family_name => p_family_name, p_company_name => p_company_name,
        p_primary_phone => p_primary_phone, p_primary_email => p_primary_email, p_whatsapp => p_whatsapp,
        p_preferred_language_code => p_preferred_language_code,
        p_preferred_contact_method_code => p_preferred_contact_method_code,
        p_marketing_opt_in => p_marketing_opt_in, p_branch_id => p_branch_id,
        p_allow_duplicate => p_allow_duplicate);
    perform app.record_idempotency_key('create_customer', p_idempotency_key, v_digest, v_result);
    return v_result;
end;
$function$;

create or replace function app.add_customer_note_once(
    p_customer_id uuid, p_note_text text, p_is_pinned boolean default false, p_is_confidential boolean default false,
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
        return app.add_customer_note(p_customer_id => p_customer_id, p_note_text => p_note_text,
            p_is_pinned => p_is_pinned, p_is_confidential => p_is_confidential);
    end if;
    v_digest := encode(sha256(convert_to(jsonb_build_array(
        p_customer_id, p_note_text, p_is_pinned, p_is_confidential)::text, 'UTF8')), 'hex');
    v_result := app.claim_idempotency_key('add_customer_note', p_idempotency_key, v_digest);
    if v_result is not null then
        return v_result;
    end if;
    v_result := app.add_customer_note(p_customer_id => p_customer_id, p_note_text => p_note_text,
        p_is_pinned => p_is_pinned, p_is_confidential => p_is_confidential);
    perform app.record_idempotency_key('add_customer_note', p_idempotency_key, v_digest, v_result);
    return v_result;
end;
$function$;

create or replace function app.record_customer_consent_once(
    p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code text,
    p_evidence text default null, p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is null then
        return app.record_customer_consent(p_customer_id => p_customer_id, p_purpose_code => p_purpose_code,
            p_consent_status_code => p_consent_status_code, p_channel_code => p_channel_code,
            p_evidence => p_evidence);
    end if;
    v_digest := encode(sha256(convert_to(jsonb_build_array(
        p_customer_id, p_purpose_code, p_consent_status_code, p_channel_code, p_evidence)::text, 'UTF8')), 'hex');
    v_result := app.claim_idempotency_key('record_customer_consent', p_idempotency_key, v_digest);
    if v_result is not null then
        return v_result;
    end if;
    v_result := app.record_customer_consent(p_customer_id => p_customer_id, p_purpose_code => p_purpose_code,
        p_consent_status_code => p_consent_status_code, p_channel_code => p_channel_code,
        p_evidence => p_evidence);
    perform app.record_idempotency_key('record_customer_consent', p_idempotency_key, v_digest, v_result);
    return v_result;
end;
$function$;

revoke execute on function app.create_task_once(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) from public;
revoke execute on function app.create_customer_once(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) from public;
revoke execute on function app.add_customer_note_once(uuid, text, boolean, boolean, uuid) from public;
revoke execute on function app.record_customer_consent_once(uuid, text, text, text, text, uuid) from public;
grant execute on function app.create_task_once(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) to authenticated;
grant execute on function app.create_customer_once(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) to authenticated;
grant execute on function app.add_customer_note_once(uuid, text, boolean, boolean, uuid) to authenticated;
grant execute on function app.record_customer_consent_once(uuid, text, text, text, text, uuid) to authenticated;

drop function public.create_task(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid);
drop function public.create_customer(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean);
drop function public.add_customer_note(uuid, text, boolean, boolean);
drop function public.record_customer_consent(uuid, text, text, text, text);

create function public.create_task(
    p_title text, p_task_type_code text, p_owner_user_id uuid default null, p_owner_department_id uuid default null,
    p_owner_branch_id uuid default null, p_priority_code text default 'normal', p_description text default null,
    p_due_at timestamptz default null, p_related_entity_type text default null, p_related_entity_id uuid default null,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select app.create_task_once(p_title => p_title, p_task_type_code => p_task_type_code, p_owner_user_id => p_owner_user_id, p_owner_department_id => p_owner_department_id, p_owner_branch_id => p_owner_branch_id, p_priority_code => p_priority_code, p_description => p_description, p_due_at => p_due_at, p_related_entity_type => p_related_entity_type, p_related_entity_id => p_related_entity_id, p_idempotency_key => p_idempotency_key); $function$;

create function public.create_customer(
    p_customer_type_code text, p_full_name text, p_first_name text default null, p_family_name text default null,
    p_company_name text default null, p_primary_phone text default null, p_primary_email text default null,
    p_whatsapp text default null, p_preferred_language_code text default null,
    p_preferred_contact_method_code text default null, p_marketing_opt_in boolean default false,
    p_branch_id uuid default null, p_allow_duplicate boolean default false,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select app.create_customer_once(p_customer_type_code => p_customer_type_code, p_full_name => p_full_name, p_first_name => p_first_name, p_family_name => p_family_name, p_company_name => p_company_name, p_primary_phone => p_primary_phone, p_primary_email => p_primary_email, p_whatsapp => p_whatsapp, p_preferred_language_code => p_preferred_language_code, p_preferred_contact_method_code => p_preferred_contact_method_code, p_marketing_opt_in => p_marketing_opt_in, p_branch_id => p_branch_id, p_allow_duplicate => p_allow_duplicate, p_idempotency_key => p_idempotency_key); $function$;

create function public.add_customer_note(
    p_customer_id uuid, p_note_text text, p_is_pinned boolean default false, p_is_confidential boolean default false,
    p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select app.add_customer_note_once(p_customer_id => p_customer_id, p_note_text => p_note_text, p_is_pinned => p_is_pinned, p_is_confidential => p_is_confidential, p_idempotency_key => p_idempotency_key); $function$;

create function public.record_customer_consent(
    p_customer_id uuid, p_purpose_code text, p_consent_status_code text, p_channel_code text,
    p_evidence text default null, p_idempotency_key uuid default null)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$ select app.record_customer_consent_once(p_customer_id => p_customer_id, p_purpose_code => p_purpose_code, p_consent_status_code => p_consent_status_code, p_channel_code => p_channel_code, p_evidence => p_evidence, p_idempotency_key => p_idempotency_key); $function$;

revoke execute on function public.create_task(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.create_customer(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) from public, anon, authenticated;
revoke execute on function public.add_customer_note(uuid, text, boolean, boolean, uuid) from public, anon, authenticated;
revoke execute on function public.record_customer_consent(uuid, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_task(text, text, uuid, uuid, uuid, text, text, timestamptz, text, uuid, uuid) to authenticated;
grant execute on function public.create_customer(text, text, text, text, text, text, text, text, text, text, boolean, uuid, boolean, uuid) to authenticated;
grant execute on function public.add_customer_note(uuid, text, boolean, boolean, uuid) to authenticated;
grant execute on function public.record_customer_consent(uuid, text, text, text, text, uuid) to authenticated;

-- (c) An offline conversion is read and written only under a marketing charge.
drop policy tenant_isolation on public.offline_conversions;
create policy scope_isolation on public.offline_conversions
    for all to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and ((select app.has_permission('VIEW_MARKETING_DASHBOARD'))
                or (select app.has_permission('MANAGE_MARKETING_CAMPAIGN'))))
    with check (tenant_id = (select app.current_tenant_id())
                and ((select app.has_permission('VIEW_MARKETING_DASHBOARD'))
                     or (select app.has_permission('MANAGE_MARKETING_CAMPAIGN'))));
