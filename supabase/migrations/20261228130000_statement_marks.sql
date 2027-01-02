-- Matching: which money the company has already seen on the statement of its bank account or in its cash count.
--
-- One date on the money itself, no new table and no second approval (not `payments.verified_at`: VERIFY-1, 202607059300).
-- Several lines are marked in one step, all of them or none. While a line is marked its money, account and date are
-- frozen: a balance that agreed with the bank must not move silently afterwards. Take the mark off first, then correct.

-- 1. The date, and the event.
insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
values (null, 'event_type', 'statement_mark_changed', 'Statement Mark Changed', 955, true, true);
alter table public.payments add column statement_date date;
alter table public.refunds add column statement_date date;
alter table public.expenses add column statement_date date;

-- 2. The rule, on the row, whoever writes it. Signed-in staff change a mark only through the function in part 4.
-- Only a completed refund names an account, and a cancelled expense never changes, so an account is all the mark asks for.
create function app.guard_statement_mark()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_new jsonb := to_jsonb(new);
    v_old jsonb;
    v_frozen text[] := array['tenant_id', 'financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount', 'amount',
        'currency_code', 'payment_direction_code', 'paid_at', 'refund_status_code', 'completed_at', 'cancelled_at'];
    v_moved boolean;
begin
    if tg_op = 'INSERT' then
        if new.statement_date is not null then
            raise exception 'new money starts without a statement mark' using errcode = '23514';
        end if;
        return new;
    end if;
    v_old := to_jsonb(old);
    v_moved := exists (select 1 from unnest(v_frozen) c where v_new -> c is distinct from v_old -> c);
    -- The key comes first, so whoever lacks it gets one answer whether the money is marked or not. The guards of a refund and
    -- of an expense have already asked for theirs, and so has a payment's own, but not for its company. (What it is in the
    -- account is worked out on every save, whatever is typed.)
    if (select auth.uid()) is not null and (new.statement_date is distinct from old.statement_date
            or (tg_table_name = 'payments' and new.tenant_id is distinct from old.tenant_id)) then
        perform app.authorize('RECORD_PAYMENT');
    end if;
    if new.statement_date is null then
        return new;
    end if;
    if old.statement_date is not null and v_moved then
        raise exception 'this money is marked as seen on a statement: take the mark off first' using errcode = '23514';
    end if;
    if new.statement_date is not distinct from old.statement_date then
        return new;
    end if;
    if new.financial_account_id is null then
        raise exception 'money with no account cannot be on a statement' using errcode = '23514';
    end if;
    if new.statement_date > (now() at time zone 'Africa/Cairo')::date then
        raise exception 'a statement cannot be dated after today' using errcode = '23514';
    end if;
    return new;
end;
$$;
revoke all on function app.guard_statement_mark() from public, anon, authenticated;
create trigger payments_guard_statement_mark before insert or update on public.payments
    for each row execute function app.guard_statement_mark();
create trigger refunds_guard_statement_mark before insert or update on public.refunds
    for each row execute function app.guard_statement_mark();
create trigger expenses_guard_statement_mark before insert or update on public.expenses
    for each row execute function app.guard_statement_mark();

-- An expense is still never rewritten; its mark is one more thing that may change.
create or replace function app.guard_expense_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_open text[] := array['financial_account_id', 'exchange_rate_id', 'account_currency_code', 'account_amount',
        'statement_date', 'cancel_reason', 'cancelled_at', 'cancelled_by', 'updated_at'];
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

-- 3. The trace: who set, moved or took off a mark, with the date before and after.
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
        when tg_name like '%\_emit\_statement\_mark' then array['statement_date', 'financial_account_id']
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
        perform app.record_event(new.tenant_id, case when tg_name like '%\_emit\_statement\_mark' then 'statement_mark_changed' else 'money_account_changed' end,
            case tg_table_name when 'financial_accounts' then 'financial_account' when 'payments' then 'payment' when 'expenses' then 'expense' else 'refund' end,
            new.id, app.current_user_id(), null, null, null,
            jsonb_build_object('previous', v_prev, 'current', v_next), 'info');
    end if;
    return null;
