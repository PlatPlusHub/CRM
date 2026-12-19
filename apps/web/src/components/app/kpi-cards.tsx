import { Banknote, Inbox, Trophy, Wallet, type LucideIcon } from "lucide-react";
import { type Formatter, type Labels, money } from "@/components/crm/display";
import { Card, CardContent } from "@/components/ui/card";
import type { WorkspaceKpis } from "@/lib/crm";

type Figure = { id: string; icon: LucideIcon; label: string; value: string; hint: string };

/**
 * The workspace's four figures as stat cards. Every figure is what the signed-in user's RLS lets the reporting views
 * count; the cards only format it (amounts in their own currency, never converted or mixed).
 */
export function KpiCards({ kpis, t, format }: { kpis: WorkspaceKpis; t: Labels; format: Formatter }) {
  const sales = kpis.sales.length === 0 ? [money(format, 0, kpis.currency)] : kpis.sales.map((s) => money(format, s.amount, s.code || null));
  const figures: Figure[] = [
    { id: "open-leads", icon: Inbox, label: t("openLeads"), value: format.number(kpis.openLeads), hint: t("mine", { count: format.number(kpis.mine) }) },
    { id: "pipeline", icon: Wallet, label: t("pipeline"), value: money(format, kpis.pipeline, kpis.currency) ?? "", hint: t("pipelineHint") },
    {
      id: "win-rate",
      icon: Trophy,
      label: t("winRate"),
      value: kpis.closed === 0 ? "—" : format.number(kpis.won / kpis.closed, { style: "percent", maximumFractionDigits: 0 }),
      hint: kpis.closed === 0 ? t("noClosed") : t("winRateHint", { won: format.number(kpis.won), closed: format.number(kpis.closed) }),
    },
    { id: "my-sales", icon: Banknote, label: t("mySales"), value: sales.join(" · "), hint: t("mySalesHint", { count: kpis.salesCount }) },
  ];
  return (
    <section aria-labelledby="kpi-heading" className="flex flex-col gap-3">
      <h2 id="kpi-heading" className="text-base font-medium">
        {t("heading")}
      </h2>
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4" data-testid="kpis">
        {figures.map(({ id, icon: Icon, label, value, hint }) => (
          <li key={id} data-kpi={id}>
            <Card className="h-full">
              <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
                <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-xl font-semibold tracking-tight break-words tabular-nums sm:text-2xl xl:text-xl 2xl:text-2xl" data-testid={`kpi-${id}`}>
                    {value}
                  </p>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
