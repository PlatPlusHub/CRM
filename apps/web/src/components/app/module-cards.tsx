import { Building, CalendarCheck, CreditCard, FileText, type LucideIcon, Megaphone, Users, Wallet } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AccentIcon } from "@/components/app/page";
import { sectionsFor } from "@/components/app/sections";
import { money } from "@/components/crm/display";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { getDailyCash, getModuleFigures } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";
import { getPermissionKeys, type Module } from "@/lib/dal";
import { currencyTotals } from "@/lib/sales";

const ICONS: Record<Module, LucideIcon> = {
  CRM: Users,
  Booking: CalendarCheck,
  Documents: FileText,
  Finance: Wallet,
  Marketing: Megaphone,
  Organization: Building,
  Subscription: CreditCard,
};

type Figure = { id: string; label: string; value: string; href: string };

/** A card per module: its live figures, each opening the list it counts, and every page of the module. */
export async function ModuleCards({ locale, modules, branch }: { locale: string; modules: readonly Module[]; branch?: string }) {
  const keys = await getPermissionKeys();
  const cash = modules.includes("Finance") && keys.has("VIEW_FINANCIAL_DOCUMENTS");
  const [figures, received, t, tm, tn, format] = await Promise.all([
    getModuleFigures(modules, branch),
    cash ? getDailyCash({ date: zonedDay(new Date().toISOString()), branch }) : null,
    getTranslations({ locale, namespace: "Figures" }),
    getTranslations({ locale, namespace: "Modules" }),
    getTranslations({ locale, namespace: "Nav" }),
    getFormatter({ locale }),
  ]);
  const number = (n: number | null) => (n === null ? "—" : format.number(n));
  const { crm, booking, finance, documents, marketing, organization } = figures;
  const shown: Partial<Record<Module, Figure[]>> = {
    CRM: crm
      ? [
          { id: "tasks", label: t("tasks"), value: number(crm[0]), href: "/app/tasks" },
          { id: "quotations", label: t("quotations"), value: number(crm[1]), href: "/app/quotations?status=sent" },
          { id: "requests", label: t("requests"), value: number(crm[2]), href: "/app/service-requests?status=requested" },
          { id: "complaints", label: t("complaints"), value: number(crm[3]), href: "/app/complaints?status=new" },
        ]
      : [],
    Booking: booking
      ? [
          { id: "approvals", label: t("approvals"), value: number(booking[0]), href: "/app/bookings?status=pending_approval" },
          { id: "visas", label: t("visas"), value: number(booking[1]), href: "/app/agenda?view=visa" },
        ]
      : [],
    Finance: finance
      ? [
          { id: "overdue", label: t("overdue"), value: number(finance[0]), href: "/app/invoices?status=overdue" },
          { id: "refunds", label: t("refunds"), value: number(finance[1]), href: "/app/refunds?status=requested" },
        ]
      : [],
    Documents: !modules.includes("Documents") ? [] : [{ id: "expiring", label: t("expiring"), value: number(documents), href: "/app/documents?view=30" }],
    Marketing: marketing
      ? [
          { id: "campaigns", label: t("campaigns"), value: number(marketing[0]), href: "/app/marketing" },
          { id: "segments", label: t("segments"), value: number(marketing[1]), href: "/app/segments" },
        ]
      : [],
    Organization: organization
      ? [
          { id: "staff", label: t("staff"), value: number(organization[0]), href: "/app/admin/users" },
          { id: "branches", label: t("branches"), value: number(organization[1]), href: "/app/admin/branches" },
        ]
      : [],
  };
  if (received) {
    const sums = currencyTotals(received, ["customer_received"]).map((s) => money(format, s.sums.customer_received, s.currency));
    shown.Finance?.push({ id: "received", label: t("received"), value: sums.length === 0 ? number(0) : sums.join(" · "), href: "/app/cash" });
  }
  const pages = sectionsFor(modules);
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="modules">
      {modules.map((module) => {
        const links = pages.filter((p) => p.module === module);
        const list = shown[module] ?? [];
        return (
          <li key={module} data-module={module}>
            <Card className="h-full">
              <CardHeader className="flex items-center gap-3">
                <AccentIcon icon={ICONS[module]} className="size-9 rounded-lg" />
                <CardTitle>
                  <h3>{tm(module)}</h3>
                </CardTitle>
              </CardHeader>
              {list.length + links.length > 0 ? (
                <CardContent className="flex grow flex-col gap-4 text-sm">
                  {list.length > 0 ? (
                    <ul className="flex flex-col divide-y">
                      {list.map((f) => (
                        <li key={f.id} data-figure={f.id}>
                          <Link href={f.href} className="group flex min-h-9 items-center justify-between gap-3 py-1.5">
                            <span className="text-muted-foreground underline-offset-4 group-hover:underline">{f.label}</span>
                            <span className="text-end text-base font-semibold tabular-nums">{f.value}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="mt-auto flex flex-wrap gap-x-4 gap-y-2">
                    {links.map((p) => (
                      <Link key={p.key} href={p.href} className="font-medium text-primary underline-offset-4 hover:underline">
                        {tn(p.key)}
                      </Link>
                    ))}
                  </p>
                </CardContent>
              ) : null}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
