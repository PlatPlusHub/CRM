-- Office expenses: money the company pays that belongs to no customer, supplier or booking (rent, bank fees, advertising).
--
-- One row per expense. It is never rewritten and never deleted: a wrong one is cancelled with a reason and typed again. It
-- may name the cash box or bank account it was paid from, under the same rules as a payment (FA-2, 20261228100000).
-- Two canon categories are not offered. `supplier_cost`: a supplier is paid as a supplier payment, and writing it here too
-- would count it twice. `salaries`: who may see salaries is still the owner's open decision (OD-1, OD-8).

-- 1. The categories, which a company may add to (canon 25), and the two events.
insert into public.catalog_types (code, name, ownership_type, description, is_active)
values ('expense_category', 'Expense Category', 'tenant_extendable_system', 'What an office expense was for.', true);
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
values (null, 'expense_category', 'advertising', 'Advertising', 10, true, true),
       (null, 'expense_category', 'office', 'Office', 20, true, true),
       (null, 'expense_category', 'bank_fees', 'Bank Fees', 30, true, true),
       (null, 'expense_category', 'transportation', 'Transportation', 40, true, true),
       (null, 'expense_category', 'utilities', 'Utilities', 50, true, true),
       (null, 'expense_category', 'other', 'Other', 60, true, true),
       (null, 'event_type', 'expense_recorded', 'Expense Recorded', 953, true, true),
       (null, 'event_type', 'expense_cancelled', 'Expense Cancelled', 954, true, true);

-- 2. The table.
create table public.expenses (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references public.tenants (id) on delete restrict,
    -- Empty means the cost belongs to the whole company.
    branch_id uuid,
    expense_category_code text not null,
    amount numeric(19, 4) not null,
    currency_code text not null references public.currencies (code) on delete restrict,
    paid_at timestamptz not null default now(),
    paid_to text check (length(btrim(paid_to)) between 1 and 200),
    reference_number text check (length(btrim(reference_number)) between 1 and 100),
    note text check (length(btrim(note)) between 1 and 500),
    financial_account_id uuid,
    exchange_rate_id uuid,
    account_currency_code text references public.currencies (code) on delete restrict,
    account_amount numeric(18, 4),
    cancel_reason text check (length(btrim(cancel_reason)) between 1 and 500),
    cancelled_at timestamptz,
    cancelled_by uuid,
    created_by uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz,
    constraint expenses_branch_id_fkey foreign key (tenant_id, branch_id) references public.branches (tenant_id, id) on delete restrict,
    constraint expenses_financial_account_id_fkey foreign key (tenant_id, financial_account_id)
        references public.financial_accounts (tenant_id, id) on delete restrict,
    constraint expenses_exchange_rate_id_fkey foreign key (tenant_id, exchange_rate_id)
        references public.exchange_rates (tenant_id, id) on delete restrict,
    constraint expenses_created_by_fkey foreign key (tenant_id, created_by) references public.users (tenant_id, id) on delete restrict,
    constraint expenses_cancelled_by_fkey foreign key (tenant_id, cancelled_by) references public.users (tenant_id, id) on delete restrict,
    constraint expenses_amount_positive_check check (amount > 0 and amount is distinct from 'NaN'::numeric),
    constraint expenses_cancelled_with_reason_check check ((cancelled_at is null) = (cancel_reason is null)),
    constraint expenses_account_amount_needs_currency_check
        check ((account_amount is null) = (account_currency_code is null)
           and (account_amount is null) = (financial_account_id is null)
           and (exchange_rate_id is null or financial_account_id is not null)),
    constraint expenses_account_amount_nonneg_check
        check (account_amount is null or (account_amount >= 0 and account_amount is distinct from 'NaN'::numeric))
);
comment on table public.expenses is
    'Money the company paid that belongs to no customer, supplier or booking. A wrong row is cancelled with a reason, never rewritten.';
create index expenses_paid_at_idx on public.expenses (tenant_id, paid_at desc);
create index expenses_branch_id_idx on public.expenses (tenant_id, branch_id);
create index expenses_financial_account_id_idx on public.expenses (tenant_id, financial_account_id);
create index expenses_exchange_rate_id_idx on public.expenses (tenant_id, exchange_rate_id);
create index expenses_created_by_idx on public.expenses (tenant_id, created_by);
create index expenses_cancelled_by_idx on public.expenses (tenant_id, cancelled_by);

