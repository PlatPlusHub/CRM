-- F1 item 2 (PLAN pre-launch list, trimmed 2026-12-19 11:48 Cairo to the price cap only): the ministry price cap for
-- a Hajj or Umrah programme, checked by the database when a quotation line is priced.
--
-- FOUND (local stack at 20261219100000): a pilgrimage category exists (catalog pilgrimage_category, SPEC-357) but only
-- on a booking item's programme detail; a quotation line carried a service type and a price with no category, and
-- nothing stopped a Hajj line priced above the regulated cap for its category and season.
--
-- THE SHAPE:
--   * public.pilgrimage_price_caps: per tenant, a cap per service (hajj or umrah), category, currency and sales window
--     (valid_from to valid_to), with the ministry source it came from. Every member reads it; a holder of
--     MANAGE_TENANT_SETTINGS (with MFA when the role needs it) writes it. No delete: a wrong cap is deactivated.
--   * public.quotation_items gains program_category_code (nullable, the same catalog).
--   * One guard, app.guard_quotation_item_price_cap(), for every writer and every door (RPC and direct UPDATE). When
--     the tenant has an active cap for the line's service in today's window (Cairo date), the line must name a
--     category that has a cap in the line's currency, and its unit price must not exceed the lowest such cap. A
--     tenant with no cap for the service is not checked (nothing configured yet). Only a change to the price,
--     service, category or currency re-checks a line, so editing a description of an old line never fails.
--   * app.add_quotation_item and its public wrapper gain p_program_category_code (default null); existing callers
--     are unchanged.
-- Set aside with reason (decisions-inbox 2026-12-19, the 10-hour test): seasons, quota per category and the board
-- (F3); no events on cap changes until the F4 Activity log reads them.

