-- V1 step 3, part 4: a new quotation made from the lines of an earlier one.
--
-- Before this, a repeat quotation was typed again line by line.
--
-- `app.copy_quotation(source, customer, currency, lines, valid until)` makes one new draft for the same customer or
-- another one and returns it. `lines` holds, for each source line that is kept, its id with the quantity, the price
-- and the description the person typed. The service and the pilgrimage category are read from the source line.
-- The lead, the validity, the status and the approval of the source are not carried.
--
-- SECURITY INVOKER: the caller's own rights decide what may be read and written. The draft goes through
-- app.create_quotation and every line through app.add_quotation_item, so numbering, price caps, catalog codes and
-- totals stay theirs. One transaction: one refused line refuses the whole copy.

create function app.copy_quotation(
    p_quotation_id uuid,
    p_customer_id uuid,
    p_currency_code text,
    p_lines jsonb,
    p_valid_until timestamptz default null
) returns uuid
language plpgsql
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_new uuid;
    v_line record;
    v_count integer := 0;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('CREATE_QUOTATION');

    if not exists (select 1 from public.quotations q where q.id = p_quotation_id and q.tenant_id = v_tenant) then
        raise exception 'quotation is not in your tenant' using errcode = 'P0001';
    end if;
    if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
        raise exception 'the lines to copy must be a list' using errcode = '22023';
    end if;
    if jsonb_array_length(p_lines) not between 1 and 100 then
        raise exception 'a copy takes 1 to 100 lines' using errcode = '22023';
    end if;
    if exists (
        select 1 from jsonb_array_elements(p_lines) e
        where jsonb_typeof(e) <> 'object'
           or coalesce(e ->> 'item_id', '') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
           or coalesce(e ->> 'quantity', '') !~ '^[0-9]{1,12}([.][0-9]{1,2})?$'
           or coalesce(e ->> 'unit_price', '') !~ '^[0-9]{1,15}([.][0-9]{1,4})?$'
           or length(coalesce(e ->> 'description', '')) > 500
    ) then
        raise exception 'each copied line needs its source line, a quantity, a price of zero or more and a description of at most 500 characters'
            using errcode = '22023';
    end if;
    if (select count(distinct e ->> 'item_id') from jsonb_array_elements(p_lines) e) <> jsonb_array_length(p_lines) then
        raise exception 'a source line can be copied once' using errcode = '22023';
    end if;

    v_new := app.create_quotation(
        p_customer_id => p_customer_id,
        p_currency_code => p_currency_code,
        p_valid_until => p_valid_until);

    -- In the order of the source, whatever order the caller sent.
    for v_line in
        select i.service_type_code, i.program_category_code,
               (e.value ->> 'quantity')::numeric as quantity,
               (e.value ->> 'unit_price')::numeric as unit_price,
               nullif(btrim(e.value ->> 'description'), '') as description
        from jsonb_array_elements(p_lines) e
        join public.quotation_items i
          on i.id = (e.value ->> 'item_id')::uuid
         and i.quotation_id = p_quotation_id
         and i.tenant_id = v_tenant
        order by i.created_at, i.id
    loop
        perform app.add_quotation_item(
            p_quotation_id => v_new,
            p_service_type_code => v_line.service_type_code,
            p_unit_price => v_line.unit_price,
            p_quantity => v_line.quantity,
            p_description => v_line.description,
            p_program_category_code => v_line.program_category_code);
        v_count := v_count + 1;
    end loop;

    if v_count <> jsonb_array_length(p_lines) then
        raise exception 'a line to copy is not on this quotation' using errcode = 'P0001';
    end if;

    return v_new;
end;
$$;

-- One form makes one draft, however often it is sent: the key, the digest of every argument and the answer to a repeat
-- are those of app.create_quotation_once, whose operation code this shares because the result is the same kind of record.
create function app.copy_quotation_once(
    p_quotation_id uuid,
    p_customer_id uuid,
    p_currency_code text,
    p_lines jsonb,
    p_valid_until timestamptz default null,
    p_idempotency_key uuid default null
) returns uuid
language plpgsql
set search_path to ''
as $$
declare
    v_digest text;
    v_result uuid;
begin
    if p_idempotency_key is not null then
        v_digest := encode(sha256(convert_to(jsonb_build_array(
            'copy_quotation', p_quotation_id, p_customer_id, p_currency_code, p_lines, p_valid_until)::text, 'UTF8')), 'hex');
        v_result := app.claim_idempotency_key('create_quotation', p_idempotency_key, v_digest);
        if v_result is not null then
            perform app.authorize('CREATE_QUOTATION');
            if not exists (select 1 from public.quotations x where x.id = v_result) then
                raise exception 'the record this request made is no longer visible to you' using errcode = '42501';
            end if;
            return v_result;
        end if;
    end if;

    v_result := app.copy_quotation(
        p_quotation_id => p_quotation_id, p_customer_id => p_customer_id, p_currency_code => p_currency_code,
        p_lines => p_lines, p_valid_until => p_valid_until);

    if p_idempotency_key is not null then
        perform app.record_idempotency_key('create_quotation', p_idempotency_key, v_digest, v_result);
    end if;
    return v_result;
end;
$$;

create function public.copy_quotation(
    p_quotation_id uuid,
    p_customer_id uuid,
    p_currency_code text,
    p_lines jsonb,
    p_valid_until timestamptz default null,
    p_idempotency_key uuid default null
) returns uuid
language sql
set search_path to ''
as $$
  select app.copy_quotation_once(
    p_quotation_id => p_quotation_id, p_customer_id => p_customer_id, p_currency_code => p_currency_code,
    p_lines => p_lines, p_valid_until => p_valid_until, p_idempotency_key => p_idempotency_key)
$$;

comment on function app.copy_quotation(uuid, uuid, text, jsonb, timestamptz) is
    'Makes one new draft quotation from chosen lines of an earlier one, with the quantities, prices and descriptions given; all lines or nothing.';

revoke all on function app.copy_quotation(uuid, uuid, text, jsonb, timestamptz) from public, anon, authenticated;
revoke all on function app.copy_quotation_once(uuid, uuid, text, jsonb, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.copy_quotation(uuid, uuid, text, jsonb, timestamptz, uuid) from public, anon, authenticated;
grant execute on function app.copy_quotation(uuid, uuid, text, jsonb, timestamptz) to authenticated;
grant execute on function app.copy_quotation_once(uuid, uuid, text, jsonb, timestamptz, uuid) to authenticated;
grant execute on function public.copy_quotation(uuid, uuid, text, jsonb, timestamptz, uuid) to authenticated;
