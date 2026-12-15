import { Building2, Mail, Plus, UserCog } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, Empty, Ltr } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getAdminOptions, listStaff } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * The company's team by name: live roles, the open primary branch and whether each can sign in yet. Everyone the
 * database lets read the team sees it; adding a member shows only to holders of MANAGE_USERS.
 */
export default function UsersPage({ params }: PageProps<"/[locale]/app/admin/users">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy />}>
        <Users locale={locale} />
      </Suspense>
    </Page>
  );
}

async function Users({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [rows, options, a, s] = await Promise.all([
    listStaff(),
    getAdminOptions(),
    getTranslations({ locale, namespace: "Admin" }),
    getTranslations({ locale, namespace: "Settings" }),
  ]);
  return (
    <>
      <PageHeader
        icon={UserCog}
        title={a("usersTitle")}
        description={a("usersIntro")}
        actions={
          options.mayManageUsers ? (
            <Button asChild>
              <Link href="/app/admin/users/new">
                <Plus aria-hidden />
                {a("newMember")}
              </Link>
            </Button>
          ) : null
        }
      />
      {rows.length === 0 ? (
        <Empty icon={UserCog}>{a("noMembers")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {a("membersCount", { count: rows.length })}
          </p>
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {rows.map((row) => (
                <li key={row.id} data-testid="member-row" className="flex flex-col gap-1.5 px-4 py-3 md:flex-row md:items-start md:justify-between md:gap-6">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/app/admin/users/${row.id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                        <bdi>{row.fullName}</bdi>
                      </Link>
                      {row.roles.map((r) => (
                        <span key={r} className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">
                          {codeLabel(s, "role", r)}
                        </span>
                      ))}
                      {row.invited ? <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{a("invited")}</span> : null}
                      {row.isActive ? null : <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{a("inactive")}</span>}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <Detail icon={Mail} label={a("email")}>
                        <Ltr>{row.email}</Ltr>
                      </Detail>
                      <Detail icon={Building2} label={a("branch")}>
                        {row.branch ? <bdi>{row.branch}</bdi> : a("noBranch")}
                      </Detail>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Surface>
        </>
      )}
    </>
  );
}
