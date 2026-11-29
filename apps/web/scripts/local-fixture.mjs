// The FE-1 local world: two companies and their staff, on the local stack only. Idempotent: a rerun resets each
// account's password and removes its TOTP factors, so every run starts from "not enrolled".
//
//   scripts/seed-local.mjs (npm run seed:local)   demo accounts for trying the app by hand
//   e2e/global-setup.ts                           one set of accounts per Playwright project, so projects never share an MFA state
import { createClient } from "@supabase/supabase-js";
import { psql, stackStatus } from "./local-stack.mjs";

export const TENANTS = {
  a: { id: "fe1a0000-0000-0000-0000-000000000000", name: "Nile Travel", slug: "fe1-nile-travel" },
  b: { id: "fe1b0000-0000-0000-0000-000000000000", name: "Delta Tours", slug: "fe1-delta-tours" },
};

/** owner: high risk, must enrol TOTP. employee: CRM, Booking and Documents only. other: an employee of the other company. */
export const ROLES = {
  owner: { tenant: "a", role: "owner", name: "Amira Hassan" },
  employee: { tenant: "a", role: "employee", name: "Omar Said" },
  other: { tenant: "b", role: "employee", name: "Laila Fathy" },
};

const SLOTS = ["demo", "mobile-390", "desktop"];

/** @param {string} slot @param {keyof typeof ROLES} who */
export function accountEmail(slot, who) {
  return slot === "demo" ? `${who}@fe1.test` : `${who}.${slot}@fe1.test`;
}

function ids(slot, who) {
  const n = (SLOTS.indexOf(slot) * 3 + Object.keys(ROLES).indexOf(who) + 1).toString(16).padStart(2, "0");
  return { auth: `fe1e0000-0000-0000-0000-0000000000${n}`, staff: `fe150000-0000-0000-0000-0000000000${n}` };
}

function worldSql(accounts) {
  const t = Object.values(TENANTS);
  const branch = (k) => `fe1${k}0000-0000-0000-0000-0000000000b1`;
  const dept = (k) => `fe1${k}0000-0000-0000-0000-0000000000d1`;
  const staff = accounts.map(({ slot, who }) => ({ ...ROLES[who], ...ids(slot, who), email: accountEmail(slot, who) }));
  return `
insert into public.tenants (id, name, slug, status) values
  ${t.map((x) => `('${x.id}', '${x.name}', '${x.slug}', 'active')`).join(",\n  ")}
on conflict do nothing;
insert into public.subscriptions (tenant_id, subscription_plan_id, subscription_status_code)
select t.id, sp.id, 'active' from (values ${t.map((x) => `('${x.id}'::uuid)`).join(", ")}) t(id)
cross join public.subscription_plans sp
where sp.plan_code = 'enterprise' and not exists (select 1 from public.subscriptions s where s.tenant_id = t.id);
insert into public.branches (id, tenant_id, name, slug) values
  ${Object.entries(TENANTS).map(([k, x]) => `('${branch(k)}', '${x.id}', 'Cairo', '${x.slug}-cairo')`).join(",\n  ")}
on conflict do nothing;
insert into public.departments (id, tenant_id, branch_id, department_type_code, name) values
  ${Object.entries(TENANTS).map(([k, x]) => `('${dept(k)}', '${x.id}', '${branch(k)}', 'sales', 'Sales')`).join(",\n  ")}
on conflict do nothing;
insert into public.users (id, tenant_id, full_name, email, is_active, auth_user_id) values
  ${staff.map((s) => `('${s.staff}', '${TENANTS[s.tenant].id}', '${s.name}', '${s.email}', true, '${s.auth}')`).join(",\n  ")}
on conflict do nothing;
insert into public.user_branch_assignments (tenant_id, user_id, branch_id, department_id, is_primary)
select v.t, v.u, v.b, v.d, true from (values
  ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${branch(s.tenant)}'::uuid, '${dept(s.tenant)}'::uuid)`).join(",\n  ")}
) v(t, u, b, d)
where not exists (select 1 from public.user_branch_assignments a where a.user_id = v.u);
insert into public.user_role_assignments (tenant_id, user_id, role_id, scope_type)
select v.t, v.u, r.id, 'tenant' from (values
  ${staff.map((s) => `('${TENANTS[s.tenant].id}'::uuid, '${s.staff}'::uuid, '${s.role}')`).join(",\n  ")}
) v(t, u, rc)
join public.roles r on r.code = v.rc
where not exists (select 1 from public.user_role_assignments a where a.user_id = v.u and a.role_id = r.id);
`;
}

/**
 * Seeds the world and its accounts on the local stack.
 * @param {{ slots: string[], password: string }} options
 */
export async function seed({ slots, password }) {
  const { apiUrl, secretKey } = stackStatus();
  const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
  const accounts = slots.flatMap((slot) => Object.keys(ROLES).map((who) => ({ slot, who })));
  for (const { slot, who } of accounts) {
    const { auth: id } = ids(slot, who);
    const email = accountEmail(slot, who);
    const existing = await admin.getUserById(id);
    const { error } = existing.data?.user
      ? await admin.updateUserById(id, { password, email_confirm: true })
      : await admin.createUser({ id, email, password, email_confirm: true });
    if (error) throw new Error(`Could not prepare ${email}: ${error.message}`);
    const { data: factors, error: listError } = await admin.mfa.listFactors({ userId: id });
    if (listError) throw new Error(`Could not list factors of ${email}: ${listError.message}`);
    for (const f of factors.factors) {
      const { error: deleteError } = await admin.mfa.deleteFactor({ id: f.id, userId: id });
      if (deleteError) throw new Error(`Could not reset factors of ${email}: ${deleteError.message}`);
    }
  }
  psql(worldSql(accounts));
}

