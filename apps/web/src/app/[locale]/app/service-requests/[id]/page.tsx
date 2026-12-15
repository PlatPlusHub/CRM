import { LifeBuoy } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { ServiceRequestMoves } from "@/components/crm/desk-forms";
import { codeLabel, DeskStatusBadge, Facts, Section, SeverityBadge, When } from "@/components/crm/display";
import { Timeline } from "@/components/crm/timeline";
import { Link } from "@/i18n/navigation";
import { getDeskOptions, getServiceRequest } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** One service request: who it is for, what was asked, the moves this caller may make and its history. */
export default function ServiceRequestPage({ params }: PageProps<"/[locale]/app/service-requests/[id]">) {
  return (
    <Page accent="service">
      <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
        <ServiceRequest params={params} />
      </Suspense>
    </Page>
  );
}

async function ServiceRequest({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, t, crm, format] = await Promise.all([
    getServiceRequest(id),
    getDeskOptions(),
    getTranslations({ locale, namespace: "ServiceRequests" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { request, timeline, actors } = data;
  const status = request.service_request_status_code;
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  const optional = (when: unknown, label: string, node: React.ReactNode) => (when ? [[label, node] as [string, React.ReactNode]] : []);
  return (
    <>
      <PageHeader
        icon={LifeBuoy}
        title={request.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <SeverityBadge t={crm} group="serviceRequestSeverity" code={request.service_request_severity_code} />
            <DeskStatusBadge t={crm} group="serviceRequestStatus" code={status} />
          </span>
        }
      >
        <BackLink href="/app/service-requests">{t("title")}</BackLink>
      </PageHeader>

      <ServiceRequestMoves key={status} id={request.id} from={status} mayMove={options.keys.has("RESOLVE_SERVICE_REQUEST")} />

      <Section id="details" title={t("details")}>
        <Facts
          items={[
            [t("customer"),request.customer ? link(`/app/customers/${request.customer.id}`, request.customer.full_name) : "—"],
            [t("type"), codeLabel(crm, "serviceRequestType", request.service_request_type_code)],
            ...optional(request.booking, t("bookingFact"), request.booking ? link(`/app/bookings/${request.booking.id}`, request.booking.booking_reference ?? request.booking.title) : null),
            ...optional(request.description, t("descriptionFact"), <span key="description" className="whitespace-pre-wrap">{request.description}</span>),
            ...optional(request.branch, t("branch"), request.branch?.name),
            ...optional(request.department, t("department"), request.department?.name),
            [t("owner"), request.owner?.full_name ?? "—"],
            ...optional(request.author, t("loggedBy"), request.author?.full_name),
            [t("requestedAt"), <When key="requested" value={request.requested_at ?? request.created_at} format={format} />],
            ...optional(request.resolved_at, t("resolvedAt"), <When key="resolved" value={request.resolved_at} format={format} />),
            [t("updatedAt"), <When key="updated" value={request.updated_at} format={format} />],
          ]}
        />
      </Section>

      <Section id="timeline" title={crm("timeline")}>
        <Timeline t={crm} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}
