import { Copy, FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { RecordBookings } from "@/components/crm/booking-list";
import { Busy } from "@/components/crm/busy";
import { CreditWarning } from "@/components/crm/credit-warning";
import { codeLabel, Facts, money, QuotationStatusBadge, Section, When } from "@/components/crm/display";
import { Letterhead, TotalInWords } from "@/components/crm/letterhead";
import { QuotationItemForm, QuotationLineForm, QuotationMoves, QuotationRenewal, UsePackageForm } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { getQuotation, getQuotationOptions, listPriceCaps, listTripPackages } from "@/lib/crm";
import { zonedDay } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

/** One quotation: who it is for, its items with the database's totals, and the moves this caller may make. */
export default function QuotationPage({ params, searchParams }: PageProps<"/[locale]/app/quotations/[id]">) {
  return (
    <Page accent="quotations">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Quotation params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Quotation({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale, id }, { line }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, allCaps, allPackages, q, crm, format] = await Promise.all([
    getQuotation(id),
    getQuotationOptions(),
    listPriceCaps(),
    listTripPackages(),
    getTranslations({ locale, namespace: "Quotations" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  // After the dynamic reads, so each render (including the one after an added item) gives the item form a new start.
  const since = new Date().toISOString();
  const { quotation, items } = data;
  const draft = quotation.quotation_status_code === "draft";
  const currency = quotation.currency_code ?? options.currency;
  // A draft's line is corrected in place of the add form, from its own link (?line=).
  const mayCorrect = draft && options.mayCreate;
  const correcting = mayCorrect ? items.find((item) => item.id === line) : undefined;
  const nameOf = (item: (typeof items)[number]) => [codeLabel(crm, "serviceType", item.service_type_code), item.description].filter(Boolean).join(" · ");
  const today = zonedDay(since);
  const offered = allPackages.filter((pack) => pack.is_active && pack.currency_code === currency);
  const caps = allCaps
    .filter((cap) => cap.currency_code === currency && cap.valid_from <= today && cap.valid_to >= today)
    .map((cap) => ({ service: cap.service_type_code, category: cap.program_category_code, amount: cap.cap_amount }));
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  return (
    <>
      <Letterhead kind="quotation" branchId={quotation.owner_branch_id} />
      <PageHeader icon={FileText} title={quotation.quotation_number} description={<QuotationStatusBadge t={crm} code={quotation.quotation_status_code} />}
        actions={
          <>
            {options.mayCreate && items.length ? (
              <Button asChild variant="outline" data-print="hide">
                <Link href={`/app/quotations/new?from=${quotation.id}${quotation.customer ? `&customer=${quotation.customer.id}` : ""}`}>
                  <Copy aria-hidden />
                  {q("copy")}
                </Link>
              </Button>
            ) : null}
            <PrintButton label={q("print")} />
          </>
        }
      >
        <BackLink href="/app/quotations">{q("title")}</BackLink>
      </PageHeader>
      {quotation.customer && ["draft", "sent"].includes(quotation.quotation_status_code) ? <CreditWarning customerId={quotation.customer.id} locale={locale} /> : null}

      <QuotationMoves key={quotation.quotation_status_code} quotationId={quotation.id} from={quotation.quotation_status_code} keys={[...options.keys]} hasItems={items.length > 0} />
      {quotation.quotation_status_code === "sent" && options.keys.has("SEND_QUOTATION") ? <QuotationRenewal key={quotation.valid_until} quotationId={quotation.id} /> : null}

      <Section id="details" title={q("details")}>
        <Facts
          items={[
            [q("customer"), quotation.customer ? link(`/app/customers/${quotation.customer.id}`, quotation.customer.full_name) : "—"],
            [q("lead"), <span key="lead" data-print="hide">{quotation.lead ? link(`/app/leads/${quotation.lead.id}`, quotation.lead.title) : q("noLead")}</span>],
            [q("total"), <span key="total" className="font-semibold tabular-nums">{money(format, quotation.total_amount, quotation.currency_code)}</span>],
            [q("validLabel"), <When key="valid" value={quotation.valid_until} format={format} fallback={q("noExpiry")} />],
            [q("owner"), quotation.owner?.full_name ?? "—"],
            [q("created"), <When key="created" value={quotation.created_at} format={format} />],
            ...(quotation.sent_at ? [[q("sentAt"), <When key="sent" value={quotation.sent_at} format={format} />] as [string, React.ReactNode]] : []),
            ...(quotation.accepted_at ? [[q("acceptedAt"), <When key="accepted" value={quotation.accepted_at} format={format} />] as [string, React.ReactNode]] : []),
            ...(quotation.rejected_at ? [[q("rejectedAt"), <When key="rejected" value={quotation.rejected_at} format={format} />] as [string, React.ReactNode]] : []),
            [q("updatedAt"), <span key="updated" data-print="hide"><When value={quotation.updated_at} format={format} /></span>],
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
                      <span className="font-medium">
                        {codeLabel(crm, "serviceType", item.service_type_code)}
                        {item.program_category_code ? ` · ${codeLabel(crm, "pilgrimageCategory", item.program_category_code) ?? item.program_category_code}` : null}
                      </span>
                      {item.description ? <p className="text-xs text-muted-foreground">{item.description}</p> : null}
                      {mayCorrect ? (
                        <Button asChild variant="outline" size="sm" className="mt-2 flex w-fit" data-print="hide">
                          <Link href={`/app/quotations/${quotation.id}?line=${item.id}#correct`} aria-label={q("correctNamed", { name: nameOf(item) })}>
                            {q("correct")}
                          </Link>
                        </Button>
                      ) : null}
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
          <p className="text-sm text-muted-foreground" data-print="hide">{q("itemsDraftOnly")}</p>
        ) : !options.mayCreate ? null : correcting ? (
          <QuotationLineForm key={correcting.id} quotationId={quotation.id} line={correcting} name={nameOf(correcting)} />
        ) : currency ? (
          <>
            <QuotationItemForm key={since} quotationId={quotation.id} since={since} services={options.services} categories={options.categories} caps={caps} currency={currency} />
            {offered.length > 0 ? (
              <UsePackageForm
                key={`use-${since}`}
                quotationId={quotation.id}
                linesSeen={items.length}
                packages={offered.map((pack) => ({ id: pack.id, name: pack.name, price: money(format, pack.price, pack.currency_code) ?? "", seen: pack.updated_at }))}
              />
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{q("noCurrency")}</p>
        )}
      </Section>

      <TotalInWords amount={quotation.total_amount} currency={quotation.currency_code} />

      {quotation.quotation_status_code === "accepted" ? (
        <div data-print="hide">
          <RecordBookings
            locale={locale}
            format={format}
            type="quotation"
            id={quotation.id}
            newQuery={quotation.customer ? { customer: quotation.customer.id, quotation: quotation.id } : null}
          />
        </div>
      ) : null}
    </>
  );
}
