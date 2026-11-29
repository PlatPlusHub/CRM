import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import type { LeadRow } from "@/lib/crm";
import { codeLabel, type Formatter, type Labels, PriorityBadge, StatusBadge, When } from "./display";

/** Leads as a table; the title links to the lead, and the less needed columns give way on a phone. */
export function LeadTable({ t, format, rows, showCustomer }: { t: Labels; format: Formatter; rows: LeadRow[]; showCustomer: boolean }) {
  return (
    <div className="rounded-lg border bg-background">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("lead")}</TableHead>
            {showCustomer ? <TableHead className="hidden sm:table-cell">{t("customer")}</TableHead> : null}
            <TableHead>{t("status")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("priority")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("assignee")}</TableHead>
            <TableHead className="hidden lg:table-cell">{t("followUp")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((lead) => (
            <TableRow key={lead.id} data-testid="lead-row">
              <TableCell className="max-w-56 whitespace-normal">
                <Link href={`/app/leads/${lead.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                  {lead.title}
                </Link>
                <p className="text-xs text-muted-foreground">{codeLabel(t, "serviceType", lead.requested_service_type_code)}</p>
              </TableCell>
              {showCustomer ? (
                <TableCell className="hidden sm:table-cell">{lead.customer?.full_name ?? lead.customer_name_snapshot ?? "—"}</TableCell>
              ) : null}
              <TableCell>
                <StatusBadge t={t} code={lead.lead_status_code} />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <PriorityBadge t={t} code={lead.priority_code} />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {lead.assignee?.full_name ?? <span className="text-muted-foreground">{t("unassigned")}</span>}
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <When value={lead.next_follow_up_at} format={format} fallback="—" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
