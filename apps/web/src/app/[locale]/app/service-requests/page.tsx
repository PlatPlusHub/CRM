import { LifeBuoy, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ServiceRequestList } from "@/components/crm/desk-list";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { listServiceRequests } from "@/lib/crm";
import { pageNumber, SERVICE_REQUEST_STATUSES, searchTerm, serviceRequestStatus, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every service request the caller may see, newest first, filtered by status. */
export default function ServiceRequestsPage({ params, searchParams }: PageProps<"/[locale]/app/service-requests">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("ServiceRequests");
  return (
    <Page accent="service">
      <PageHeader
        icon={LifeBuoy}
        title={t("title")}
        description={t("intro")}
        actions={
          <Allowed needs="CREATE_SERVICE_REQUEST">
            <Button asChild>
              <Link href="/app/service-requests/new">
                <Plus aria-hidden />
                {t("new")}
              </Link>
            </Button>
          </Allowed>
        }
      />
      <Suspense fallback={<Busy />}>
        <ServiceRequests locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function ServiceRequests({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = serviceRequestStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("service_requests", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, t, crm, format] = await Promise.all([
    listServiceRequests({ status, page, q: term, sort, branch }),
    getTranslations({ locale, namespace: "ServiceRequests" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/service-requests";
  const rest = { q: term || undefined, sort: sortQuery("service_requests", sort) };
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ status: status ?? undefined, sort: rest.sort }}
        label={crm("searchList.service_requests")}
        placeholder={crm("searchHint.service_requests")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
      />
      <FilterLinks
        look="chips"
        label={t("statusFilter")}
        pathname={pathname}
        options={[undefined, ...SERVICE_REQUEST_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "serviceRequestStatus", s) ?? s) : t("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="service_requests" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={LifeBuoy}>{term ? crm("noMatch", { q: term }) : status ? t("emptyStatus") : t("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: total })}
          </p>
          <ServiceRequestList t={t} crm={crm} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
