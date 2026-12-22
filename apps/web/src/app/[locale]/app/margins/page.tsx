import { TrendingUp } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { ProfitReport } from "@/components/crm/profit";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { listMargins } from "@/lib/crm";
import { MARGIN_GROUPS, marginGroup, salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

const PATH = "/app/margins";
/** The most groups the table lists; the totals and the export always hold every one. */
const SHOWN = 200;
const RECORD = { booking: "/app/bookings", supplier: "/app/suppliers", seller: null, month: null } as const;

/**
 * What the company earned on what it sold, by booking, supplier, seller or month, for a month or a chosen period: sales,
 * cost, commission and company profit, never mixing currencies. margin_report authorises it and does the sums.
 */
export default function MarginsPage({ params, searchParams }: PageProps<"/[locale]/app/margins">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Margins locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Margins({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const [t, format, keys, query, branch] = await Promise.all([
    getTranslations({ locale, namespace: "Margins" }),
    getFormatter({ locale }),
    getPermissionKeys(),
    searchParams,
    getBranchView(),
  ]);
  const header = <PageHeader icon={TrendingUp} title={t("title")} description={t("intro")} />;
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
    return (
      <>
        {header}
        <Empty icon={TrendingUp}>{t("noKey")}</Empty>
      </>
    );
  }
  const by = marginGroup(query.by);
  const record = RECORD[by];
  const period = salesPeriod(query);
  const { rows, currency } = await listMargins({ by, from: period.from, to: period.to, branch: branch?.id });
  const name = (key: string | null, label: string | null) => {
    if (!key) return t(`none.${by}`);
    if (by === "month") return format.dateTime(new Date(`${key}-01T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });
    const text = <bdi>{label ?? key}</bdi>;
    if (!record) return text;
    return (
      <Link href={`${record}/${key}`} className="underline underline-offset-4">
        {text}
      </Link>
    );
  };
  const profit = rows.map((row) => ({ ...row, key: `${row.group_key}-${row.currency_code}`, name: name(row.group_key, row.group_label) }));
  const span: Record<string, string> = period.month ? { month: period.month } : { from: period.firstDate, to: period.lastDate };
  return (
    <>
      {header}
      <FilterLinks
        look="segmented"
        label={t("by")}
        pathname={PATH}
        options={MARGIN_GROUPS.map((group) => ({ key: group, label: t(`group.${group}`), query: { by: group, ...span }, current: group === by }))}
      />
      <SalesPeriod locale={locale} path={PATH} period={period} place={branch?.name} keep={{ by }} />
      {rows.length === 0 ? (
        <Empty icon={TrendingUp}>{t("empty")}</Empty>
      ) : (
        <ProfitReport
          locale={locale}
          rows={profit}
          shown={profit.slice(0, SHOWN)}
          currency={currency}
          group={t(`group.${by}`)}
          label={t("tableLabel")}
          note={rows.length > SHOWN ? t("shown", { shown: SHOWN, count: rows.length }) : t("count", { count: rows.length })}
          testid={{ totals: "margin-totals", row: "margin-row" }}
          linked={record !== null}
        />
      )}
    </>
  );
}
