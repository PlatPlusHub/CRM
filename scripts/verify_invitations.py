"""Invitations end to end on the local stack: the user-security Edge Function, real emails and real sign-ins.

What pgTAP cannot reach: the email that goes out, the link that opens, and two sessions at once.
Needs the edge-runtime and mailpit containers. Fixtures remain; reset before release verification.
A stranger here is a real public sign-up with somebody else's address, on a stack that asks for a confirmed one.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verify_customer_concurrency import Session, psql, wait_blocked  # noqa: E402

FAILED = []


def check(name, ok, detail=''):
    print(f"  {'ok  ' if ok else 'FAIL'} {name}{'' if ok else '  ' + str(detail)[:200]}", flush=True)
    if not ok:
        FAILED.append(name)


def stack():
    r = subprocess.run('npx supabase status -o json', shell=True, text=True, capture_output=True)
    s = json.loads(r.stdout[r.stdout.index('{'):])
    s['MAIL'] = s.get('MAILPIT_URL') or s.get('INBUCKET_URL')
    for key in ('API_URL', 'MAIL'):
        if urllib.parse.urlparse(s[key]).hostname not in ('127.0.0.1', 'localhost'):
            raise SystemExit(f'{key} is not local')
    return s


def call(method, url, key, token=None, body=None):
    request = urllib.request.Request(url, method=method, data=None if body is None else json.dumps(body).encode(),
                                     headers={'apikey': key, 'Authorization': f'Bearer {token or key}',
                                              'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=30) as reply:
            return reply.status, json.loads(reply.read() or b'null')
    except urllib.error.HTTPError as refused:
        text = refused.read().decode()
        return refused.code, json.loads(text) if text.startswith('{') else text


def signed(secret, sub):
    def part(data):
        return base64.urlsafe_b64encode(data).rstrip(b'=')
    head = part(b'{"alg":"HS256","typ":"JWT"}') + b'.' + part(json.dumps(
        {'sub': sub, 'role': 'authenticated', 'aud': 'authenticated', 'aal': 'aal2', 'exp': int(time.time()) + 3600}).encode())
    return (head + b'.' + part(hmac.new(secret.encode(), head, hashlib.sha256).digest())).decode()


class Mail:
    def __init__(self, url, key):
        self.url, self.key, self.seen = url, key, set()

    def next(self, address, wait=8):
        """The newest unread email to this address, as (type, token hash), or None. Older ones count as read."""
        until = time.monotonic() + wait
        while time.monotonic() < until:
            found = call('GET', f"{self.url}/api/v1/search?query={urllib.parse.quote('to:' + address)}", self.key)[1]
            unread = [m['ID'] for m in found['messages'] if m['ID'] not in self.seen]
            if unread:
                self.seen.update(unread)
                html = call('GET', f"{self.url}/api/v1/message/{unread[0]}", self.key)[1]['HTML'].replace('&amp;', '&')
                link = re.search(r'token(?:_hash)?=([\w-]+)&type=(\w+)', html)
                return link.group(2), link.group(1)
            time.sleep(.25)
        return None


def main():
    s = stack()
    api, anon, service = s['API_URL'], s['ANON_KEY'], s['SERVICE_ROLE_KEY']
    auth, mail = f'{api}/auth/v1', Mail(s['MAIL'], anon)
    run = uuid.uuid4().hex[:8]
    tenant, owner, owner_login = (str(uuid.uuid4()) for _ in range(3))
    people = {name: (str(uuid.uuid4()), f'{name}-{run}@example.test') for name in ('fresh', 'taken', 'again', 'linked', 'reset', 'earlier', 'race', 'queue')}
    psql(f"""
    insert into auth.users(id,email,email_confirmed_at) values('{owner_login}','owner-{run}@example.test',now());
    insert into public.tenants(id,name,slug,status) values('{tenant}','Invitations','inv-{run}','active');
    insert into public.subscriptions(tenant_id,subscription_plan_id,subscription_status_code)
      select '{tenant}',id,'active' from public.subscription_plans where plan_code='enterprise';
    insert into public.users(id,tenant_id,full_name,email,is_active,auth_user_id)
      values('{owner}','{tenant}','Owner','owner-{run}@example.test',true,'{owner_login}');
    insert into public.user_role_assignments(tenant_id,user_id,role_id,scope_type)
      select '{tenant}','{owner}',id,'tenant' from public.roles where code='owner';
    """ + ''.join(f"insert into public.users(id,tenant_id,full_name,email,is_active) values('{i}','{tenant}','{n}','{e}',true);"
                  for n, (i, e) in people.items()))
    caller = signed(s['JWT_SECRET'], owner_login)

    def invite(name, action='invite'):
        return call('POST', f'{api}/functions/v1/user-security', anon, caller, {'user_id': people[name][0], 'action': action})

    def sign_in(name, password):
        return call('POST', f'{auth}/token?grant_type=password', anon, None, {'email': people[name][1], 'password': password})[0] == 200

    def open_link(link):
        status, session = call('POST', f'{auth}/verify', anon, None, {'type': link[0], 'token_hash': link[1]})
        return session.get('access_token') if status == 200 else None

    def sign_up(name, password):
        """What anybody on the internet can do with an address that is not theirs."""
        status, answer = call('POST', f'{auth}/signup', anon, None, {'email': people[name][1], 'password': password})
        assert status == 200, answer
        check(f'signing up as {name} opens no session', 'access_token' not in answer and not sign_in(name, password))
        return psql(f"select id from auth.users where email='{people[name][1]}'")

    def join(session):
        status, joined = call('POST', f'{api}/rest/v1/rpc/activate_membership', anon, session, {})
        return status == 200 and bool(joined) and joined[0]['is_active']

    check('the stack asks for a confirmed address, as the hosted project must',
          call('GET', f'{auth}/settings', anon)[1]['mailer_autoconfirm'] is False)

    print('== a fresh address')
    status, body = invite('fresh')
    check('the invitation is accepted', status == 200, (status, body))
    link = mail.next(people['fresh'][1])
    check('an invitation email arrives', link is not None and link[0] == 'invite', link and link[0])
    session = open_link(link) if link else None
    check('its link signs the person in', session is not None)
    check('the link works once', link is not None and open_link(link) is None)
    chosen = f'Chosen-{run}-1!'
    status, body = call('PUT', f'{auth}/user', anon, session, {'password': chosen})
    check('they choose a password and sign in with it', status == 200 and sign_in('fresh', chosen), status)

    print('== the same person invited again before joining')
    status, body = invite('fresh')
    link = mail.next(people['fresh'][1])
    check('they get the choose-a-password email instead', status == 200 and link is not None and link[0] == 'recovery', (status, link and link[0]))
    check('the password they chose still works', sign_in('fresh', chosen))
    status, body = invite('fresh')
    check('a third one in the same second is refused as too many emails', status == 429, (status, body))
    check('and it leaves the password alone', sign_in('fresh', chosen))
    time.sleep(1.5)
    status, body = invite('fresh')
    check('after the wait it is sent', status == 200 and (mail.next(people['fresh'][1]) or [None])[0] == 'recovery', (status, body))

    print('== an address a stranger registered first')
    typed = f'Stranger-{run}-1!'
    sign_up('taken', typed)
    time.sleep(1.1)
    status, body = invite('taken')
    link = mail.next(people['taken'][1])
    check('the invitation email arrives', status == 200 and link is not None and link[0] == 'invite', (status, link and link[0]))
    session = open_link(link) if link else None
    check('its link signs the person in', session is not None)
    check("the stranger's password opens nothing after that", not sign_in('taken', typed))
    check('the person joins the company with the proven address', join(session))

    print('== the stranger signs up again after the invitation removed the password')
    sign_up('again', typed)
    time.sleep(1.1)
    check('the invitation goes out', invite('again')[0] == 200)
    time.sleep(1.1)
    second = f'Stranger-{run}-2!'
    sign_up('again', second)
    check('no password is kept', psql(f"select coalesce(encrypted_password,'')='' from auth.users where email='{people['again'][1]}'") == 't')
    session = open_link(mail.next(people['again'][1]))
    check('the newest email signs the person in, and they join', session is not None and join(session))
    check("neither of the stranger's passwords opens the account", not sign_in('again', typed) and not sign_in('again', second))

    print('== an unconfirmed account that another company already tied to its member')
    identity, elsewhere = sign_up('linked', typed), uuid.uuid4()
    psql(f"""insert into public.tenants(id,name,slug,status) values('{elsewhere}','Elsewhere','else-{run}','active');
    insert into public.users(tenant_id,full_name,email,is_active,auth_user_id)
      values('{elsewhere}','linked','{people['linked'][1]}',true,'{identity}');""")
    time.sleep(1.1)
    status, body = invite('linked')
    link = mail.next(people['linked'][1])
    check('the invitation email arrives', status == 200 and link is not None and link[0] == 'invite', (status, link and link[0]))
    session = open_link(link) if link else None
    check('its link signs the person in', session is not None)
    check("the stranger's password opens nothing after that", not sign_in('linked', typed))
    psql(f"update public.users set auth_user_id='{sign_up('reset', typed)}' where id='{people['reset'][0]}'")
    time.sleep(1.1)
    status, body = invite('reset', 'reset_password')
    link = mail.next(people['reset'][1])
    check('a password reset for such an account sends its email', status == 200 and link is not None and link[0] == 'recovery', (status, link and link[0]))
    check('its link signs the person in', link is not None and open_link(link) is not None)
    check("and the stranger's password opens nothing after that either", not sign_in('reset', typed))

    print('== a session from before the stack asked for confirmed addresses')
    status, user = call('POST', f'{auth}/admin/users', service, None,
                        {'email': people['earlier'][1], 'password': typed, 'email_confirm': True})
    assert status == 200, user
    old = call('POST', f'{auth}/token?grant_type=password', anon, None, {'email': people['earlier'][1], 'password': typed})[1]
    psql(f"update auth.users set email_confirmed_at=null where id='{user['id']}'")
    check('it cannot join while the address is unconfirmed', not join(old['access_token']))
    status, body = invite('earlier')
    session = open_link(mail.next(people['earlier'][1]))
    check('the invitation signs the person in', status == 200 and session is not None, (status, body))
    check('the earlier session cannot be used or renewed at sign-in', call('GET', f'{auth}/user', anon, old['access_token'])[0] == 403
          and call('POST', f'{auth}/token?grant_type=refresh_token', anon, None, {'refresh_token': old['refresh_token']})[0] == 400)
    check('and its password opens nothing', not sign_in('earlier', typed))
    # The data API reads the token, not the session: what was already handed out counts until it expires.
    held = json.loads(base64.urlsafe_b64decode(old['access_token'].split('.')[1] + '=='))
    check('its last access token runs out within the hour', held['exp'] - held['iat'] <= 3600, held['exp'] - held['iat'])
    print(f"  note until then the data API still lets that token join: {join(old['access_token'])}", flush=True)

    sessions = []
    try:
        print('== the person finishes an earlier invitation while a new one is being sent')
        identity = sign_up('race', typed)
        a, b = Session(f'inv_{run}_person', 'begin;'), Session(f'inv_{run}_invite', 'begin; set local role service_role;')
        sessions += [a, b]
        a.send(f"update auth.users set email_confirmed_at=now(), encrypted_password='just chosen' where id='{identity}';")
        a.ready()
        b.send(f"select 'cleared='||public.clear_unclaimed_password('{identity}');")
        wait_blocked(b, a)
        assert a.finish()[0] == 0
        code, output = b.finish()
        check('the invitation waits, then sees that the account has an owner', code == 0 and 'cleared=false' in output, output)
        check('the password just chosen stays', psql(f"select encrypted_password from auth.users where id='{identity}'") == 'just chosen')

        print("== two requests of one administrator at the limit")
        psql(f"""insert into app.user_security_requests(tenant_id,actor_user_id,target_user_id,action)
            select '{tenant}','{owner}','{people['queue'][0]}','invite'
            from generate_series(1, 19 - (select count(*)::int from app.user_security_requests where actor_user_id='{owner}'));""")
        claims = json.dumps({'sub': owner_login, 'role': 'authenticated', 'aal': 'aal2'})
        ask = f"select 'asked='||coalesce(public.request_user_security_action('{people['queue'][0]}','invite')::text,'yes');"
        start = f"begin; select set_config('request.jwt.claims','{claims}',true); set local role authenticated;"
        a, b = Session(f'inv_{run}_first', start), Session(f'inv_{run}_second', start)
        sessions += [a, b]
        a.send(ask)
        check('the twentieth request passes', 'asked=yes' in a.ready())
        b.send(ask)
        wait_blocked(b, a)
        assert a.finish()[0] == 0
        code, output = b.finish()
        check('the one that arrived beside it waits and is then refused', code != 0 and 'asked=' not in output, output)
        check('twenty are recorded, not twenty-one', psql(f"select count(*) from app.user_security_requests where actor_user_id='{owner}'") == '20')
    finally:
        for session in sessions:
            session.close()

    print(f"INVITATIONS: {'FAIL ' + str(len(FAILED)) if FAILED else 'PASS'}", flush=True)
    return 1 if FAILED else 0


if __name__ == '__main__':
    sys.exit(main())