end;
$$;

create trigger payments_emit_statement_mark after update of statement_date on public.payments
    for each row when (new.statement_date is distinct from old.statement_date) execute function app.emit_money_account_event();
create trigger refunds_emit_statement_mark after update of statement_date on public.refunds
    for each row when (new.statement_date is distinct from old.statement_date) execute function app.emit_money_account_event();
create trigger expenses_emit_statement_mark after update of statement_date on public.expenses
    for each row when (new.statement_date is distinct from old.statement_date) execute function app.emit_money_account_event();

-- A refund's own guard asks RECORD_REFUND for every change. A mark is no change of the refund, and the rule above already asks
-- for its key, so setting or taking off a mark alone passes here.
create or replace function app.guard_refund_integrity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if (select auth.uid()) is null then
        return new;
    end if;

    if new.amount <= 0 then
        raise exception 'refund amount must be greater than zero'
            using errcode = '23514';
    end if;

    if tg_op = 'INSERT' then
        if new.refund_status_code is distinct from 'requested'
           or new.completed_at is not null then
            raise exception 'a refund starts requested without a completion time'
                using errcode = '23514';
        end if;
        return new;
    end if;

    if new.statement_date is distinct from old.statement_date
       and to_jsonb(new) - array['statement_date', 'updated_at'] = to_jsonb(old) - array['statement_date', 'updated_at'] then
        return new;
    end if;
    perform app.authorize('RECORD_REFUND');

    if new.refund_status_code = 'completed'
       and old.refund_status_code is distinct from 'completed' then
        new.completed_at := now();
    else
        new.completed_at := old.completed_at;
    end if;

    return new;
end;
$$;

-- 4. Mark the chosen lines of one account, or take their marks off (no date). The account row is locked first, so two people
-- never wait for each other in a circle. Each line is its id and the version the reader got with it, which stands for its kind,
-- its signed amount in the account, its day and its mark, to the last digit. The kind is in it because a payment, a refund and an
-- expense may hold one id: each line sent finds one row or none. A line that no longer has its version is refused, and then nothing
-- of the call stays. A line whose amount in the account is not known has no version, so it is never marked.
create function app.money_line_version(p_kind text, p_account_amount numeric, p_happened_at timestamptz, p_statement_date date)
returns text
language sql
stable
set search_path = ''
as $$
    -- Written as JSON, whose dates read the same in every session.
    select case when p_account_amount is not null
        then md5(jsonb_build_array(p_kind, trim_scale(p_account_amount), (p_happened_at at time zone 'Africa/Cairo')::date, p_statement_date)::text) end
$$;
revoke all on function app.money_line_version(text, numeric, timestamptz, date) from public, anon, authenticated;

