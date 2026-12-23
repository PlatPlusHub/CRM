import { MessagesSquare, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ConversationList } from "@/components/crm/desk-list";
import { codeLabel, Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm, SortLinks } from "@/components/crm/search-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { listConversations } from "@/lib/crm";
import { CONVERSATION_STATUSES, conversationStatus, pageNumber, searchTerm, sortOf, sortQuery } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** Every conversation the caller may see, the most recently active first, filtered by status. */
export default function ConversationsPage({ params, searchParams }: PageProps<"/[locale]/app/conversations">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Conversations");
  return (
    <Page accent="service">
      <PageHeader
        icon={MessagesSquare}
        title={t("title")}
        description={t("intro")}
        actions={
          <Allowed needs="SEND_MESSAGE">
            <Button asChild>
              <Link href="/app/conversations/new">
                <Plus aria-hidden />
                {t("new")}
              </Link>
            </Button>
          </Allowed>
        }
      />
      <Suspense fallback={<Busy />}>
        <Conversations locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Conversations({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const status = conversationStatus(query.status);
  const page = pageNumber(query.page);
  const term = searchTerm(query.q);
  const sort = sortOf("conversations", query.sort);
  const branch = (await getBranchView())?.id;
  const [{ rows, total }, t, crm, format] = await Promise.all([
    listConversations({ status, page, q: term, sort, branch }),
    getTranslations({ locale, namespace: "Conversations" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/conversations";
  const rest = { q: term || undefined, sort: sortQuery("conversations", sort) };
  return (
    <>
      <SearchForm
        locale={locale}
        pathname={pathname}
        q={term}
        keep={{ status: status ?? undefined, sort: rest.sort }}
        label={crm("searchList.conversations")}
        placeholder={crm("searchHint.conversations")}
        submit={crm("searchSubmit")}
        clear={crm("clear")}
      />
      <FilterLinks
        look="chips"
        label={t("statusFilter")}
        pathname={pathname}
        options={[undefined, ...CONVERSATION_STATUSES].map((s) => ({
          key: s ?? "any",
          label: s ? (codeLabel(crm, "conversationStatus", s) ?? s) : t("any"),
          query: { status: s, ...rest },
          current: status === (s ?? null),
        }))}
      />
      <SortLinks t={crm} list="conversations" pathname={pathname} sort={sort} query={{ status: status ?? undefined, q: rest.q }} />
      {rows.length === 0 ? (
        <Empty icon={MessagesSquare}>{term ? crm("noMatch", { q: term }) : status ? t("emptyStatus") : t("empty")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {t("count", { count: total })}
          </p>
          <ConversationList t={t} crm={crm} format={format} rows={rows} showCustomer />
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ status: status ?? undefined, ...rest }} page={page} total={total} />
    </>
  );
}
