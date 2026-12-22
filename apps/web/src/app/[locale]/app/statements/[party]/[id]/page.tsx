import { ScrollText } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, Ltr, money } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
import { NUMBER } from "@/components/crm/profit";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getStatement, getStatementParty } from "@/lib/crm";
import { chosenCurrency, isStatementParty, salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** The page of the record a statement line came from; a payment and a supplier's cost have none of their own. */
const SOURCE: Record<string, string> = { invoice: "/app/invoices", refund: "/app/refunds" };

/**
 * One customer's or supplier's statement of account in one currency for a month or a chosen period: opening balance,
 * every entry with the balance after it, closing balance. account_statement authorises it and does the sums.
 */
export default function StatementPage({ params, searchParams }: PageProps<"/[locale]/app/statements/[party]/[id]">) {
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Statement params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Statement({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; party: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, party, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  if (!isStatementParty(party)) notFound();
  const [t, format, keys, query] = await Promise.all([
    getTranslations({ locale, namespace: "Statements" }),
    getFormatter({ locale }),
    getPermissionKeys(),
    searchParams,
  ]);
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) return <Empty icon={ScrollText}>{t("noKey")}</Empty>;
  const who = await getStatementParty(party, id);
  if (!who) notFound();
  const customer = party === "customer";
  const path = `/app/statements/${party}/${id}`;
  const currency = chosenCurrency(query.currency, who.currencies);
  const header = (
    <>
      <Letterhead kind="statement" branchId={who.branch_id} />
      <BackLink href={customer ? "/app/statements" : "/app/statements?view=suppliers"}>{t("title")}</BackLink>
      <PageHeader icon={ScrollText} title={who.name} description={t(customer ? "ofCustomer" : "ofSupplier")} />
    </>
  );
  if (!currency) {
    return (
      <>
        {header}
        <Empty icon={ScrollText}>{t("noCurrency")}</Empty>
      </>
    );
  }
  const period = salesPeriod(query);
  const lines = await getStatement({ party, id, currency, from: period.firstDate, to: period.lastDate });
  const day = (value: string) => format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  const amount = (value: number | null) => (Number(value ?? 0) === 0 ? "" : money(format, Number(value), currency));
  const closing = lines.findLast((line) => line.entry_type === "closing");
  const span: Record<string, string> = period.month ? { month: period.month } : { from: period.firstDate, to: period.lastDate };
  return (
    <>
      {header}
      {who.currencies.length > 1 ? (
        <FilterLinks
          look="segmented"
          label={t("currency")}
          pathname={path}
          options={who.currencies.map((code) => ({ key: code, label: code, query: { currency: code, ...span }, current: code === currency }))}
        />
      ) : null}
      <SalesPeriod locale={locale} path={path} period={period} place={currency} keep={{ currency }} />
      <p className="text-sm text-muted-foreground">{t(customer ? "balanceOfCustomer" : "balanceOfSupplier")}</p>
      <Surface className="overflow-hidden">
        <Table aria-label={t("tableLabel", { name: who.name })}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{t("type")}</TableHead>
              <TableHead>{t("reference")}</TableHead>
              <TableHead className={NUMBER}>{t("debit")}</TableHead>
              <TableHead className={NUMBER}>{t("credit")}</TableHead>
              <TableHead className={NUMBER}>{t("balance")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line) => {
              const edge = line.entry_type === "opening" || line.entry_type === "closing";
              const source = SOURCE[line.entry_type];
              const reference = line.reference ? <Ltr>{line.reference}</Ltr> : null;
              return (
                <TableRow
                  key={line.line_no}
                  data-testid="statement-line"
                  data-entry={line.entry_type}
                  className={edge ? "bg-muted/50 font-semibold" : undefined}
                >
                  <TableCell className="whitespace-nowrap">
                    <time dateTime={line.entry_date}>{day(line.entry_date)}</time>
                  </TableCell>
                  <TableCell>{t.has(`entry.${line.entry_type}`) ? t(`entry.${line.entry_type}`) : line.entry_type}</TableCell>
                  <TableCell>
                    {source && line.source_id ? (
                      <Link href={`${source}/${line.source_id}`} className="underline underline-offset-4">
                        {reference ?? t("open")}
                      </Link>
                    ) : (
                      reference
                    )}
                  </TableCell>
                  <TableCell className={NUMBER}>{amount(line.debit)}</TableCell>
                  <TableCell className={NUMBER}>{amount(line.credit)}</TableCell>
                  <TableCell className={`${NUMBER} font-semibold`}>{money(format, Number(line.balance ?? 0), currency)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Surface>
      {closing ? <TotalInWords amount={Number(closing.balance ?? 0)} currency={currency} /> : null}
    </>
  );
}
