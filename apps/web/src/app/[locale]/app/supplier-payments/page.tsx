import { HandCoins, Plus } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { SupplierPaymentList } from "@/components/crm/finance-list";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, listSupplierPayments } from "@/lib/crm";
import { pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every payment the company made to a supplier that the caller may see, newest first; New only for RECORD_PAYMENT. */
export default function SupplierPaymentsPage({ params, searchParams }: PageProps<"/[locale]/app/supplier-payments">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <SupplierPayments locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function SupplierPayments({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("supplier_payments", query.sort);
  const [{ rows, total }, options, t, crm, format] = await Promise.all([
    listSupplierPayments({ page, q: term, sort }),
    getFinanceOptions(),
    getTranslations({ locale, namespace: "SupplierPayments" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/supplier-payments";
  const rest = { q: term || undefined, sort: sortQuery("supplier_payments", sort) };
  return (
    <>
      <PageHeader
        icon={HandCoins}
        title={t("title")}
        description={t("intro")}
        actions={
          options.mayPay ? (
            <Button asChild>
              <Link href="/app/supplier-payments/new">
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
        keep={{ sort: rest.sort }}
        label={crm("searchList.supplier_payments")}
        placeholder={crm("searchHint.supplier_payments")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
        exportLabel={crm("exportCsv")}
      />
      <SortLinks t={crm} list="supplier_payments" pathname={pathname} sort={sort} query={{ q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={HandCoins}>{term ? crm("noMatch", { q: term }) : t("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: total })}
          </p>
          <SupplierPaymentList t={t} crm={crm} format={format} rows={rows} />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={rest} page={page} total={total} />
    </>
  );
}
