import { Plus, ReceiptText } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { InvoiceList } from "@/components/crm/finance-list";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, listInvoices } from "@/lib/crm";
import { INVOICE_STATUSES, invoiceStatus, pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every invoice the caller may see, newest first, filtered by status; New only for CREATE_INVOICE. */
export default function InvoicesPage({ params, searchParams }: PageProps<"/[locale]/app/invoices">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Invoices locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Invoices({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = invoiceStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("invoices", query.sort);
  const [{ rows, total }, options, t, crm, format] = await Promise.all([
    listInvoices({ status, page, q: term, sort }),
    getFinanceOptions(),
    getTranslations({ locale, namespace: "Invoices" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/invoices";
  const rest = { q: term || undefined, sort: sortQuery("invoices", sort) };
  return (
    <>
      <PageHeader
        icon={ReceiptText}
        title={t("title")}
        description={t("intro")}
        actions={
          options.mayInvoice ? (
            <Button asChild>
              <Link href="/app/invoices/new">
                <Plus aria-hidden />
                {t("new")}
              </Link>
            </Button>
          ) : undefined
        }
      />
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ status: status ?? undefined, sort: rest.sort }}
        label={crm("searchList.invoices")}
        placeholder={crm("searchHint.invoices")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
        exportLabel={crm("exportCsv")}
      />
      <FilterLinks
        look="chips"
        label={t("statusFilter")}
        pathname={pathname}
        options={[undefined, ...INVOICE_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "invoiceStatus", s) ?? s) : t("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="invoices" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={ReceiptText}>{term ? crm("noMatch", { q: term }) : status ? t("emptyStatus") : t("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: total })}
          </p>
          <InvoiceList t={t} crm={crm} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
