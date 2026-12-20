-- A manager sets a monthly sales target per employee; everyone reads target against actual; a finance holder reads
-- margin and commission per booking, supplier, seller or month.
--
-- FOUND (local stack at 5a3f551, F1 items 11 and 16 in the Batch 6 plan): no target existed anywhere, and margin
-- and commission could be read only per seller (`app.team_sales_performance`). The plan keeps one report family
-- for both items, so both reuse that function's filters and arithmetic rather than a second definition.
--
-- THE SHAPE.
--   * `public.sales_targets`: one target per tenant, employee, month (the first day) and currency. Members read
--     their own row; a holder of MANAGE_USERS or VIEW_FINANCIAL_DOCUMENTS reads the tenant's rows. No member
--     writes the table directly: there is no INSERT, UPDATE or DELETE grant.
--   * `app.set_sales_target(p_user_id, p_month, p_currency_code, p_amount)`: SECURITY DEFINER, asks MANAGE_USERS
--     through `app.authorize` and that the caller can reach the employee (`app.can_reach_user`, which also
--     refuses the caller's own row); upserts, and a null amount removes the target.
--   * `app.sales_target_progress(p_month)`: SECURITY DEFINER, the visible targets of that month with the actual
--     selling total of the employee's items created in that Africa/Cairo month (same item filters as
--     `team_sales_performance`). Selling only: no cost, margin or commission leaves this function.
--   * `app.margin_report(p_by, p_from, p_to, p_branch_id)`: SECURITY DEFINER, asks VIEW_FINANCIAL_DOCUMENTS
--     (and its MFA) once; groups by 'booking', 'supplier', 'seller' or 'month' (Africa/Cairo, YYYY-MM) and
--     currency, with the arithmetic of `team_sales_performance`.
--   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
--
-- NOT CHANGED: booking_items, its column grants, the commission rule, team_sales_performance and every refusal.

-- ---------------------------------------------------------------------------------------------------
-- A. The target table
-- ---------------------------------------------------------------------------------------------------
create table public.sales_targets (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    user_id uuid not null,
    target_month date not null check (target_month = date_trunc('month', target_month)::date),
    currency_code text not null references public.currencies (code) on delete restrict,
    target_amount numeric(19, 4) not null check (target_amount > 0),
    constraint sales_targets_no_nan_check check (target_amount is distinct from 'NaN'::numeric),
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint sales_targets_tenant_id_id_key unique (tenant_id, id),
    constraint sales_targets_one_per_month_key unique (tenant_id, user_id, target_month, currency_code),
    constraint sales_targets_user_fkey foreign key (tenant_id, user_id)
        references public.users (tenant_id, id) on delete restrict,
    constraint sales_targets_created_by_fkey foreign key (tenant_id, created_by)
        references public.users (tenant_id, id) on delete restrict
);
comment on table public.sales_targets is
    'F1 item 11: a monthly sales target per employee and currency, set by a manager through app.set_sales_target.';
create index sales_targets_month_idx on public.sales_targets (tenant_id, target_month);
create index sales_targets_created_by_idx on public.sales_targets (tenant_id, created_by);

create or replace function app.guard_sales_target_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if tg_op = 'UPDATE' then
        if new.tenant_id is distinct from old.tenant_id
           or new.user_id is distinct from old.user_id
           or new.target_month is distinct from old.target_month
           or new.currency_code is distinct from old.currency_code
           or new.created_at is distinct from old.created_at then
            raise exception 'a sales target keeps its tenant, employee, month, currency and creation time'
                using errcode = '23514';
        end if;
        new.updated_at := now();
    end if;
    return new;
end;
$$;
revoke execute on function app.guard_sales_target_change() from public;

create trigger sales_targets_derive_created_by
    before insert or update on public.sales_targets
    for each row execute function app.derive_created_by();
create trigger sales_targets_enforce_subscription_write_gate
    before insert or update or delete on public.sales_targets
    for each row execute function app.enforce_subscription_write_gate();
create trigger sales_targets_guard_change
    before update on public.sales_targets
    for each row execute function app.guard_sales_target_change();

