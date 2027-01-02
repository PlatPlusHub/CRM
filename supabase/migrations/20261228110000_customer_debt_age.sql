-- How old each customer's debt is, beside the balance the statements page already shows (reporting.customer_outstanding).
--
-- One line for each customer and currency: what is still unpaid on open invoices, split by how many days it is past its due
-- day in Cairo. An invoice with no due day, or one due today, is not late. `other_amount` is the rest of the balance: money
-- paid or refunded that is tied to no open invoice. So the columns always add up to outstanding_balance, and this page can
-- never disagree with the statement. Like the balance, it counts only the rows the caller may read.
create view reporting.customer_debt_age with (security_invoker = true) as
with unpaid as (
    select i.tenant_id, i.customer_id, i.currency_code, i.due_date,
           greatest(i.total_amount - coalesce(a.settled, 0), 0) as amount,
           greatest(coalesce((now() at time zone 'Africa/Cairo')::date - i.due_date, 0), 0) as days_late
    from public.invoices i
    left join lateral (
        select sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)) as settled
        from public.payment_allocations pa
        where pa.invoice_id = i.id and pa.tenant_id = i.tenant_id
    ) a on true
    where i.status_code in ('issued', 'partially_paid', 'overdue')
      and i.voided_at is null
      and not i.is_archived
), aged as (
    select u.tenant_id, u.customer_id, u.currency_code,
           sum(u.amount) as open_amount,
           sum(u.amount) filter (where u.days_late = 0) as not_late,
           sum(u.amount) filter (where u.days_late between 1 and 30) as late_1_30,
           sum(u.amount) filter (where u.days_late between 31 and 60) as late_31_60,
           sum(u.amount) filter (where u.days_late between 61 and 90) as late_61_90,
           sum(u.amount) filter (where u.days_late > 90) as late_over_90,
           min(u.due_date) filter (where u.days_late > 0) as oldest_due_date
    from unpaid u
    where u.amount > 0
    group by u.tenant_id, u.customer_id, u.currency_code
)
select o.tenant_id, o.customer_id, o.full_name, o.currency_code,
       coalesce(g.not_late, 0) as not_late,
       coalesce(g.late_1_30, 0) as late_1_30,
       coalesce(g.late_31_60, 0) as late_31_60,
       coalesce(g.late_61_90, 0) as late_61_90,
       coalesce(g.late_over_90, 0) as late_over_90,
       o.outstanding_balance - coalesce(g.open_amount, 0) as other_amount,
       o.outstanding_balance,
       g.oldest_due_date
from reporting.customer_outstanding o
left join aged g
  on g.tenant_id = o.tenant_id and g.customer_id = o.customer_id and g.currency_code = o.currency_code
where o.outstanding_balance <> 0 or g.open_amount is not null;

revoke all on reporting.customer_debt_age from public, anon, authenticated;
grant select on reporting.customer_debt_age to authenticated;

create view public.customer_debt_age with (security_invoker = true) as select * from reporting.customer_debt_age;
revoke all on public.customer_debt_age from public, anon, authenticated;
grant select on public.customer_debt_age to authenticated;
