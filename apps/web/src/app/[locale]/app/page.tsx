import { Building, CalendarCheck, CreditCard, FileText, LogOut, Megaphone, Users, Wallet, type LucideIcon } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  return <main className="min-h-dvh bg-muted/40" aria-busy="true" />;
}

async function Workspace({ locale }: { locale: string }) {
  await requireStaff(locale);
  const [staff, modules, memberships, t, tm] = await Promise.all([
    getStaff(),
    getModules(),
    getMemberships(),
    getTranslations({ locale, namespace: "App" }),
    getTranslations({ locale, namespace: "Modules" }),
  ]);
  const current = memberships.find((m) => m.tenant_id === staff?.tenant_id);
  return (
    <div className="min-h-dvh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold" data-testid="tenant-name">
              {current?.tenant_name ?? "ORVION"}
            </p>
            {staff ? <p className="truncate text-xs text-muted-foreground">{staff.full_name}</p> : null}
          </div>
          <form action={signOut}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="outline" size="sm">
              <LogOut aria-hidden className="rtl:-scale-x-100" />
              {t("signOut")}
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
        <h1 className="text-xl font-semibold">{staff ? t("greeting", { name: staff.full_name }) : t("title")}</h1>
        {!staff ? (
          <p role="status">{t("noMembership")}</p>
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
    </div>
  );
}
