import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, SINAI, sql, tokenOf, unique, userId, writeError } from "./staff";
import { api, closeNav, expectAccessible, freshCode, navLink, signIn } from "./support";

// FE-9 (S6): the company admin. The admin is a Sinai CEO (MANAGE_USERS, MANAGE_BRANCHES, MANAGE_DEPARTMENTS,
// MANAGE_PERMISSIONS; high risk, so TOTP is enrolled inline and the account signs in once, in one test). Every write goes
// through its RPC as the admin, and each is read back from the database; a seller sees the pages without the forms and
// the database refuses the same write sent straight to it.
const A = en.Admin;

test("an admin adds a member, grants and ends a role, places them, and adds a branch and a department", async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page, "en", accountEmail(test.info().project.name, "admin"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
  const tenant = sql(`select tenant_id from public.users where id = '${userId("admin")}'`);

  // The team, from the navigation.
  await (await navLink(page, en.Nav.adminUsers)).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/users$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(A.usersTitle);
  await expect(page.getByTestId("member-row").first()).toBeVisible();
  await expectAccessible(page);

  // A new member: invited, in the admin's company, with no sign-in yet.
  const name = unique("Salma Fouad");
  const mail = `member-${randomUUID().slice(0, 8)}@example.test`;
  await page.getByRole("link", { name: A.newMember }).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/users\/new$/);
  const member = page.getByRole("form", { name: A.newMember });
  await member.locator("#fullName").fill(name);
  await member.locator("#email").fill(mail);
  await member.locator("#phone").fill("+201001234567");
  await expectAccessible(page);
  await member.getByRole("button", { name: A.createMember, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/users\/[0-9a-f-]{36}$/);
  const memberId = page.url().split("/").pop()!;
  expect(sql(`select full_name || ':' || lower(email) || ':' || (auth_user_id is null) || ':' || tenant_id from public.users where id = '${memberId}'`)).toBe(
    `${name}:${mail}:true:${tenant}`,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("main").getByText(A.invited, { exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByText(A.noGrants)).toBeVisible();

  // The same email again is the database's duplicate, said on the form; nothing more is written.
  await page.goto("/en/app/admin/users/new");
  const again = page.getByRole("form", { name: A.newMember });
  await again.locator("#fullName").fill(unique("Salma Fouad"));
  await again.locator("#email").fill(mail.toUpperCase());
  await again.getByRole("button", { name: A.createMember, exact: true }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "duplicate");
  await expect(writeError(page)).toHaveText(A.memberDuplicate);
  await expect(again.locator("#email")).toHaveValue(mail.toUpperCase());
  expect(sql(`select count(*) from public.users where tenant_id = '${tenant}' and lower(email) = '${mail}'`)).toBe("1");

  // An employee role over the Cairo branch: live, and its keys now effective for the member.
  await page.goto(`/en/app/admin/users/${memberId}`);
  await page.locator("summary", { hasText: A.assignRole }).click();
  const grant = page.getByRole("form", { name: A.assignRole });
  await grant.locator("#role").selectOption("employee");
  await grant.locator("#scope").selectOption(`branch:${SINAI.branch}`);
  await grant.getByRole("button", { name: A.grant, exact: true }).click();
  const row = page.getByTestId("grant-row");
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute("data-live", "true");
  await expect(row).toContainText(en.Settings.role.employee);
  const grantOf = `from public.user_role_assignments a join public.roles r on r.id = a.role_id where a.user_id = '${memberId}'`;
  expect(sql(`select r.code || ':' || a.scope_type || ':' || a.branch_id || ':' || a.is_active || ':' || (a.ends_at is null) ${grantOf}`)).toBe(
    `employee:branch:${SINAI.branch}:true:true`,
  );
  const permissions = page.getByTestId("member-permissions");
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
  await expect(permissions.locator('[data-permission="MANAGE_USERS"]')).toHaveAttribute("data-effective", "false");

  // SPEC-356 G20: one Save turns ticks into overrides. Unticking a key the role carries denies it; ticking one the role
  // lacks grants it; both are read back from the database, then undone by ticking back, which ends both overrides.
  const save = page.getByRole("form", { name: A.savePermissions });
  const box = (key: string) => save.locator(`input[type="checkbox"][value="${key}"]`);
  const overrides = `from public.user_permission_grants g join public.permissions p on p.id = g.permission_id where g.user_id = '${memberId}'`;
  await expect(box("CREATE_CUSTOMER")).toBeChecked();
  await expect(box("MANAGE_USERS")).not.toBeChecked();
  await expectAccessible(page);
  await box("CREATE_CUSTOMER").uncheck();
  await box("MANAGE_USERS").check();
  await save.getByRole("button", { name: A.savePermissions, exact: true }).click();
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "false");
  await expect(permissions.locator('[data-permission="MANAGE_USERS"]')).toHaveAttribute("data-effective", "true");
  expect(sql(`select string_agg(p.key || ':' || g.effect || ':' || g.is_active, ',' order by p.key) ${overrides}`)).toBe("CREATE_CUSTOMER:deny:true,MANAGE_USERS:grant:true");
  await box("CREATE_CUSTOMER").check();
  await box("MANAGE_USERS").uncheck();
  await save.getByRole("button", { name: A.savePermissions, exact: true }).click();
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
  await expect(permissions.locator('[data-permission="MANAGE_USERS"]')).toHaveAttribute("data-effective", "false");
  expect(sql(`select string_agg(p.key || ':' || g.is_active, ',' order by p.key) ${overrides}`)).toBe("CREATE_CUSTOMER:false,MANAGE_USERS:false");

  // A primary placement in the Cairo branch's Sales department.
  await page.locator("summary", { hasText: A.placeMember }).click();
  const place = page.getByRole("form", { name: A.placeMember });
  await place.locator("#place").selectOption(`${SINAI.branch}|${SINAI.sales}`);
  await expect(place.locator("#primary")).toBeChecked();
  await place.getByRole("button", { name: A.place, exact: true }).click();
  const placement = page.getByTestId("placement-row");
  await expect(placement).toHaveCount(1);
  await expect(placement).toHaveAttribute("data-open", "true");
  await expect(placement).toContainText(A.primary);
  expect(
    sql(`select branch_id || ':' || department_id || ':' || is_primary || ':' || (ends_at is null) from public.user_branch_assignments where user_id = '${memberId}'`),
  ).toBe(`${SINAI.branch}:${SINAI.sales}:true:true`);
  await expectAccessible(page);

  // Ending the role keeps it on record, ended, and its keys stop being effective.
  const label = A.revokeLabel.replace("{role}", en.Settings.role.employee);
  await page.getByRole("form", { name: label }).getByRole("button", { name: A.revoke, exact: true }).click();
  await expect(row).toHaveAttribute("data-live", "false");
  await expect(row).toContainText(A.ended);
  await expect(page.getByRole("form", { name: label })).toHaveCount(0);
  expect(sql(`select a.is_active || ':' || (a.ends_at is not null) ${grantOf}`)).toBe("false:true");
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "false");

  // A new branch, then the same short name again is the database's duplicate.
  await (await navLink(page, en.Nav.adminBranches)).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/branches$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(A.branchesTitle);
  await expectAccessible(page);
  const branchName = unique("Dahab");
  const slug = `dahab-${randomUUID().slice(0, 8)}`;
  await page.getByRole("link", { name: A.newBranch }).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/branches\/new$/);
  const branch = page.getByRole("form", { name: A.newBranch });
  await branch.locator("#branchName").fill(branchName);
  await branch.locator("#slug").fill(slug);
  await branch.locator("#phone").fill("+20693640000");
  await branch.locator("#address").fill("Mashraba, Dahab");
  await expectAccessible(page);
  await branch.getByRole("button", { name: A.createBranch, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/branches$/);
  const card = page.getByTestId("branch-card").filter({ hasText: branchName });
  await expect(card).toContainText(slug);
  await expect(card).toContainText(A.noDepartments);
  const branchId = sql(`select id from public.branches where tenant_id = '${tenant}' and slug = '${slug}'`);
  expect(sql(`select name || ':' || is_active || ':' || primary_phone from public.branches where id = '${branchId}'`)).toBe(`${branchName}:true:+20693640000`);
  await page.goto("/en/app/admin/branches/new");
  const twice = page.getByRole("form", { name: A.newBranch });
  await twice.locator("#branchName").fill(unique("Dahab"));
  await twice.locator("#slug").fill(slug);
  await twice.getByRole("button", { name: A.createBranch, exact: true }).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "duplicate");
  await expect(writeError(page)).toHaveText(A.branchDuplicate);
  expect(sql(`select count(*) from public.branches where tenant_id = '${tenant}' and slug = '${slug}'`)).toBe("1");

  // A sales department in the new branch.
  await page.goto("/en/app/admin/branches");
  await page.locator("summary", { hasText: A.newDepartment }).click();
  const department = page.getByRole("form", { name: A.newDepartment });
  const departmentName = unique("Dive sales");
  await department.locator("#branchId").selectOption(branchId);
  await department.locator("#departmentType").selectOption("sales");
  await department.locator("#departmentName").fill(departmentName);
  await department.getByRole("button", { name: A.createDepartment, exact: true }).click();
  await expect(card.getByTestId("department-row")).toHaveCount(1);
  await expect(card.getByTestId("department-row")).toContainText(departmentName);
  await expect(card.getByTestId("department-row")).toContainText(en.Crm.departmentType.sales);
  expect(sql(`select name || ':' || department_type_code || ':' || is_active || ':' || tenant_id from public.departments where branch_id = '${branchId}'`)).toBe(
    `${departmentName}:sales:true:${tenant}`,
  );

  // The roles and what each carries, read only.
  await (await navLink(page, en.Nav.adminRoles)).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/roles$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(A.rolesTitle);
  const employee = page.locator('[data-testid="role-card"][data-role="employee"]');
  await expect(employee).toContainText("CREATE_CUSTOMER");
  await expect(employee).not.toContainText("MANAGE_USERS");
  await expect(page.getByRole("main").locator("form")).toHaveCount(0);
  await expectAccessible(page);
  await closeNav(page);

  // The same pages in Arabic, right to left.
  await page.goto(`/ar/app/admin/users/${memberId}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("main").getByText(ar.Admin.ended, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: ar.Admin.permissionsSection })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/ar/app/admin/branches");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Admin.branchesTitle);
  await expect(page.getByTestId("branch-card").filter({ hasText: branchName })).toContainText(ar.Crm.departmentType.sales);
  await expectAccessible(page);
});

test("a seller reads the team without the admin forms, and the database refuses a branch sent straight to it", async ({ page, request }) => {
  await as(page, "seller");
  await page.goto("/en/app/admin/users");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(A.usersTitle);
  await expect(page.getByRole("link", { name: A.newMember })).toHaveCount(0);
  await page.goto("/en/app/admin/users/new");
  await expect(page.getByText(en.Crm.write.error.denied)).toBeVisible();
  await expect(page.getByRole("form", { name: A.newMember })).toHaveCount(0);
  await page.goto(`/en/app/admin/users/${userId("seller")}`);
  await expect(page.locator("summary", { hasText: A.assignRole })).toHaveCount(0);
  await expect(page.locator("summary", { hasText: A.placeMember })).toHaveCount(0);
  await expect(page.getByTestId("member-permissions")).toHaveCount(0);
  await page.goto("/en/app/admin/branches");
  await expect(page.getByRole("link", { name: A.newBranch })).toHaveCount(0);
  await expect(page.locator("summary", { hasText: A.newDepartment })).toHaveCount(0);
  await page.goto("/en/app/admin/branches/new");
  await expect(page.getByText(en.Crm.write.error.denied)).toBeVisible();
  await expect(page.getByRole("form", { name: A.newBranch })).toHaveCount(0);

  // Hiding a form is not the control: the database refuses the write itself, and nothing is made.
  const slug = `denied-${randomUUID().slice(0, 8)}`;
  const db = api(request, await tokenOf(page.context()));
  const branch = await db.rpc("create_branch", { p_name: "Denied", p_slug: slug });
  expect(branch.status()).toBe(403);
  expect((await branch.json()).code).toBe("42501");
  const role = await db.rpc("assign_user_role", { p_user_id: userId("seller"), p_role_code: "ceo", p_scope_type: "tenant" });
  expect(role.status()).toBe(403);
  expect((await role.json()).code).toBe("42501");
  expect(sql(`select count(*) from public.branches where slug = '${slug}'`)).toBe("0");
  expect(sql(`select count(*) from public.user_role_assignments a join public.roles r on r.id = a.role_id where a.user_id = '${userId("seller")}' and r.code = 'ceo'`)).toBe("0");
});
