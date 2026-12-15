import { FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { RecordBookings } from "@/components/crm/booking-list";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Facts, money, QuotationStatusBadge, Section, When } from "@/components/crm/display";
import { QuotationItemForm, QuotationMoves } from "@/components/crm/write-forms";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getQuotation, getQuotationOptions } from "@/lib/crm";
import { requireStaff } from "@/lib/dal";

/** One quotation: who it is for, its items with the database's totals, and the moves this caller may make. */
export default function QuotationPage({ params }: PageProps<"/[locale]/app/quotations/[id]">) {
  return (
    <Page accent="quotations">
      <Suspense fallback={<Busy className="h-64 rounded-xl border bg-background" />}>
        <Quotation params={params} />
      </Suspense>
    </Page>
  );
}

async function Quotation({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, q, crm, format] = await Promise.all([
    getQuotation(id),
    getQuotationOptions(),
    getTranslations({ locale, namespace: "Quotations" }),
    getTranslations({ locale, namespace: "Crm" }),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  // After the dynamic reads, so each render (including the one after an added item) gives the item form a new start.
  const since = new Date().toISOString();
  const { quotation, items } = data;
  const draft = quotation.quotation_status_code === "draft";
  const currency = quotation.currency_code ?? options.currency;
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  return (
    <>
      <PageHeader icon={FileText} title={quotation.quotation_number} description={<QuotationStatusBadge t={crm} code={quotation.quotation_status_code} />}
        actions={<PrintButton label={q("print")} />}
      >
        <BackLink href="/app/quotations">{q("title")}</BackLink>
      </PageHeader>

      <QuotationMoves key={quotation.quotation_status_code} quotationId={quotation.id} from={quotation.quotation_status_code} keys={[...options.keys]} hasItems={items.length > 0} />

      <Section id="details" title={q("details")}>
        <Facts
          items={[
            [q("customer"), quotation.customer ? link(`/app/customers/${quotation.customer.id}`, quotation.customer.full_name) : "—"],
            [q("lead"), quotation.lead ? link(`/app/leads/${quotation.lead.id}`, quotation.lead.title) : q("noLead")],
            [q("total"), <span key="total" className="font-semibold tabular-nums">{money(format, quotation.total_amount, quotation.currency_code)}</span>],
            [q("validLabel"), <When key="valid" value={quotation.valid_until} format={format} fallback={q("noExpiry")} />],
            [q("owner"), quotation.owner?.full_name ?? "—"],
            [q("created"), <When key="created" value={quotation.created_at} format={format} />],
            ...(quotation.sent_at ? [[q("sentAt"), <When key="sent" value={quotation.sent_at} format={format} />] as [string, React.ReactNode]] : []),
            ...(quotation.accepted_at ? [[q("acceptedAt"), <When key="accepted" value={quotation.accepted_at} format={format} />] as [string, React.ReactNode]] : []),
            ...(quotation.rejected_at ? [[q("rejectedAt"), <When key="rejected" value={quotation.rejected_at} format={format} />] as [string, React.ReactNode]] : []),
            [q("updatedAt"), <When key="updated" value={quotation.updated_at} format={format} />],
          ]}
        />
      </Section>

      <Section id="items" title={q("items")}>
        {items.length ? (
          <Surface className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{q("service")}</TableHead>
                  <TableHead className="text-end">{q("quantity")}</TableHead>
                  <TableHead className="hidden text-end sm:table-cell">{q("unitPriceLabel")}</TableHead>
                  <TableHead className="text-end">{q("lineTotal")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id} data-testid="quotation-item">
                    <TableCell className="max-w-72 whitespace-normal">
                      <span className="font-medium">{codeLabel(crm, "serviceType", item.service_type_code)}</span>
                      {item.description ? <p className="text-xs text-muted-foreground">{item.description}</p> : null}
                    </TableCell>
                    <TableCell className="text-end tabular-nums">{format.number(item.quantity)}</TableCell>
                    <TableCell className="hidden text-end tabular-nums sm:table-cell">{money(format, item.unit_price, item.currency_code)}</TableCell>
                    <TableCell className="text-end font-medium tabular-nums">{money(format, item.total_amount, item.currency_code)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Surface>
        ) : (
          <p className="text-sm text-muted-foreground">{q("noItems")}</p>
        )}
        {!draft ? (
          <p className="text-sm text-muted-foreground">{q("itemsDraftOnly")}</p>
        ) : !options.mayCreate ? null : currency ? (
          <QuotationItemForm key={since} quotationId={quotation.id} since={since} services={options.services} currency={currency} />
        ) : (
          <p className="text-sm text-muted-foreground">{q("noCurrency")}</p>
        )}
      </Section>

      {quotation.quotation_status_code === "accepted" ? (
        <RecordBookings
          locale={locale}
          format={format}
          type="quotation"
          id={quotation.id}
          newQuery={quotation.customer ? { customer: quotation.customer.id, quotation: quotation.id } : null}
        />
      ) : null}
    </>
  );
}