create function app.mark_statement_lines(p_financial_account_id uuid, p_lines jsonb, p_statement_date date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_done integer := 0;
    v_part integer;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('RECORD_PAYMENT');
    if jsonb_typeof(p_lines) is distinct from 'array' or p_lines = '[]' then
        raise exception 'choose at least one line' using errcode = '22023';
    end if;
    perform 1 from public.financial_accounts a where a.id = p_financial_account_id and a.tenant_id = v_tenant for no key update;
    if not found then
        raise exception 'money account is not in your tenant';
    end if;

    update public.payments p set statement_date = p_statement_date
    from jsonb_to_recordset(p_lines) as l(id uuid, version text)
    where p.id = l.id and p.tenant_id = v_tenant and p.financial_account_id = p_financial_account_id
      and p.payment_direction_code in ('customer_payment', 'supplier_payment')
      and (p.statement_date is null) = (p_statement_date is not null)
      and l.version = app.money_line_version(p.payment_direction_code, case p.payment_direction_code when 'customer_payment' then 1 else -1 end * p.account_amount,
            p.paid_at, p.statement_date);
    get diagnostics v_part = row_count;
    v_done := v_done + v_part;
    update public.refunds r set statement_date = p_statement_date
    from jsonb_to_recordset(p_lines) as l(id uuid, version text)
    where r.id = l.id and r.tenant_id = v_tenant and r.financial_account_id = p_financial_account_id
      and r.payment_direction_code in ('customer_refund', 'supplier_refund')
      and (r.statement_date is null) = (p_statement_date is not null)
      and l.version = app.money_line_version(r.payment_direction_code, case r.payment_direction_code when 'supplier_refund' then 1 else -1 end * r.account_amount,
            coalesce(r.completed_at, r.requested_at), r.statement_date);
    get diagnostics v_part = row_count;
    v_done := v_done + v_part;
    update public.expenses e set statement_date = p_statement_date
    from jsonb_to_recordset(p_lines) as l(id uuid, version text)
    where e.id = l.id and e.tenant_id = v_tenant and e.financial_account_id = p_financial_account_id
      and (e.statement_date is null) = (p_statement_date is not null)
      and l.version = app.money_line_version('office_expense', -e.account_amount, e.paid_at, e.statement_date);
    get diagnostics v_part = row_count;
    v_done := v_done + v_part;

    if v_done <> jsonb_array_length(p_lines) then
        raise exception 'some of these lines changed since you opened the page' using errcode = '23514';
    end if;
    return v_done;
end;
$$;
create function public.mark_statement_lines(p_financial_account_id uuid, p_lines jsonb, p_statement_date date default null)
returns integer
language sql
set search_path = ''
as $$ select app.mark_statement_lines(p_financial_account_id, p_lines, p_statement_date) $$;

-- 5. Reading it: the mark on every line, the lines not seen yet over all time, and what the statement should say.
drop function public.financial_account_movements(uuid, date, date);
drop function app.financial_account_movements(uuid, date, date);
drop function public.financial_account_balances();
drop function app.financial_account_balances();
drop function app.money_movements();
create function app.money_movements()
returns table (kind text, source_id uuid, happened_at timestamptz, financial_account_id uuid, amount numeric, currency_code text,
    account_amount numeric, exchange_rate_id uuid, customer_id uuid, supplier_id uuid, reference text, payee text, statement_date date)
language sql
stable
set search_path = ''
as $$
    select p.payment_direction_code, p.id, p.paid_at, p.financial_account_id, s.sign * p.amount, p.currency_code,
           s.sign * p.account_amount, p.exchange_rate_id, p.customer_id, p.supplier_id, p.reference_number, null, p.statement_date
    from public.payments p
    cross join lateral (select case p.payment_direction_code when 'customer_payment' then 1 else -1 end as sign) s
    where p.tenant_id = (select app.current_tenant_id())
      and p.payment_direction_code in ('customer_payment', 'supplier_payment')
    union all
    select r.payment_direction_code, r.id, coalesce(r.completed_at, r.requested_at), r.financial_account_id, s.sign * r.amount,
           r.currency_code, s.sign * r.account_amount, r.exchange_rate_id, r.customer_id, r.supplier_id, null, null, r.statement_date
    from public.refunds r
    cross join lateral (select case r.payment_direction_code when 'supplier_refund' then 1 else -1 end as sign) s
    where r.tenant_id = (select app.current_tenant_id())
      and r.refund_status_code = 'completed'
      and r.payment_direction_code in ('customer_refund', 'supplier_refund')
    union all
    select 'office_expense', e.id, e.paid_at, e.financial_account_id, -e.amount, e.currency_code, -e.account_amount, e.exchange_rate_id,
           null, null, e.reference_number, e.paid_to, e.statement_date
    from public.expenses e
    where e.tenant_id = (select app.current_tenant_id()) and e.cancelled_at is null
$$;
revoke all on function app.money_movements() from public, anon, authenticated;

create function app.financial_account_balances()
returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
    opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz,
    statement_balance numeric, unseen integer)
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
        raise exception 'no active tenant for caller';
    end if;
    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

    return query
    with m as materialized (select * from app.money_movements())
    select a.id, a.name, a.financial_account_type_code, a.currency_code, a.is_active, a.opening_balance,
           coalesce(sum(m.account_amount) filter (where m.account_amount > 0), 0),
           coalesce(-sum(m.account_amount) filter (where m.account_amount < 0), 0),
           a.opening_balance + coalesce(sum(m.account_amount), 0),
           count(m.source_id)::integer, max(m.happened_at),
           a.opening_balance + coalesce(sum(m.account_amount) filter (where m.statement_date is not null), 0),
           (count(m.source_id) filter (where m.statement_date is null))::integer
    from public.financial_accounts a
    left join m on m.financial_account_id = a.id
    where a.tenant_id = v_tenant
    group by a.id
    union all
    select null, null, null, m.currency_code, null, null,
           coalesce(sum(m.amount) filter (where m.amount > 0), 0),
           coalesce(-sum(m.amount) filter (where m.amount < 0), 0),
           null, count(*)::integer, max(m.happened_at), null, null
    from m
    where m.financial_account_id is null
    group by m.currency_code
    order by 5 desc nulls last, 2 nulls last, 4;