alter table public.sales_targets enable row level security;
create policy scope_read on public.sales_targets for select to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and (user_id = (select app.current_user_id())
                or (select app.has_permission('MANAGE_USERS'))
                or (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))));
revoke all on table public.sales_targets from anon, authenticated;
grant select on table public.sales_targets to authenticated;

-- ---------------------------------------------------------------------------------------------------
-- B. Setting a target
-- ---------------------------------------------------------------------------------------------------
create or replace function app.set_sales_target(
    p_user_id uuid,
    p_month date,
    p_currency_code text,
    p_amount numeric)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_month date;
    v_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('MANAGE_USERS');
    if p_user_id is null or p_month is null or p_currency_code is null then
        raise exception 'employee, month and currency are required' using errcode = '22023';
    end if;
    if not app.can_reach_user(p_user_id) then
        raise exception 'you cannot set a target for this employee' using errcode = '42501';
    end if;
    v_month := date_trunc('month', p_month)::date;

    if p_amount is null then
        delete from public.sales_targets t
         where t.tenant_id = v_tenant and t.user_id = p_user_id
           and t.target_month = v_month and t.currency_code = p_currency_code
        returning t.id into v_id;
        return v_id;
    end if;

    insert into public.sales_targets as t (tenant_id, user_id, target_month, currency_code, target_amount)
    values (v_tenant, p_user_id, v_month, p_currency_code, p_amount)
    on conflict on constraint sales_targets_one_per_month_key
    do update set target_amount = excluded.target_amount
    returning t.id into v_id;
    return v_id;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- C. Target against actual
