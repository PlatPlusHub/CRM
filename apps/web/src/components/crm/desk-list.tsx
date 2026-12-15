import { Building2, CalendarClock, LifeBuoy, MessageSquareWarning, MessagesSquare, Plus, Radio, Tag, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Surface } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { type ComplaintRow, type ConversationRow, getDeskOptions, listComplaints, listConversations, listServiceRequests, type ServiceRequestRow } from "@/lib/crm";
import { codeLabel, DeskStatusBadge, Detail, Empty, type Formatter, type Labels, Section, SeverityBadge, When } from "./display";

// FE-6: the service desk's lists, in the leads' and quotations' inbox style: the title opens the record (stretched over
// the row, one tab stop each), and the customer, owner and date wrap under it on a phone instead of hiding in columns.

const ROW =
  "relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5";
const OPEN = "font-medium outline-none after:absolute after:inset-0 hover:underline hover:underline-offset-4";
const DETAILS = "flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground";

function Party({ t, label, name }: { t: Labels; label: string; name: string | null | undefined }) {
  return name ? (
    <Detail icon={Building2} label={t(label)}>
      {name}
    </Detail>
  ) : null;
}

function Owner({ t, name }: { t: Labels; name: string | null | undefined }) {
  return name ? (
    <Detail icon={UserRound} label={t("owner")}>
      {name}
    </Detail>
  ) : null;
}

export function ServiceRequestList({ t, crm, format, rows, showCustomer }: { t: Labels; crm: Labels; format: Formatter; rows: ServiceRequestRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} data-testid="service-request-row" className={ROW}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/app/service-requests/${row.id}`} className={OPEN}>
                <bdi>{row.title}</bdi>
              </Link>
              <p className={DETAILS}>
                {showCustomer ? <Party t={t} label="customer" name={row.customer?.full_name} /> : null}
                <Detail icon={Tag} label={t("type")}>
                  {codeLabel(crm, "serviceRequestType", row.service_request_type_code)}
                </Detail>
                <Owner t={t} name={row.owner?.full_name} />
                <Detail icon={CalendarClock} label={t("requestedAt")}>
                  <When value={row.requested_at ?? row.created_at} format={format} />
                </Detail>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <SeverityBadge t={crm} group="serviceRequestSeverity" code={row.service_request_severity_code} />
              <DeskStatusBadge t={crm} group="serviceRequestStatus" code={row.service_request_status_code} />
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

export function ComplaintList({ t, crm, format, rows, showCustomer }: { t: Labels; crm: Labels; format: Formatter; rows: ComplaintRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} data-testid="complaint-row" className={ROW}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/app/complaints/${row.id}`} className={OPEN}>
                <bdi>{row.title}</bdi>
              </Link>
              <p className={DETAILS}>
                {showCustomer ? <Party t={t} label="customer" name={row.customer?.full_name} /> : null}
                <Detail icon={Tag} label={t("category")}>
                  {codeLabel(crm, "complaintCategory", row.complaint_category_code)}
                </Detail>
                <Owner t={t} name={row.owner?.full_name} />
                <Detail icon={CalendarClock} label={t("created")}>
                  <When value={row.created_at} format={format} />
                </Detail>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <SeverityBadge t={crm} group="complaintSeverity" code={row.complaint_severity_code} />
              <DeskStatusBadge t={crm} group="complaintStatus" code={row.complaint_status_code} />
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

/** A conversation has no title: it opens by its customer (or "no customer yet") and shows its channel beside it. */
export function ConversationList({ t, crm, format, rows, showCustomer }: { t: Labels; crm: Labels; format: Formatter; rows: ConversationRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} data-testid="conversation-row" className={ROW}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/app/conversations/${row.id}`} className={OPEN}>
                {showCustomer && row.customer ? <bdi>{row.customer.full_name}</bdi> : codeLabel(crm, "channel", row.channel_code)}
                {showCustomer && !row.customer ? <span className="text-muted-foreground"> · {t("noCustomer")}</span> : null}
              </Link>
              <p className={DETAILS}>
                {showCustomer ? (
                  <Detail icon={Radio} label={t("channel")}>
                    {codeLabel(crm, "channel", row.channel_code)}
                  </Detail>
                ) : null}
                <Owner t={t} name={row.owner?.full_name} />
                <Detail icon={CalendarClock} label={t("updatedAt")}>
                  <When value={row.updated_at ?? row.started_at} format={format} />
                </Detail>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <DeskStatusBadge t={crm} group="conversationStatus" code={row.conversation_status_code} />
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

const KINDS = {
  service_requests: { ns: "ServiceRequests", path: "/app/service-requests", icon: LifeBuoy, id: "service-requests" },
  complaints: { ns: "Complaints", path: "/app/complaints", icon: MessageSquareWarning, id: "complaints" },
  conversations: { ns: "Conversations", path: "/app/conversations", icon: MessagesSquare, id: "conversations" },
} as const;

/**
 * A customer's service requests, complaints or conversations on its page, newest first (the first page; the full list
 * filters by status), with a link to open a new one for that customer when the caller holds the key for it.
 */
export async function RecordDesk({ locale, format, kind, customerId }: { locale: string; format: Formatter; kind: keyof typeof KINDS; customerId: string }) {
  const k = KINDS[kind];
  const read =
    kind === "service_requests"
      ? listServiceRequests({ status: null, page: 1, customerId })
      : kind === "complaints"
        ? listComplaints({ status: null, page: 1, customerId })
        : listConversations({ status: null, page: 1, customerId });
  const [{ rows, total }, options, t, crm] = await Promise.all([read, getDeskOptions(), getTranslations({ locale, namespace: k.ns }), getTranslations({ locale, namespace: "Crm" })]);
  const may = kind === "service_requests" ? options.mayFileRequest : kind === "complaints" ? options.mayFileComplaint : options.mayConverse;
  const add = may ? (
    <Button asChild variant="outline" size="sm">
      <Link href={`${k.path}/new?customer=${customerId}`}>
        <Plus aria-hidden />
        {t("new")}
      </Link>
    </Button>
  ) : null;
  const list =
    kind === "service_requests" ? (
      <ServiceRequestList t={t} crm={crm} format={format} rows={rows as ServiceRequestRow[]} showCustomer={false} />
    ) : kind === "complaints" ? (
      <ComplaintList t={t} crm={crm} format={format} rows={rows as ComplaintRow[]} showCustomer={false} />
    ) : (
      <ConversationList t={t} crm={crm} format={format} rows={rows as ConversationRow[]} showCustomer={false} />
    );
  return (
    <Section id={k.id} title={t("title")}>
      {rows.length ? (
        <>
          {list}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{t("count", { count: total })}</p>
            {add}
          </div>
        </>
      ) : (
        <Empty icon={k.icon} action={add}>
          {t("noneHere")}
        </Empty>
      )}
    </Section>
  );
}
