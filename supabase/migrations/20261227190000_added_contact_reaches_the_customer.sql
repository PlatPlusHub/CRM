-- A phone or e-mail added to a customer later reached only the contact list, never the customer's own field, while the
-- customer search, the duplicate check, the segments and the exports read that field: the customer could not be found by
-- the number staff had just saved. The first one added now fills the field when it is empty. It never replaces a value,
-- and a number another active customer already holds stays on the list only, because
-- customers_unique_primary_phone_idx keeps one holder until a person approves the duplicate.
-- A contact corrected later changes nothing on the customer: the field may hold the same number because somebody typed it
-- there, and nothing on the row says which. A wrong number is corrected where it stands, on the customer and on the list.
-- It runs as the caller: both tables ask for the same capability (CREATE_CUSTOMER) and the same branch visibility.
create function app.fill_customer_field_from_added_contact()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.contact_method_type_code = 'primary_phone' then
        update public.customers set primary_phone = new.value
         where id = new.customer_id and tenant_id = new.tenant_id and primary_phone is null;
    elsif new.contact_method_type_code = 'email' then
        update public.customers set primary_email = new.value
         where id = new.customer_id and tenant_id = new.tenant_id and primary_email is null;
    end if;
    return null;
exception when unique_violation then
    return null;
end;
$$;
revoke all on function app.fill_customer_field_from_added_contact() from public, anon, authenticated;
create trigger customer_contact_methods_fill_customer_field after insert on public.customer_contact_methods
    for each row execute function app.fill_customer_field_from_added_contact();
