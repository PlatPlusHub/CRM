-- Trip packages: a price list the agency saves once and puts into a quotation in one press.
--
-- WHY. The same trip (nights, hotel, visa, transport) is typed line by line into every quotation, and each typing
-- can go wrong. A saved package holds the lines and the price per person once.
--
-- WHAT IT IS. Two tables: the package and its lines. The package price is the sum of its lines and is never stored,
-- so the two can never disagree. A package is retired, never deleted.
--
-- WHO. Every member of the agency may read packages and use them; saving one needs MANAGE_TENANT_SETTINGS, the
-- same key as the other agency-wide lists. The two functions below are the only way in: `authenticated` holds
-- SELECT on the tables and nothing else.
--
-- WHAT IT DOES NOT CHANGE. The prices are COPIED into the quotation. Editing a package later never touches a
-- quotation that already used it. Every line still goes through app.add_quotation_item, so the price caps, the
-- draft-only rule and the currency rule hold exactly as they do for a line typed by hand.

create table public.trip_packages (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    name text not null check (length(btrim(name)) between 1 and 120),
    nights integer not null check (nights between 0 and 120),
    currency_code text not null references public.currencies (code) on delete restrict,
    is_active boolean not null default true,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint trip_packages_tenant_id_id_key unique (tenant_id, id),
    constraint trip_packages_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict
);

create index trip_packages_created_by_idx on public.trip_packages (tenant_id, created_by);

-- Two active packages with one name could not be told apart in the list, and a double press on Save would make them.
create unique index trip_packages_active_name_key
    on public.trip_packages (tenant_id, lower(btrim(name))) where is_active;

comment on table public.trip_packages is
    'A trip the agency sells again and again. Its price is the sum of trip_package_lines and is never stored. Written only by app.save_trip_package; retired with is_active, never deleted.';

create table public.trip_package_lines (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    package_id uuid not null,
    sort_order integer not null check (sort_order between 1 and 30),
    service_type_code text not null,
    program_category_code text,
    description text check (description is null or length(btrim(description)) between 1 and 500),
    price_per_person numeric(19, 4) not null check (price_per_person >= 0),
    constraint trip_package_lines_no_nan_check check (price_per_person is distinct from 'NaN'::numeric),
    constraint trip_package_lines_package_order_key unique (tenant_id, package_id, sort_order),
    constraint trip_package_lines_package_fkey foreign key (tenant_id, package_id)
        references public.trip_packages (tenant_id, id) on delete restrict
);

comment on table public.trip_package_lines is
    'The services of a trip package, in order, each with its price for one traveller in the package currency. Replaced as a whole by app.save_trip_package.';

create trigger trip_packages_derive_created_by before insert on public.trip_packages
    for each row execute function app.derive_created_by();
create trigger trip_packages_set_updated_at before update on public.trip_packages
    for each row execute function moddatetime('updated_at');
create trigger trip_packages_enforce_subscription_write_gate before insert or update or delete on public.trip_packages
    for each row execute function app.enforce_subscription_write_gate();
create trigger trip_package_lines_enforce_catalog_codes before insert or update on public.trip_package_lines
    for each row execute function app.enforce_catalog_codes(
        'service_type_code', 'service_type', 'program_category_code', 'pilgrimage_category');
create trigger trip_package_lines_enforce_subscription_write_gate
    before insert or update or delete on public.trip_package_lines
    for each row execute function app.enforce_subscription_write_gate();

alter table public.trip_packages enable row level security;
alter table public.trip_package_lines enable row level security;
create policy scope_read on public.trip_packages for select to authenticated
    using (tenant_id = (select app.current_tenant_id()));
create policy scope_read on public.trip_package_lines for select to authenticated
    using (tenant_id = (select app.current_tenant_id()));
revoke all on table public.trip_packages from anon, authenticated;
revoke all on table public.trip_package_lines from anon, authenticated;
grant select on table public.trip_packages to authenticated;
grant select on table public.trip_package_lines to authenticated;

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_active, is_system)
values (null, 'event_type', 'trip_package_saved', 'Trip Package Saved', 949, true, true);

