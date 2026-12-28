import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { FilterLinks } from "@/components/crm/filter-links";
import { DocumentForm } from "@/components/crm/write-forms";
import { getLabels } from "@/lib/company-names";
import { getDocumentOptions } from "@/lib/crm";
import { DOCUMENT_TARGETS, documentTarget } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/**
 * A new document (UPLOAD_DOCUMENT) on one kind of record, chosen by ?target (a booking by default); ?id preselects the
 * record, so a booking or supplier page can link straight here.
 */
export default function NewDocumentPage({ params, searchParams }: PageProps<"/[locale]/app/documents/new">) {
  return (
    <Page accent="documents" width="narrow">
      <Suspense fallback={<Busy className="h-96 surface" />}>
        <NewDocument params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function NewDocument({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const query = await searchParams;
  const target = documentTarget(query.target) ?? "booking";
  const [options, d, crm] = await Promise.all([getDocumentOptions(target), getTranslations({ locale, namespace: "Documents" }), getLabels(locale)]);
  const wanted = typeof query.id === "string" ? query.id : null;
  const selected = options.choices.some((c) => c.id === wanted) ? wanted : null;
  // After the dynamic reads, so each render (and each return after a success) is a new start for the replay check.
  const idempotencyKey = crypto.randomUUID();
  return (
    <>
      <PageHeader title={d("new")}>
        <BackLink href="/app/documents">{d("title")}</BackLink>
      </PageHeader>
      {options.mayUpload ? (
        <>
          <FilterLinks
            look="segmented"
            label={d("targetFilter")}
            pathname="/app/documents/new"
            options={DOCUMENT_TARGETS.map((k) => ({ key: k, label: d(`target.${k}`), query: { target: k === "booking" ? undefined : k }, current: target === k }))}
          />
          {options.choices.length ? (
            <DocumentForm key={`${target}-${idempotencyKey}`} idempotencyKey={idempotencyKey} options={{ target, types: options.types, choices: options.choices, selected }} />
          ) : (
            <Empty>{d(`none.${target}`)}</Empty>
          )}
        </>
      ) : (
        <Empty>{crm("write.error.denied")}</Empty>
      )}
    </>
  );
}
