-- An invitation never replaces a password its owner chose.
--
-- Anybody can sign up with an address that is not theirs. The account stays unconfirmed but keeps that stranger's
-- password, so the invitation's own link would confirm it for them. The user-security Edge Function therefore removes
-- the password before it sends the invitation. It did so in a second call after reading the account, and a person who
-- finished an earlier invitation between the two calls lost the password they had just chosen.
-- One statement now decides and removes. It waits for a confirmation in progress and then reads its result.
-- Auth refuses the password of an unconfirmed address, so nobody has ever signed in with one that is removed here. That
-- is also true for an account an administrator tied to a member before its address was confirmed: a membership is no
-- proof of the mailbox. A password email confirms the address too, so the function runs before that email as well.
create function app.clear_unclaimed_password(p_auth_user_id uuid) returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
begin
    update auth.users a
       set encrypted_password = '', updated_at = now()
     where a.id = p_auth_user_id
       and a.email_confirmed_at is null;
    return found;
end;
$function$;

revoke execute on function app.clear_unclaimed_password(uuid) from public, anon, authenticated;
grant execute on function app.clear_unclaimed_password(uuid) to service_role;

create function public.clear_unclaimed_password(p_auth_user_id uuid) returns boolean
language sql
security invoker
set search_path to ''
as $$ select app.clear_unclaimed_password(p_auth_user_id => p_auth_user_id); $$;

revoke execute on function public.clear_unclaimed_password(uuid) from public, anon, authenticated;
grant execute on function public.clear_unclaimed_password(uuid) to service_role;

comment on function public.clear_unclaimed_password(uuid) is
    'Platform only: removes the password of a sign-in account whose address is unconfirmed, and says whether it did. '
    'False means the owner of the address confirmed it, and the password is left alone.';