-- ---------------------------------------------------------------------------------------------------
create or replace function app.sales_target_progress(p_month date default null)
returns table(
    user_id uuid,
    employee_name text,
    target_month date,
    currency_code text,
    target_amount numeric,
    actual_amount numeric,
    item_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_me uuid := app.current_user_id();
    v_all boolean;
    v_month date;
    v_from timestamptz;
    v_to timestamptz;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    v_all := app.has_permission('MANAGE_USERS') or app.has_permission('VIEW_FINANCIAL_DOCUMENTS');
    v_month := date_trunc('month', coalesce(p_month, (now() at time zone 'Africa/Cairo')::date))::date;
    v_from := v_month::timestamp at time zone 'Africa/Cairo';
    v_to := (v_month + interval '1 month')::timestamp at time zone 'Africa/Cairo';

    return query
    select t.user_id, u.full_name, t.target_month, t.currency_code, t.target_amount,
           coalesce(a.actual, 0), coalesce(a.items, 0)
    from public.sales_targets t
    join public.users u on u.tenant_id = t.tenant_id and u.id = t.user_id
    left join lateral (
        select sum(coalesce(bi.selling_amount, 0)) as actual, count(*) as items
        from public.booking_items bi
        where bi.tenant_id = v_tenant
          and bi.sales_owner_user_id = t.user_id
          and bi.currency_code = t.currency_code
          and bi.is_archived = false
          and bi.base_status_code <> all (array['cancelled', 'no_show'])
          and bi.created_at >= v_from and bi.created_at < v_to
    ) a on true
    where t.tenant_id = v_tenant
      and t.target_month = v_month
      and (v_all or t.user_id = v_me)
    order by u.full_name, t.user_id, t.currency_code;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- D. Margin and commission by booking, supplier, seller or month
-- ---------------------------------------------------------------------------------------------------
create or replace function app.margin_report(
    p_by text,
    p_from timestamptz default null,
    p_to timestamptz default null,
    p_branch_id uuid default null)
returns table(
    group_key text,
    group_label text,
    currency_code text,
    item_count bigint,
    selling_total numeric,
    cost_total numeric,
    gross_profit numeric,
    commission_total numeric,
    company_profit numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
    if p_by is null or p_by <> all (array['booking', 'supplier', 'seller', 'month']) then
        raise exception 'p_by must be booking, supplier, seller or month' using errcode = '22023';
    end if;

    return query
    select k.gkey,
           max(k.glabel),
           bi.currency_code,
           count(*),
           sum(coalesce(bi.selling_amount, 0)),
           sum(coalesce(bi.cost_amount, 0)),
           sum(v.gross),
           sum(v.commission),
           sum(v.gross - v.commission)
    from public.booking_items bi
    cross join lateral (
        select coalesce(bi.selling_amount, 0) - coalesce(bi.cost_amount, 0) as gross
    ) g
    cross join lateral (
        select g.gross, round(greatest(g.gross, 0) * coalesce(bi.commission_rate, 0), 2) as commission
    ) v
    left join public.bookings b on b.tenant_id = v_tenant and b.id = bi.booking_id
    left join public.suppliers s on s.tenant_id = v_tenant and s.id = bi.supplier_id
    left join public.users u on u.tenant_id = v_tenant and u.id = bi.sales_owner_user_id
    cross join lateral (
        select case p_by
                   when 'booking' then bi.booking_id::text
                   when 'supplier' then bi.supplier_id::text
                   when 'seller' then bi.sales_owner_user_id::text
                   else to_char(bi.created_at at time zone 'Africa/Cairo', 'YYYY-MM')
               end as gkey,
               case p_by
                   when 'booking' then b.booking_reference
                   when 'supplier' then s.name
                   when 'seller' then u.full_name
                   else to_char(bi.created_at at time zone 'Africa/Cairo', 'YYYY-MM')
               end as glabel
    ) k
    where bi.tenant_id = v_tenant
      and bi.is_archived = false
      and bi.base_status_code <> all (array['cancelled', 'no_show'])
      and (p_from is null or bi.created_at >= p_from)
      and (p_to is null or bi.created_at < p_to)
      and (p_branch_id is null or bi.sales_owner_branch_id = p_branch_id)
    group by k.gkey, bi.currency_code
    order by k.gkey, bi.currency_code;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- E. Public wrappers and grants
-- ---------------------------------------------------------------------------------------------------
create or replace function public.set_sales_target(
    p_user_id uuid, p_month date, p_currency_code text, p_amount numeric)
returns uuid
language sql
set search_path = ''
as $$ select app.set_sales_target(p_user_id => p_user_id, p_month => p_month,
                                  p_currency_code => p_currency_code, p_amount => p_amount); $$;

create or replace function public.sales_target_progress(p_month date default null)
returns table(user_id uuid, employee_name text, target_month date, currency_code text,
              target_amount numeric, actual_amount numeric, item_count bigint)
language sql
set search_path = ''
as $$ select * from app.sales_target_progress(p_month => p_month); $$;

create or replace function public.margin_report(
    p_by text, p_from timestamptz default null, p_to timestamptz default null, p_branch_id uuid default null)
returns table(group_key text, group_label text, currency_code text, item_count bigint, selling_total numeric,
              cost_total numeric, gross_profit numeric, commission_total numeric, company_profit numeric)
language sql
set search_path = ''
as $$ select * from app.margin_report(p_by => p_by, p_from => p_from, p_to => p_to, p_branch_id => p_branch_id); $$;

revoke execute on function app.set_sales_target(uuid, date, text, numeric) from public, anon;
revoke execute on function app.sales_target_progress(date) from public, anon;
revoke execute on function app.margin_report(text, timestamptz, timestamptz, uuid) from public, anon;
revoke execute on function public.set_sales_target(uuid, date, text, numeric) from public, anon, authenticated;
revoke execute on function public.sales_target_progress(date) from public, anon, authenticated;
revoke execute on function public.margin_report(text, timestamptz, timestamptz, uuid) from public, anon, authenticated;
grant execute on function app.set_sales_target(uuid, date, text, numeric) to authenticated;
grant execute on function app.sales_target_progress(date) to authenticated;
grant execute on function app.margin_report(text, timestamptz, timestamptz, uuid) to authenticated;
grant execute on function public.set_sales_target(uuid, date, text, numeric) to authenticated;
grant execute on function public.sales_target_progress(date) to authenticated;
grant execute on function public.margin_report(text, timestamptz, timestamptz, uuid) to authenticated;
