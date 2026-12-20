-- A finance holder splits a booking's price into dated instalments in one action; anyone who can see the booking
-- reads its payment schedule with what is paid, what is outstanding and what is overdue.
--
-- FOUND (local stack at 353a850, F1 item 18 in the Batch 6 plan): invoices already carry `due_date`, settle to
-- `partially_paid` / `paid` from their allocations (`app.derive_invoice_payment_status`) and feed
-- `app.customer_balance`. An instalment is therefore one invoice with a due date: no new table, no second
-- payment path, no second balance. What was missing is the one action that writes the whole schedule against
-- the booking price, and one read that shows it with an overdue flag (the F2 payment-due reminders read it).
--
-- THE SHAPE.
--   * `app.create_instalment_plan(p_booking_id, p_currency_code, p_instalments)`: SECURITY INVOKER, so RLS and
--     the invoice key decide exactly as they do for one invoice. `p_instalments` is a JSON array of
--     `{"due_date": "YYYY-MM-DD", "amount": n}` (1 to 60 entries, distinct dates, amounts above zero with at
--     most two decimals, the invoice column's scale). Their sum must equal the booking price in that currency:
--     the selling total of its items that are not archived, cancelled or no-show. A booking that already has
--     a live invoice in that currency is refused, so the schedule never double-bills. Each instalment is
--     written by `app.create_invoice` and issued by `app.issue_invoice` (CREATE_INVOICE and its MFA), in due
--     date order; it returns the number of instalments.
--   * `app.booking_payment_schedule(p_booking_id)`: SECURITY INVOKER, the booking's live invoices in due date
--     order with paid and outstanding amounts; `is_overdue` is true when the due date is before today in
--     Africa/Cairo and an issued or partly paid invoice still has an outstanding amount.
--   * One public wrapper each, SECURITY INVOKER, `authenticated` only.
--
-- NOT CHANGED: invoices, payments, allocations, their triggers, keys and every refusal.

-- ---------------------------------------------------------------------------------------------------
-- A. Write the schedule
-- ---------------------------------------------------------------------------------------------------
create or replace function app.create_instalment_plan(
    p_booking_id uuid,
    p_currency_code text,
    p_instalments jsonb
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_customer uuid;
    v_price numeric;
    v_sum numeric;
    v_count integer;
    v_row record;
    v_invoice uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform app.authorize('CREATE_INVOICE');

    if p_instalments is null or jsonb_typeof(p_instalments) <> 'array' then
        raise exception 'instalments must be a JSON array' using errcode = '22023';
    end if;
    v_count := jsonb_array_length(p_instalments);
    if v_count < 1 or v_count > 60 then
        raise exception 'an instalment plan has 1 to 60 instalments (got %)', v_count using errcode = '22023';
    end if;

    -- The booking as the caller sees it (RLS), live, with its customer.
    select b.customer_id into v_customer
    from public.bookings b
    where b.id = p_booking_id and b.tenant_id = v_tenant
      and b.is_archived = false and b.cancelled_at is null;
    if not found then
        raise exception 'booking is not in your tenant or is cancelled' using errcode = 'P0001';
    end if;
    if v_customer is null then
        raise exception 'booking has no customer to invoice' using errcode = 'P0001';
    end if;

    -- One plan per booking and currency at a time.
    perform pg_advisory_xact_lock(hashtextextended('instalments:' || p_booking_id::text, 0));
    perform 1 from public.invoices i
    where i.tenant_id = v_tenant and i.booking_id = p_booking_id and i.currency_code = p_currency_code
      and i.voided_at is null and i.is_archived = false;
    if found then
        raise exception 'booking already has an invoice in %; void it before writing a plan', p_currency_code
            using errcode = 'P0001';
    end if;

    -- Each entry: a date and an amount the invoice column holds exactly.
    if exists (
        select 1 from jsonb_array_elements(p_instalments) e
        where jsonb_typeof(e) <> 'object'
           or jsonb_typeof(e -> 'due_date') is distinct from 'string'
           or jsonb_typeof(e -> 'amount') is distinct from 'number'
    ) then
        raise exception 'each instalment needs a due_date string and an amount number' using errcode = '22023';
    end if;
    if exists (
        select 1 from jsonb_array_elements(p_instalments) e
        where (e ->> 'amount')::numeric <= 0
           or (e ->> 'amount')::numeric <> round((e ->> 'amount')::numeric, 2)
    ) then
        raise exception 'each instalment amount must be above zero with at most two decimals' using errcode = '22023';
    end if;
    if (select count(distinct (e ->> 'due_date')::date) from jsonb_array_elements(p_instalments) e) <> v_count then
        raise exception 'instalment due dates must be distinct' using errcode = '22023';
    end if;

    select coalesce(sum(bi.selling_amount), 0) into v_price
    from public.booking_items bi
    where bi.tenant_id = v_tenant and bi.booking_id = p_booking_id and bi.currency_code = p_currency_code
      and bi.is_archived = false and bi.base_status_code <> all (array['cancelled', 'no_show']);
    select sum((e ->> 'amount')::numeric) into v_sum from jsonb_array_elements(p_instalments) e;
    if v_price <= 0 then
        raise exception 'booking has no price in %', p_currency_code using errcode = 'P0001';
    end if;
    if v_sum <> v_price then
        raise exception 'instalments total % but the booking price in % is %', trim_scale(v_sum), p_currency_code, trim_scale(v_price)
            using errcode = 'P0001';
    end if;

    for v_row in
        select (e ->> 'due_date')::date as due_date, (e ->> 'amount')::numeric as amount
        from jsonb_array_elements(p_instalments) e
        order by 1
    loop
        v_invoice := app.create_invoice(
            p_customer_id => v_customer, p_currency_code => p_currency_code, p_total_amount => v_row.amount,
            p_booking_id => p_booking_id, p_due_date => v_row.due_date);
        perform app.issue_invoice(v_invoice, 'instalment plan');
    end loop;

    return v_count;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- B. Read the schedule
-- ---------------------------------------------------------------------------------------------------
create or replace function app.booking_payment_schedule(p_booking_id uuid)
returns table(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric,
              paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)
language plpgsql
stable
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller' using errcode = 'P0001';
    end if;
    perform 1 from public.bookings b where b.id = p_booking_id and b.tenant_id = v_tenant;
    if not found then
        raise exception 'booking is not in your tenant' using errcode = 'P0001';
    end if;

    return query
    select i.id, i.invoice_number, i.due_date, i.currency_code, i.total_amount::numeric,
           coalesce(pa.paid, 0)::numeric,
           greatest(i.total_amount - coalesce(pa.paid, 0), 0)::numeric,
           i.status_code,
           (i.due_date < (now() at time zone 'Africa/Cairo')::date
            and i.status_code in ('issued', 'partially_paid', 'overdue'))
    from public.invoices i
    left join lateral (
        select sum(coalesce(a.allocated_amount_invoice_currency, a.allocated_amount)) as paid
        from public.payment_allocations a
        where a.tenant_id = v_tenant and a.invoice_id = i.id
    ) pa on true
    where i.tenant_id = v_tenant and i.booking_id = p_booking_id
      and i.voided_at is null and i.is_archived = false
    order by i.due_date nulls last, i.invoice_number;
end;
$$;

-- ---------------------------------------------------------------------------------------------------
-- C. Public wrappers and grants
-- ---------------------------------------------------------------------------------------------------
create or replace function public.create_instalment_plan(
    p_booking_id uuid, p_currency_code text, p_instalments jsonb)
returns integer
language sql
set search_path = ''
as $$ select app.create_instalment_plan(p_booking_id => p_booking_id, p_currency_code => p_currency_code,
                                        p_instalments => p_instalments); $$;

create or replace function public.booking_payment_schedule(p_booking_id uuid)
returns table(invoice_id uuid, invoice_number text, due_date date, currency_code text, total_amount numeric,
              paid_amount numeric, outstanding_amount numeric, status_code text, is_overdue boolean)
language sql
stable
set search_path = ''
as $$ select * from app.booking_payment_schedule(p_booking_id => p_booking_id); $$;

revoke execute on function app.create_instalment_plan(uuid, text, jsonb) from public, anon;
revoke execute on function app.booking_payment_schedule(uuid) from public, anon;
revoke execute on function public.create_instalment_plan(uuid, text, jsonb) from public, anon, authenticated;
revoke execute on function public.booking_payment_schedule(uuid) from public, anon, authenticated;
grant execute on function app.create_instalment_plan(uuid, text, jsonb) to authenticated;
grant execute on function app.booking_payment_schedule(uuid) to authenticated;
grant execute on function public.create_instalment_plan(uuid, text, jsonb) to authenticated;
grant execute on function public.booking_payment_schedule(uuid) to authenticated;

-- A payment on an invoice now carries the invoice's booking and booking item. FOUND (local stack at 353a850):
-- app.record_payment wrote payments without booking_id, so app.customer_balance(customer, booking) never
-- subtracted an invoice payment, an instalment paid in full still showed as owed on its booking, and the
-- issuance negative-balance flag read the booking as unpaid. Only the select list and the insert change.
create or replace function app.record_payment(
    p_invoice_id uuid,
    p_amount numeric,
    p_payment_method_code text,
    p_paid_at timestamptz default now(),
    p_reference_number text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_tenant uuid := app.current_tenant_id();
    v_actor uuid;
    v_inv record;
    v_already numeric;
    v_remaining numeric;
    v_payment_id uuid;
begin
    if v_tenant is null then
        raise exception 'no active tenant for caller';
    end if;
    if p_amount is null or p_amount <= 0 then
        raise exception 'payment amount must be greater than zero';
    end if;
    if not exists (
        select 1 from public.catalog_values
        where catalog_type_code = 'payment_method' and code = p_payment_method_code
    ) then
        raise exception 'unknown payment_method: %', p_payment_method_code;
    end if;

    select id, customer_id, booking_id, booking_item_id, currency_code, total_amount, status_code, voided_at, is_archived
      into v_inv
    from public.invoices
    where id = p_invoice_id and tenant_id = v_tenant;
    if not found then
        raise exception 'invoice is not in your tenant';
    end if;
    if v_inv.is_archived or v_inv.voided_at is not null then
        raise exception 'invoice is archived or voided';
    end if;
    if v_inv.status_code not in ('issued', 'partially_paid', 'overdue') then
        raise exception 'only an issued/partially_paid/overdue invoice can be paid (is %)', v_inv.status_code;
    end if;

    perform app.authorize('RECORD_PAYMENT');

    -- Serialise allocation for this invoice so concurrent payments cannot over-allocate.
    perform pg_advisory_xact_lock(hashtextextended(p_invoice_id::text, 0));

    select coalesce(sum(coalesce(pa.allocated_amount_invoice_currency, pa.allocated_amount)), 0) into v_already
    from public.payment_allocations pa
    where pa.invoice_id = p_invoice_id and pa.tenant_id = v_tenant;

    v_remaining := v_inv.total_amount - v_already;
    if p_amount > v_remaining then
        raise exception 'payment % exceeds invoice outstanding % (total %, already allocated %)',
            p_amount, v_remaining, v_inv.total_amount, v_already;
    end if;

    select id into v_actor
    from public.users
    where auth_user_id = (select auth.uid()) and tenant_id = v_tenant;

    insert into public.payments (
        tenant_id, payment_direction_code, customer_id, booking_id, booking_item_id, currency_code,
        payment_method_code, reference_number, amount, paid_at, received_by, created_by
    ) values (
        v_tenant, 'customer_payment', v_inv.customer_id, v_inv.booking_id, v_inv.booking_item_id, v_inv.currency_code,
        p_payment_method_code, p_reference_number, p_amount, p_paid_at, v_actor, v_actor
    ) returning id into v_payment_id;

    -- PAY-5 / FIN-11: `payment_allocations_settle_invoice` moves the invoice to partially_paid / paid
    -- and records invoice_partially_paid / invoice_paid on every door.
    insert into public.payment_allocations (
        tenant_id, payment_id, invoice_id, allocated_amount, currency_code, created_by
    ) values (
        v_tenant, v_payment_id, p_invoice_id, p_amount, v_inv.currency_code, v_actor
    );

    -- PAY-3: `payment_recorded` is produced at commit by `payments_emit_recorded` on every door,
    -- from this payment and the allocation above.

    return v_payment_id;
end;
$$;
