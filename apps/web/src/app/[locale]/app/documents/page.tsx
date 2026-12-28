import { CalendarClock, Download, FileText, FolderOpen, Link2, Lock, Plus } from "lucide-react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, Empty } from "@/components/crm/display";
import { attachedTo, fileSize } from "@/components/crm/document-parts";
import { FilterLinks } from "@/components/crm/filter-links";
import { Pagination } from "@/components/crm/pagination";
import { SearchForm } from "@/components/crm/search-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { listDocuments } from "@/lib/crm";
import { DOCUMENT_VIEWS, documentView, pageNumber, searchTerm } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/**
 * Documents the caller may read (the documents RLS: travel documents for VIEW_TRAVEL_DOCUMENTS, confidential financial
 * ones only for VIEW_FINANCIAL_DOCUMENTS), all active ones or those expiring within 30, 60 or 90 days (expired included).
 * The file opens through /app/documents/[id]/file, a short-lived signed link the storage policies grant per version.
 */
export default function DocumentsPage({ params, searchParams }: PageProps<"/[locale]/app/documents">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  return (
    <Page accent="documents">
      <Suspense fallback={<Busy />}>
        <Documents locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Documents({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const query = await searchParams;
  const view = documentView(query.view);
  const page = pageNumber(query.page);
  // Only the full list is searched: the expiry windows are short by design and ordered by date.
  const term = view === "all" ? searchTerm(query.q) : "";
  const [{ rows, total }, keys, d, crm, format] = await Promise.all([
    listDocuments({ view, page, q: term }),
    getPermissionKeys(),
    getTranslations({ locale, namespace: "Documents" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const pathname = "/app/documents";
  const mayUpload = keys.has("UPLOAD_DOCUMENT");
  return (
    <>
      <PageHeader
        icon={FolderOpen}
        title={d("title")}
        description={d("intro")}
        actions={
          mayUpload ? (
            <Button asChild>
              <Link href="/app/documents/new">
                <Plus aria-hidden />
                {d("new")}
              </Link>
            </Button>
          ) : null
        }
      />
      {query.file === "missing" ? (
        <Alert variant="destructive">
          <AlertDescription>{d("missing")}</AlertDescription>
        </Alert>
      ) : null}
      {view === "all" ? (
        <SearchForm
          locale={locale}
          pathname={pathname}
          q={term}
          label={crm("searchList.documents")}
          placeholder={crm("searchHint.documents")}
          submit={crm("searchSubmit")}
          clear={crm("clear")}
        />
      ) : null}
      <FilterLinks
        look="chips"
        label={d("viewFilter")}
        pathname={pathname}
        options={DOCUMENT_VIEWS.map((k) => ({ key: k, label: d(`view.${k}`), query: k === "all" ? { q: term || undefined } : { view: k }, current: view === k }))}
      />
      {rows.length === 0 ? (
        <Empty icon={FolderOpen}>{term ? crm("noMatch", { q: term }) : view === "all" ? d("empty") : d("emptyView")}</Empty>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {d("count", { count: total })}
          </p>
          <Surface className="overflow-hidden">
            <ul className="divide-y">
              {rows.map((row) => {
                const target = attachedTo(row, crm);
                const size = fileSize(format, row.current?.file_size);
                return (
                  <li key={row.id} data-testid="document-row" className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:justify-between md:gap-6">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/app/documents/${row.id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                          <bdi>{row.title}</bdi>
                        </Link>
                        <span className="rounded-full border bg-mod/10 px-2 py-0.5 text-xs text-foreground">{codeLabel(crm, "documentType", row.document_type_code)}</span>
                        {row.is_confidential ? (
                          <span data-testid="document-confidential" className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                            <Lock aria-hidden className="size-3" />
                            {d("confidential")}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {target ? (
                          <Detail icon={Link2} label={d("attachedTo")}>
                            {target}
                          </Detail>
                        ) : null}
                        {row.current ? (
                          <Detail icon={FileText} label={d("file")}>
                            {row.current.file_name}
                            {size ? ` · ${size}` : ""}
                          </Detail>
                        ) : (
                          <Detail icon={FileText} label={d("file")}>
                            {d("notReceived")}
                          </Detail>
                        )}
                        {row.expires_at ? (
                          <Detail icon={CalendarClock} label={d("expires")}>
                            <time dateTime={row.expires_at}>{format.dateTime(new Date(row.expires_at), { dateStyle: "medium", timeZone: "UTC" })}</time>
                          </Detail>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {row.daysLeft == null ? null : (
                        <span data-testid="document-days" className={row.daysLeft < 0 ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>
                          {row.daysLeft < 0 ? d("expired", { days: -row.daysLeft }) : d("daysLeft", { days: row.daysLeft })}
                        </span>
                      )}
                      {row.current ? (
                        <Button asChild variant="outline" size="sm">
                          {/* A plain link: the route answers with a redirect to a signed file link, never a page to prefetch. */}
                          <a href={`/${locale}/app/documents/${row.id}/file`}>
                            <Download aria-hidden />
                            {d("download")}
                            <span className="sr-only">: {row.title}</span>
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Surface>
        </>
      )}
      <Pagination t={crm} pathname={pathname} query={{ view: view === "all" ? undefined : view, q: term || undefined }} page={page} total={total} />
    </>
  );
}
