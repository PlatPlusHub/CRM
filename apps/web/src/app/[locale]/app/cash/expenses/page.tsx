import { Plus, ReceiptText } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty, Ltr, money } from "@/components/crm/display";
import { CancelExpenseForm } from "@/components/crm/expense-forms";
import { NUMBER, TotalCards } from "@/components/crm/profit";
import { SalesPeriod } from "@/components/crm/sales-period";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { salesPeriod } from "@/lib/crm-params";
import { getPermissionKeys, getStaff, requireStaff } from "@/lib/dal";
import { listExpenses } from "@/lib/money-accounts";
import { expenseTotals } from "@/lib/sales";

const PATH = "/app/cash/expenses";

/**
 * What the company spent in a month or a chosen period that belongs to no customer, supplier or booking, with the totals
 * by category. A cancelled expense stays in the list with its reason and is not counted.
 */
export default function ExpensesPage({ params, searchParams }: PageProps<"/[locale]/app/cash/expenses">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Expenses locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Expenses({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const [t, crm, format, keys, query, branch, staff] = await Promise.all([
    getTranslations({ locale, namespace: "Expenses" }),
    getLabels(locale),
    getFormatter({ locale }),
    getPermissionKeys(),
    searchParams,
    getBranchView(),
    getStaff(),
  ]);
  const mayRecord = keys.has("RECORD_PAYMENT");
  const header = (
    <PageHeader
      icon={ReceiptText}
      title={t("title")}
      description={t("intro")}
      actions={
        mayRecord ? (
          <Button asChild data-print="hide">
            <Link href={`${PATH}/new`}>
              <Plus aria-hidden />
              {t("new")}
            </Link>
          </Button>
        ) : null
      }
    >
      <BackLink href="/app/cash">{t("cash")}</BackLink>
    </PageHeader>
  );
  if (!keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
    return (
      <>
        {header}
        <Empty icon={ReceiptText}>{t("noKey")}</Empty>
      </>
    );
  }
  const period = salesPeriod(query);
  const rows = await listExpenses({ from: period.from, to: period.to, branch: branch?.id });
  const counted = rows.filter((row) => !row.cancelled_at);
  // Nobody cancels their own commission; the database refuses it too.
  const mayCancel = (row: (typeof rows)[number]) => !row.cancelled_at && row.commission_user_id !== staff?.id;
  const open = mayRecord ? rows.find((row) => row.id === query.cancel && mayCancel(row)) : undefined;
  const category = (code: string) => codeLabel(crm, "expenseCategory", code);
  return (
    <>
      {header}
      <SalesPeriod locale={locale} path={PATH} period={period} place={branch?.name} />
      {open ? <CancelExpenseForm key={open.id} id={open.id} what={`${category(open.expense_category_code)} · ${money(format, open.amount, open.currency_code)}`} /> : null}
      {rows.length === 0 ? (
        <Empty icon={ReceiptText}>{t("empty")}</Empty>
      ) : (
        <>
          <TotalCards
            testid="expense-totals"
            cards={expenseTotals(counted).map(({ currency, total, categories }) => ({
              currency,
              title: t("spentIn", { currency }),
              figures: [
                ["total", t("total"), money(format, total, currency)],
                ...categories.map(({ code, amount }) => [code, category(code) ?? code, money(format, amount, currency)] as const),
              ],
            }))}
          />
          <Surface className="overflow-hidden">
            <Table region={t("title")}>
              <TableHeader>
                <TableRow>
                  <TableHead className="hidden sm:table-cell">{t("date")}</TableHead>
                  <TableHead>{t("what")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("from")}</TableHead>
                  <TableHead className={NUMBER}>{t("amount")}</TableHead>
                  {mayRecord ? (
                    <TableHead data-print="hide">
                      <span className="sr-only">{t("cancelRow")}</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id} data-testid="expense" data-cancelled={Boolean(row.cancelled_at)} className={row.cancelled_at ? "text-muted-foreground" : undefined}>
                    <TableCell className="hidden sm:table-cell">
                      <time dateTime={row.paid_at}>{format.dateTime(new Date(row.paid_at), { dateStyle: "medium" })}</time>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <span className="font-medium">{category(row.expense_category_code)}</span>
                      {row.commission_month ? (
                        <span className="block text-xs text-muted-foreground">
                          {t("commissionMonth", {
                            month: format.dateTime(new Date(`${row.commission_month}T00:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" }),
                          })}
                        </span>
                      ) : null}
                      {row.paid_to ? (
                        <span className="block">
                          <bdi>{row.paid_to}</bdi>
                        </span>
                      ) : null}
                      {row.reference_number ? (
                        <span className="block text-xs text-muted-foreground">
                          <Ltr>{row.reference_number}</Ltr>
                        </span>
                      ) : null}
                      {row.note ? (
                        <span className="block text-xs break-words whitespace-normal text-muted-foreground">
                          <bdi>{row.note}</bdi>
                        </span>
                      ) : null}
                      {row.cancelled_at ? (
                        <span className="block text-xs whitespace-normal">
                          {t("cancelledWhy", { name: row.canceller?.full_name ?? "", reason: row.cancel_reason ?? "" })}
                        </span>
                      ) : null}
                      <span className="block text-xs text-muted-foreground sm:hidden">
                        {row.branch ? <span className="block"><bdi>{row.branch.name}</bdi></span> : null}
                        <span className="block"><bdi>{row.account?.name ?? t("noAccount")}</bdi></span>
                        <time dateTime={row.paid_at}>{format.dateTime(new Date(row.paid_at), { dateStyle: "medium" })}</time>
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <bdi>{row.branch?.name ?? t("wholeCompany")}</bdi>
                      <span className="block text-xs text-muted-foreground">
                        <bdi>{row.account?.name ?? t("noAccount")}</bdi>
                      </span>
                    </TableCell>
                    <TableCell className={NUMBER}>
                      <span className={row.cancelled_at ? "line-through" : "font-semibold"}>{money(format, row.amount, row.currency_code)}</span>
                      {row.exchange_rate_id ? (
                        <span className="block text-xs text-muted-foreground">{money(format, row.account_amount, row.account_currency_code)}</span>
                      ) : null}
                    </TableCell>
                    {mayRecord ? (
                      <TableCell data-print="hide">
                        {!mayCancel(row) ? null : (
                          <Link
                            href={{ pathname: PATH, query: { from: period.firstDate, to: period.lastDate, cancel: row.id } }}
                            aria-label={`${t("cancelRow")}: ${category(row.expense_category_code)} ${money(format, row.amount, row.currency_code)}`}
                            className="underline underline-offset-4"
                          >
                            {t("cancelRow")}
                          </Link>
                        )}
                      </TableCell>
                    ) : null}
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
