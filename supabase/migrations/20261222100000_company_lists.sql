-- SPEC-369 (F4 item 2): a company edits its own dropdown lists: add, rename, order, retire.
--
-- FOUND. public.catalog_values takes a company's own rows in the tenant-extendable lists, and its guard trigger charges
-- MANAGE_TENANT_SETTINGS and keeps list and code fixed. What is missing: a code made from the name, a built-in
-- value a company can rename, order or hide, and a record of the change.
--
-- THE SHAPE. A built-in value (no tenant) is never edited. A company's row with the same code stands in front of it, so
-- list_values shows the company's name, order and state. No value is deleted: a retired one leaves the dropdown and stays
-- readable on old records.
--
-- LIMIT, ON PURPOSE. Retiring a built-in value hides it from the dropdown. The write check still accepts its code,
-- because imports and integrations use the built-in codes.

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'list_value_changed', 'List Value Changed', 945, true, true);

create or replace function app.list_values()
returns table (list_code text, list_name text, code text, label text, sort_order integer, is_active boolean,
               is_built_in boolean, is_changed boolean)
language sql
stable
set search_path = ''
as $$
    select t.code, t.name, v.code, v.label, v.sort_order, v.is_active,
           v.tenant_id is null or b.id is not null,
           v.tenant_id is not null and b.id is not null
    from (select distinct on (c.catalog_type_code, c.code) c.*
          from public.catalog_values c
          where c.tenant_id is null or c.tenant_id = (select app.current_tenant_id())
          order by c.catalog_type_code, c.code, c.tenant_id nulls last) v
    join public.catalog_types t on t.code = v.catalog_type_code
    left join public.catalog_values b
           on b.tenant_id is null and b.catalog_type_code = v.catalog_type_code and b.code = v.code
    where t.ownership_type = 'tenant_extendable_system' and t.is_active
      -- A built-in value the platform itself retired is not offered; a company row for it still is.
      and (v.is_active or v.tenant_id is not null)
    order by t.name, v.sort_order, v.label, v.code;
$$;
comment on function app.list_values() is
    'Every value of the lists a company can edit, the company''s own row in front of the built-in one.';

create or replace function app.save_list_value(p_list_code text, p_code text, p_label text, p_sort_order integer,
                                               p_is_active boolean)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_label text := btrim(p_label);
    v_code text := p_code;
    v_id uuid;
    v_before text;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_TENANT_SETTINGS');
    if v_label is null or v_label = '' or length(v_label) > 80 then
        raise exception 'a list value needs a name of 1 to 80 characters' using errcode = '23514';
    end if;
    if coalesce(p_sort_order, 0) not between 0 and 10000 then
        raise exception 'the order must be between 0 and 10000' using errcode = '23514';
    end if;
    if not exists (select 1 from public.catalog_types t
                   where t.code = p_list_code and t.ownership_type = 'tenant_extendable_system' and t.is_active) then
        raise exception 'the list was not found' using errcode = 'P0002';
    end if;
    -- One edit of a company's list at a time, so two saves cannot both pass the name check.
    perform pg_advisory_xact_lock(hashtextextended('save_list_value:' || v_tenant::text || ':' || p_list_code, 0));
    if coalesce(p_is_active, true)
       and exists (select 1 from app.list_values() v
                   where v.list_code = p_list_code and v.is_active and lower(v.label) = lower(v_label)
                     and v.code is distinct from p_code) then
        raise exception 'the list already has a value with this name' using errcode = '23505';
    end if;
    if v_code is null then
        v_code := btrim(left(regexp_replace(lower(v_label), '[^a-z0-9]+', '_', 'g'), 30), '_');
        if v_code = '' or exists (select 1 from public.catalog_values c
                                  where c.catalog_type_code = p_list_code and c.code = v_code
                                    and (c.tenant_id is null or c.tenant_id = v_tenant)) then
            v_code := concat_ws('_', nullif(v_code, ''), left(replace(gen_random_uuid()::text, '-', ''), 8));
        end if;
    else
        select v.label || case when v.is_active then '' else ' (retired)' end into v_before
        from app.list_values() v where v.list_code = p_list_code and v.code = v_code;
        if not found then
            raise exception 'the list value was not found' using errcode = 'P0002';
        end if;
    end if;
    insert into public.catalog_values as c
           (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system, created_by)
    values (v_tenant, p_list_code, v_code, v_label, coalesce(p_sort_order, 0), coalesce(p_is_active, true), false,
            app.current_user_id())
    on conflict (tenant_id, catalog_type_code, code) where tenant_id is not null do update
        set label = excluded.label, sort_order = excluded.sort_order, is_active = excluded.is_active, updated_at = now()
    returning c.id into v_id;
    perform app.record_event(v_tenant, 'list_value_changed', 'catalog_value', v_id, app.current_user_id(), v_before,
                             v_label || case when coalesce(p_is_active, true) then '' else ' (retired)' end, null,
                             jsonb_build_object('list', p_list_code, 'code', v_code, 'sort_order', coalesce(p_sort_order, 0)));
    return v_code;
end;
$$;

create or replace function public.list_values()
returns table (list_code text, list_name text, code text, label text, sort_order integer, is_active boolean,
               is_built_in boolean, is_changed boolean)
language sql
stable
set search_path = ''
as $$
    select * from app.list_values();
$$;
revoke execute on function app.list_values() from public, anon;
grant execute on function app.list_values() to authenticated;
revoke execute on function public.list_values() from public, anon;
grant execute on function public.list_values() to authenticated;

create or replace function public.save_list_value(p_list_code text, p_code text, p_label text, p_sort_order integer,
                                                  p_is_active boolean)
returns text
language sql
volatile
set search_path = ''
as $$
    select app.save_list_value(p_list_code, p_code, p_label, p_sort_order, p_is_active);
$$;
revoke execute on function app.save_list_value(text, text, text, integer, boolean) from public, anon;
grant execute on function app.save_list_value(text, text, text, integer, boolean) to authenticated;
revoke execute on function public.save_list_value(text, text, text, integer, boolean) from public, anon;
grant execute on function public.save_list_value(text, text, text, integer, boolean) to authenticated;
