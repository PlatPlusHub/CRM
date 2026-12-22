import { Target } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, money } from "@/components/crm/display";
import { SalesTargetForm, SalesTargetRemove } from "@/components/crm/finance-forms";
import { StepNav } from "@/components/crm/step-nav";
import { getAdminOptions, getTenantCurrency, listSalesTargets, listStaff } from "@/lib/crm";
import { calendarMonth } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";
import { targetProgress } from "@/lib/sales";

const PATH = "/app/targets";

/**
 * Each employee's sales target for a month and what they sold against it. Everyone sees their own; managers and finance
 * see the team's (sales_target_progress decides), and whoever manages users also sets and removes targets.
 */
export default function TargetsPage({ params, searchParams }: PageProps<"/[locale]/app/targets">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Targets locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Targets({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const [t, format, options, query] = await Promise.all([
    getTranslations({ locale, namespace: "Targets" }),
    getFormatter({ locale }),
    getAdminOptions(),
    searchParams,
  ]);
  const manages = options.mayManageUsers;
  const month = calendarMonth(query.month);
  const [rows, staff, currency] = await Promise.all([
    listSalesTargets(month.firstDate),
    manages ? listStaff() : [],
    manages ? getTenantCurrency() : null,
  ]);
  const step = (key: string, label: string) => ({ href: { pathname: PATH, query: { month: key } }, label });
  return (
    <>
      <PageHeader icon={Target} title={t("title")} description={t(manages ? "introTeam" : "intro")} />
      <StepNav
        label={t("months")}
        prev={month.prev ? step(month.prev, t("prev")) : null}
        next={month.next ? step(month.next, t("next")) : null}
        home={{ href: { pathname: PATH, query: {} }, label: t("thisMonth") }}
        print={t("print")}
      />
      <h2 className="text-lg font-semibold" data-testid="target-month">
        {format.dateTime(new Date(`${month.firstDate}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })}
      </h2>
      {rows.length === 0 ? (
        <Empty icon={Target}>{t(manages ? "emptyTeam" : "empty")}</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const name = row.employee_name ?? "—";
            const progress = targetProgress(row.actual_amount, row.target_amount);
            const figures = [
              ["sold", money(format, Number(row.actual_amount ?? 0), row.currency_code)],
              ["target", money(format, Number(row.target_amount ?? 0), row.currency_code)],
              ["left", progress.left === 0 ? t("reached") : money(format, progress.left, row.currency_code)],
            ] as const;
            return (
              <li
                key={`${row.user_id}-${row.currency_code}`}
                data-testid="target-row"
                data-currency={row.currency_code}
                className="flex flex-col gap-3 surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-medium break-words">
                    <bdi>{name}</bdi>
                  </p>
                  <p className="text-sm font-semibold tabular-nums" data-testid="target-share">
                    {format.number(progress.share, { style: "percent" })}
                  </p>
                </div>
                <progress
                  value={progress.bar}
                  max={1}
                  aria-label={t("progressOf", { name })}
                  className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
                />
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  {figures.map(([key, value]) => (
                    <div key={key} className="flex min-w-0 flex-col gap-0.5">
                      <dt className="text-xs text-muted-foreground">{t(key)}</dt>
                      <dd className="font-medium break-words tabular-nums" data-testid={`target-${key}`}>
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-muted-foreground">{t("items", { count: Number(row.item_count) })}</p>
                {manages ? <SalesTargetRemove userId={row.user_id} name={name} month={month.key} currency={row.currency_code} /> : null}
              </li>
            );
          })}
        </ul>
      )}
      {manages && currency ? (
        <SalesTargetForm
          key={month.key}
          month={month.key}
          currency={currency}
          staff={staff.filter((s) => s.isActive).map((s) => ({ id: s.id, name: s.fullName }))}
        />
      ) : null}
      {manages && !currency ? <Empty icon={Target}>{t("noCurrency")}</Empty> : null}
    </>
  );
}
