import { Search, Wallet } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import Form from "next/form";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, money } from "@/components/crm/display";
import { NUMBER, TotalCards } from "@/components/crm/profit";
import { StepNav } from "@/components/crm/step-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPathname, Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getDailyCash } from "@/lib/crm";
import { businessDay } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { currencyTotals } from "@/lib/sales";

const PATH = "/app/cash";
const FIGURES = [
  ["customer_received", "customerReceived"],
  ["supplier_paid", "supplierPaid"],
  ["customer_refunded", "customerRefunded"],
  ["supplier_refunded", "supplierRefunded"],
  ["expenses_paid", "expensesPaid"],
  ["net", "net"],
] as const;

/**
 * The money of one day per branch and currency: what customers paid, what went to suppliers, what was refunded each
 * way, what the office spent and what is left. A read-only summary; the page follows the branch chosen in the app shell.
 */
export default function CashPage({ params, searchParams }: PageProps<"/[locale]/app/cash">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Cash locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Cash({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const [t, format, keys, query, branch] = await Promise.all([
    getTranslations({ locale, namespace: "Cash" }),
    getFormatter({ locale }),
    getPermissionKeys(),
    searchParams,
    getBranchView(),
  ]);
  const header = (
    <PageHeader
      icon={Wallet}
      title={t("title")}
      description={t("intro")}
      actions={
        keys.has("VIEW_FINANCIAL_DOCUMENTS") ? (
          <>
            <Button asChild variant="outline" data-print="hide">
              <Link href="/app/cash/accounts">{t("accounts")}</Link>
            </Button>
            <Button asChild variant="outline" data-print="hide">
              <Link href="/app/cash/expenses">{t("expenses")}</Link>
            </Button>
          </>
        ) : null
      }
    />
  );
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
    return (
      <>
        {header}
        <Empty icon={Wallet}>{t("noKey")}</Empty>
      </>
    );
  }
  const day = businessDay(query.date);
  const rows = await getDailyCash({ date: day.date, branch: branch?.id });
  const step = (date: string, label: string) => ({ href: { pathname: PATH, query: { date } }, label });
  const totals = currencyTotals(
    rows,
    FIGURES.map(([column]) => column),
  );
  return (
    <>
      {header}
      <StepNav
        label={t("days")}
        prev={day.prev ? step(day.prev, t("prev")) : null}
        next={day.next ? step(day.next, t("next")) : null}
        home={{ href: { pathname: PATH, query: {} }, label: t("today") }}
        exportFile={{ href: `/${locale}${PATH}/export?date=${day.date}`, label: t("export") }}
        print={t("print")}
      />
      <Form
        action={getPathname({ href: PATH, locale })}
        aria-label={t("choose")}
        data-print="hide"
        className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-end"
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="date">{t("date")}</Label>
          <Input key={day.date} id="date" name="date" type="date" required min="2000-01-01" max="2100-12-31" defaultValue={day.date} />
        </div>
        <Button type="submit">
          <Search aria-hidden />
          {t("show")}
        </Button>
      </Form>
      {day.refused ? (
        <p
          role="alert"
          data-testid="day-refused"
          className="rounded-lg border border-amber-600/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
        >
          {t("refused")}
        </p>
      ) : null}
      <h2 className="text-lg font-semibold" data-testid="cash-day">
        {format.dateTime(new Date(`${day.date}T00:00:00Z`), { dateStyle: "full", timeZone: "UTC" })}
        {branch ? (
          <>
            {" · "}
            <bdi>{branch.name}</bdi>
          </>
        ) : null}
      </h2>
      {rows.length === 0 ? (
        <Empty icon={Wallet}>{t("empty")}</Empty>
      ) : (
        <>
          <TotalCards
            testid="cash-totals"
            cards={totals.map(({ currency, sums }) => ({
              currency,
              title: t("totalIn", { currency }),
              figures: FIGURES.map(([column, key]) => [key, t(key), money(format, sums[column], currency)] as const),
            }))}
          />
          <Surface className="overflow-hidden">
            <Table region={t("tableLabel")}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("branch")}</TableHead>
                  <TableHead>{t("currency")}</TableHead>
                  <TableHead className={NUMBER}>{t("entries")}</TableHead>
                  {FIGURES.map(([column, key]) => (
                    <TableHead key={column} className={`${NUMBER} whitespace-normal`}>
                      {t(key)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={`${row.branch_id}-${row.currency_code}`} data-testid="cash-row">
                    <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                      {row.branch_name ? <bdi>{row.branch_name}</bdi> : t("noBranch")}
                    </TableHead>
                    <TableCell>{row.currency_code}</TableCell>
                    <TableCell className={NUMBER}>{format.number(Number(row.entry_count))}</TableCell>
                    {FIGURES.map(([column]) => (
                      <TableCell key={column} className={column === "net" ? `${NUMBER} font-semibold` : NUMBER}>
                        {money(format, Number(row[column] ?? 0), row.currency_code)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Surface>
        </>
      )}
    </>
  );
}
