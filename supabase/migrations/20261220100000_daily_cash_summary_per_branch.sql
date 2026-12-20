-- A finance holder reads one day's money movement per branch and currency: what came in, what went out, the net.
--
-- FOUND (local stack at 4a90ff0, F1 item 5 in the Batch 6 plan): payments and refunds carry no branch and no
-- day-level summary existed, so a branch could not see what it should hold at the end of a day. The plan item was
-- trimmed on 2026-12-19 (owner: keep it simple) from a counted, locked cash close to this read-only summary.
--
-- THE SHAPE.
--   * `app.daily_cash_summary(p_date)`: SECURITY DEFINER, asks VIEW_FINANCIAL_DOCUMENTS once through
--     `app.authorize` (which also asks the role's MFA), keeps the caller's tenant. p_date is a business date in
--     Africa/Cairo, as the statement and the price cap use; it defaults to today.
--   * The rows are the money the balance functions already count, on that Cairo day:
--       customer payments (in), supplier payments (out) on the Cairo date of paid_at;
--       completed customer refunds (out) and completed supplier refunds (in) on the Cairo date of completed_at,
--       else requested_at.
--   * The branch of an entry is its booking's branch; without a booking, the branch the recording user
--     (received_by, else created_by) was primarily assigned to at that moment; else no branch (null). Nothing is
--     stored, so the rule can change without a data repair.
--   * One row per branch and currency: the four sums, net = in - out, and the number of entries.
--   * One public wrapper, SECURITY INVOKER, `authenticated` only.
--
-- NOT CHANGED: payments, refunds, the balance functions, every grant, RLS and every existing refusal.

create or replace function app.daily_cash_summary(p_date date default null)
returns table(
    branch_id uuid,
    branch_name text,
    currency_code text,
    customer_received numeric,
    supplier_paid numeric,
    customer_refunded numeric,
    supplier_refunded numeric,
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
               0::numeric as c_out, 0::numeric as s_in
        from public.payments p
        where p.tenant_id = v_tenant
          and p.payment_direction_code in ('customer_payment', 'supplier_payment')
          and (p.paid_at at time zone 'Africa/Cairo')::date = v_date
        union all
        select r.booking_id, r.created_by, coalesce(r.completed_at, r.requested_at), r.currency_code,
               0, 0,
               case when r.payment_direction_code = 'customer_refund' then r.amount else 0 end,
               case when r.payment_direction_code = 'supplier_refund' then r.amount else 0 end
        from public.refunds r
        where r.tenant_id = v_tenant
          and r.refund_status_code = 'completed'
          and r.payment_direction_code in ('customer_refund', 'supplier_refund')
          and (coalesce(r.completed_at, r.requested_at) at time zone 'Africa/Cairo')::date = v_date
    ),
    mb as (
        select coalesce(
                   (select b.branch_id from public.bookings b where b.id = m.booking_id and b.tenant_id = v_tenant),
                   (select a.branch_id from public.user_branch_assignments a
                     where a.tenant_id = v_tenant and a.user_id = m.uid and a.is_primary
                       and a.starts_at <= m.at and (a.ends_at is null or a.ends_at > m.at)
                     order by a.starts_at desc limit 1)) as bid,
               m.*
        from m
    )
    select mb.bid, br.name, mb.cur,
           sum(mb.c_in), sum(mb.s_out), sum(mb.c_out), sum(mb.s_in),
           sum(mb.c_in + mb.s_in - mb.s_out - mb.c_out),
           count(*)::integer
    from mb
    left join public.branches br on br.id = mb.bid and br.tenant_id = v_tenant
    group by mb.bid, br.name, mb.cur
    order by br.name nulls last, mb.cur;
end;
$function$;

revoke execute on function app.daily_cash_summary(date) from public, anon;
grant execute on function app.daily_cash_summary(date) to authenticated;

create or replace function public.daily_cash_summary(p_date date default null)
returns table(
    branch_id uuid,
    branch_name text,
    currency_code text,
    customer_received numeric,
    supplier_paid numeric,
    customer_refunded numeric,
    supplier_refunded numeric,
    net numeric,
    entry_count integer)
language sql
set search_path to ''
as $function$ select * from app.daily_cash_summary(p_date => p_date); $function$;

revoke execute on function public.daily_cash_summary(date) from public, anon, authenticated;
grant execute on function public.daily_cash_summary(date) to authenticated;