end;
$$;

-- With p_unseen_only: every line not seen yet, from the first day, without a running balance.
create function app.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null,
    p_unseen_only boolean default false)
returns table (line_no integer, entry_date date, kind text, source_id uuid, party_name text, reference text, amount numeric,
    currency_code text, rate numeric, account_amount numeric, balance numeric, statement_date date, line_version text)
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
    if p_unseen_only then
        v_from := '-infinity';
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
    select 0, v_from, 'opening'::text, null::uuid, null::text, null::text, null::numeric, null::text, null::numeric, null::numeric, v_before, null::date, null::text
    where p_financial_account_id is not null and not p_unseen_only
    union all
    select (row_number() over w)::integer, (m.happened_at at time zone 'Africa/Cairo')::date, m.kind, m.source_id,
           coalesce(c.full_name, c.company_name, s.name, m.payee), m.reference, m.amount, m.currency_code, r.rate, m.account_amount,
           case when not p_unseen_only then v_before + sum(m.account_amount) over w end, m.statement_date,
           app.money_line_version(m.kind, m.account_amount, m.happened_at, m.statement_date)
    from app.money_movements() m
    left join public.customers c on c.id = m.customer_id and c.tenant_id = v_tenant and (v_all or c.branch_id = any (v_branches))
    left join public.suppliers s on s.id = m.supplier_id and s.tenant_id = v_tenant
    left join public.exchange_rates r on r.id = m.exchange_rate_id and r.tenant_id = v_tenant
    where m.financial_account_id is not distinct from p_financial_account_id
      and (m.happened_at at time zone 'Africa/Cairo')::date between v_from and v_to
      and (not p_unseen_only or m.statement_date is null)
    -- Two movements of one instant keep one order, money in first, so the balance after each line never changes between visits.
    window w as (order by m.happened_at, (m.account_amount < 0), m.source_id)
    order by 1;
end;
$$;

create function public.financial_account_balances()
returns table (financial_account_id uuid, name text, financial_account_type_code text, currency_code text, is_active boolean,
    opening_balance numeric, money_in numeric, money_out numeric, balance numeric, movements integer, last_at timestamptz,
    statement_balance numeric, unseen integer)
language sql
stable
set search_path = ''
as $$ select * from app.financial_account_balances() $$;

-- The whole list in one answer: read a page at a time, a payment moved between two pages could stand in it twice or not at all.
-- The unseen lines stop at the most one save marks, and one nobody can mark takes no place from one that can be; a period stops one
-- past the most the app reads, which then refuses it.
create function public.financial_account_movements(p_financial_account_id uuid default null, p_from date default null, p_to date default null,
    p_unseen_only boolean default false)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select coalesce(jsonb_agg(to_jsonb(m) order by m.line_no), '[]')
    from (select * from app.financial_account_movements(p_financial_account_id, p_from, p_to, p_unseen_only)
          order by p_unseen_only and line_version is null, line_no limit case when p_unseen_only then 500 else 20001 end) m
$$;

-- 6. Which account money moved through is finance's own reading. Staff who may open a payment or a refund still read all the
-- rest of it, so the new columns close and this answers for one payment or refund, and says nothing to anyone without the key
-- or without the second step their role asks for.
create function app.money_posting(p_kind text, p_id uuid)
returns table (financial_account_id uuid, account_name text, exchange_rate_id uuid, account_currency_code text, account_amount numeric,
    statement_date date)
