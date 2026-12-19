import { Disclosure } from "@/components/app/disclosure";
import type { TimelineEvent } from "@/lib/crm";
import { codeLabel, Empty, type Formatter, type Labels, When } from "./display";

/** The catalog a state change belongs to: approvals, then the entity's own status; null when none is known. */
function stateGroup(e: TimelineEvent) {
  if (e.event_type_code.startsWith("finance_approval_") || e.event_type_code.startsWith("approval_")) return "approvalStatus";
  return (
    { lead: "leadStatus", quotation: "quotationStatus", booking: "bookingStatus", booking_item: "bookingItemStatus", service_request: "serviceRequestStatus", complaint: "complaintStatus", conversation: "conversationStatus", invoice: "invoiceStatus", refund: "refundStatus" }[e.entity_type] ?? null
  );
}

/** A state in the reader's language, or null when it has no label (a raw code or an id is never shown). */
function stateLabel(t: Labels, group: string | null, code: string | null) {
  return group && code && t.has(`${group}.${code}`) ? t(`${group}.${code}`) : null;
}

/** The append-only event history, newest first, as the timeline functions and the events table return it under RLS. The
 * newest event shows; the earlier ones sit in one fold that keeps the reader's choice on this device (G17: records open
 * with their summary, details folded). */
export function Timeline({ t, format, events, actors }: { t: Labels; format: Formatter; events: TimelineEvent[]; actors: Map<string, string> }) {
  if (events.length === 0) return <Empty>{t("noEvents")}</Empty>;
  const [latest, ...earlier] = events;
  const row = (e: TimelineEvent) => {
    const actor = e.actor_user_id ? actors.get(e.actor_user_id) : undefined;
    const group = stateGroup(e);
    const from = stateLabel(t, group, e.previous_state);
    const to = stateLabel(t, group, e.new_state);
    return (
      <li
        key={e.seq}
        data-testid="timeline-event"
        data-event={e.event_type_code}
        className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-medium">{codeLabel(t, "event", e.event_type_code)}</span>
          <span className="text-xs text-muted-foreground">
            <When value={e.occurred_at} format={format} />
          </span>
        </div>
        {from && to && from !== to ? <span>{t("transition", { from, to })}</span> : null}
        {e.reason ? <span className="text-muted-foreground">{codeLabel(t, e.entity_type === "refund" ? "refundReason" : "closureReason", e.reason)}</span> : null}
        <span className="text-xs text-muted-foreground">{actor ? t("by", { name: actor }) : t("system")}</span>
      </li>
    );
  };
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col surface">{row(latest)}</ol>
      {earlier.length ? (
        <Disclosure title={t("earlierEvents", { count: earlier.length })} remember="timeline-earlier" className="shadow-none">
          <ol className="-m-4 flex flex-col">{earlier.map(row)}</ol>
        </Disclosure>
      ) : null}
    </div>
  );
}
