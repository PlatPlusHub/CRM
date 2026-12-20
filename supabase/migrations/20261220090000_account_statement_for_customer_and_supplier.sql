-- A finance holder reads one account statement for a customer or a supplier: the opening balance, every entry in
-- the period and the closing balance, in one currency.
--
-- FOUND (local stack at b9e5af1, F1 items 4 and 8 in the Batch 6 plan): a balance existed per party
-- (`app.customer_balance`, `app.supplier_balance`, the two outstanding views), but no statement: nobody could show a
-- customer or an airline what moved in a month, from which opening balance, to which closing balance.
--
-- THE SHAPE.
--   * `app.account_statement(p_party, p_party_id, p_currency_code, p_from, p_to)`: SECURITY DEFINER, asks
--     VIEW_FINANCIAL_DOCUMENTS once through `app.authorize` (which also asks the role's MFA), keeps the caller's
--     tenant. One function serves both parties ('customer' | 'supplier'); one currency per statement, the tenant's
--     default currency when none is given. The window is business dates in Africa/Cairo, as the price cap uses:
--     p_to defaults to today, p_from to the first day of p_to's month.
--   * The entries are exactly the balance functions' rows, so a statement closing today equals the balance:
--       customer: issued, partially paid, paid or overdue invoices not voided or archived (debit, on invoice_date);
--                 customer payments (credit, on the Cairo date of paid_at); completed customer refunds (debit, on
--                 the Cairo date of completed_at, else requested_at).
--       supplier: locked costs of items not archived, cancelled or no-show (debit, on the Cairo date of
--                 cost_locked_at, the booking reference as the reference); supplier payments (credit).
--     A debit raises what the party owes (customer) or is owed (supplier); a credit lowers it. The opening balance
--     is the sum of the entries before p_from; each line carries the running balance.
--   * One public wrapper, SECURITY INVOKER, `authenticated` only.
--
-- NOT CHANGED: the balance functions, the outstanding views, every grant, RLS and every existing refusal.

create or replace function app.account_statement(
    p_party text,
    p_party_id uuid,
    p_currency_code text default null,
    p_from date default null,
    p_to date default null)
returns table(
    line_no integer,
    entry_date date,
    entry_type text,
    reference text,
    source_id uuid,
    debit numeric,
    credit numeric,
    balance numeric)
language plpgsql
stable
security definer
set search_path to ''
as $function$
#variable_conflict use_column
declare
    v_tenant uuid := app.current_tenant_id();
    v_to date;
    v_from date;
    v_currency text;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;

    perform app.authorize('VIEW_FINANCIAL_DOCUMENTS');

    if p_party is null or p_party not in ('customer', 'supplier') then
        raise exception 'party must be customer or supplier' using errcode = '22023';
    end if;

    if p_party = 'customer' then
        perform 1 from public.customers c where c.id = p_party_id and c.tenant_id = v_tenant;
        if not found then
            raise exception 'customer is not in your tenant';
        end if;
    else
        perform 1 from public.suppliers s where s.id = p_party_id and s.tenant_id = v_tenant;
        if not found then
            raise exception 'supplier is not in your tenant';
        end if;
    end if;

    v_to := coalesce(p_to, (now() at time zone 'Africa/Cairo')::date);
    v_from := coalesce(p_from, date_trunc('month', v_to)::date);
    if v_from > v_to then
        raise exception 'statement start is after its end' using errcode = '22023';
    end if;

    v_currency := coalesce(p_currency_code,
        (select t.default_currency_code from public.tenants t where t.id = v_tenant));
    if v_currency is null then
        raise exception 'a statement needs a currency' using errcode = '22023';
    end if;

    return query
    with e as (
        select i.invoice_date as d, 1 as rk, i.created_at as ts, 'invoice'::text as t, i.invoice_number as ref,
               i.id as sid, i.total_amount as dr, 0::numeric as cr
        from public.invoices i
        where p_party = 'customer'
          and i.tenant_id = v_tenant and i.customer_id = p_party_id and i.currency_code = v_currency
          and i.status_code in ('issued', 'partially_paid', 'paid', 'overdue')
          and i.voided_at is null and i.is_archived = false
        union all
        select (p.paid_at at time zone 'Africa/Cairo')::date, 2, p.paid_at, 'payment', p.reference_number,
               p.id, 0::numeric, p.amount
        from public.payments p
        where p_party = 'customer'
          and p.tenant_id = v_tenant and p.customer_id = p_party_id and p.currency_code = v_currency
          and p.payment_direction_code = 'customer_payment'
        union all
        select (coalesce(r.completed_at, r.requested_at) at time zone 'Africa/Cairo')::date, 3,
               coalesce(r.completed_at, r.requested_at), 'refund', null::text, r.id, r.amount, 0::numeric
        from public.refunds r
        where p_party = 'customer'
          and r.tenant_id = v_tenant and r.customer_id = p_party_id and r.currency_code = v_currency
          and r.payment_direction_code = 'customer_refund' and r.refund_status_code = 'completed'
        union all
        select (bi.cost_locked_at at time zone 'Africa/Cairo')::date, 1, bi.cost_locked_at, 'cost',
               b.booking_reference, bi.id, bi.cost_amount, 0::numeric
        from public.booking_items bi
        join public.bookings b on b.id = bi.booking_id
        where p_party = 'supplier'
          and bi.tenant_id = v_tenant and bi.supplier_id = p_party_id and bi.currency_code = v_currency
          and bi.cost_locked_at is not null and bi.is_archived = false
          and bi.base_status_code not in ('cancelled', 'no_show') and bi.cost_amount is not null
        union all
        select (p.paid_at at time zone 'Africa/Cairo')::date, 2, p.paid_at, 'supplier_payment', p.reference_number,
               p.id, 0::numeric, p.amount
        from public.payments p
        where p_party = 'supplier'
          and p.tenant_id = v_tenant and p.supplier_id = p_party_id and p.currency_code = v_currency
          and p.payment_direction_code = 'supplier_payment'
    ),
    o as (
        select coalesce(sum(e.dr - e.cr), 0) as amt from e where e.d < v_from
    ),
    w as (
        select e.* from e where e.d between v_from and v_to
    ),
    l as (
        select 0 as grp, v_from as d, 0 as rk, null::timestamptz as ts, 'opening'::text as t, null::text as ref,
               null::uuid as sid, null::numeric as dr, null::numeric as cr, (select o.amt from o) as bal
        union all
        select 1, w.d, w.rk, w.ts, w.t, w.ref, w.sid, w.dr, w.cr,
               (select o.amt from o) + sum(w.dr - w.cr) over (
                   order by w.d, w.rk, w.ts, w.sid rows between unbounded preceding and current row)
        from w
        union all
        select 2, v_to, 0, null, 'closing', null, null, null, null,
               (select o.amt from o) + coalesce((select sum(w.dr - w.cr) from w), 0)
    )
    select (row_number() over (order by l.grp, l.d, l.rk, l.ts, l.sid))::integer,
           l.d, l.t, l.ref, l.sid, l.dr, l.cr, l.bal
    from l
    order by 1;
end;
$function$;

revoke execute on function app.account_statement(text, uuid, text, date, date) from public, anon;
grant execute on function app.account_statement(text, uuid, text, date, date) to authenticated;

create or replace function public.account_statement(
    p_party text,
    p_party_id uuid,
    p_currency_code text default null,
    p_from date default null,
    p_to date default null)
returns table(
    line_no integer,
    entry_date date,
    entry_type text,
    reference text,
    source_id uuid,
    debit numeric,
    credit numeric,
    balance numeric)
language sql
set search_path to ''
as $function$ select * from app.account_statement(p_party => p_party, p_party_id => p_party_id,
    p_currency_code => p_currency_code, p_from => p_from, p_to => p_to); $function$;

revoke execute on function public.account_statement(text, uuid, text, date, date) from public, anon, authenticated;
grant execute on function public.account_statement(text, uuid, text, date, date) to authenticated;
