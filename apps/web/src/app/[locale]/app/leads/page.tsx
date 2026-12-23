import { Inbox, PhoneIncoming, Plus, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { LeadList } from "@/components/crm/lead-list";
import { BulkAssignForm, DistributeForm } from "@/components/crm/write-forms";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { getLeadAssignees, listLeads } from "@/lib/crm";
import { CLOSED_STATUSES, isFinished, OPEN_STATUSES, pageNumber, PRIORITIES, priorityFilter, searchTerm, sortOf, sortQuery, statusView } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

export default function LeadsPage({ params, searchParams }: PageProps<"/[locale]/app/leads">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Crm");
  const m = useTranslations("Marketing");
  const i = useTranslations("Import");
  return (
    <Page accent="leads">
      <PageHeader
        icon={Inbox}
        title={t("leads")}
        actions={
          <Allowed needs="CREATE_LEAD">
            <Button asChild variant="outline">
              <Link href="/app/import?type=leads">
                <Upload aria-hidden />
                {i("action")}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/app/leads/new?source=call">
                <PhoneIncoming aria-hidden />
                {m("logCall")}
              </Link>
            </Button>
            <Button asChild>
              <Link href="/app/leads/new">
                <Plus aria-hidden />
                {t("newLead")}
              </Link>
            </Button>
          </Allowed>
        }
      />
      <Suspense fallback={<Busy />}>
        <Leads locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

const OPEN: readonly string[] = OPEN_STATUSES;
const CLOSED: readonly string[] = CLOSED_STATUSES;

async function Leads({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = statusView(query.status);
  const priority = priorityFilter(query.priority);
  const page = pageNumber(query.page);
  const q = searchTerm(query.q);
  const sort = sortOf("leads", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, keys, t, format] = await Promise.all([
    listLeads({ status, priority, page, q, sort, branch }),
    getPermissionKeys(),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/leads";
  // The group a single status belongs to stays chosen, so its stage chips stay in view; any filter change starts at page 1.
  const group = status === "open" || OPEN.includes(status) ? "open" : status === "closed" || CLOSED.includes(status) ? "closed" : "all";
  const statusQuery = status === "open" ? undefined : status;
  const stages = group === "open" ? OPEN_STATUSES : group === "closed" ? CLOSED_STATUSES : [];
  // Search and order ride along with every filter, and every filter with them.
  const rest = { q: q || undefined, sort: sortQuery("leads", sort) };
  const filters = { status: statusQuery, priority: priority ?? undefined };
  // Round-robin offers only what assign_lead_round_robin takes: a new lead nobody holds yet, to an ASSIGN_LEAD holder.
  const waiting = keys.has("ASSIGN_LEAD") ? rows.filter((r) => r.lead_status_code === "new" && !r.assigned_user_id).map((r) => ({ id: r.id, title: r.title })) : [];
  // The bulk form (28) offers what the lead's own page would: a new lead to assign, or one still open to hand on.
  const mayAssign = keys.has("ASSIGN_LEAD");
  const mayReassign = keys.has("REASSIGN_LEAD");
  const movable = rows.filter((r) => (r.assigned_user_id ? mayReassign && !isFinished(r.lead_status_code) : mayAssign && r.lead_status_code === "new"));
  const assignees = mayAssign || mayReassign ? await getLeadAssignees() : [];
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={q}
        keep={{ ...filters, sort: rest.sort }}
        label={t("searchList.leads")}
        placeholder={t("searchHint.leads")}
        submit={t("searchSubmit")}
        clear={t("clear")}
        exportLabel={t("exportCsv")}
      />
      <nav aria-label={t("filters")} className="flex flex-col gap-3">
        <FilterLinks
          look="segmented"
          label={t("statusFilter")}
          pathname={pathname}
          options={(["open", "closed", "all"] as const).map((v) => ({
            key: v,
            label: t(`view.${v}`),
            query: { status: v === "open" ? undefined : v, priority: priority ?? undefined, ...rest },
            current: group === v,
          }))}
        />
        {stages.length ? (
          <FilterLinks
            look="chips"
            label={t("stageFilter")}
            pathname={pathname}
            options={[undefined, ...stages].map((s) => ({
              key: s ?? "any",
              label: s ? (codeLabel(t, "leadStatus", s) ?? s) : t("anyStage"),
              query: { status: s ?? (group === "open" ? undefined : group), priority: priority ?? undefined, ...rest },
              current: s ? status === s : status === group,
            }))}
          />
        ) : null}
        <FilterLinks
          look="chips"
          label={t("priorityFilter")}
          pathname={pathname}
          options={[undefined, ...PRIORITIES].map((p) => ({
            key: p ?? "any",
            label: p ? (codeLabel(t, "priorityCode", p) ?? p) : t("anyPriority"),
            query: { status: statusQuery, priority: p, ...rest },
            current: priority === (p ?? null),
          }))}
        />
        <SortLinks t={t} list="leads" pathname={pathname} sort={sort} query={{ ...filters, q: rest.q }} />
      </nav>
      {waiting.length ? <DistributeForm key={waiting.map((w) => w.id).join()} leads={waiting} /> : null}
      {mayAssign || mayReassign ? <BulkAssignForm leads={movable.map((r) => ({ id: r.id, title: r.title, handler: r.assigned_user_id }))} assignees={assignees} /> : null}
      {rows.length === 0 ? (
        <Empty icon={Inbox}>{q ? t("noMatch", { q }) : t("noLeads")}</Empty>
      ) : (
        <>
          {/* The count only above rows: an empty list says so once, in the empty state. */}
          <p className="text-sm text-muted-foreground" role="status">
            {t("leadsCount", { count: total })}
          </p>
          <LeadList t={t} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={t} pathname={pathname} query={{ ...filters, ...rest }} page={page} total={total} />
    </>
  );
}