-- 3. Who may write, and what may change afterwards: the account, or a cancel with its reason. Nothing after a cancel.
create function app.guard_expense_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_open text[] := array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount',
        'cancel_reason', 'cancelled_at', 'cancelled_by', 'updated_at'];
begin
    if (select auth.uid()) is not null then
        perform app.authorize('RECORD_PAYMENT');
    end if;
    if tg_op = 'INSERT' then
        if new.cancel_reason is not null or new.cancelled_at is not null or new.cancelled_by is not null then
            raise exception 'an expense starts uncancelled' using errcode = '23514';
        end if;
        if (new.paid_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
            raise exception 'an expense cannot be dated after today' using errcode = '23514';
        end if;
        return new;
    end if;
    if old.cancelled_at is not null then
        raise exception 'this expense is cancelled and never changes again' using errcode = '23514';
    end if;
    if to_jsonb(new) - v_open is distinct from to_jsonb(old) - v_open then
        raise exception 'an expense is never rewritten: cancel it and record the right one' using errcode = '23514';
    end if;
    new.cancelled_at := case when new.cancel_reason is null then null else now() end;
    new.cancelled_by := case when new.cancel_reason is null then null else app.current_user_id() end;
    new.updated_at := now();
    return new;
end;
$$;
revoke all on function app.guard_expense_change() from public, anon, authenticated;

create trigger expenses_guard_amount_step before insert on public.expenses
    for each row execute function app.guard_amount_step('amount');
create trigger expenses_derive_created_by before insert or update on public.expenses
    for each row execute function app.derive_created_by();
create trigger expenses_enforce_catalog_codes before insert or update on public.expenses
    for each row execute function app.enforce_catalog_codes('expense_category_code', 'expense_category');
create trigger expenses_enforce_subscription_write_gate before insert or update or delete on public.expenses
    for each row execute function app.enforce_subscription_write_gate();
create trigger expenses_guard_change before insert or update on public.expenses
    for each row execute function app.guard_expense_change();
create trigger expenses_guard_money_account_is_open before insert or update of financial_account_id, exchange_rate_id on public.expenses
    for each row when (new.financial_account_id is not null) execute function app.guard_money_account_is_open();
-- After `expenses_guard_change`, which asks for the key: this one's refusals name the currency of the account.
create trigger expenses_guard_money_account_posting before insert or update on public.expenses
    for each row execute function app.guard_account_posting();

-- Read with the key, and after the second step of signing in where the role asks for one.
alter table public.expenses enable row level security;
create policy scope_read on public.expenses for select to authenticated
    using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))
           and (select app.mfa_satisfied()));
create policy scope_insert on public.expenses for insert to authenticated
    with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('RECORD_PAYMENT')));
create policy scope_update on public.expenses for update to authenticated
    using (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('RECORD_PAYMENT')))
    with check (tenant_id = (select app.current_tenant_id()) and (select app.has_permission('RECORD_PAYMENT')));
revoke all on table public.expenses from anon, authenticated;
grant select, insert, update (financial_account_id, exchange_rate_id, cancel_reason) on table public.expenses to authenticated;

