import { LayoutDashboard } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { DashboardCharts } from "@/components/app/dashboard-charts";
import { KpiCards } from "@/components/app/kpi-cards";
import { ModuleCards } from "@/components/app/module-cards";
import { Page, PageHeader } from "@/components/app/page";
import { SetupChecklist } from "@/components/app/setup-checklist";
import { TodayBlock } from "@/components/app/today-block";
import { Busy } from "@/components/crm/busy";
import { ClaimForm } from "@/components/crm/write-forms";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { getBookingCharts, getWorkspaceKpis } from "@/lib/crm";
import { getMemberships, getModules, getStaff, type Module, requireStaff } from "@/lib/dal";

export default function AppPage({ params }: PageProps<"/[locale]/app">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Suspense fallback={<AppSkeleton />}>
      <Workspace locale={locale} />
    </Suspense>
  );
}

function AppSkeleton() {
  return (
    <Page accent="workspace">
      <Busy className="h-64" />
    </Page>
  );
}

async function Workspace({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [staff, modules, memberships, t, tk, tc, crm, format] = await Promise.all([
    getStaff(),
    getModules(),
    getMemberships(),
    getTranslations({ locale, namespace: "App" }),
    getTranslations({ locale, namespace: "Kpi" }),
    getTranslations({ locale, namespace: "Charts" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  // The figures read leads and sales, so only a staff member with the CRM module asks for them; the booking charts read
  // bookings, so only one with the Booking module.
  const has = (module: Module) => staff !== null && modules.some((m) => m.module === module);
  const names = modules.map((m) => m.module);
  const branch = (await getBranchView())?.id;
  const [kpis, bookings] = await Promise.all([has("CRM") ? getWorkspaceKpis(branch) : null, has("Booking") ? getBookingCharts(branch) : null]);
  return (
    <Page accent="workspace">
      <PageHeader icon={LayoutDashboard} title={staff ? t("greeting", { name: staff.full_name }) : t("title")} />
      {has("Organization") ? (
        <Suspense>
          <SetupChecklist locale={locale} modules={names} />
        </Suspense>
      ) : null}
      {kpis ? <KpiCards kpis={kpis} t={tk} format={format} /> : null}
      <DashboardCharts kpis={kpis} bookings={bookings} t={tc} crm={crm} format={format} />
      {staff ? (
        <Suspense fallback={<Busy className="h-40" />}>
          <TodayBlock locale={locale} />
        </Suspense>
      ) : null}
      {!staff ? (
        <section className="flex flex-col gap-3">
          <p role="status">{t("noMembership")}</p>
          <ClaimForm />
        </section>
      ) : (
        <section aria-labelledby="modules-heading" className="flex flex-col gap-3">
          <h2 id="modules-heading" className="text-base font-semibold">
            {t("modules")}
          </h2>
          {modules.length === 0 ? (
            <p role="status">{t("modulesEmpty")}</p>
          ) : (
            <Suspense fallback={<Busy className="h-64" />}>
              <ModuleCards locale={locale} modules={names} branch={branch} />
            </Suspense>
          )}
        </section>
      )}
      {memberships.length > 1 ? (
        <section aria-labelledby="memberships-heading" className="flex flex-col gap-3">
          <h2 id="memberships-heading" className="text-base font-semibold">
            {t("memberships")}
          </h2>
          <ul className="flex flex-col gap-2">
            {memberships.map((m) => (
              <li key={m.membership_id} className="flex justify-between surface px-4 py-3 text-sm">
                <span>{m.tenant_name}</span>
                <span className="text-muted-foreground">{m.is_active ? t("active") : t("inactive")}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
