-- Money, quotations and documents are written once, however often a form is sent.
--
-- FOUND (independent review of the 27 December repairs, SPEC-378, findings 1, 3, 4, 5 and 6): these seven writes carried
--   no request identity, so the web looked for "the same record since the form opened" and saved only when it found
--   none. The look-up and the save are two steps: two overlapping sends both find nothing and both save, and one
--   payment is recorded twice. A look-up also compares only the details it names, so a changed detail could be
--   answered with the old record.
--
-- THE SHAPE: the pattern `create_lead` and five other writes already use (20261129100000, 20261201100000).
--   * `idempotency_keys` accepts the seven operation codes, and `app.record_idempotency_key` maps each to a record the
--     caller created.
--   * Seven invoker functions `app.<name>_once` take the key under a lock, compare a digest of EVERY argument, and call
--     the unchanged original once. The same key with the same request returns the first record; the same key with
--     another request is refused (22023).
--   * Each public function keeps its name and gains `p_idempotency_key uuid default null` as its last argument.
--   * A repeat is answered only while the caller still holds the operation's right and second factor, and can still read
--     the record it made.
--   * `public.confirm_document_file` is the door to `app.confirm_document_file`.
--
-- DERIVED: a null key writes every time, as before. The date defaults (`p_invoice_date`, `p_paid_at`) move inside the
--   wrapper, so a blank date is the same request when it is sent again later; a null date now means today or now.
--
-- NOT CHANGED: the seven original functions' rules, charges and events, and every other public function.

alter table public.idempotency_keys drop constraint idempotency_keys_operation_code_check;
alter table public.idempotency_keys add constraint idempotency_keys_operation_code_check
  check (operation_code in ('create_lead', 'record_lead_interaction', 'create_task', 'create_customer', 'add_customer_note',
    'record_customer_consent', 'create_invoice', 'record_payment', 'record_supplier_payment', 'record_refund',
    'create_quotation', 'upload_document', 'add_document_version'));

CREATE OR REPLACE FUNCTION app.record_idempotency_key(p_operation_code text, p_idempotency_key uuid, p_request_digest text, p_result_id uuid)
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
    elsif p_operation_code in ('create_invoice', 'record_payment', 'record_supplier_payment', 'record_refund',
                               'create_quotation', 'upload_document', 'add_document_version') then
        if not (case p_operation_code
                when 'create_invoice' then exists (select 1 from public.invoices i
                    where i.id = p_result_id and i.tenant_id = v_tenant and i.created_by = v_user)
                when 'record_payment' then exists (select 1 from public.payments p
                    where p.id = p_result_id and p.tenant_id = v_tenant and p.created_by = v_user and p.supplier_id is null)
                when 'record_supplier_payment' then exists (select 1 from public.payments p
                    where p.id = p_result_id and p.tenant_id = v_tenant and p.created_by = v_user and p.supplier_id is not null)
                when 'record_refund' then exists (select 1 from public.refunds r
                    where r.id = p_result_id and r.tenant_id = v_tenant and r.created_by = v_user)
                when 'create_quotation' then exists (select 1 from public.quotations q
                    where q.id = p_result_id and q.tenant_id = v_tenant and q.created_by = v_user)
                when 'upload_document' then exists (select 1 from public.documents d
                    where d.id = p_result_id and d.tenant_id = v_tenant and d.created_by = v_user)
                else exists (select 1 from public.document_versions dv
                    where dv.id = p_result_id and dv.tenant_id = v_tenant and dv.uploaded_by = v_user)
                end) then
            raise exception 'idempotency result is not a record you created' using errcode = '22023';
        end if;
    else
        raise exception 'unknown idempotency operation: %', p_operation_code using errcode = '22023';
    end if;
    insert into public.idempotency_keys (tenant_id, user_id, idempotency_key, operation_code, request_digest, result_id)
    values (v_tenant, v_user, p_idempotency_key, p_operation_code, p_request_digest, p_result_id);
end;
$function$;