-- 4. The trace: recorded, cancelled, and (through the money accounts' own trigger) moved to another account.
create function app.emit_expense_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    perform app.record_event(new.tenant_id, case tg_op when 'INSERT' then 'expense_recorded' else 'expense_cancelled' end,
        'expense', new.id, app.current_user_id(), null, null, new.cancel_reason,
        jsonb_build_object('expense_category_code', new.expense_category_code, 'amount', new.amount, 'currency_code', new.currency_code,
            'paid_at', new.paid_at, 'branch_id', new.branch_id, 'financial_account_id', new.financial_account_id), 'info');
    return null;
end;
$$;
revoke all on function app.emit_expense_event() from public, anon, authenticated;
create trigger expenses_emit_recorded after insert on public.expenses
    for each row execute function app.emit_expense_event();
create trigger expenses_emit_cancelled after update of cancel_reason on public.expenses
    for each row when (old.cancelled_at is null and new.cancelled_at is not null) execute function app.emit_expense_event();

create or replace function app.emit_money_account_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_new jsonb := to_jsonb(new);
    v_old jsonb;
    v_cols text[] := case when tg_table_name = 'financial_accounts'
        then array['name', 'financial_account_type_code', 'currency_code', 'opening_balance', 'is_active']
        else array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount'] end;
    v_prev jsonb;
    v_next jsonb;
begin
    select jsonb_object_agg(c, v_new -> c) into v_next from unnest(v_cols) as c;
    if tg_op = 'INSERT' then
        perform app.record_event(new.tenant_id, 'financial_account_created', 'financial_account', new.id, app.current_user_id(),
            null, null, null, v_next, 'info');
        return null;
    end if;
    v_old := to_jsonb(old);
    select jsonb_object_agg(c, v_old -> c) into v_prev from unnest(v_cols) as c;
    if v_prev is distinct from v_next then
        perform app.record_event(new.tenant_id, 'money_account_changed',
            case tg_table_name when 'financial_accounts' then 'financial_account' when 'payments' then 'payment' when 'expenses' then 'expense' else 'refund' end,
            new.id, app.current_user_id(), null, null, null,
            jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    end if;
    return null;
end;
$$;
create trigger expenses_emit_account_change after update of financial_account_id, exchange_rate_id on public.expenses
    for each row when (new.cancelled_at is null) execute function app.emit_money_account_event();

-- An expense fixes the account's currency and type like any other money.
CREATE OR REPLACE FUNCTION app.forbid_used_account_redenomination()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
    v_column text;
begin
    if new.currency_code is not distinct from old.currency_code
       and new.financial_account_type_code is not distinct from old.financial_account_type_code then
        return new;
    end if;

    -- Wait for money that is still going in: its foreign key holds the account, and only then is it visible below.
    perform 1 from public.financial_accounts a where a.tenant_id = old.tenant_id and a.id = old.id for update;

    -- Tenant-qualified even though RLS is bypassed here, because it is bypassed here: the composite
    -- FK guarantees a payment's account is in its own tenant, and this predicate says so out loud
    -- rather than relying on the reader to remember it.
    if exists (
        select 1
        from public.payments p
        where p.tenant_id            = old.tenant_id
          and p.financial_account_id = old.id
    ) or exists (
        select 1 from public.refunds r where r.tenant_id = old.tenant_id and r.financial_account_id = old.id
    ) or exists (
        select 1 from public.expenses e where e.tenant_id = old.tenant_id and e.financial_account_id = old.id
    ) then
        v_column := case
            when new.currency_code is distinct from old.currency_code then 'currency_code'
            else 'financial_account_type_code'
        end;
        raise exception
            'financial_accounts.% is fixed once money has moved through the account: '
            'payments are already recorded against account %',
            v_column, old.id
            using errcode = '42501';
    end if;

    return new;
end
$function$;

-- A rate an expense was paid at keeps its meaning like any other used rate. Without this, rewriting the rate changed the
-- expense's amount in its account the next time the row was touched.
CREATE OR REPLACE FUNCTION app.guard_exchange_rate_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
    if tg_op = 'UPDATE'
       and (new.tenant_id, new.from_currency_code, new.to_currency_code, new.rate, new.effective_at, new.source_note)
           is distinct from (old.tenant_id, old.from_currency_code, old.to_currency_code, old.rate, old.effective_at, old.source_note) then
        -- Wait for money that is still going in at this rate: its foreign key holds the row, and only then is it visible below.
        perform 1 from public.exchange_rates r where r.tenant_id = old.tenant_id and r.id = old.id for update;
        if exists (select 1 from public.booking_items b
                    where b.tenant_id = old.tenant_id and b.exchange_rate_id = old.id)
           or exists (select 1 from public.payments p
                       where p.tenant_id = old.tenant_id and p.exchange_rate_id = old.id)
           or exists (select 1 from public.refunds r
                       where r.tenant_id = old.tenant_id and r.exchange_rate_id = old.id)
           or exists (select 1 from public.expenses e
                       where e.tenant_id = old.tenant_id and e.exchange_rate_id = old.id)
           or exists (select 1 from public.payment_allocations a
                       where a.tenant_id = old.tenant_id and a.exchange_rate_id = old.id)
           or exists (select 1 from public.exchange_rate_adjustments x
                       where x.tenant_id = old.tenant_id
                         and (x.original_exchange_rate_id = old.id or x.new_exchange_rate_id = old.id)) then
            raise exception 'exchange rate % is cited by recorded money: set a new rate and record an adjustment', old.id
                using errcode = 'check_violation';
        end if;
    end if;
    if (select auth.uid()) is null then
        return new;
    end if;
    perform app.authorize('SET_EXCHANGE_RATE');
    return new;
end;
$function$;

-- 5. An expense paid from an account is a movement of that account, and one that names none is listed with the others.
drop function app.money_movements();
create function app.money_movements()
returns table (kind text, source_id uuid, happened_at timestamptz, financial_account_id uuid, amount numeric, currency_code text,
    account_amount numeric, exchange_rate_id uuid, customer_id uuid, supplier_id uuid, reference text, payee text)
language sql
stable
set search_path = ''
as $$
    select p.payment_direction_code, p.id, p.paid_at, p.financial_account_id, s.sign * p.amount, p.currency_code,
           s.sign * p.account_amount, p.exchange_rate_id, p.customer_id, p.supplier_id, p.reference_number, null
    from public.payments p
    cross join lateral (select case p.payment_direction_code when 'customer_payment' then 1 else -1 end as sign) s
    where p.tenant_id = (select app.current_tenant_id())
      and p.payment_direction_code in ('customer_payment', 'supplier_payment')
    union all
    select r.payment_direction_code, r.id, coalesce(r.completed_at, r.requested_at), r.financial_account_id, s.sign * r.amount,
           r.currency_code, s.sign * r.account_amount, r.exchange_rate_id, r.customer_id, r.supplier_id, null, null
    from public.refunds r
    cross join lateral (select case r.payment_direction_code when 'supplier_refund' then 1 else -1 end as sign) s
    where r.tenant_id = (select app.current_tenant_id())
      and r.refund_status_code = 'completed'
      and r.payment_direction_code in ('customer_refund', 'supplier_refund')
    union all
    select 'office_expense', e.id, e.paid_at, e.financial_account_id, -e.amount, e.currency_code, -e.account_amount, e.exchange_rate_id,
           null, null, e.reference_number, e.paid_to
    from public.expenses e
    where e.tenant_id = (select app.current_tenant_id()) and e.cancelled_at is null
$$;
revoke all on function app.money_movements() from public, anon, authenticated;

create or replace function app.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null)
returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
    currency_code text, rate numeric, account_amount numeric, balance numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_to date := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
    v_from date := coalesce(p_from, date_trunc('month', v_to)::date);
    v_before numeric;
    -- A customer is named only to a reader whose branches hold the customer, as on the customer's own page.
    v_all boolean := app.has_tenant_wide_read();
    v_branches uuid[] := array(select app.visible_branch_ids());
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');
    if v_from > v_to then
        raise exception 'the period starts after its end' using errcode = '22023';
    end if;
    if p_financial_account_id is not null then
        select a.opening_balance + coalesce((select sum(m.account_amount) from app.money_movements() m
                 where m.financial_account_id = a.id and (m.happened_at at time zone 'Africa/Cairo')::date < v_from), 0)
          into v_before
        from public.financial_accounts a
        where a.id = p_financial_account_id and a.tenant_id = v_tenant;
        if not found then
            raise exception 'money account is not in your tenant';
        end if;
    end if;

    return query
    select 0, v_from, 'opening'::text, null::uuid, null::text, null::text, null::numeric, null::text, null::numeric, null::numeric, v_before
    where p_financial_account_id is not null
    union all
    select (row_number() over w)::integer, (m.happened_at at time zone 'Africa/Cairo')::date, m.kind, m.source_id,
           coalesce(c.full_name, c.company_name, s.name, m.payee), m.reference, m.amount, m.currency_code, r.rate, m.account_amount,
           v_before + sum(m.account_amount) over w
    from app.money_movements() m
    left join public.customers c on c.id = m.customer_id and c.tenant_id = v_tenant and (v_all or c.branch_id = any (v_branches))
    left join public.suppliers s on s.id = m.supplier_id and s.tenant_id = v_tenant
    left join public.exchange_rates r on r.id = m.exchange_rate_id and r.tenant_id = v_tenant
    where m.financial_account_id is not distinct from p_financial_account_id
      and (m.happened_at at time zone 'Africa/Cairo')::date between v_from and v_to
    -- Two movements of one instant keep one order, money in first, so the balance after each line never changes between visits.
    window w as (order by m.happened_at, (m.account_amount < 0), m.source_id)
    order by 1;
end;
$$;

-- 6. The day's cash takes the expenses off, or the drawer and the page would never agree. The other columns do not change.
drop function public.daily_cash_summary(date);
drop function app.daily_cash_summary(date);
create function app.daily_cash_summary(p_date date default null)
returns table(
    branch_id uuid,
    branch_name text,
    currency_code text,
    customer_received numeric,
    supplier_paid numeric,
    customer_refunded numeric,
    supplier_refunded numeric,
    expenses_paid numeric,
    net numeric,
    entry_count integer)
language plpgsql
stable
security definer
set search_path to ''
as $function$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_date date;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

    v_date := coalesce(p_date, (now() at time zone 'Africa/Cairo')::date);

    return query
    with m as (
        select p.booking_id, coalesce(p.received_by, p.created_by) as uid, p.paid_at as at, p.currency_code as cur,
               case when p.payment_direction_code = 'customer_payment' then p.amount else 0 end as c_in,
               case when p.payment_direction_code = 'supplier_payment' then p.amount else 0 end as s_out,
               0::numeric as c_out, 0::numeric as s_in, 0::numeric as e_out, null::uuid as own_branch, false as is_expense
        from public.payments p
        where p.tenant_id = v_tenant
          and p.payment_direction_code in ('customer_payment', 'supplier_payment')
          and (p.paid_at at time zone 'Africa/Cairo')::date = v_date
        union all
        select r.booking_id, r.created_by, coalesce(r.completed_at, r.requested_at), r.currency_code,
               0, 0,
               case when r.payment_direction_code = 'customer_refund' then r.amount else 0 end,
               case when r.payment_direction_code = 'supplier_refund' then r.amount else 0 end,
               0, null, false
        from public.refunds r
        where r.tenant_id = v_tenant
          and r.refund_status_code = 'completed'
          and r.payment_direction_code in ('customer_refund', 'supplier_refund')
          and (coalesce(r.completed_at, r.requested_at) at time zone 'Africa/Cairo')::date = v_date
        union all
        -- An expense names its branch itself; one of the whole company stays without a branch.
        select null, e.created_by, e.paid_at, e.currency_code, 0, 0, 0, 0, e.amount, e.branch_id, true
        from public.expenses e
        where e.tenant_id = v_tenant and e.cancelled_at is null
          and (e.paid_at at time zone 'Africa/Cairo')::date = v_date
    ),
    mb as (
        select case when m.is_expense then m.own_branch else coalesce(
                   (select b.branch_id from public.bookings b where b.id = m.booking_id and b.tenant_id = v_tenant),
                   (select a.branch_id from public.user_branch_assignments a
                     where a.tenant_id = v_tenant and a.user_id = m.uid and a.is_primary
                       and a.starts_at <= m.at and (a.ends_at is null or a.ends_at > m.at)
                     order by a.starts_at desc limit 1)) end as bid,
               m.*
        from m
    )
    select mb.bid, br.name, mb.cur,
           sum(mb.c_in), sum(mb.s_out), sum(mb.c_out), sum(mb.s_in), sum(mb.e_out),
           sum(mb.c_in + mb.s_in - mb.s_out - mb.c_out - mb.e_out),
           count(*)::integer
    from mb
    left join public.branches br on br.id = mb.bid and br.tenant_id = v_tenant
    group by mb.bid, br.name, mb.cur
    order by br.name nulls last, mb.cur;
end;
$function$;
create function public.daily_cash_summary(p_date date default null)
returns table(
    branch_id uuid,
    branch_name text,
    currency_code text,
    customer_received numeric,
    supplier_paid numeric,
    customer_refunded numeric,
    supplier_refunded numeric,
    expenses_paid numeric,
    net numeric,
    entry_count integer)
language sql
set search_path to ''
as $function$ select * from app.daily_cash_summary(p_date => p_date); $function$;
revoke all on function app.daily_cash_summary(date), public.daily_cash_summary(date) from public, anon, authenticated;
grant execute on function app.daily_cash_summary(date), public.daily_cash_summary(date) to authenticated;
