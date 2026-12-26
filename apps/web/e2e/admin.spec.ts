import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, SINAI, sql, tokenOf, unfold, unique, userId, writeError } from "./staff";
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
  // They have no sign-in yet, so the page offers an invitation and none of the resets.
  await expect(page.getByTestId("account-invite").getByRole("button", { name: A.invite, exact: true })).toBeVisible();
  await expect(page.getByTestId("account-security")).toHaveCount(0);
  await expect(page.locator("textarea[name=reason]")).toHaveCount(0);
  await expect(page.getByRole("main").getByText(A.noGrants)).toBeVisible();

  // The team list finds them by email among the invited, says so when nobody matches, and clears back to everyone.
  await page.goto("/en/app/admin/users");
  const search = page.getByRole("searchbox", { name: A.searchMembers });
  await search.fill(mail.toUpperCase());
  await search.press("Enter");
  await expect(page).toHaveURL(/[?&]q=/);
  await expect(page.getByTestId("member-row")).toHaveCount(1);
  await expect(page.getByTestId("member-row")).toContainText(name);
  const status = page.getByRole("group", { name: en.Crm.status });
  await status.getByRole("link", { name: A.invited, exact: true }).click();
  await expect(status.getByRole("link", { name: A.invited, exact: true })).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("member-row")).toHaveCount(1);
  await status.getByRole("link", { name: A.active, exact: true }).click();
  await expect(page.getByRole("main").getByText(A.noMemberMatches)).toBeVisible();
  await expect(search).toHaveValue(mail.toUpperCase());
  await expectAccessible(page);
  await page.goto("/en/app/admin/users?role=ceo&status=nonsense");
  await expect(page.getByTestId("member-row").first()).toBeVisible();
  for (const row of await page.getByTestId("member-row").all()) await expect(row).toContainText(en.Settings.role.ceo);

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

  // Their name and phone, corrected; an empty phone keeps the one on record.
  const edit = await unfold(page, A.editMember);
  const renamed = unique("Salma Fouad Amin");
  await edit.locator("#fullName").fill(renamed);
  await edit.locator("#phone").fill("");
  await edit.getByRole("button", { name: A.saveChanges, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(renamed);
  expect(sql(`select full_name || ':' || phone from public.users where id = '${memberId}'`)).toBe(`${renamed}:+201001234567`);

  // Ending the placement keeps it on record, ended, with nothing left to end.
  await placement.getByRole("button", { name: A.revoke, exact: true }).click();
  await expect(placement).toHaveAttribute("data-open", "false");
  await expect(placement.getByRole("button")).toHaveCount(0);
  expect(sql(`select count(*) from public.user_branch_assignments where user_id = '${memberId}' and ends_at is not null`)).toBe("1");

  // Ending the role keeps it on record, ended, and its keys stop being effective.
  const label = A.revokeLabel.replace("{role}", en.Settings.role.employee);
  await page.getByRole("form", { name: label }).getByRole("button", { name: A.revoke, exact: true }).click();
  await expect(row).toHaveAttribute("data-live", "false");
  await expect(row).toContainText(A.ended);
  await expect(page.getByRole("form", { name: label })).toHaveCount(0);
  expect(sql(`select a.is_active || ':' || (a.ends_at is not null) ${grantOf}`)).toBe("false:true");
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "false");

  // A colleague's access is marked for review and changes nothing until it is saved; then the member can do what the
  // colleague can, and it stays the member's own when the page is opened again.
  const usable = async () => (await permissions.locator('[data-effective="true"]').evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.permission))).sort();
  const memberPage = `/en/app/admin/users/${memberId}`;
  await page.goto(`/en/app/admin/users/${userId("seller")}`);
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
  const sellers = await usable();
  await page.goto(memberPage);
  await expect(permissions).toBeVisible();
  expect(await usable()).toEqual([]);
  await expect(page.locator(`#copyFrom option[value="${memberId}"]`)).toHaveCount(0);
  await page.locator("#copyFrom").selectOption(userId("seller"));
  await page.getByRole("button", { name: A.markAccess, exact: true }).click();
  await expect(page.getByTestId("access-copied")).toBeVisible();
  await expect(box("CREATE_CUSTOMER")).toBeChecked();
  await expect(box("MANAGE_USERS")).not.toBeChecked();
  expect(sql(`select count(*) ${overrides} and g.is_active`)).toBe("0");
  await expectAccessible(page);
  await save.getByRole("button", { name: A.savePermissions, exact: true }).click();
  await expect(permissions.locator('[data-permission="CREATE_CUSTOMER"]')).toHaveAttribute("data-effective", "true");
  expect(await usable()).toEqual(sellers);
  expect(sql(`select count(*) ${overrides} and g.is_active and g.effect = 'grant'`)).toBe(String(sellers.length));
  await page.goto(memberPage);
  await expect(box("CREATE_CUSTOMER")).toBeChecked();
  await expect(page.getByTestId("access-copied")).toHaveCount(0);

  // The member's own line in the activity log is one step away.
  await page.getByRole("link", { name: A.memberActivity, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/en/app/admin/activity\\?person=${memberId}$`));
  await expect(page.locator("#person")).toHaveValue(memberId);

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

  // Both corrected in place: the department's name and type, then the branch's phone, its empty address kept.
  const newDepartment = unique("Dive visas");
  const departmentEdit = await unfold(page, A.editNamed.replace("{name}", departmentName), card);
  await expectAccessible(page);
  await departmentEdit.getByLabel(A.departmentName).fill(newDepartment);
  await departmentEdit.getByLabel(A.departmentType).selectOption("visa");
  await departmentEdit.getByRole("button", { name: A.saveChanges, exact: true }).click();
  await expect(card.getByTestId("department-row")).toContainText(newDepartment);
  expect(sql(`select name || ':' || department_type_code from public.departments where branch_id = '${branchId}'`)).toBe(`${newDepartment}:visa`);
  const branchEdit = await unfold(page, A.editNamed.replace("{name}", branchName), card);
  await branchEdit.getByLabel(A.phone).fill("+20693640001");
  await branchEdit.getByLabel(A.address).fill("");
  await branchEdit.getByRole("button", { name: A.saveChanges, exact: true }).click();
  await expect(card).toContainText("+20693640001");
  expect(sql(`select primary_phone || ':' || address from public.branches where id = '${branchId}'`)).toBe("+20693640001:Mashraba, Dahab");

  // Closed and reopened, each said on the card; a closed branch is no longer offered for a placement.
  for (const [table, id, label] of [["departments", sql(`select id from public.departments where branch_id = '${branchId}'`), newDepartment], ["branches", branchId, branchName]] as const) {
    const active = () => sql(`select is_active from public.${table} where id = '${id}'`);
    await (await unfold(page, A.closeNamed.replace("{name}", label), card)).getByRole("button", { name: A.close, exact: true }).click();
    await expect(card.getByText(A.closed, { exact: true })).toBeVisible();
    expect(active()).toBe("f");
    if (table === "branches") {
      await page.goto(`/en/app/admin/users/${memberId}`);
      await expect(page.locator(`#place option[value^="${branchId}"]`)).toHaveCount(0);
      await expect(page.locator(`#place option[value^="${SINAI.branch}"]`).first()).toBeAttached();
      await page.goto("/en/app/admin/branches");
    }
    await (await unfold(page, A.reopenNamed.replace("{name}", label), card)).getByRole("button", { name: A.reopen, exact: true }).click();
    await expect(card.getByText(A.closed, { exact: true })).toHaveCount(0);
    expect(active()).toBe("t");
  }

  // The roles and what each carries, read only.
  await (await navLink(page, en.Nav.adminRoles)).click();
  await expect(page).toHaveURL(/\/en\/app\/admin\/roles$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(A.rolesTitle);
  const employee = page.locator('[data-testid="role-card"][data-role="employee"]');
  await expect(employee).toContainText(en.Permissions.CREATE_CUSTOMER);
  await expect(employee).not.toContainText(en.Permissions.MANAGE_USERS);
  await expect(page.getByRole("main").locator("form")).toHaveCount(0);
  await expectAccessible(page);
  await closeNav(page);

  // The same pages in Arabic, right to left.
  await page.goto(`/ar/app/admin/users/${memberId}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(renamed);
  await expect(page.getByRole("main").getByText(ar.Admin.ended, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: ar.Admin.permissionsSection })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/ar/app/admin/branches");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.Admin.branchesTitle);
  await expect(page.getByTestId("branch-card").filter({ hasText: branchName })).toContainText(ar.Crm.departmentType.visa);
  // Every kind of department the company may choose is named in Arabic: no catalog code shows as it is stored.
  expect((await page.locator("#departmentType option").allTextContents()).filter((name) => /[a-z_]/i.test(name))).toEqual([]);
  await expectAccessible(page);
});

// Who may change whom is the database's rule (SPEC-356); the page repeats it so that nobody is offered a refusal. Each role
// is therefore tried straight against the database, and the list on the page must be exactly the ones it accepted.
test("a manager is offered the roles and the people the database lets them change, no more and no fewer", async ({ page, request }) => {
  await as(page, "manager");
  const db = api(request, await tokenOf(page.context()));
  const made = await db.rpc("create_tenant_user", { p_full_name: unique("Adel Samir"), p_email: `member-${randomUUID().slice(0, 8)}@example.test` });
  expect(made.status()).toBe(200);
  const memberId: string = await made.json();

  await page.goto(`/en/app/admin/users/${memberId}`);
  await page.locator("summary", { hasText: A.assignRole }).click();
  const offered = await page.locator("#role option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
  const accepted: string[] = [];
  for (const role of sql("select code from public.roles where is_active order by code").split(/\s+/)) {
    const answer = await db.rpc("assign_user_role", { p_user_id: memberId, p_role_code: role });
    if (answer.status() !== 200) continue;
    accepted.push(role);
    expect((await db.rpc("revoke_user_role", { p_assignment_id: await answer.json() })).ok()).toBe(true);
  }
  expect(accepted).toContain("employee");
  expect(accepted).not.toContain("ceo");
  expect([...offered].sort()).toEqual([...accepted].sort());

  // Below the manager: open to change. Above, or the manager's own page: read only, and the page says why.
  await page.goto(`/en/app/admin/users/${userId("seller")}`);
  await expect(page.locator("summary", { hasText: A.assignRole })).toBeVisible();
  await expect(page.getByTestId("out-of-reach")).toHaveCount(0);
  // Suspending takes an optional note; the resets beside it take none.
  const suspend = page.getByTestId("account-security").getByRole("form", { name: A.suspend, exact: true });
  await expect(suspend.getByRole("textbox", { name: A.securityReason })).toHaveAccessibleDescription(A.securityReasonHint);
  await expect(suspend.getByRole("button", { name: A.suspend, exact: true })).toBeVisible();
  await expect(page.getByTestId("account-security").locator("textarea")).toHaveCount(1);
  await expectAccessible(page);
  for (const [who, reason] of [["marketer", A.outOfReach], ["manager", A.ownMembership]] as const) {
    await page.goto(`/en/app/admin/users/${userId(who)}`);
    await expect(page.getByTestId("out-of-reach")).toHaveText(reason);
    for (const title of [A.assignRole, A.placeMember, A.securitySection]) await expect(page.getByRole("main").getByText(title, { exact: true })).toHaveCount(0);
    const grant = sql(`select id from public.user_role_assignments where user_id = '${userId(who)}' and is_active limit 1`);
    expect((await db.rpc("revoke_user_role", { p_assignment_id: grant })).status()).toBeGreaterThanOrEqual(400);
    expect(sql(`select is_active from public.user_role_assignments where id = '${grant}'`)).toBe("t");
  }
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
  await expect(page.getByRole("main").locator("form")).toHaveCount(0);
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
