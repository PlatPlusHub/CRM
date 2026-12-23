import { Building2, MapPin, Phone, Plus } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { BranchEditForm, DepartmentEditForm, DepartmentForm, StructureActiveForm } from "@/components/crm/admin-forms";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, Empty, Ltr } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getAdminOptions, listBranches } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * The company's branches and the departments in each, closed ones marked. Holders of MANAGE_BRANCHES add, edit, close
 * and reopen branches, and holders of MANAGE_DEPARTMENTS departments; the database checks both again.
 */
export default function BranchesPage({ params }: PageProps<"/[locale]/app/admin/branches">) {
  return (
    <Page accent="settings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Branches params={params} />
      </Suspense>
    </Page>
  );
}

const CHIP = "rounded-full border px-2 py-0.5 text-xs";

async function Branches({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [branches, options, a, crm] = await Promise.all([
    listBranches(),
    getAdminOptions(),
    getTranslations({ locale, namespace: "Admin" }),
    getLabels(locale),
  ]);
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  const open = branches.filter((b) => b.is_active).map((b) => ({ id: b.id, name: b.name }));
  return (
    <>
      <PageHeader
        icon={Building2}
        title={a("branchesTitle")}
        description={a("branchesIntro")}
        actions={
          options.mayManageBranches ? (
            <Button asChild>
              <Link href="/app/admin/branches/new">
                <Plus aria-hidden />
                {a("newBranch")}
              </Link>
            </Button>
          ) : null
        }
      />
      {options.mayManageDepartments && open.length > 0 ? (
        <Disclosure title={a("newDepartment")}>
          <DepartmentForm key={since} since={since} branches={open} departmentTypes={options.departmentTypes} />
        </Disclosure>
      ) : null}
      {branches.length === 0 ? (
        <Empty icon={Building2}>{a("noBranches")}</Empty>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {branches.map((b) => (
            <Surface key={b.id} data-testid="branch-card" className="flex flex-col gap-3 p-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">
                    <bdi>{b.name}</bdi>
                  </h2>
                  <code dir="ltr" className="text-xs text-muted-foreground">
                    {b.slug}
                  </code>
                  {b.is_active ? null : <span className={`${CHIP} text-muted-foreground`}>{a("closed")}</span>}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {b.primary_phone ? (
                    <Detail icon={Phone} label={a("phone")}>
                      <Ltr>{b.primary_phone}</Ltr>
                    </Detail>
                  ) : null}
                  {b.address ? (
                    <Detail icon={MapPin} label={a("address")}>
                      <bdi>{b.address}</bdi>
                    </Detail>
                  ) : null}
                </div>
              </div>
              {b.departments.length === 0 ? (
                <p className="text-sm text-muted-foreground">{a("noDepartments")}</p>
              ) : (
                <ul aria-label={a("departmentsOf", { branch: b.name })} className="flex flex-col divide-y rounded-lg border">
                  {b.departments.map((d) => (
                    <li key={d.id} data-testid="department-row" className="flex flex-col gap-2 px-3 py-2 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <bdi className="font-medium">{d.name}</bdi>
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={`${CHIP} bg-mod/10 text-foreground`}>{codeLabel(crm, "departmentType", d.department_type_code)}</span>
                          {d.is_active ? null : <span className={`${CHIP} text-muted-foreground`}>{a("closed")}</span>}
                        </span>
                      </div>
                      {options.mayManageDepartments ? (
                        <Disclosure key={since} title={a("editNamed", { name: d.name })}>
                          <div className="flex flex-col gap-4">
                            <DepartmentEditForm department={d} departmentTypes={options.departmentTypes} />
                            <StructureActiveForm kind="department" id={d.id} name={d.name} active={d.is_active} />
                          </div>
                        </Disclosure>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              {options.mayManageBranches ? (
                <Disclosure key={since} title={a("editNamed", { name: b.name })}>
                  <div className="flex flex-col gap-4">
                    <BranchEditForm branch={b} />
                    <StructureActiveForm kind="branch" id={b.id} name={b.name} active={b.is_active} />
                  </div>
                </Disclosure>
              ) : null}
            </Surface>
          ))}
        </div>
      )}
    </>
  );
}
