import { MessageSquareWarning, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ComplaintList } from "@/components/crm/desk-list";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { listComplaints } from "@/lib/crm";
import { COMPLAINT_STATUSES, complaintStatus, pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every complaint the caller may see, newest first, filtered by status. */
export default function ComplaintsPage({ params, searchParams }: PageProps<"/[locale]/app/complaints">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Complaints");
  return (
    <Page accent="service">
      <PageHeader
        icon={MessageSquareWarning}
        title={t("title")}
        description={t("intro")}
        actions={
          <Allowed needs="CREATE_COMPLAINT">
            <Button asChild>
              <Link href="/app/complaints/new">
                <Plus aria-hidden />
                {t("new")}
              </Link>
            </Button>
          </Allowed>
        }
      />
      <Suspense fallback={<Busy />}>
        <Complaints locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Complaints({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = complaintStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("complaints", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, t, crm, format] = await Promise.all([
    listComplaints({ status, page, q: term, sort, branch }),
    getTranslations({ locale, namespace: "Complaints" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/complaints";
  const rest = { q: term || undefined, sort: sortQuery("complaints", sort) };
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ status: status ?? undefined, sort: rest.sort }}
        label={crm("searchList.complaints")}
        placeholder={crm("searchHint.complaints")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
      />
      <FilterLinks
        look="chips"
        label={t("statusFilter")}
        pathname={pathname}
        options={[undefined, ...COMPLAINT_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "complaintStatus", s) ?? s) : t("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="complaints" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={MessageSquareWarning}>{term ? crm("noMatch", { q: term }) : status ? t("emptyStatus") : t("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: total })}
          </p>
          <ComplaintList t={t} crm={crm} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
