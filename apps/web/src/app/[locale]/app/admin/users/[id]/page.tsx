import { UserCog } from "lucide-react";
import Form from "next/form";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { AccountSecurityForm, EndForm, HandoverForm, MemberEditForm, PlacementForm, RoleAssignForm } from "@/components/crm/admin-forms";
import { Busy } from "@/components/crm/busy";
import { PermissionsForm } from "@/components/crm/feature-forms";
import { codeLabel, Empty, Facts, Ltr, Section, When } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { getPathname, Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getStaffDetail, getUsableKeys, listOpenWork, listStaff } from "@/lib/crm";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/**
 * One member: details, every role grant and branch placement (ended ones kept), the forms to grant, end and place for
 * holders of MANAGE_USERS, and for holders of MANAGE_PERMISSIONS the permissions the database computes for them, which
 * `copyFrom` marks as a colleague has them, for review: only Save changes anything.
 */
export default function MemberPage({ params, searchParams }: PageProps<"/[locale]/app/admin/users/[id]">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Member params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

const CHIP = "rounded-full border px-2 py-0.5 text-xs";
const WORK = { lead: "Nav.leads", quotation: "Nav.quotations", booking: "Nav.bookings", service: "Bookings.items", task: "Nav.tasks", conversation: "Nav.conversations" } as const;

type MemberProps = { params: Promise<{ locale: string; id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function Member({ params, searchParams }: MemberProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [query, data, keys, a, s, crm, format, t] = await Promise.all([
    searchParams,
    getStaffDetail(id),
    getPermissionKeys(),
    getTranslations({ locale, namespace: "Admin" }),
    getTranslations({ locale, namespace: "Settings" }),
    getLabels(locale),
    getFormatter({ locale }),
    getTranslations({ locale }),
  ]);
  if (!data) notFound();
  const { user, grants, placements, options, permissions, featureGroups, isSelf, mayManageMember } = data;
  const mayCopy = permissions?.some((p) => p.mayChange) ?? false;
  const [openWork, staff] = await Promise.all([data.mayHandOver ? listOpenWork(user.id) : null, mayCopy || data.mayHandOver ? listStaff() : []]);
  const others = staff.filter((m) => m.isActive && m.id !== user.id);
  const colleagues = mayCopy ? others : [];
  const source = colleagues.find((m) => m.id === query.copyFrom);
  const copied = source ? { name: source.fullName, keys: await getUsableKeys(source.id) } : undefined;
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  // A grant reads as its reach: the company, or the branch or department by name (platform grants are never offered here
  // but are shown as such if one exists).
  const scopeOf = (g: (typeof grants)[number]) =>
    g.scope === "tenant" ? a("scopeTenant") : g.scope === "branch" ? a("scopeBranchNamed", { name: g.place ?? "—" }) : g.scope === "department" ? a("scopeDepartmentNamed", { name: g.place ?? "—" }) : a("scopePlatform");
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
        {keys.has("VIEW_AUDIT_LOG") ? (
          <Button asChild variant="outline" className="self-start">
            <Link href={{ pathname: "/app/admin/activity", query: { person: user.id } }}>{a("memberActivity")}</Link>
          </Button>
        ) : null}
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

      {openWork ? (
        <Section id="handover" title={a("handover")}>
          <p className="text-sm text-muted-foreground">{a("handoverIntro")}</p>
          {openWork.length > 0 ? (
            <>
              <ul data-testid="open-work" className="flex flex-wrap gap-2">
                {openWork.map((w) => (
                  <li key={w.kind} className={CHIP}>
                    {t(WORK[w.kind])}: {format.number(w.count)}
                  </li>
                ))}
              </ul>
              <HandoverForm userId={user.id} colleagues={others.map((m) => ({ id: m.id, name: m.fullName }))} />
            </>
          ) : (
            <p data-testid="no-open-work" className="text-sm">
              {a("noOpenWork")}
            </p>
          )}
        </Section>
      ) : null}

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

      {data.mayInvite ? (
        <Section id="security" title={a("securitySection")}>
          <p className="text-sm text-muted-foreground">{a("inviteIntro")}</p>
          <div data-testid="account-invite">
            <AccountSecurityForm userId={user.id} action="invite" />
          </div>
        </Section>
      ) : null}

      {permissions ? (
        <Section id="permissions" title={a("permissionsSection")}>
          {colleagues.length > 0 ? (
            <Form
              action={getPathname({ href: `/app/admin/users/${user.id}`, locale })}
              scroll={false}
              aria-label={a("copyAccess")}
              className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Label htmlFor="copyFrom">{a("copyAccess")}</Label>
                <NativeSelect key={source?.id} id="copyFrom" name="copyFrom" required defaultValue={source?.id ?? ""} className="w-full">
                  <NativeSelectOption value="" disabled>
                    {crm("write.choose")}
                  </NativeSelectOption>
                  {colleagues.map((m) => (
                    <NativeSelectOption key={m.id} value={m.id}>
                      {m.fullName}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <Button type="submit" variant="outline">
                {a("markAccess")}
              </Button>
            </Form>
          ) : null}
          <PermissionsForm key={source?.id} userId={user.id} permissions={permissions} groups={featureGroups} copied={copied} />
        </Section>
      ) : null}
    </>
  );
}