language sql
stable
security definer
set search_path = ''
as $$
    select m.financial_account_id, a.name, m.exchange_rate_id, m.account_currency_code, m.account_amount, m.statement_date
    from (select p.tenant_id, p.financial_account_id, p.exchange_rate_id, p.account_currency_code, p.account_amount, p.statement_date
          from public.payments p where p_kind = 'payment' and p.id = p_id
          union all
          select r.tenant_id, r.financial_account_id, r.exchange_rate_id, r.account_currency_code, r.account_amount, r.statement_date
          from public.refunds r where p_kind = 'refund' and r.id = p_id) m
    left join public.financial_accounts a on a.tenant_id = m.tenant_id and a.id = m.financial_account_id
    where m.tenant_id = (select app.current_tenant_id()) and (select app.has_permission('VIEW_FINANCIAL_DOCUMENTS'))
      and (select app.mfa_satisfied())
$$;
create function public.money_posting(p_kind text, p_id uuid)
returns table (financial_account_id uuid, account_name text, exchange_rate_id uuid, account_currency_code text, account_amount numeric,
    statement_date date)
language sql
stable
set search_path = ''
as $$ select * from app.money_posting(p_kind, p_id) $$;

-- The four columns `payments` already had stay in its grant, as released (test 113); its mark and all five of a refund are new.
revoke select on public.payments, public.refunds from authenticated;
grant select (id, tenant_id, payment_direction_code, customer_id, supplier_id, booking_id, booking_item_id, payment_method_code,
    reference_number, currency_code, amount, paid_at, received_by, verified_by, verified_at, created_by, created_at, updated_at,
    financial_account_id, exchange_rate_id, account_currency_code, account_amount)
    on public.payments to authenticated;
grant select (id, tenant_id, payment_direction_code, original_payment_id, customer_id, supplier_id, booking_id, booking_item_id,
    refund_reason_code, currency_code, amount, refund_status_code, requested_at, completed_at, created_by, created_at, updated_at)
    on public.refunds to authenticated;
-- A mark is set by its function only. Written directly it would skip the look at what the reader saw, and which write is refused
-- would tell anyone who may open the payment whether it has a mark. Every column that was open to a direct write stays open.
revoke update on public.payments, public.refunds from authenticated;
grant update (id, tenant_id, payment_direction_code, customer_id, supplier_id, booking_id, booking_item_id, payment_method_code,
    reference_number, currency_code, amount, paid_at, received_by, verified_by, verified_at, created_by, created_at, updated_at,
    financial_account_id, exchange_rate_id, account_currency_code, account_amount)
    on public.payments to authenticated;
grant update (id, tenant_id, payment_direction_code, original_payment_id, customer_id, supplier_id, booking_id, booking_item_id,
    refund_reason_code, currency_code, amount, refund_status_code, requested_at, completed_at, created_by, created_at, updated_at,
    financial_account_id, exchange_rate_id, account_currency_code, account_amount)
    on public.refunds to authenticated;

-- The trace of an account, an expense and a mark tells the same things, so it is read with the same key and the same second
-- step of signing in.
create policy events_money_accounts_read on public.events as restrictive for select to authenticated
    using (tenant_id = (select app.current_tenant_id())
           and ((entity_type not in ('expense', 'financial_account') and event_type_code not in ('money_account_changed', 'statement_mark_changed'))
                or ((select app.has_permission('VIEW_FINANCIAL_DOCUMENTS')) and (select app.mfa_satisfied()))));

do $$
declare
    f regprocedure;
begin
    foreach f in array array[
        'app.mark_statement_lines(uuid, jsonb, date)', 'public.mark_statement_lines(uuid, jsonb, date)',
        'app.money_posting(text, uuid)', 'public.money_posting(text, uuid)',
        'app.financial_account_balances()', 'public.financial_account_balances()',
        'app.financial_account_movements(uuid, date, date, boolean)', 'public.financial_account_movements(uuid, date, date, boolean)'
    ]::regprocedure[] loop
        execute format('revoke execute on function %s from public, anon', f);
        execute format('grant execute on function %s to authenticated', f);
    end loop;
end $$;