-- create_invoice
create function app.create_invoice_once(
    p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid default null,
    p_booking_item_id uuid default null, p_invoice_date date default null, p_due_date date default null,
    p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_customer_id, p_currency_code, p_total_amount, p_booking_id, p_booking_item_id, p_invoice_date,
            p_due_date)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('create_invoice', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('CREATE_INVOICE');
            if not exists (select 1 from public.invoices x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.create_invoice(
        p_customer_id => p_customer_id, p_currency_code => p_currency_code,
        p_total_amount => p_total_amount, p_booking_id => p_booking_id,
        p_booking_item_id => p_booking_item_id, p_invoice_date => coalesce(p_invoice_date, current_date),
        p_due_date => p_due_date);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('create_invoice', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.create_invoice_once(uuid, text, numeric, uuid, uuid, date, date, uuid) from public;
grant  execute on function app.create_invoice_once(uuid, text, numeric, uuid, uuid, date, date, uuid) to authenticated;

drop function public.create_invoice(uuid, text, numeric, uuid, uuid, date, date);
create function public.create_invoice(
    p_customer_id uuid, p_currency_code text, p_total_amount numeric, p_booking_id uuid default null,
    p_booking_item_id uuid default null, p_invoice_date date default null, p_due_date date default null,
    p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.create_invoice_once(
    p_customer_id => p_customer_id, p_currency_code => p_currency_code, p_total_amount => p_total_amount,
    p_booking_id => p_booking_id, p_booking_item_id => p_booking_item_id, p_invoice_date => p_invoice_date,
    p_due_date => p_due_date, p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.create_invoice(uuid, text, numeric, uuid, uuid, date, date, uuid) from public;
grant  execute on function public.create_invoice(uuid, text, numeric, uuid, uuid, date, date, uuid) to authenticated;

-- record_payment
create function app.record_payment_once(
    p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_invoice_id, p_amount, p_payment_method_code, p_paid_at, p_reference_number)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('record_payment', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('RECORD_PAYMENT');
            if not exists (select 1 from public.payments x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.record_payment(
        p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
        p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('record_payment', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid) from public;
grant  execute on function app.record_payment_once(uuid, numeric, text, timestamptz, text, uuid) to authenticated;

drop function public.record_payment(uuid, numeric, text, timestamptz, text);
create function public.record_payment(
    p_invoice_id uuid, p_amount numeric, p_payment_method_code text, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.record_payment_once(
    p_invoice_id => p_invoice_id, p_amount => p_amount, p_payment_method_code => p_payment_method_code,
    p_paid_at => p_paid_at, p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.record_payment(uuid, numeric, text, timestamptz, text, uuid) from public;
grant  execute on function public.record_payment(uuid, numeric, text, timestamptz, text, uuid) to authenticated;

-- record_supplier_payment
create function app.record_supplier_payment_once(
    p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
    p_booking_id uuid default null, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_supplier_id, p_amount, p_currency_code, p_payment_method_code, p_booking_id, p_paid_at,
            p_reference_number)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('RECORD_PAYMENT');
            if not exists (select 1 from public.payments x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.record_supplier_payment(
        p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
        p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id,
        p_paid_at => coalesce(p_paid_at, now()), p_reference_number => p_reference_number);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('record_supplier_payment', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid) from public;
grant  execute on function app.record_supplier_payment_once(uuid, numeric, text, text, uuid, timestamptz, text, uuid) to authenticated;

drop function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text);
create function public.record_supplier_payment(
    p_supplier_id uuid, p_amount numeric, p_currency_code text, p_payment_method_code text,
    p_booking_id uuid default null, p_paid_at timestamptz default null,
    p_reference_number text default null, p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.record_supplier_payment_once(
    p_supplier_id => p_supplier_id, p_amount => p_amount, p_currency_code => p_currency_code,
    p_payment_method_code => p_payment_method_code, p_booking_id => p_booking_id, p_paid_at => p_paid_at,
    p_reference_number => p_reference_number, p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid) from public;
grant  execute on function public.record_supplier_payment(uuid, numeric, text, text, uuid, timestamptz, text, uuid) to authenticated;

-- record_refund
create function app.record_refund_once(
    p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text,
    p_booking_id uuid default null, p_original_payment_id uuid default null,
    p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_customer_id, p_amount, p_currency_code, p_refund_reason_code, p_booking_id,
            p_original_payment_id)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('record_refund', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('RECORD_REFUND');
            if not exists (select 1 from public.refunds x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.record_refund(
        p_customer_id => p_customer_id, p_amount => p_amount, p_currency_code => p_currency_code,
        p_refund_reason_code => p_refund_reason_code, p_booking_id => p_booking_id,
        p_original_payment_id => p_original_payment_id);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('record_refund', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.record_refund_once(uuid, numeric, text, text, uuid, uuid, uuid) from public;
grant  execute on function app.record_refund_once(uuid, numeric, text, text, uuid, uuid, uuid) to authenticated;

drop function public.record_refund(uuid, numeric, text, text, uuid, uuid);
create function public.record_refund(
    p_customer_id uuid, p_amount numeric, p_currency_code text, p_refund_reason_code text,
    p_booking_id uuid default null, p_original_payment_id uuid default null,
    p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.record_refund_once(
    p_customer_id => p_customer_id, p_amount => p_amount, p_currency_code => p_currency_code,
    p_refund_reason_code => p_refund_reason_code, p_booking_id => p_booking_id,
    p_original_payment_id => p_original_payment_id, p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.record_refund(uuid, numeric, text, text, uuid, uuid, uuid) from public;
grant  execute on function public.record_refund(uuid, numeric, text, text, uuid, uuid, uuid) to authenticated;

-- create_quotation
create function app.create_quotation_once(
    p_customer_id uuid, p_currency_code text, p_lead_id uuid default null,
    p_valid_until timestamptz default null, p_quotation_number text default null,
    p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_customer_id, p_currency_code, p_lead_id, p_valid_until, p_quotation_number)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('create_quotation', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('CREATE_QUOTATION');
            if not exists (select 1 from public.quotations x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.create_quotation(
        p_customer_id => p_customer_id, p_currency_code => p_currency_code, p_lead_id => p_lead_id,
        p_valid_until => p_valid_until, p_quotation_number => p_quotation_number);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('create_quotation', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.create_quotation_once(uuid, text, uuid, timestamptz, text, uuid) from public;
grant  execute on function app.create_quotation_once(uuid, text, uuid, timestamptz, text, uuid) to authenticated;

drop function public.create_quotation(uuid, text, uuid, timestamptz, text);
create function public.create_quotation(
    p_customer_id uuid, p_currency_code text, p_lead_id uuid default null,
    p_valid_until timestamptz default null, p_quotation_number text default null,
    p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.create_quotation_once(
    p_customer_id => p_customer_id, p_currency_code => p_currency_code, p_lead_id => p_lead_id,
    p_valid_until => p_valid_until, p_quotation_number => p_quotation_number,
    p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.create_quotation(uuid, text, uuid, timestamptz, text, uuid) from public;
grant  execute on function public.create_quotation(uuid, text, uuid, timestamptz, text, uuid) to authenticated;

-- upload_document
create function app.upload_document_once(
    p_document_type_code text, p_title text, p_file_name text, p_file_type_code text,
    p_link_target_type text, p_link_target_id uuid, p_file_size bigint default null,
    p_expires_at timestamptz default null, p_is_confidential boolean default false,
    p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_document_type_code, p_title, p_file_name, p_file_type_code, p_link_target_type,
            p_link_target_id, p_file_size, p_expires_at, p_is_confidential)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('upload_document', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('UPLOAD_DOCUMENT');
            if not exists (select 1 from public.documents x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.upload_document(
        p_document_type_code => p_document_type_code, p_title => p_title, p_file_name => p_file_name,
        p_file_type_code => p_file_type_code, p_link_target_type => p_link_target_type,
        p_link_target_id => p_link_target_id, p_file_size => p_file_size, p_expires_at => p_expires_at,
        p_is_confidential => p_is_confidential);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('upload_document', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.upload_document_once(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) from public;
grant  execute on function app.upload_document_once(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) to authenticated;

drop function public.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean);
create function public.upload_document(
    p_document_type_code text, p_title text, p_file_name text, p_file_type_code text,
    p_link_target_type text, p_link_target_id uuid, p_file_size bigint default null,
    p_expires_at timestamptz default null, p_is_confidential boolean default false,
    p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.upload_document_once(
    p_document_type_code => p_document_type_code, p_title => p_title, p_file_name => p_file_name,
    p_file_type_code => p_file_type_code, p_link_target_type => p_link_target_type,
    p_link_target_id => p_link_target_id, p_file_size => p_file_size, p_expires_at => p_expires_at,
    p_is_confidential => p_is_confidential, p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) from public;
grant  execute on function public.upload_document(text, text, text, text, text, uuid, bigint, timestamptz, boolean, uuid) to authenticated;

-- add_document_version
create function app.add_document_version_once(
    p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint default null,
    p_idempotency_key uuid default null)
 returns uuid
 language plpgsql
 set search_path to ''
as $function$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            p_document_id, p_file_name, p_file_type_code, p_file_size)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('add_document_version', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('CREATE_DOCUMENT_VERSION');
            if not exists (select 1 from public.document_versions x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.add_document_version(
        p_document_id => p_document_id, p_file_name => p_file_name, p_file_type_code => p_file_type_code,
        p_file_size => p_file_size);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('add_document_version', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$function$;

revoke execute on function app.add_document_version_once(uuid, text, text, bigint, uuid) from public;
grant  execute on function app.add_document_version_once(uuid, text, text, bigint, uuid) to authenticated;

drop function public.add_document_version(uuid, text, text, bigint);
create function public.add_document_version(
    p_document_id uuid, p_file_name text, p_file_type_code text, p_file_size bigint default null,
    p_idempotency_key uuid default null)
 returns uuid
 language sql
 set search_path to ''
as $function$
  select app.add_document_version_once(
    p_document_id => p_document_id, p_file_name => p_file_name, p_file_type_code => p_file_type_code,
    p_file_size => p_file_size, p_idempotency_key => p_idempotency_key)
$function$;

revoke execute on function public.add_document_version(uuid, text, text, bigint, uuid) from public;
grant  execute on function public.add_document_version(uuid, text, text, bigint, uuid) to authenticated;

-- The door to app.confirm_document_file.
create function public.confirm_document_file(p_version_id uuid)
 returns text
 language sql
 set search_path to ''
as $function$ select app.confirm_document_file(p_version_id => p_version_id) $function$;

revoke execute on function public.confirm_document_file(uuid) from public;
grant  execute on function public.confirm_document_file(uuid) to authenticated;
