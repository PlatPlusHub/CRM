import { Building2, ScrollText, Truck } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { Busy } from "@/components/crm/busy";
import { Empty, type Formatter, money } from "@/components/crm/display";
import { DebtAge } from "@/components/crm/debt-age";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm } from "@/components/crm/search-form";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, listCustomerOutstanding, listDebtAge, listSupplierOutstanding } from "@/lib/crm";
import { pageNumber, searchTerm } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";
import { cn } from "cn";

// S5: the balances, per party and currency, largest first: what customers still owe (customer_outstanding, under the
// caller's RLS) and, for VIEW_FINANCIAL_DOCUMENTS only, what the company still owes suppliers (supplier_outstanding).
// The supplier side is the only place booked cost reaches the screen, and only behind that key.

const VIEWS = ["customers", "age", "suppliers"] as const;
type View = (typeof VIEWS)[number];
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default function StatementsPage({ params, searchParams }: PageProps<"/[locale]/app/statements">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Statements locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Statements({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const options = await getFinanceOptions();
  // Ages and suppliers only for those who may see the money; anyone else asking for them gets the customer side.
  const view: View = (options.mayView && VIEWS.find((v) => v === one(query.view))) || "customers";
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const [t, format] = await Promise.all([getTranslations({ locale, namespace: "Statements" }), getFormatter({ locale })]);
  const crm = await getLabels(locale);
  const pathname = "/app/statements";
  const viewQuery = view === "customers" ? undefined : view;
  const header = <PageHeader icon={ScrollText} title={t("title")} description={t("intro")} actions={<PrintButton label={t("print")} />} />;
  const search = (
    <SearchForm
      locale={locale}
      pathname={pathname}
      q={term}
      keep={{ view: viewQuery }}
      label={t("search")}
      placeholder={view === "suppliers" ? t("searchSuppliers") : t("searchCustomers")}
      submit={crm("searchSubmit")}
      clear={crm("clear")}
    />
  );
  const toggle = options.mayView ? (
    <FilterLinks
      look="segmented"
      label={t("view")}
      pathname={pathname}
      options={VIEWS.map((v) => ({
        key: v,
        label: t(v),
        query: { view: v === "customers" ? undefined : v },
        current: view === v,
      }))}
    />
  ) : null;

  if (view === "age") {
    const [{ rows, total, totals, collectors }, keys] = await Promise.all([listDebtAge({ page, q: term }), getPermissionKeys()]);
    return (
      <>
        {header}
        {toggle}
        {search}
        <p className="text-sm text-muted-foreground">{t("ageIntro")}</p>
        {rows.length === 0 ? <Empty icon={Building2}>{term ? crm("noMatch", { q: term }) : t("emptyCustomers")}</Empty> : <DebtAge locale={locale} rows={rows} totals={totals} collectors={collectors} mayAsk={keys.has("CREATE_TASK")} />}
        <Pagination t={crm} pathname={pathname} query={{ view: viewQuery, q: term || undefined }} page={page} total={total} />
      </>
    );
  }

  if (view === "suppliers") {
    const { rows, total } = await listSupplierOutstanding({ page, q: term });
    return (
      <>
        {header}
        {toggle}
        {search}
        {rows.length === 0 ? (
          <Empty icon={Truck}>{term ? crm("noMatch", { q: term }) : t("emptySuppliers")}</Empty>
        ) : (
          <>
            <p className="text-sm text-muted-foreground" role="status">
              {t("supplierCount", { count: total })}
            </p>
            <Balances
              testid="supplier-balance"
              format={format}
              label={t("statement")}
              open={(name) => t("openStatement", { name })}
              rows={rows.map((r) => ({
                key: `${r.supplier_id}-${r.currency_code}`,
                name: r.supplier_name ?? "—",
                href: r.supplier_id ? `/app/suppliers/${r.supplier_id}` : null,
                statement: r.supplier_id ? { pathname: `/app/statements/supplier/${r.supplier_id}`, query: { currency: r.currency_code ?? "" } } : null,
                currency: r.currency_code,
                figures: [
                  [t("cost"), r.cost_amount],
                  [t("paid"), r.paid_amount],
                ],
                balance: [t("payable"), r.outstanding_payable],
              }))}
            />
          </>
        )}
        <Pagination t={crm} pathname={pathname} query={{ view: viewQuery, q: term || undefined }} page={page} total={total} />
      </>
    );
  }

  const { rows, total } = await listCustomerOutstanding({ page, q: term });
  return (
    <>
      {header}
      {toggle}
      {search}
      {rows.length === 0 ? (
        <Empty icon={Building2}>{term ? crm("noMatch", { q: term }) : t("emptyCustomers")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("customerCount", { count: total })}
          </p>
          <Balances
            testid="customer-balance"
            format={format}
            label={t("statement")}
            open={(name) => t("openStatement", { name })}
            rows={rows.map((r) => ({
              key: `${r.customer_id}-${r.currency_code}`,
              name: r.full_name ?? "—",
              href: r.customer_id ? `/app/customers/${r.customer_id}` : null,
              statement: options.mayView && r.customer_id ? { pathname: `/app/statements/customer/${r.customer_id}`, query: { currency: r.currency_code ?? "" } } : null,
              currency: r.currency_code,
              figures: [
                [t("invoiced"), r.invoiced_amount],
                [t("paid"), r.paid_amount],
                [t("refunded"), r.refunded_amount],
              ],
              balance: [t("outstanding"), r.outstanding_balance],
            }))}
          />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ q: term || undefined }} page={page} total={total} />
    </>
  );
}

type Balance = {
  key: string;
  name: string;
  href: string | null;
  statement: { pathname: string; query: { currency: string } } | null;
  currency: string | null;
  figures: [string, number | null][];
  balance: [string, number | null];
};

/** One row per party and currency: the name opens the party, the figures wrap under it on a phone, the balance, then its statement. */
function Balances({ rows, format, testid, label, open }: { rows: Balance[]; format: Formatter; testid: string; label: string; open: (name: string) => string }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.key} data-testid={testid} data-currency={row.currency ?? undefined} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5">
            <p className="min-w-0 flex-1 font-medium">
              {row.href ? (
                <Link href={row.href} className="hover:underline hover:underline-offset-4">
                  <bdi>{row.name}</bdi>
                </Link>
              ) : (
                <bdi>{row.name}</bdi>
              )}
            </p>
            <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
              {row.figures.map(([label, value]) => (
                <div key={label} className="flex items-baseline gap-1.5">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="tabular-nums">{money(format, value ?? 0, row.currency)}</dd>
                </div>
              ))}
              <div className="flex items-baseline gap-1.5">
                <dt className="text-xs text-muted-foreground">{row.balance[0]}</dt>
                <dd className="font-semibold tabular-nums" data-testid="balance">
                  {money(format, row.balance[1] ?? 0, row.currency)}
                </dd>
              </div>
            </dl>
            {row.statement ? (
              <Link href={row.statement} aria-label={open(row.name)} data-print="hide" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-fit")}>
                <ScrollText aria-hidden />
                {label}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </Surface>
  );
}
