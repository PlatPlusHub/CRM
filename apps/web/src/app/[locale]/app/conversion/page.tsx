import { Funnel } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, money } from "@/components/crm/display";
import { NUMBER } from "@/components/crm/profit";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLabels } from "@/lib/company-names";
import { getLeadConversion } from "@/lib/crm";
import { salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { conversionBySource } from "@/lib/sales";

const PATH = "/app/conversion";

/**
 * Which sources bring customers: the leads created in the period, how many were quoted and booked, and what those
 * customers paid. For whoever may view the advanced dashboards (lead_conversion_report refuses anyone else).
 */
export default function ConversionPage({ params, searchParams }: PageProps<"/[locale]/app/conversion">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="marketing">
      <Suspense fallback={<Busy />}>
        <Conversion locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Conversion({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const [t, crm, format, keys, query] = await Promise.all([
    getTranslations({ locale, namespace: "Conversion" }),
    getLabels(locale),
    getFormatter({ locale }),
    getPermissionKeys(),
    searchParams,
  ]);
  const header = <PageHeader icon={Funnel} title={t("title")} description={t("intro")} />;
  if (!keys.has("VIEW_ADVANCED_DASHBOARDS")) {
    return (
      <>
        {header}
        <Empty icon={Funnel}>{t("noKey")}</Empty>
      </>
    );
  }
  const period = salesPeriod(query);
  const { sources, total } = conversionBySource(await getLeadConversion(period.firstDate, period.lastDate));
  const percent = (rate: number) => format.number(rate, { style: "percent", maximumFractionDigits: 1 });
  return (
    <>
      {header}
      <SalesPeriod locale={locale} path={PATH} period={period} />
      {sources.length === 0 ? (
        <Empty icon={Funnel}>{t("empty")}</Empty>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                ["leads", format.number(total.leads)],
                ["quoted", format.number(total.quoted)],
                ["booked", format.number(total.booked)],
                ["rate", percent(total.rate)],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="flex flex-col gap-1 surface p-4">
                <dt className="text-sm text-muted-foreground">{t(key)}</dt>
                <dd className="text-2xl font-semibold tabular-nums" data-testid={`conversion-${key}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="surface">
            <Table region={t("title")}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("source")}</TableHead>
                  {(["leads", "quoted", "booked", "rate", "paid"] as const).map((key) => (
                    <TableHead key={key} className={NUMBER}>
                      {t(key)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {sources.map((row) => (
                  <TableRow key={row.source} data-testid="conversion-row" data-source={row.source}>
                    <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                      {codeLabel(crm, "leadSource", row.source)}
                    </TableHead>
                    <TableCell className={NUMBER}>{format.number(row.leads)}</TableCell>
                    <TableCell className={NUMBER}>{format.number(row.quoted)}</TableCell>
                    <TableCell className={NUMBER}>{format.number(row.booked)}</TableCell>
                    <TableCell className={NUMBER}>{percent(row.rate)}</TableCell>
                    <TableCell className={NUMBER}>
                      {row.paid.length ? row.paid.map(({ currency, amount }) => <div key={currency}>{money(format, amount, currency)}</div>) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">{t("note")}</p>
        </>
      )}
    </>
  );
}
