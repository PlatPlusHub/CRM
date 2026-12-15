import { MessageSquareWarning } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ComplaintMoves } from "@/components/crm/desk-forms";
import { codeLabel, DeskStatusBadge, Facts, Section, SeverityBadge, When } from "@/components/crm/display";
import { Timeline } from "@/components/crm/timeline";
import { Link } from "@/i18n/navigation";
import { getComplaint, getDeskOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** One complaint: who complained and about what, how it was resolved, the moves this caller may make and its history. */
export default function ComplaintPage({ params }: PageProps<"/[locale]/app/complaints/[id]">) {
  return (
    <Page accent="service">
      <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
        <Complaint params={params} />
      </Suspense>
    </Page>
  );
}

async function Complaint({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, t, crm, format] = await Promise.all([
    getComplaint(id),
    getDeskOptions(),
    getTranslations({ locale, namespace: "Complaints" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { complaint, timeline, actors } = data;
  const status = complaint.complaint_status_code;
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  const optional = (when: unknown, label: string, node: React.ReactNode) => (when ? [[label, node] as [string, React.ReactNode]] : []);
  return (
    <>
      <PageHeader
        icon={MessageSquareWarning}
        title={complaint.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <SeverityBadge t={crm} group="complaintSeverity" code={complaint.complaint_severity_code} />
            <DeskStatusBadge t={crm} group="complaintStatus" code={status} />
          </span>
        }
      >
        <BackLink href="/app/complaints">{t("title")}</BackLink>
      </PageHeader>

      <ComplaintMoves key={status} id={complaint.id} from={status} mayMove={options.keys.has("RESOLVE_COMPLAINT")} />

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("customer"), complaint.customer ? link(`/app/customers/${complaint.customer.id}`, complaint.customer.full_name) : "—"],
            [t("category"), codeLabel(crm, "complaintCategory", complaint.complaint_category_code)],
            ...optional(complaint.booking, t("bookingFact"), complaint.booking ? link(`/app/bookings/${complaint.booking.id}`, complaint.booking.booking_reference ?? complaint.booking.title) : null),
            ...optional(complaint.description, t("descriptionFact"), <span key="description" className="whitespace-pre-wrap">{complaint.description}</span>),
            ...optional(complaint.resolution_notes, t("resolution"), <span key="resolution" className="whitespace-pre-wrap">{complaint.resolution_notes}</span>),
            ...optional(complaint.branch, t("branch"), complaint.branch?.name),
            ...optional(complaint.department, t("department"), complaint.department?.name),
            [t("owner"), complaint.owner?.full_name ?? "—"],
            ...optional(complaint.author, t("loggedBy"), complaint.author?.full_name),
            [t("created"), <When key="created" value={complaint.created_at} format={format} />],
            ...optional(complaint.resolved_at, t("resolvedAt"), <When key="resolved" value={complaint.resolved_at} format={format} />),
            ...optional(complaint.closed_at, t("closedAt"), <When key="closed" value={complaint.closed_at} format={format} />),
            [t("updatedAt"), <When key="updated" value={complaint.updated_at} format={format} />],
          ]}
        />
      </Section>

      <Section id="timeline" title={crm("timeline")}>
        <Timeline t={crm} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}
