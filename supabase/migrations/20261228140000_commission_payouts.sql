-- Commission payouts: an office expense that names the employee and the month it pays for.
--
-- Team sales already calculates each seller's commission (app.team_sales_performance). This records that it was paid, once
-- for one employee, month and currency. It is an ordinary expense in every other way: its account, rate, daily cash,
-- statement mark, cancelling and history are the expense's own. The amount is what was paid, so a company keeps its own
-- policy on when commission is earned or taken back; no rule here decides that.

insert into public.catalog_values (tenant_id, catalog_type_code, code, label, sort_order, is_system, is_active)
values (null, 'expense_category', 'commission', 'Commission', 55, true, true);

alter table public.expenses
    add column commission_user_id uuid,
    -- The first day of the month whose sales it pays for.
    add column commission_month date,
    add constraint expenses_commission_user_id_fkey foreign key (tenant_id, commission_user_id)
        references public.users (tenant_id, id) on delete restrict,
    add constraint expenses_commission_month_check check (extract(day from commission_month) = 1),
    add constraint expenses_commission_names_who_and_when_check
        check ((expense_category_code = 'commission') = (commission_user_id is not null)
           and (commission_user_id is null) = (commission_month is null));
create unique index expenses_one_commission_per_month_key
    on public.expenses (tenant_id, commission_user_id, commission_month, currency_code)
    where commission_user_id is not null and cancelled_at is null;
create index expenses_commission_user_id_idx on public.expenses (tenant_id, commission_user_id) where commission_user_id is not null;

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
    if new.commission_user_id is not null then
        -- The payee neither records nor cancels it (as nobody approves their own request, SPEC-145). They may still tick it on a statement.
        if new.commission_user_id = app.current_user_id() and (tg_op = 'INSERT' or new.cancel_reason is distinct from old.cancel_reason) then
            raise exception 'nobody records or cancels their own commission' using errcode = '42501';
        end if;
        if new.commission_month > (now() at time zone 'Africa/Cairo')::date then
            raise exception 'commission cannot be paid for a month that has not started' using errcode = '23514';
        end if;
    end if;
    if tg_op = 'INSERT' then
        if new.cancel_reason is not null or new.cancelled_at is not null or new.cancelled_by is not null then
            raise exception 'an expense starts uncancelled' using errcode = '23514';
        end if;
        if (new.paid_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
            raise exception 'an expense cannot be dated after today' using errcode = '23514';
        end if;
        -- The name every list and statement shows is the employee's own, whatever was typed.
        if new.commission_user_id is not null then
            new.paid_to := (select left(u.full_name, 200) from public.users u where u.tenant_id = new.tenant_id and u.id = new.commission_user_id);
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

create or replace function app.emit_expense_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    perform app.record_event(new.tenant_id, case tg_op when 'INSERT' then 'expense_recorded' else 'expense_cancelled' end,
        'expense', new.id, app.current_user_id(), null, null, new.cancel_reason,
        jsonb_strip_nulls(jsonb_build_object('commission_user_id', new.commission_user_id, 'commission_month', new.commission_month))
        || jsonb_build_object('expense_category_code', new.expense_category_code, 'amount', new.amount, 'currency_code', new.currency_code,
            'paid_at', new.paid_at, 'branch_id', new.branch_id, 'financial_account_id', new.financial_account_id), 'info');
    return null;
end;
$$;

-- What the signed-in employee was paid, and for which month: never the account, the note or who recorded it. Row security
-- on expenses asks VIEW_FINANCIAL_DOCUMENTS, so this reads as its owner and keeps to the caller's own rows.
create function app.my_commission_payouts(p_from date, p_to date)
returns table (commission_month date, currency_code text, amount numeric, paid_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
    select e.commission_month, e.currency_code, e.amount, e.paid_at
    from public.expenses e
    where e.tenant_id = app.current_tenant_id()
      and e.commission_user_id = app.current_user_id()
      and e.cancelled_at is null
      and e.commission_month between date_trunc('month', p_from::timestamp)::date and p_to
    order by e.commission_month desc, e.currency_code;
$$;
create function public.my_commission_payouts(p_from date, p_to date)
returns table (commission_month date, currency_code text, amount numeric, paid_at timestamptz)
language sql
stable
set search_path = ''
as $$ select * from app.my_commission_payouts(p_from, p_to) $$;
revoke execute on function app.my_commission_payouts(date, date), public.my_commission_payouts(date, date) from public, anon;
grant execute on function app.my_commission_payouts(date, date), public.my_commission_payouts(date, date) to authenticated;
