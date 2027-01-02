import { Building2, MapPin, Phone, Plus } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { Page, PageHeader, Surface } from "@/components/app/page";
import {
  BranchEditForm,
  BranchHoursForm,
  DepartmentEditForm,
  DepartmentForm,
  HolidayForm,
  HolidayRemoveForm,
  StructureActiveForm,
} from "@/components/crm/admin-forms";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, Empty, Ltr } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getAdminOptions, listBranches, listBranchHours, listHolidays } from "@/lib/crm";
import { WEEK_START } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/**
 * The company's branches and the departments in each, closed ones marked. Holders of MANAGE_BRANCHES add, edit, close
 * and reopen branches, and holders of MANAGE_DEPARTMENTS departments; the database checks both again. The opening
 * hours and holidays shown here are what the lead response clock counts by.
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
  const [branches, options, a, crm, hours, holidays, format] = await Promise.all([
    listBranches(),
    getAdminOptions(),
    getTranslations({ locale, namespace: "Admin" }),
    getLabels(locale),
    listBranchHours(),
    listHolidays(),
    getFormatter({ locale }),
  ]);
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const since = new Date().toISOString();
  const open = branches.filter((b) => b.is_active).map((b) => ({ id: b.id, name: b.name }));
  // 1 January 2023 was a Sunday, which is day 0 in the stored hours.
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const days = Array.from({ length: 7 }, (_, i) => (WEEK_START + i) % 7).map((day) => ({
    day,
    label: weekday.format(new Date(Date.UTC(2023, 0, 1 + day))),
  }));
  // A time as its input takes it, with the seconds only when it has them; closing at 24:00 is the next midnight.
  const clock = (time: string) => time.replace(/^(\d\d:\d\d):00$/, "$1");
  const closing = (time: string) => clock(time).replace("24:00", "00:00");
  const alwaysOpen = (branchId: string) => !hours.some((h) => h.branch_id === branchId);
  const periodsOf = (branchId: string) =>
    hours.flatMap((h) =>
      h.branch_id === branchId && !h.is_closed && h.opens_at && h.closes_at
        ? [{ day: h.day_of_week, opens: clock(h.opens_at), closes: closing(h.closes_at) }]
        : [],
    );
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
              <section aria-label={a("hoursNamed", { name: b.name })} data-testid="branch-hours" className="flex flex-col gap-2 text-sm">
                <h3 className="font-medium">{a("hoursTitle")}</h3>
                {alwaysOpen(b.id) ? (
                  <p className="text-muted-foreground">{a("hoursNone")}</p>
                ) : (
                  <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {days.map(({ day, label }) => {
                      const own = periodsOf(b.id).filter((p) => p.day === day);
                      return (
                        <div key={day} className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd className="flex flex-col items-end">
                            {own.length === 0
                              ? a("hoursClosed")
                              : own.map((p) => <Ltr key={`${p.opens}${p.closes}`}>{`${p.opens} – ${p.closes}`}</Ltr>)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
              </section>
              {options.mayManageBranches ? (
                <Disclosure key={`hours-${since}`} title={a("hoursNamed", { name: b.name })}>
                  <BranchHoursForm branch={{ id: b.id, name: b.name }} days={days} periods={periodsOf(b.id)} always={alwaysOpen(b.id)} />
                </Disclosure>
              ) : null}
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
      <Surface className="flex flex-col gap-4 p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{a("holidaysTitle")}</h2>
          <p className="text-sm text-muted-foreground">{a("holidaysHint")}</p>
        </div>
        {holidays.length === 0 ? (
          <p className="text-sm text-muted-foreground">{a("holidaysEmpty")}</p>
        ) : (
          <ul aria-label={a("holidaysTitle")} className="flex flex-col divide-y rounded-lg border">
            {holidays.map((h) => (
              <li key={h.id} data-testid="holiday-row" className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className="flex flex-col gap-1">
                  <bdi className="font-medium">{h.name}</bdi>
                  <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                    <Day value={h.holiday_date} format={format} />
                    <bdi>{h.branch_id ? (branches.find((b) => b.id === h.branch_id)?.name ?? "") : a("holidayWholeCompany")}</bdi>
                    {h.is_recurring ? <span className={CHIP}>{a("holidayYearlyMark")}</span> : null}
                  </span>
                </div>
                {options.mayManageHolidays ? <HolidayRemoveForm id={h.id} name={h.name} /> : null}
              </li>
            ))}
          </ul>
        )}
        {options.mayManageHolidays ? (
          <Disclosure key={since} title={a("holidayAdd")}>
            <HolidayForm branches={open} />
          </Disclosure>
        ) : null}
      </Surface>
    </>
  );
}
