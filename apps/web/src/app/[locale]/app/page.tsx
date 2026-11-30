import { Building, CalendarCheck, CreditCard, FileText, Megaphone, Users, Wallet, type LucideIcon } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { ClaimForm } from "@/components/crm/write-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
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
  return <main className="mx-auto max-w-5xl px-4 py-6" aria-busy="true" />;
}

async function Workspace({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [staff, modules, memberships, t, tm, tn] = await Promise.all([
    getStaff(),
    getModules(),
    getMemberships(),
    getTranslations({ locale, namespace: "App" }),
    getTranslations({ locale, namespace: "Modules" }),
    getTranslations({ locale, namespace: "Nav" }),
  ]);
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      <h1 className="text-xl font-semibold">{staff ? t("greeting", { name: staff.full_name }) : t("title")}</h1>
      {!staff ? (
        <section className="flex flex-col gap-3">
          <p role="status">{t("noMembership")}</p>
          <ClaimForm />
        </section>
      ) : (
        <section aria-labelledby="modules-heading" className="flex flex-col gap-3">
          <h2 id="modules-heading" className="text-base font-medium">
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
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Icon aria-hidden className="size-4 text-muted-foreground" />
                          <h3>{tm(module)}</h3>
                        </CardTitle>
                        <CardDescription>{t("permissions", { count })}</CardDescription>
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
          <h2 id="memberships-heading" className="text-base font-medium">
            {t("memberships")}
          </h2>
          <ul className="flex flex-col gap-2">
            {memberships.map((m) => (
              <li key={m.membership_id} className="flex justify-between rounded-md border bg-background px-3 py-2 text-sm">
                <span>{m.tenant_name}</span>
                <span className="text-muted-foreground">{m.is_active ? t("active") : t("inactive")}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
