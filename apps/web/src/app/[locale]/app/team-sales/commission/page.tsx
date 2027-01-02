import { HandCoins } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, money } from "@/components/crm/display";
import { CommissionForm } from "@/components/crm/expense-forms";
import { NUMBER, TotalCards } from "@/components/crm/profit";
import { StepNav } from "@/components/crm/step-nav";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { listTeamSales } from "@/lib/crm";
import { calendarMonth } from "@/lib/crm-params";
import { getPermissionKeys, getStaff, requireStaff } from "@/lib/dal";
import { getAccountChoices, listCommissionPayouts } from "@/lib/money-accounts";
import { commissionRows, currencyTotals } from "@/lib/sales";

const PATH = "/app/team-sales/commission";

/**
 * What each employee's sales of one Cairo month earned them, the same figure as Team sales, beside what was paid for it.
 * Last month opens first. A payout is an office expense of the kind commission (RECORD_PAYMENT, never one's own).
 */
export default function CommissionPage({ params, searchParams }: PageProps<"/[locale]/app/team-sales/commission">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Commission locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Commission({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const [t, s, team, format, keys, staff, query] = await Promise.all([
    getTranslations({ locale, namespace: "Commission" }),
    getTranslations({ locale, namespace: "MySales" }),
    getTranslations({ locale, namespace: "TeamSales" }),
    getFormatter({ locale }),
    getPermissionKeys(),
    getStaff(),
    searchParams,
  ]);
  const header = (
    <PageHeader icon={HandCoins} title={t("title")} description={t("intro")}>
      <BackLink href="/app/team-sales">{team("title")}</BackLink>
    </PageHeader>
  );
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
    return (
      <>
        {header}
        <Empty icon={HandCoins}>{team("noKey")}</Empty>
      </>
    );
  }
  const current = calendarMonth(undefined);
  const month = calendarMonth(query.month ?? current.prev ?? undefined);
  const [{ rows: sales, currency }, payouts] = await Promise.all([listTeamSales({ from: month.from, to: month.to }), listCommissionPayouts(month.firstDate)]);
  const rows = commissionRows(sales, payouts, currency ?? "");
  const monthName = format.dateTime(new Date(`${month.firstDate}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });
  const mayPay = (row: (typeof rows)[number]) => keys.has("RECORD_PAYMENT") && !row.paid && row.userId !== staff?.id && month.key <= current.key;
  const open = rows.find((row) => row.userId === query.pay && row.currency === query.currency && mayPay(row));
  const choices = open ? await getAccountChoices(open.currency) : null;
  return (
    <>
      {header}
      <StepNav
        label={s("periods")}
        prev={month.prev ? { href: { pathname: PATH, query: { month: month.prev } }, label: s("prev") } : null}
        next={month.next && month.key < current.key ? { href: { pathname: PATH, query: { month: month.next } }, label: s("next") } : null}
        home={{ href: { pathname: PATH, query: {} }, label: t("lastMonth") }}
        print={s("print")}
      />
      <h2 className="text-lg font-semibold" data-testid="commission-month">
        {monthName}
      </h2>
      {month.key === current.key ? <p className="text-sm text-muted-foreground">{t("running")}</p> : null}
      {open && choices ? (
        <CommissionForm
          key={`${open.userId}-${open.currency}-${month.key}`}
          userId={open.userId}
          title={`${open.name} · ${monthName}`}
          month={month.key}
          currency={open.currency}
          earned={open.earned}
          earnedText={money(format, open.earned, open.currency) ?? ""}
          money={choices}
        />
      ) : null}
      {rows.length === 0 ? (
        <Empty icon={HandCoins}>{t("empty")}</Empty>
      ) : (
        <>
          <TotalCards
            testid="commission-totals"
            cards={currencyTotals(
              rows.map((row) => ({ currency_code: row.currency, earned: row.earned, paid: row.paid?.amount ?? 0 })),
              ["earned", "paid"],
            ).map((total) => ({
              currency: total.currency,
              title: s("totalIn", { currency: total.currency || "—" }),
              figures: [
                ["earned", t("earned"), money(format, total.sums.earned, total.currency || null)],
                ["paid", t("paid"), money(format, total.sums.paid, total.currency || null)],
              ],
            }))}
          />
          <Surface className="overflow-hidden">
            <Table region={t("title")}>
              <TableHeader>
                <TableRow>
                  <TableHead>{team("seller")}</TableHead>
                  <TableHead className={NUMBER}>{t("earned")}</TableHead>
                  <TableHead className={NUMBER}>{t("paid")}</TableHead>
                  <TableHead className={NUMBER}>{t("difference")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={`${row.userId}-${row.currency}`} data-testid="commission-row" data-paid={Boolean(row.paid)}>
                    <TableCell className="font-medium whitespace-normal">
                      <bdi>{row.name || "—"}</bdi>
                    </TableCell>
                    <TableCell className={NUMBER}>{money(format, row.earned, row.currency || null)}</TableCell>
                    <TableCell className={NUMBER}>
                      {row.paid ? (
                        <>
                          <span className="font-semibold">{money(format, row.paid.amount, row.currency || null)}</span>
                          <time dateTime={row.paid.at} className="block text-xs text-muted-foreground">
                            {format.dateTime(new Date(row.paid.at), { dateStyle: "medium" })}
                          </time>
                        </>
                      ) : (
                        <span className="text-muted-foreground">{t("notPaid")}</span>
                      )}
                      {mayPay(row) ? (
                        <Link
                          href={{ pathname: PATH, query: { month: month.key, pay: row.userId, currency: row.currency } }}
                          aria-label={`${t("record")}: ${row.name} ${money(format, row.earned, row.currency || null)}`}
                          className="block py-1 underline underline-offset-4"
                          data-print="hide"
                        >
                          {t("record")}
                        </Link>
                      ) : null}
                    </TableCell>
                    <TableCell className={NUMBER}>{row.difference === null ? "—" : money(format, row.difference, row.currency || null)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Surface>
          <p className="text-sm text-muted-foreground">{t("note")}</p>
        </>
      )}
    </>
  );
}
