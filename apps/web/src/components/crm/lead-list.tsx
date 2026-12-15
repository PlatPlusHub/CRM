import { Building2, CalendarClock, Tag, UserRound } from "lucide-react";
import { Surface } from "@/components/app/page";
import { Link } from "@/i18n/navigation";
import type { LeadRow } from "@/lib/crm";
import { codeLabel, Detail, type Formatter, type Labels, PriorityBadge, StatusBadge, When } from "./display";

/**
 * Leads as an inbox: one row per lead, the whole row opens it (the title link is stretched over the row, so there is
 * one tab stop and one accessible name per lead), and every detail stays on a phone, wrapping under the title
 * instead of hiding in columns. Each detail carries its label for screen readers, not only an icon.
 */
export function LeadList({ t, format, rows, showCustomer }: { t: Labels; format: Formatter; rows: LeadRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((lead) => {
          const customer = lead.customer?.full_name ?? lead.customer_name_snapshot;
          const service = codeLabel(t, "serviceType", lead.requested_service_type_code);
          return (
            <li
              key={lead.id}
              data-testid="lead-row"
              className="relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link href={`/app/leads/${lead.id}`} className="font-medium break-words outline-none after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                  <bdi>{lead.title}</bdi>
                </Link>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {showCustomer && customer ? (
                    <Detail icon={Building2} label={t("customer")}>
                      {customer}
                    </Detail>
                  ) : null}
                  {service ? (
                    <Detail icon={Tag} label={t("service")}>
                      {service}
                    </Detail>
                  ) : null}
                  <Detail icon={UserRound} label={t("assignee")}>
                    {lead.assignee?.full_name ?? t("unassigned")}
                  </Detail>
                  {lead.next_follow_up_at ? (
                    <Detail icon={CalendarClock} label={t("followUp")}>
                      <When value={lead.next_follow_up_at} format={format} />
                    </Detail>
                  ) : null}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <PriorityBadge t={t} code={lead.priority_code} />
                <StatusBadge t={t} code={lead.lead_status_code} />
              </div>
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}
