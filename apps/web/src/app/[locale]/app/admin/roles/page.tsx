import { ShieldCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { listRoles } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * The roles a company can grant and what each carries, grouped by area. Read only: the catalog is the platform's, and a
 * member's own additions and removals show on their page.
 */
export default function RolesPage({ params }: PageProps<"/[locale]/app/admin/roles">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Roles params={params} />
      </Suspense>
    </Page>
  );
}

async function Roles({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [roles, a, s, m] = await Promise.all([
    listRoles(),
    getTranslations({ locale, namespace: "Admin" }),
    getTranslations({ locale, namespace: "Settings" }),
    getTranslations({ locale }),
  ]);
  return (
    <>
      <PageHeader icon={ShieldCheck} title={a("rolesTitle")} description={a("rolesIntro")} />
      {roles.length === 0 ? (
        <Empty icon={ShieldCheck}>{a("noRoles")}</Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {roles.map((r) => {
            const groups = [...new Set(r.permissions.map((p) => p.group))];
            return (
              <Surface key={r.code} data-testid="role-card" data-role={r.code} className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{codeLabel(s, "role", r.code)}</h2>
                  <span className="text-xs text-muted-foreground">{a("permissionsCount", { count: r.permissions.length })}</span>
                  {r.isActive ? null : <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{a("inactive")}</span>}
                </div>
                {groups.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{a("noPermissions")}</p>
                ) : (
                  <dl className="grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                    {groups.map((g) => (
                      <div key={g} className="flex min-w-0 flex-col gap-1">
                        <dt className="font-medium text-muted-foreground">{g === "" ? a("otherGroup") : codeLabel(m, "Modules", g)}</dt>
                        <dd className="flex flex-wrap gap-1">
                          {r.permissions
                            .filter((p) => p.group === g)
                            .map((p) => (
                              <span key={p.key} data-permission={p.key} className="rounded border bg-muted/40 px-1.5 py-0.5">
                                {codeLabel(m, "Permissions", p.key)}
                              </span>
                            ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </Surface>
            );
          })}
        </div>
      )}
    </>
  );
}