-- ---------------------------------------------------------------------------------------------------
-- A. The cap table
-- ---------------------------------------------------------------------------------------------------
create table public.pilgrimage_price_caps (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    service_type_code text not null check (service_type_code in ('hajj', 'umrah')),
    program_category_code text not null,
    currency_code text not null references public.currencies (code) on delete restrict,
    season_label text not null check (length(btrim(season_label)) between 1 and 60),
    valid_from date not null,
    valid_to date not null,
    cap_amount numeric(19, 4) not null check (cap_amount > 0),
    constraint pilgrimage_price_caps_no_nan_check check (cap_amount is distinct from 'NaN'::numeric),
    source_reference text not null check (length(btrim(source_reference)) between 1 and 300),
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint pilgrimage_price_caps_window_check check (valid_to >= valid_from),
    constraint pilgrimage_price_caps_tenant_id_id_key unique (tenant_id, id),
    constraint pilgrimage_price_caps_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.pilgrimage_price_caps is
    'F1 item 2: the ministry price cap per service, pilgrimage category, currency and sales window; checked on every quotation line.';
create index pilgrimage_price_caps_lookup_idx
    on public.pilgrimage_price_caps (tenant_id, service_type_code, program_category_code, currency_code)
    where is_active;
create index pilgrimage_price_caps_created_by_idx on public.pilgrimage_price_caps (tenant_id, created_by);

-- Integrity for every writer; then a session writer must hold MANAGE_TENANT_SETTINGS (MFA where the role needs it).
create or replace function app.guard_pilgrimage_price_cap_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if tg_op = 'UPDATE' and (new.tenant_id is distinct from old.tenant_id
                             or new.created_by is distinct from old.created_by
                             or new.created_at is distinct from old.created_at) then
        raise exception 'a price cap keeps its tenant, author and creation time' using errcode = '23514';
    end if;
    if tg_op = 'UPDATE' then
        new.updated_at := now();
    end if;
    if (select auth.uid()) is not null then
        perform app.authorize('MANAGE_TENANT_SETTINGS');
    end if;
    return new;
end;
$$;
revoke execute on function app.guard_pilgrimage_price_cap_change() from public;

create trigger pilgrimage_price_caps_derive_created_by
    before insert on public.pilgrimage_price_caps
    for each row execute function app.derive_created_by();
create trigger pilgrimage_price_caps_enforce_catalog_codes
    before insert or update on public.pilgrimage_price_caps
    for each row execute function app.enforce_catalog_codes('program_category_code', 'pilgrimage_category');
create trigger pilgrimage_price_caps_enforce_subscription_write_gate
    before insert or update or delete on public.pilgrimage_price_caps
    for each row execute function app.enforce_subscription_write_gate();
create trigger pilgrimage_price_caps_guard_change
    before insert or update on public.pilgrimage_price_caps
    for each row execute function app.guard_pilgrimage_price_cap_change();

alter table public.pilgrimage_price_caps enable row level security;
create policy scope_read on public.pilgrimage_price_caps for select to authenticated
    using (tenant_id = (select app.current_tenant_id()));
create policy scope_insert on public.pilgrimage_price_caps for insert to authenticated
    with check (tenant_id = (select app.current_tenant_id())
                and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
create policy scope_update on public.pilgrimage_price_caps for update to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and (select app.has_permission('MANAGE_TENANT_SETTINGS')))
    with check (tenant_id = (select app.current_tenant_id())
                and (select app.has_permission('MANAGE_TENANT_SETTINGS')));
revoke all on table public.pilgrimage_price_caps from anon, authenticated;
grant select, insert, update on table public.pilgrimage_price_caps to authenticated;

-- ---------------------------------------------------------------------------------------------------
-- B. The category on a quotation line, and the cap guard
-- ---------------------------------------------------------------------------------------------------
alter table public.quotation_items add column program_category_code text;
comment on column public.quotation_items.program_category_code is
    'F1 item 2: the pilgrimage category of a hajj or umrah line; required once the tenant has a cap for that service.';

drop trigger quotation_items_enforce_catalog_codes on public.quotation_items;
create trigger quotation_items_enforce_catalog_codes
    before insert or update on public.quotation_items
    for each row execute function app.enforce_catalog_codes(
        'service_type_code', 'service_type', 'program_category_code', 'pilgrimage_category');

create or replace function app.guard_quotation_item_price_cap()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_today date := (now() at time zone 'Africa/Cairo')::date;
    v_cap public.pilgrimage_price_caps.cap_amount%type;
begin
    if new.service_type_code not in ('hajj', 'umrah') then
        return new;
    end if;
    if tg_op = 'UPDATE'
       and new.unit_price is not distinct from old.unit_price
       and new.service_type_code is not distinct from old.service_type_code
       and new.program_category_code is not distinct from old.program_category_code
       and new.currency_code is not distinct from old.currency_code then
        return new;
    end if;

    if not exists (
        select 1 from public.pilgrimage_price_caps c
        where c.tenant_id = new.tenant_id and c.service_type_code = new.service_type_code
          and c.is_active and v_today between c.valid_from and c.valid_to
    ) then
        return new;   -- no cap configured for this service in this window
    end if;

    if new.program_category_code is null then
        raise exception 'a % line needs a pilgrimage category: a price cap is set for this season', new.service_type_code
            using errcode = '23514';
    end if;

    select min(c.cap_amount) into v_cap
    from public.pilgrimage_price_caps c
    where c.tenant_id = new.tenant_id and c.service_type_code = new.service_type_code
      and c.program_category_code = new.program_category_code and c.currency_code = new.currency_code
      and c.is_active and v_today between c.valid_from and c.valid_to;

    if v_cap is null then
        raise exception 'no % price cap for category % in % this season', new.service_type_code,
            new.program_category_code, new.currency_code
            using errcode = '23514';
    end if;
    if new.unit_price > v_cap then
        raise exception 'price above the % cap for category %: % %, cap % %', new.service_type_code,
            new.program_category_code, new.unit_price, new.currency_code, v_cap, new.currency_code
            using errcode = '23514';
    end if;
    return new;
end;
$$;
revoke execute on function app.guard_quotation_item_price_cap() from public;

create trigger quotation_items_guard_price_cap
    before insert or update on public.quotation_items
    for each row execute function app.guard_quotation_item_price_cap();

-- ---------------------------------------------------------------------------------------------------
-- C. The RPC and its public wrapper carry the category
-- ---------------------------------------------------------------------------------------------------
drop function public.add_quotation_item(uuid, text, numeric, numeric, text);
drop function app.add_quotation_item(uuid, text, numeric, numeric, text);

create function app.add_quotation_item(
    p_quotation_id uuid,
    p_service_type_code text,
    p_unit_price numeric,
    p_quantity numeric default 1,
    p_description text default null,
    p_program_category_code text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_q record;
    v_item uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('CREATE_QUOTATION');

    select * into v_q from public.quotations
    where id = p_quotation_id and tenant_id = v_tenant
    for update;
    if not found then
        raise exception 'quotation is not in your tenant';
    end if;
    if v_q.quotation_status_code <> 'draft' then
        raise exception 'items can only be added to a draft quotation (status: %)', v_q.quotation_status_code;
    end if;
    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'service_type' and code = p_service_type_code
    ) then
        raise exception 'unknown service_type_code: %', p_service_type_code;
    end if;
    if p_unit_price < 0 or p_quantity <= 0 then
        raise exception 'unit_price must be >= 0 and quantity > 0';
    end if;

    insert into public.quotation_items (
        tenant_id, quotation_id, service_type_code, description,
        quantity, unit_price, total_amount, currency_code, program_category_code
    ) values (
        v_tenant, p_quotation_id, p_service_type_code, p_description,
        p_quantity, p_unit_price, p_quantity * p_unit_price, v_q.currency_code, p_program_category_code
    )
    returning id into v_item;

    -- MONEY-2: the header total is NOT recomputed here. `quotation_items_recompute_total` has
    -- already done it from the same source, and one arithmetic authority is the decision.

    return v_item;
end;
$$;

create function public.add_quotation_item(
    p_quotation_id uuid,
    p_service_type_code text,
    p_unit_price numeric,
    p_quantity numeric default 1,
    p_description text default null,
    p_program_category_code text default null
)
returns uuid
language sql
set search_path = ''
as $$ select app.add_quotation_item(p_quotation_id => p_quotation_id, p_service_type_code => p_service_type_code,
    p_unit_price => p_unit_price, p_quantity => p_quantity, p_description => p_description,
    p_program_category_code => p_program_category_code); $$;

revoke execute on function app.add_quotation_item(uuid, text, numeric, numeric, text, text) from public, anon;
revoke execute on function public.add_quotation_item(uuid, text, numeric, numeric, text, text) from public, anon;
grant execute on function app.add_quotation_item(uuid, text, numeric, numeric, text, text) to authenticated;
grant execute on function public.add_quotation_item(uuid, text, numeric, numeric, text, text) to authenticated;
