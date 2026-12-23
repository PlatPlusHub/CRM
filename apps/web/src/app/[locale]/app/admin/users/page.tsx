import { Building2, Mail, Plus, UserCog } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, Empty, Ltr } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { SearchForm } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getAdminOptions, listStaff } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";
import { filterStaff, STAFF_STATUSES, staffChoices, staffFilter } from "@/lib/staff";

const PATH = "/app/admin/users";

/**
 * The company's team by name: live roles, the open primary branch and whether each can sign in yet. Everyone the
 * database lets read the team sees it; adding a member shows only to holders of MANAGE_USERS.
 */
export default function UsersPage({ params, searchParams }: PageProps<"/[locale]/app/admin/users">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy />}>
        <Users params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Users({ params, searchParams }: Pick<PageProps<"/[locale]/app/admin/users">, "params" | "searchParams">) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [query, team, options, a, s, crm] = await Promise.all([
    searchParams,
    listStaff(),
    getAdminOptions(),
    getTranslations({ locale, namespace: "Admin" }),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale, namespace: "Crm" }),
  ]);
  const filter = staffFilter(query);
  const rows = filterStaff(team, filter);
  const { roles, branches } = staffChoices(team);
  const chosen = { q: filter.q || undefined, status: filter.status ?? undefined, role: filter.role ?? undefined, branch: filter.branch ?? undefined };
  /** One filter's links: "all" first, then its choices, each keeping what the other filters say. */
  const choices = (name: "status" | "role" | "branch", all: string, options: { key: string; label: string }[]) =>
    [{ key: "", label: all }, ...options].map((o) => ({ ...o, query: { ...chosen, [name]: o.key || undefined }, current: (chosen[name] ?? "") === o.key }));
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
      <SearchForm
        locale={locale}
        pathname={PATH}
        q={filter.q}
        keep={{ ...chosen, q: undefined }}
        label={a("searchMembers")}
        placeholder={a("searchMembers")}
        submit={a("find")}
        clear={crm("clear")}
      />
      <div className="flex flex-col gap-2">
        <FilterLinks label={crm("status")} pathname={PATH} look="segmented" options={choices("status", a("everyone"), STAFF_STATUSES.map((key) => ({ key, label: a(key) })))} />
        <FilterLinks label={a("role")} pathname={PATH} look="chips" options={choices("role", a("anyRole"), roles.map((key) => ({ key, label: codeLabel(s, "role", key) ?? key })))} />
        {branches.length > 1 ? (
          <FilterLinks label={a("branch")} pathname={PATH} look="chips" options={choices("branch", a("anyBranch"), branches.map(({ id, name }) => ({ key: id, label: name })))} />
        ) : null}
      </div>
      {rows.length === 0 ? (
        <Empty icon={UserCog}>{a(team.length === 0 ? "noMembers" : "noMemberMatches")}</Empty>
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
                        {row.branch ? <bdi>{row.branch.name}</bdi> : a("noBranch")}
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
