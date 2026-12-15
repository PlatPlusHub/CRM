import { Building2, CalendarClock, FileText, Plus, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Surface } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getQuotationOptions, listQuotations, type QuotationRow } from "@/lib/crm";
import { Detail, Empty, type Formatter, type Labels, money, QuotationStatusBadge, Section, When } from "./display";

/**
 * Quotations as an inbox, like the leads: the number opens the quotation (stretched over the row, one tab stop per
 * quotation), and the customer, owner, end date and total wrap under it on a phone instead of hiding in columns.
 */
export function QuotationList({ q, crm, format, rows, showCustomer }: { q: Labels; crm: Labels; format: Formatter; rows: QuotationRow[]; showCustomer: boolean }) {
  return (
    <Surface className="overflow-hidden">
      <ul className="divide-y">
        {rows.map((row) => (
          <li
            key={row.id}
            data-testid="quotation-row"
            className="relative flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset sm:flex-row sm:items-center sm:gap-4 md:px-5"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/app/quotations/${row.id}`} className="font-medium tabular-nums outline-none after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                <bdi dir="ltr">{row.quotation_number}</bdi>
              </Link>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {showCustomer && row.customer ? (
                  <Detail icon={Building2} label={q("customer")}>
                    {row.customer.full_name}
                  </Detail>
                ) : null}
                {row.owner ? (
                  <Detail icon={UserRound} label={q("owner")}>
                    {row.owner.full_name}
                  </Detail>
                ) : null}
                <Detail icon={CalendarClock} label={q("validLabel")}>
                  <When value={row.valid_until} format={format} fallback={q("noExpiry")} />
                </Detail>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <span className="text-sm font-semibold tabular-nums">
                <span className="sr-only">{q("total")}: </span>
                {money(format, row.total_amount, row.currency_code)}
              </span>
              <QuotationStatusBadge t={crm} code={row.quotation_status_code} />
            </div>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

/**
 * A lead's or a customer's quotations on its page, newest first (the first page; the full list filters by status), with
 * a link to quote that customer when the caller holds CREATE_QUOTATION. A lead with no customer yet cannot be quoted.
 */
export async function RecordQuotations({ locale, format, type, id, customerId }: { locale: string; format: Formatter; type: "lead" | "customer"; id: string; customerId: string | null }) {
  const [{ rows, total }, options, q, crm] = await Promise.all([
    listQuotations({ status: null, page: 1, ...(type === "lead" ? { leadId: id } : { customerId: id }) }),
    getQuotationOptions(),
    getTranslations({ locale, namespace: "Quotations" }),
    getTranslations({ locale, namespace: "Crm" }),
  ]);
  const query = new URLSearchParams(customerId ? { customer: customerId, ...(type === "lead" ? { lead: id } : {}) } : {});
  const quote =
    options.mayCreate && customerId ? (
      <Button asChild variant="outline" size="sm">
        <Link href={`/app/quotations/new?${query}`}>
          <Plus aria-hidden />
          {q("new")}
        </Link>
      </Button>
    ) : null;
  return (
    <Section id="quotations" title={q("title")}>
      {rows.length ? (
        <>
          <QuotationList q={q} crm={crm} format={format} rows={rows} showCustomer={false} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{q("count", { count: total })}</p>
            {quote}
          </div>
        </>
      ) : (
        <Empty icon={FileText} action={quote}>
          {q("noneHere")}
        </Empty>
      )}
    </Section>
  );
}
