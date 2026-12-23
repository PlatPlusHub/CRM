import { FileText, Plus, SquareKanban } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { QuotationList } from "@/components/crm/quotation-list";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { listQuotations } from "@/lib/crm";
import { pageNumber, QUOTATION_STATUSES, quotationStatus, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every quotation the caller may see, newest first, filtered by status. */
export default function QuotationsPage({ params, searchParams }: PageProps<"/[locale]/app/quotations">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Quotations");
  return (
    <Page accent="quotations">
      <PageHeader
        icon={FileText}
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/app/quotations/board">
                <SquareKanban aria-hidden />
                {t("board")}
              </Link>
            </Button>
            <Allowed needs="CREATE_QUOTATION">
              <Button asChild>
                <Link href="/app/quotations/new">
                  <Plus aria-hidden />
                  {t("new")}
                </Link>
              </Button>
            </Allowed>
          </>
        }
      />
      <Suspense fallback={<Busy />}>
        <Quotations locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Quotations({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = quotationStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("quotations", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, q, crm, format] = await Promise.all([
    listQuotations({ status, page, q: term, sort, branch }),
    getTranslations({ locale, namespace: "Quotations" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/quotations";
  // Search and order ride along with the status filter, and the filter with them.
  const rest = { q: term || undefined, sort: sortQuery("quotations", sort) };
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ status: status ?? undefined, sort: rest.sort }}
        label={crm("searchList.quotations")}
        placeholder={crm("searchHint.quotations")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
        exportLabel={crm("exportCsv")}
      />
      <FilterLinks
        look="chips"
        label={q("statusFilter")}
        pathname={pathname}
        options={[undefined, ...QUOTATION_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "quotationStatus", s) ?? s) : q("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="quotations" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={FileText}>{term ? crm("noMatch", { q: term }) : status ? q("emptyStatus") : q("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {q("count", { count: total })}
          </p>
          <QuotationList q={q} crm={crm} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
