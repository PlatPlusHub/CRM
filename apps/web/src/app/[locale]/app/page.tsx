import { Building, CalendarCheck, CreditCard, FileText, LayoutDashboard, Megaphone, Users, Wallet, type LucideIcon } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { DashboardCharts } from "@/components/app/dashboard-charts";
import { KpiCards } from "@/components/app/kpi-cards";
import { AccentIcon, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ClaimForm } from "@/components/crm/write-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getBookingCharts, getWorkspaceKpis } from "@/lib/crm";
import { getMemberships, getModules, getStaff, type Module, requireStaff } from "@/lib/dal";

const ICONS: Record<Module, LucideIcon> = {
  CRM: Users,
  Booking: CalendarCheck,
  Documents: FileText,
  Finance: Wallet,
  Marketing: Megaphone,
  Organization: Building,
  Subscription: CreditCard,
};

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
  const [staff, modules, memberships, t, tm, tn, tk, tc, crm, format] = await Promise.all([
    getStaff(),
    getModules(),
    getMemberships(),
    getTranslations({ locale, namespace: "App" }),
    getTranslations({ locale, namespace: "Modules" }),
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "Kpi" }),
    getTranslations({ locale, namespace: "Charts" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  // The figures read leads and sales, so only a staff member with the CRM module asks for them; the booking charts read
  // bookings, so only one with the Booking module.
  const has = (module: Module) => staff !== null && modules.some((m) => m.module === module);
  const branch = (await getBranchView())?.id;
  const [kpis, bookings] = await Promise.all([has("CRM") ? getWorkspaceKpis(branch) : null, has("Booking") ? getBookingCharts(branch) : null]);
  return (
    <Page accent="workspace">
      <PageHeader icon={LayoutDashboard} title={staff ? t("greeting", { name: staff.full_name }) : t("title")} />
      {kpis ? <KpiCards kpis={kpis} t={tk} format={format} /> : null}
      <DashboardCharts kpis={kpis} bookings={bookings} t={tc} crm={crm} format={format} />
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
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="modules">
              {modules.map(({ module, count }) => {
                const Icon = ICONS[module];
                return (
                  <li key={module} data-module={module}>
                    <Card className="h-full">
                      <CardHeader className="flex items-center gap-3">
                        <AccentIcon icon={Icon} className="size-9 rounded-lg" />
                        <div className="flex min-w-0 flex-col gap-1">
                          <CardTitle>
                            <h3>{tm(module)}</h3>
                          </CardTitle>
                          <CardDescription>{t("permissions", { count })}</CardDescription>
                        </div>
                      </CardHeader>
                      {module === "CRM" ? (
                        <CardContent className="flex gap-4 text-sm">
                          <Link href="/app/customers" className="font-medium text-primary underline-offset-4 hover:underline">
                            {tn("customers")}
                          </Link>
                          <Link href="/app/leads" className="font-medium text-primary underline-offset-4 hover:underline">
                            {tn("leads")}
                          </Link>
                        </CardContent>
                      ) : null}
                    </Card>
                  </li>
                );
              })}
            </ul>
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
