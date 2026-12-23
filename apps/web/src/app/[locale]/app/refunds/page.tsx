import { Plus, Undo2 } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { RefundList } from "@/components/crm/finance-list";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getFinanceOptions, listRefunds } from "@/lib/crm";
import { REFUND_STATUSES, refundStatus, pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every refund the caller may see, newest first, filtered by status; New only for refund requesters. */
export default function RefundsPage({ params, searchParams }: PageProps<"/[locale]/app/refunds">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="finance">
      <Suspense fallback={<Busy />}>
        <Refunds locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Refunds({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = refundStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("refunds", query.sort);
  const [{ rows, total }, options, t, crm, format] = await Promise.all([
    listRefunds({ status, page, q: term, sort }),
    getFinanceOptions(),
    getTranslations({ locale, namespace: "Refunds" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/refunds";
  const rest = { q: term || undefined, sort: sortQuery("refunds", sort) };
  return (
    <>
      <PageHeader
        icon={Undo2}
        title={t("title")}
        description={t("intro")}
        actions={
          options.mayRefund ? (
            <Button asChild>
              <Link href="/app/refunds/new">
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
        label={crm("searchList.refunds")}
        placeholder={crm("searchHint.refunds")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
        exportLabel={crm("exportCsv")}
      />
      <FilterLinks
        look="chips"
        label={t("statusFilter")}
        pathname={pathname}
        options={[undefined, ...REFUND_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "refundStatus", s) ?? s) : t("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="refunds" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={Undo2}>{term ? crm("noMatch", { q: term }) : status ? t("emptyStatus") : t("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: total })}
          </p>
          <RefundList t={t} crm={crm} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
