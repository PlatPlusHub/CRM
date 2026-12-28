import { Archive, Download, FolderOpen, Lock, Scale } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Facts, Section, When } from "@/components/crm/display";
import { attachedTo, fileSize } from "@/components/crm/document-parts";
import { ArchiveDocumentForm, DocumentHoldForm, DocumentVersionForm } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { getLabels } from "@/lib/company-names";
import { getDocument } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/**
 * One document: what it is and what it is attached to, its archive and legal hold state, every version of its file, and
 * the changes this caller may make (a new version, archive, a legal hold). RLS decides whether it shows at all.
 */
export default function DocumentPage({ params }: PageProps<"/[locale]/app/documents/[id]">) {
  return (
    <Page accent="documents">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <DocumentRecord params={params} />
      </Suspense>
    </Page>
  );
}

const badge = "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs";

async function DocumentRecord({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, d, crm, format] = await Promise.all([
    getDocument(id),
    getTranslations({ locale, namespace: "Documents" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { document: doc, mayAddVersion, mayArchive, mayHold } = data;
  // After the dynamic reads, so each render (including the one after a write) gives the forms a new start.
  const idempotencyKey = crypto.randomUUID();
  const target = attachedTo(doc, crm);
  const day = (value: string) => <time dateTime={value}>{format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" })}</time>;
  return (
    <>
      <PageHeader
        icon={FolderOpen}
        title={doc.title}
        description={
          <>
            <span className={`${badge} bg-mod/10 text-foreground`}>{codeLabel(crm, "documentType", doc.document_type_code)}</span>
            {doc.is_confidential ? (
              <span data-testid="document-confidential" className={badge}>
                <Lock aria-hidden className="size-3" />
                {d("confidential")}
              </span>
            ) : null}
            {doc.is_archived ? (
              <span data-testid="document-archived" className={badge}>
                <Archive aria-hidden className="size-3" />
                {d("archived")}
              </span>
            ) : null}
            {doc.legal_hold_active ? (
              <span data-testid="document-hold" className={`${badge} border-amber-600/40 text-amber-700 dark:text-amber-400`}>
                <Scale aria-hidden className="size-3" />
                {d("holdActive")}
              </span>
            ) : null}
          </>
        }
        actions={
          doc.current ? (
            <Button asChild variant="outline">
              {/* A plain link: the route answers with a redirect to a signed file link, never a page to prefetch. */}
              <a href={`/${locale}/app/documents/${doc.id}/file`}>
                <Download aria-hidden />
                {d("download")}
              </a>
            </Button>
          ) : null
        }
      >
        <BackLink href="/app/documents">{d("title")}</BackLink>
      </PageHeader>

      <Section id="details" title={d("details")}>
        <Facts
          items={[
            [d("type"), codeLabel(crm, "documentType", doc.document_type_code)],
            [d("attachedTo"), target ?? "—"],
            [d("expires"), doc.expires_at ? day(doc.expires_at) : "—"],
            [d("confidential"), doc.is_confidential ? d("yes") : d("no")],
            [d("created"), <When key="created" value={doc.created_at} format={format} />],
            [
              d("status"),
              doc.is_archived ? (
                <span key="status">
                  {d("archived")}
                  {doc.archived_at ? <> · <When value={doc.archived_at} format={format} /></> : null}
                  {doc.archive_reason ? <span className="block text-muted-foreground">{doc.archive_reason}</span> : null}
                </span>
              ) : (
                d("active")
              ),
            ],
            [
              d("hold"),
              doc.legal_hold_active ? (
                <span key="hold">
                  {d("holdActive")}
                  {doc.legal_hold_reason ? <span className="block text-muted-foreground">{doc.legal_hold_reason}</span> : null}
                </span>
              ) : (
                d("holdNone")
              ),
            ],
          ]}
        />
      </Section>

      <Section id="versions" title={d("versions")}>
        <Surface className="overflow-hidden">
          <ol className="divide-y" aria-label={d("versions")}>
            {doc.versions.map((v) => {
              const size = fileSize(format, v.file_size);
              return (
                <li key={v.id} data-testid="document-version" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-medium tabular-nums">{d("version", { number: v.version_number })}</span>
                    <bdi className="truncate">{v.file_name}</bdi>
                    {v.is_current ? <span className={`${badge} bg-mod/10 text-foreground`}>{d("current")}</span> : null}
                    {v.awaiting_file ? <span className={`${badge} text-muted-foreground`}>{d("notReceived")}</span> : null}
                  </div>
                  <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    {size ? <span>{size}</span> : null}
                    {v.uploader ? <span>{d("uploadedBy", { name: v.uploader.full_name })}</span> : null}
                    <When value={v.uploaded_at} format={format} />
                  </div>
                </li>
              );
            })}
          </ol>
        </Surface>
      </Section>

      {mayAddVersion || mayArchive || mayHold ? (
        <div className="flex flex-col gap-2">
          {mayAddVersion ? <DocumentVersionForm key={idempotencyKey} documentId={doc.id} idempotencyKey={idempotencyKey} /> : null}
          {mayHold ? <DocumentHoldForm key={`hold-${String(doc.legal_hold_active)}`} documentId={doc.id} active={doc.legal_hold_active} /> : null}
          {mayArchive ? <ArchiveDocumentForm documentId={doc.id} /> : null}
        </div>
      ) : null}
    </>
  );
}