-- Save a new package (p_package_id null) or replace an existing one, lines included, all or nothing.
create function app.save_trip_package(
    p_package_id uuid,
    p_name text,
    p_nights integer,
    p_currency_code text,
    p_is_active boolean,
    p_lines jsonb,
    p_seen_updated_at timestamptz default null
) returns uuid
language plpgsql
security definer
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_package uuid := p_package_id;
    v_seen timestamptz;
    v_was_active boolean;
    v_count integer;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_TENANT_SETTINGS');

    if length(btrim(coalesce(p_name, ''))) not between 1 and 120 then
        raise exception 'a package needs a name of 1 to 120 characters' using errcode = '22023';
    end if;
    if p_nights is null or p_nights not between 0 and 120 then
        raise exception 'nights must be between 0 and 120' using errcode = '22023';
    end if;
    if p_is_active is null then
        raise exception 'a package is either active or retired' using errcode = '22023';
    end if;
    if not exists (select 1 from public.currencies c where c.code = p_currency_code and c.is_active) then
        raise exception 'unknown currency' using errcode = '22023';
    end if;
    if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
        raise exception 'the package lines must be a list' using errcode = '22023';
    end if;
    if jsonb_array_length(p_lines) not between 1 and 30 then
        raise exception 'a package has 1 to 30 lines' using errcode = '22023';
    end if;
    if exists (
        select 1 from jsonb_array_elements(p_lines) e
        where jsonb_typeof(e) <> 'object'
           or coalesce(e ->> 'service_type_code', '') = ''
           or coalesce(e ->> 'price_per_person', '') !~ '^[0-9]{1,15}([.][0-9]{1,4})?$'
           or length(coalesce(e ->> 'description', '')) > 500
    ) then
        raise exception 'each line needs a service, a price of zero or more and a description of at most 500 characters'
            using errcode = '22023';
    end if;

    if v_package is null then
        insert into public.trip_packages (tenant_id, name, nights, currency_code, is_active)
        values (v_tenant, btrim(p_name), p_nights, p_currency_code, p_is_active)
        returning id into v_package;
    else
        select t.updated_at, t.is_active into v_seen, v_was_active
        from public.trip_packages t
        where t.id = v_package and t.tenant_id = v_tenant
        for update;
        if not found then
            raise exception 'the package is not in your tenant' using errcode = '42501';
        end if;
        -- Someone else saved it after this form was opened: their work is not overwritten in silence.
        if p_seen_updated_at is distinct from v_seen then
            raise exception 'the package was changed since you opened it' using errcode = 'P0001';
        end if;
        update public.trip_packages t
        set name = btrim(p_name), nights = p_nights, currency_code = p_currency_code, is_active = p_is_active
        where t.id = v_package and t.tenant_id = v_tenant;
        delete from public.trip_package_lines l where l.package_id = v_package and l.tenant_id = v_tenant;
    end if;

    insert into public.trip_package_lines (
        tenant_id, package_id, sort_order, service_type_code, program_category_code, description, price_per_person)
    select v_tenant, v_package, e.ord::integer, e.line ->> 'service_type_code',
        nullif(e.line ->> 'program_category_code', ''), nullif(btrim(e.line ->> 'description'), ''),
        (e.line ->> 'price_per_person')::numeric(19, 4)
    from jsonb_array_elements(p_lines) with ordinality as e (line, ord);
    get diagnostics v_count = row_count;

    perform app.record_event(
        p_tenant_id => v_tenant,
        p_event_type_code => 'trip_package_saved',
        p_entity_type => 'trip_package',
        p_entity_id => v_package,
        p_actor_user_id => app.current_user_id(),
        p_previous_state => case when v_was_active is null then null when v_was_active then 'active' else 'retired' end,
        p_new_state => case when p_is_active then 'active' else 'retired' end,
        p_payload => jsonb_build_object('lines', v_count));

    return v_package;
end;
$$;

