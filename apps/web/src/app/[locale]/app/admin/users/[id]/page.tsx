import { UserCog } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { AccountSecurityForm, EndForm, MemberEditForm, PermissionsForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Facts, Ltr, Section, When } from "@/components/crm/display";
import { getStaffDetail } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * One member: details, every role grant and branch placement (ended ones kept), the forms to grant, end and place for
 * holders of MANAGE_USERS, and for holders of MANAGE_PERMISSIONS the permissions the database computes for them.
 */
export default function MemberPage({ params }: PageProps<"/[locale]/app/admin/users/[id]">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Member params={params} />
      </Suspense>
    </Page>
  );
}

const CHIP = "rounded-full border px-2 py-0.5 text-xs";

async function Member({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, a, s, crm, m, format] = await Promise.all([
    getStaffDetail(id),
    getTranslations({ locale, namespace: "Admin" }),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale, namespace: "Crm" }),
    getTranslations({ locale }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { user, grants, placements, options, permissions, isSelf, mayManageMember } = data;
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  // A grant reads as its reach: the company, or the branch or department by name (platform grants are never offered here
  // but are shown as such if one exists).
  const scopeOf = (g: (typeof grants)[number]) =>
    g.scope === "tenant" ? a("scopeTenant") : g.scope === "branch" ? a("scopeBranchNamed", { name: g.place ?? "—" }) : g.scope === "department" ? a("scopeDepartmentNamed", { name: g.place ?? "—" }) : a("scopePlatform");
  const groups = permissions ? [...new Set(permissions.map((p) => p.group))] : [];
  return (
    <>
      <PageHeader
        icon={UserCog}
        title={user.fullName}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {user.invited ? <span className={`${CHIP} text-muted-foreground`}>{a("invited")}</span> : null}
            {user.isActive ? null : <span className={`${CHIP} text-muted-foreground`}>{a("inactive")}</span>}
          </span>
        }
      >
        <BackLink href="/app/admin/users">{a("usersTitle")}</BackLink>
      </PageHeader>

      <Section id="details" title={a("details")}>
        <Facts
          items={[
            [a("email"), <Ltr key="email">{user.email}</Ltr>],
            [a("phone"), user.phone ? <Ltr key="phone">{user.phone}</Ltr> : "—"],
            [a("added"), <When key="added" value={user.createdAt} format={format} />],
          ]}
        />
        {options.mayManageUsers && (isSelf || mayManageMember) ? (
          <Disclosure key={since} title={a("editMember")}>
            <MemberEditForm userId={user.id} fullName={user.fullName} phone={user.phone} />
          </Disclosure>
        ) : null}
        {options.mayManageUsers && !mayManageMember ? (
          <p data-testid="out-of-reach" className="text-sm text-muted-foreground">
            {a(isSelf ? "ownMembership" : "outOfReach")}
          </p>
        ) : null}
      </Section>

      <Section id="roles" title={a("rolesSection")}>
        {grants.length === 0 ? (
          <Empty>{a("noGrants")}</Empty>
        ) : (
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {grants.map((g) => (
                <li key={g.id} data-testid="grant-row" data-live={g.live} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{codeLabel(s, "role", g.role)}</span>
                      <span className={`${CHIP} bg-mod/10 text-foreground`}>
                        <bdi>{scopeOf(g)}</bdi>
                      </span>
                      {g.live ? null : <span className={`${CHIP} text-muted-foreground`}>{a("ended")}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {a("since")} <When value={g.startsAt} format={format} />
                      {g.endsAt ? (
                        <>
                          {" · "}
                          {a("until")} <When value={g.endsAt} format={format} />
                        </>
                      ) : null}
                    </p>
                  </div>
                  {g.mayEnd ? <EndForm of="role" userId={user.id} assignmentId={g.id} label={codeLabel(s, "role", g.role) ?? g.role} /> : null}
                </li>
              ))}
            </ul>
          </Surface>
        )}
        {mayManageMember && data.roles.length > 0 ? (
          <Disclosure title={a("assignRole")}>
            <RoleAssignForm key={since} userId={user.id} since={since} roles={data.roles} structure={data.structure} wholeCompany={data.mayGrantWholeCompany} />
          </Disclosure>
        ) : null}
      </Section>

      <Section id="placements" title={a("placementsSection")}>
        {placements.length === 0 ? (
          <Empty>{a("noPlacements")}</Empty>
        ) : (
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {placements.map((p) => {
                const place = p.department ? a("scopeDepartment", { branch: p.branch, department: p.department }) : p.branch;
                return (
                  <li key={p.id} data-testid="placement-row" data-open={p.open} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          <bdi>{place}</bdi>
                        </span>
                        {p.isPrimary ? <span className={`${CHIP} bg-mod/10 text-foreground`}>{a("primary")}</span> : null}
                        {p.transferType ? <span className={`${CHIP} text-muted-foreground`}>{codeLabel(crm, "transferType", p.transferType)}</span> : null}
                        {p.open ? null : <span className={`${CHIP} text-muted-foreground`}>{a("ended")}</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {a("since")} <When value={p.startsAt} format={format} />
                        {p.endsAt ? (
                          <>
                            {" · "}
                            {a("until")} <When value={p.endsAt} format={format} />
                          </>
                        ) : null}
                      </p>
                    </div>
                    {p.mayEnd ? <EndForm of="placement" userId={user.id} assignmentId={p.id} label={place} /> : null}
                  </li>
                );
              })}
            </ul>
          </Surface>
        )}
        {mayManageMember && data.structure.length > 0 ? (
          <Disclosure title={a("placeMember")}>
            <PlacementForm key={since} userId={user.id} since={since} structure={data.structure} transferTypes={options.transferTypes} />
          </Disclosure>
        ) : null}
      </Section>

      {data.maySecure ? (
        <Section id="security" title={a("securitySection")}>
          <p className="text-sm text-muted-foreground">{a("securityIntro")}</p>
          <div data-testid="account-security" className="flex flex-wrap items-start gap-3">
            {data.maySuspend ? <AccountSecurityForm userId={user.id} action={user.isActive ? "suspend" : "unsuspend"} /> : null}
            {user.isActive ? (
              <>
                <AccountSecurityForm userId={user.id} action="reset_password" />
                <AccountSecurityForm userId={user.id} action="reset_mfa" />
              </>
            ) : null}
          </div>
        </Section>
      ) : null}

      {permissions ? (
        <Section id="permissions" title={a("permissionsSection")}>
          {permissions.some((p) => p.mayChange) ? (
            <PermissionsForm
              key={permissions.map((p) => (p.effective ? "1" : "0")).join("")}
              userId={user.id}
              permissions={permissions}
              groups={groups.map((g) => ({ code: g, label: g === "" ? a("otherGroup") : (codeLabel(m, "Modules", g) ?? g) }))}
            />
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{a("permissionsIntro")}</p>
              <div data-testid="member-permissions" className="grid gap-3 md:grid-cols-2">
                {groups.map((group) => (
                  <Surface key={group} className="p-4">
                    <h3 className="mb-2 text-sm font-semibold">{group === "" ? a("otherGroup") : codeLabel(m, "Modules", group)}</h3>
                    <ul className="flex flex-col gap-1.5 text-xs">
                      {permissions
                        .filter((p) => p.group === group)
                        .map((p) => (
                          <li key={p.key} data-permission={p.key} data-effective={p.effective} className="flex flex-wrap items-center justify-between gap-2">
                            <code dir="ltr" className={p.effective ? "font-medium" : "text-muted-foreground line-through"}>
                              {p.key}
                            </code>
                            <span className="text-muted-foreground">
                              {p.deny ? a("denied") : !p.planAllows ? a("notInPlan") : p.grant ? a("granted") : p.fromRole ? a("fromRole") : a("notAllowed")}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </Surface>
                ))}
              </div>
            </>
          )}
        </Section>
      ) : null}
    </>
  );
}