-- Put a package into a draft quotation for a number of travellers. Returns the number of lines added.
-- p_lines_seen and p_package_seen say what the screen showed: the lines on the quotation, and the package's updated_at.
-- SECURITY INVOKER: the caller's own rights on the quotation decide, exactly as for one line typed by hand.
create function app.add_package_to_quotation(
    p_quotation_id uuid,
    p_package_id uuid,
    p_travellers integer,
    p_lines_seen integer,
    p_package_seen timestamptz
) returns integer
language plpgsql
set search_path to ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_status text;
    v_currency text;
    v_active boolean;
    v_updated_at timestamptz;
    v_package_currency text;
    v_lines jsonb;
    v_line jsonb;
    v_there integer;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('CREATE_QUOTATION');
    if p_travellers is null or p_travellers not between 1 and 999 then
        raise exception 'travellers must be between 1 and 999' using errcode = '22023';
    end if;

    select q.quotation_status_code, q.currency_code into v_status, v_currency
    from public.quotations q
    where q.id = p_quotation_id and q.tenant_id = v_tenant
    for update;
    if not found then
        raise exception 'quotation is not in your tenant' using errcode = '42501';
    end if;
    if v_status <> 'draft' then
        raise exception 'items can only be added to a draft quotation (status: %)', v_status;
    end if;

    -- The quotation is locked, so a second press waits here and then finds more lines than its screen showed.
    select count(*)::integer into v_there
    from public.quotation_items i
    where i.quotation_id = p_quotation_id and i.tenant_id = v_tenant;
    if p_lines_seen is distinct from v_there then
        raise exception 'the quotation was changed since you opened it' using errcode = 'P0001';
    end if;

    -- One statement reads the package and its lines, so a save in progress is seen whole or not at all.
    select p.is_active, p.updated_at, p.currency_code,
        (select jsonb_agg(to_jsonb(l) order by l.sort_order) from public.trip_package_lines l
         where l.package_id = p.id and l.tenant_id = p.tenant_id)
    into v_active, v_updated_at, v_package_currency, v_lines
    from public.trip_packages p
    where p.id = p_package_id and p.tenant_id = v_tenant;
    if not found then
        raise exception 'the package is not in your tenant' using errcode = '42501';
    end if;
    if not v_active then
        raise exception 'the package is retired' using errcode = 'P0001';
    end if;
    if p_package_seen is distinct from v_updated_at then
        raise exception 'the package was changed since you opened it' using errcode = 'P0001';
    end if;
    if v_package_currency <> v_currency then
        raise exception 'the package is priced in % and the quotation is in %', v_package_currency, v_currency
            using errcode = '22023';
    end if;

    for v_line in select value from jsonb_array_elements(v_lines) loop
        perform app.add_quotation_item(
            p_quotation_id => p_quotation_id,
            p_service_type_code => v_line ->> 'service_type_code',
            p_unit_price => (v_line ->> 'price_per_person')::numeric,
            p_quantity => p_travellers::numeric,
            p_description => v_line ->> 'description',
            p_program_category_code => v_line ->> 'program_category_code');
    end loop;

    return jsonb_array_length(v_lines);
end;
$$;

create function public.save_trip_package(
    p_package_id uuid,
    p_name text,
    p_nights integer,
    p_currency_code text,
    p_is_active boolean,
    p_lines jsonb,
    p_seen_updated_at timestamptz default null
) returns uuid
language sql
set search_path to ''
as $$
    select app.save_trip_package(p_package_id => p_package_id, p_name => p_name, p_nights => p_nights,
        p_currency_code => p_currency_code, p_is_active => p_is_active, p_lines => p_lines,
        p_seen_updated_at => p_seen_updated_at);
$$;

create function public.add_package_to_quotation(
    p_quotation_id uuid,
    p_package_id uuid,
    p_travellers integer,
    p_lines_seen integer,
    p_package_seen timestamptz
) returns integer
language sql
set search_path to ''
as $$
    select app.add_package_to_quotation(p_quotation_id => p_quotation_id, p_package_id => p_package_id,
        p_travellers => p_travellers, p_lines_seen => p_lines_seen, p_package_seen => p_package_seen);
$$;

revoke execute on function app.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) from public, anon;
revoke execute on function public.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) from public, anon;
revoke execute on function app.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) from public, anon;
revoke execute on function public.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) from public, anon;
grant execute on function app.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) to authenticated;
grant execute on function public.save_trip_package(uuid, text, integer, text, boolean, jsonb, timestamptz) to authenticated;
grant execute on function app.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) to authenticated;
grant execute on function public.add_package_to_quotation(uuid, uuid, integer, integer, timestamptz) to authenticated;
