import { ChevronDown, Map as MapIcon, Package, Plane, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BackLink, Page, PageHeader, Surface } from "@/components/app/page";
import { PrintButton } from "@/components/app/print-button";
import { destination, tripDays } from "@/components/crm/booking-list";
import { InstalmentPlanForm, SettlementForm } from "@/components/crm/booking-money-forms";
import { byService, CLOSED_ITEM, SERVICE_ICON } from "@/components/crm/booking-services";
import { Busy } from "@/components/crm/busy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditWarning } from "@/components/crm/credit-warning";
import { BookingItemStatusBadge, BookingStatusBadge, codeLabel, Facts, FinanceStatusBadge, Ltr, money, Section, When } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { NUMBER } from "@/components/crm/profit";
import {
  BookingItemForm,
  BookingItemMoves,
  BookingMoves,
  FinanceRequestForm,
  FinanceReviewForm,
  FinanceWithdrawForm,
  InternalLinkForm,
  ItemCostForm,
  ManifestForm,
  PassengerForm,
  QuotationLinesForm,
  ReassignItemForm,
  ServiceDetails,
} from "@/components/crm/write-forms";
import { DepartureChecklist } from "@/components/crm/departure-checklist";
import { ReadinessBadge } from "@/components/crm/readiness";
import { TripLinkSection } from "@/components/crm/trip-link-section";
import { WhatsApp, type WhatsAppMessage } from "@/components/crm/whatsapp";
import { Timeline } from "@/components/crm/timeline";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import {
  bookingMoves,
  getBooking,
  getBookingMessageNumber,
  getBookingOptions,
  getBookingReadiness,
  getBookingTimeline,
  getCancellationSettlement,
  getCustomerPassengers,
  getMissingQuotationLines,
  getPaymentSchedule,
  getServiceDetails,
  getWorkingTripLinks,
} from "@/lib/crm";
import { getLabels } from "@/lib/company-names";
import { priceMoved, priceSeen } from "@/lib/crm-forms";
import { BOOKING_ITEM_MOVES, BOOKING_MOVES, zonedDay } from "@/lib/crm-params";
import { getStaff, requireStaff } from "@/lib/dal";

/** Booking and item states that take no new lines or travellers, as create_booking_item and link_passenger_to_booking_item refuse them. */
const CLOSED_BOOKING = new Set(["completed", "cancelled"]);
/** Bookings that will not travel, or have: nothing is left to do before a departure. */
const NO_DEPARTURE = new Set([...CLOSED_BOOKING, "void", "refunded"]);
/** Where the customer can be told the trip is agreed. */
const SOLD = new Set(["confirmed", "in_progress", "issued"]);

/** One booking: who and where it is for, its service lines with their travellers, and the moves this caller may make. */
export default function BookingPage({ params }: PageProps<"/[locale]/app/bookings/[id]">) {
  return (
    <Page accent="bookings">
      <Suspense fallback={<Busy className="h-64 surface" />}>
        <Booking params={params} />
      </Suspense>
    </Page>
  );
}

async function Booking({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [data, options, b, crm, format] = await Promise.all([
    getBooking(id),
    getBookingOptions(locale),
    getTranslations({ locale, namespace: "Bookings" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  if (!data) notFound();
  const { booking, items } = data;
  const open = !CLOSED_BOOKING.has(booking.booking_status_code);
  const departs = !NO_DEPARTURE.has(booking.booking_status_code);
  const mayShare = options.keys.has("SHARE_TRIP_LINK");
  const [passengers, { timeline, actors }, serviceDetails, schedule, settled, { light, checks }, missing, me, links, chat] = await Promise.all([
    (options.mayAddItem || options.mayCorrectManifest) && open && booking.customer ? getCustomerPassengers(booking.customer.id) : Promise.resolve([]),
    getBookingTimeline(booking.id, items.map((i) => i.id)),
    getServiceDetails(items.map((i) => i.id)),
    getPaymentSchedule(booking.id),
    items.some((i) => CLOSED_ITEM.has(i.base_status_code)) ? getCancellationSettlement(booking.id) : Promise.resolve([]),
    // A booking that will not depart any more has no light and no checklist.
    departs ? getBookingReadiness(booking.id) : { light: undefined, checks: [] },
    open && options.mayAddItem && booking.quotation ? getMissingQuotationLines(booking.id, booking.quotation.id) : Promise.resolve([]),
    getStaff(),
    mayShare ? getWorkingTripLinks(booking.id) : Promise.resolve([]),
    // The texts speak of this customer's trip: the database gives no number that is another customer's too.
    booking.customer ? getBookingMessageNumber(booking.id, booking.customer.id) : Promise.resolve(null),
  ]);
  // The saved WhatsApp texts that fit where the booking stands; a closed booking keeps only the greeting.
  const about = { name: booking.customer?.full_name ?? "", reference: booking.booking_reference };
  const messages: WhatsAppMessage[] = !open
    ? [["hello", { name: about.name }]]
    : [...(SOLD.has(booking.booking_status_code) ? ([["confirmed", about]] as const) : []), ["payment", about], ["documents", about], ["departure", about]];
  // The booking's price per currency, as create_instalment_plan sums it, less the currencies already invoiced.
  const prices = new Map<string, number>();
  for (const i of items) if (!CLOSED_ITEM.has(i.base_status_code)) prices.set(i.currency_code, (prices.get(i.currency_code) ?? 0) + Number(i.selling_amount));
  const invoiced = new Set(schedule.map((r) => r.currency_code));
  const toPlan =
    options.mayPlanInstalments && booking.customer && booking.booking_status_code !== "cancelled"
      ? [...prices].flatMap(([currency, sum]) => (sum > 0 && !invoiced.has(currency) ? [{ currency, price: Math.round(sum * 100) / 100 }] : []))
      : [];
  const settleable = (item: (typeof items)[number]) => ({
    id: item.id,
    selling: Number(item.selling_amount),
    cost: item.cost_amount === null ? null : Number(item.cost_amount),
    currency: item.currency_code,
    supplier: item.supplier?.name ?? null,
  });
  // Services typed by hand may be the quotation's own, booked before their lines: the database then asks which lines to add.
  const typed = items.some((i) => !i.quotation_item && i.base_status_code !== "cancelled");
  // After the dynamic reads, so each render (including the one after a write) gives the forms a new start.
  const since = new Date().toISOString();
  const status = booking.booking_status_code;
  const place = destination(locale, booking.destination_city, booking.destination_country_code);
  const unit = [booking.branch?.name, booking.department?.name].filter(Boolean).join(" · ");
  const link = (href: string, text: string) => (
    <Link href={href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
      {text}
    </Link>
  );
  const optional = (when: unknown, label: string, node: React.ReactNode) => (when ? [[label, node] as [string, React.ReactNode]] : []);
  return (
    <>
      <PageHeader icon={Plane} title={booking.booking_reference} description={
          <>
            <BookingStatusBadge t={crm} code={status} />
            <ReadinessBadge b={b} light={light} />
          </>
        } actions={
          <>
            <WhatsApp locale={locale} phone={chat} messages={messages} />
            {status !== "cancelled" && items.some((i) => !CLOSED_ITEM.has(i.base_status_code)) ? (
              <Button asChild variant="outline" data-print="hide">
                <Link href={`/app/bookings/${booking.id}/itinerary`}>
                  <MapIcon aria-hidden />
                  {b("itinerary.title")}
                </Link>
              </Button>
            ) : null}
            <PrintButton label={b("print")} />
          </>
        }
      >
        <BackLink href="/app/bookings">{b("title")}</BackLink>
      </PageHeader>
      {open && booking.customer ? <CreditWarning customerId={booking.customer.id} locale={locale} /> : null}

      <BookingMoves key={status} bookingId={booking.id} from={status} moves={bookingMoves(options.keys, status, BOOKING_MOVES)} />

      <Section id="details" title={b("details")}>
        <Facts
          items={[
            [b("bookingTitle"), booking.title],
            [b("customer"), booking.customer ? link(`/app/customers/${booking.customer.id}`, booking.customer.full_name) : "—"],
            [b("quotation"), booking.quotation ? link(`/app/quotations/${booking.quotation.id}`, booking.quotation.quotation_number) : b("noQuotation")],
            [b("lead"), booking.lead ? link(`/app/leads/${booking.lead.id}`, booking.lead.title) : b("noLead")],
            [b("trip"), tripDays(format, booking.travel_start_date, booking.travel_end_date, b("noDates"))],
            [b("destination"), place ?? "—"],
            ...optional(unit, crm("department"), unit),
            [b("owner"), booking.owner?.full_name ?? "—"],
            [b("created"), <When key="created" value={booking.created_at} format={format} />],
            ...optional(booking.completed_at, b("completedAt"), <When key="completed" value={booking.completed_at} format={format} />),
            ...optional(booking.cancelled_at, b("cancelledAt"), <When key="cancelled" value={booking.cancelled_at} format={format} />),
            [b("updatedAt"), <When key="updated" value={booking.updated_at} format={format} />],
          ]}
        />
      </Section>

      {departs ? <DepartureChecklist locale={locale} checks={checks} /> : null}

      {mayShare && (departs || links.length) ? (
        <TripLinkSection locale={locale} bookingId={booking.id} links={links} mayMake={departs} customer={about.name} phone={chat} now={since} />
      ) : null}

      <Section id="items" title={b("items")}>
        {items.length ? (
          <div className="flex flex-col gap-4">
            {byService(items).map(([service, group]) => {
              const Icon = SERVICE_ICON[service] ?? Package;
              return (
                <details key={service} open data-testid="service-group" data-service={service} className="group/service">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-1 font-medium outline-none select-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                    <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    {codeLabel(crm, "serviceType", service)}
                    <Badge variant="secondary" className="tabular-nums">
                      {format.number(group.length)}
                    </Badge>
                    <ChevronDown aria-hidden className="ms-auto size-4 text-muted-foreground transition-transform group-open/service:rotate-180" />
                  </summary>
                  <ul className="mt-3 flex flex-col gap-3">
                    {group.map((item) => {
                      const itemOpen = open && !CLOSED_ITEM.has(item.base_status_code);
                      const mine = !!me && [item.owner?.id, item.sales_owner?.id, item.operational_owner?.id].includes(me.id);
                      const mayCost = options.mayEnterCost && !item.cost_locked_at && (mine || options.keys.has("VIEW_ALL_BRANCHES"));
                      const maySupply = options.mayAssignSupplier && options.suppliers.length > 0;
                      const travellers = item.travellers.flatMap((t) => (t.passenger ? [t.passenger] : []));
                      const linked = new Set(travellers.map((p) => p.id));
                      const pendingApproval = item.approvals.find((a) => a.approval_status_code === "pending");
                      const moved = !!pendingApproval && priceMoved(item, pendingApproval);
                      return (
                        <li key={item.id} data-testid="booking-item">
                          <Surface className="flex flex-col gap-4 p-4 md:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-medium">{codeLabel(crm, "serviceType", item.service_type_code)}</h3>
                              <BookingItemStatusBadge t={crm} code={item.base_status_code} />
                            </div>
                            <Facts
                              items={[
                                ...optional(item.cost_amount !== null, b("costLabel"), <span key="cost" data-print="hide" className="tabular-nums">{money(format, item.cost_amount, item.currency_code)}</span>),
                                [b("sellingLabel"), <span key="selling" className="font-semibold tabular-nums">{money(format, item.selling_amount, item.currency_code)}</span>],
                                ...optional(item.profit !== null, b("profitLabel"), <span key="profit" data-print="hide" className="tabular-nums">{money(format, item.profit, item.currency_code)}</span>),
                                [b("supplier"), item.supplier?.name ?? b("noSupplier")],
                                ...optional(
                                  item.quotation_item,
                                  b("fromQuotation"),
                                  item.quotation_item?.description || codeLabel(crm, "serviceType", item.quotation_item?.service_type_code),
                                ),
                                ...optional(item.finance_approval_required, b("financeLabel"), <span key="finance" data-print="hide">{codeLabel(crm, "approvalStatus", item.finance_approval_status_code ?? "pending")}</span>),
                                ...optional(item.cancellation_reason_code, b("cancellationReason"), codeLabel(crm, "cancellationReason", item.cancellation_reason_code ?? "")),
                                ...optional(item.owner, b("owner"), item.owner?.full_name),
                                ...optional(item.sales_owner, b("salesOwner"), item.sales_owner?.full_name),
                                ...optional(item.operational_owner, b("operationalOwner"), item.operational_owner?.full_name),
                              ]}
                            />
                            <div className="flex flex-col gap-2">
                              <h4 className="text-sm font-medium text-muted-foreground">{b("travellers")}</h4>
                              {travellers.length ? (
                                <ul className="flex flex-wrap gap-2" aria-label={b("travellers")}>
                                  {travellers.map((p) => (
                                    <li key={p.id} data-testid="traveller" className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-sm">
                                      <UserRound aria-hidden className="size-3.5 text-muted-foreground" />
                                      {p.full_name}
                                      {p.passenger_type_code ? <span className="text-xs text-muted-foreground">· {codeLabel(crm, "passengerType", p.passenger_type_code)}</span> : null}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-sm text-muted-foreground">{b("noTravellers")}</p>
                              )}
                            </div>
                            {options.mayMoveItem ? (
                              <BookingItemMoves
                                key={item.base_status_code}
                                bookingId={booking.id}
                                itemId={item.id}
                                from={item.base_status_code}
                                reasons={options.cancellationReasons}
                                waitsForFinance={item.finance_approval_required && item.finance_approval_status_code !== "approved"}
                              />
                            ) : null}
                            {options.mayAddItem && itemOpen && booking.customer ? (
                              <PassengerForm
                                key={since}
                                bookingId={booking.id}
                                itemId={item.id}
                                customerId={booking.customer.id}
                                since={since}
                                options={{ passengers: passengers.filter((p) => !linked.has(p.id)), types: options.passengerTypes, countries: options.countries }}
                              />
                            ) : null}
                            <ServiceDetails
                              key={`details-${since}`}
                              bookingId={booking.id}
                              itemId={item.id}
                              serviceType={item.service_type_code}
                              since={since}
                              details={serviceDetails.get(item.id) ?? []}
                              options={{ countries: options.countries, catalogs: options.detailCatalogs, travellers }}
                              mayEdit={options.mayAddItem && itemOpen}
                            />
                            {item.links.length || item.approvals.length ? <ItemHistory item={item} b={b} crm={crm} format={format} /> : null}
                            <div className="flex flex-col gap-2">
                              {itemOpen && (mayCost || maySupply) ? (
                                <ItemCostForm
                                  key={`${item.id}-${item.cost_amount}-${item.supplier?.id}`}
                                  bookingId={booking.id}
                                  itemId={item.id}
                                  currency={item.currency_code}
                                  cost={mayCost ? item.cost_amount : null}
                                  supplier={item.supplier}
                                  suppliers={maySupply ? options.suppliers : null}
                                />
                              ) : null}
                              {options.mayReassign && options.staff.length ? (
                                <ReassignItemForm
                                  key={`reassign-${since}`}
                                  bookingId={booking.id}
                                  itemId={item.id}
                                  staff={options.staff}
                                  current={{ owner: item.owner?.id ?? null, salesOwner: item.sales_owner?.id ?? null, operationalOwner: item.operational_owner?.id ?? null }}
                                />
                              ) : null}
                              {options.mayCorrectManifest && itemOpen && item.travellers.length && passengers.length ? (
                                <ManifestForm
                                  key={`manifest-${since}`}
                                  bookingId={booking.id}
                                  itemId={item.id}
                                  entries={item.travellers.flatMap((t) => (t.passenger ? [{ id: t.id, name: t.passenger.full_name }] : []))}
                                  passengers={passengers}
                                />
                              ) : null}
                              {options.mayLinkInternal && itemOpen && options.places.length ? (
                                <InternalLinkForm key={`link-${since}`} bookingId={booking.id} itemId={item.id} since={since} places={options.places} defaultPlace={options.defaultPlace} />
                              ) : null}
                              {moved ? (
                                <p data-testid="price-moved" data-print="hide" className="text-sm font-medium">
                                  {b("priceMoved", { from: money(format, pendingApproval.requested_selling_amount, pendingApproval.requested_currency_code) ?? "", to: money(format, item.selling_amount, item.currency_code) ?? "" })}
                                </p>
                              ) : null}
                              {options.mayRequestFinance && itemOpen && (moved || (!pendingApproval && item.finance_approval_status_code !== "approved")) ? (
                                <FinanceRequestForm key={`finance-${since}`} bookingId={booking.id} itemId={item.id} again={moved} />
                              ) : null}
                              {pendingApproval && (options.mayApproveFinance || options.mayRequestFinance) ? (
                                <FinanceReviewForm
                                  key={`review-${since}`}
                                  bookingId={booking.id}
                                  approvalId={pendingApproval.id}
                                  seen={priceSeen(item)}
                                  moved={moved}
                                  mayDecide={options.mayApproveFinance}
                                  mayCancel={options.mayRequestFinance}
                                />
                              ) : null}
                              {options.mayWithdrawFinance && item.finance_approval_required && item.finance_approval_status_code !== "approved" && !item.cost_locked_at ? (
                                <FinanceWithdrawForm key={`withdraw-${since}`} bookingId={booking.id} itemId={item.id} />
                              ) : null}
                              {options.maySettle && options.mayMoveItem && itemOpen && BOOKING_ITEM_MOVES[item.base_status_code]?.includes("cancelled") ? (
                                <SettlementForm
                                  key={`settle-${since}`}
                                  bookingId={booking.id}
                                  item={settleable(item)}
                                  cancelled={false}
                                  reasons={options.cancellationReasons}
                                  refundReasons={options.refundReasons}
                                />
                              ) : null}
                            </div>
                          </Surface>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{b("noItems")}</p>
        )}
        {missing.length ? (
          <QuotationLinesForm
            key={missing.map((line) => line.id).join()}
            bookingId={booking.id}
            title={b("quotationLinesTitle", { count: missing.length, number: booking.quotation?.quotation_number ?? "" })}
            choose={typed}
            lines={missing.map((line) => ({
              id: line.id,
              text: [codeLabel(crm, "serviceType", line.service_type_code), line.description].filter(Boolean).join(" · ") + (line.quantity > 1 ? ` × ${format.number(line.quantity)}` : ""),
              amount: money(format, line.total_amount, line.currency_code),
            }))}
          />
        ) : null}
        {!open ? (
          <p className="text-sm text-muted-foreground">{b("itemsClosed")}</p>
        ) : !options.mayAddItem ? null : options.currency ? (
          <BookingItemForm key={since} bookingId={booking.id} since={since} services={options.services} currency={options.currency} suppliers={options.suppliers} />
        ) : (
          <p className="text-sm text-muted-foreground">{b("noCurrency")}</p>
        )}
      </Section>

      <Section id="payments" title={b("payments.title")}>
        {schedule.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{b("payments.invoice")}</TableHead>
                <TableHead>{b("payments.due")}</TableHead>
                <TableHead className={NUMBER}>{b("payments.total")}</TableHead>
                <TableHead className={NUMBER}>{b("payments.paid")}</TableHead>
                <TableHead className={NUMBER}>{b("payments.outstanding")}</TableHead>
                <TableHead>{b("payments.status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedule.map((row) => (
                <TableRow key={row.invoice_id} data-testid="schedule-row">
                  <TableHead scope="row">
                    <Link href={`/app/invoices/${row.invoice_id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                      <Ltr>{row.invoice_number}</Ltr>
                    </Link>
                  </TableHead>
                  <TableCell>{row.due_date ? <Day value={row.due_date} format={format} /> : b("payments.noDue")}</TableCell>
                  <TableCell className={NUMBER}>{money(format, Number(row.total_amount), row.currency_code)}</TableCell>
                  <TableCell className={NUMBER}>{money(format, Number(row.paid_amount), row.currency_code)}</TableCell>
                  <TableCell className={NUMBER}>{money(format, Number(row.outstanding_amount), row.currency_code)}</TableCell>
                  <TableCell>
                    <FinanceStatusBadge t={crm} group="invoiceStatus" code={row.is_overdue ? "overdue" : row.status_code} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground">{b("payments.none")}</p>
        )}
        {toPlan.map(({ currency, price }) => (
          <InstalmentPlanForm key={`${currency}-${since}`} bookingId={booking.id} currency={currency} price={price} today={zonedDay(since)} />
        ))}
      </Section>

      {settled.length ? (
        <Section id="settlement" title={b("settlement.title")}>
          <ul className="flex flex-col gap-3">
            {settled.flatMap((row) => {
              const item = items.find((i) => i.id === row.booking_item_id);
              if (!item) return [];
              const amount = (value: number | null) => money(format, Number(value ?? 0), row.currency_code);
              const inner = (value: number | null) => <span data-print="hide">{amount(value)}</span>;
              const refunded = Number(row.customer_refund) + Number(row.supplier_refund) > 0;
              return [
                <li key={item.id} data-testid="settlement-row">
                  <Surface className="flex flex-col gap-4 p-4 md:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-medium">{codeLabel(crm, "serviceType", item.service_type_code)}</h3>
                      <BookingItemStatusBadge t={crm} code={row.base_status_code} />
                    </div>
                    <Facts
                      items={[
                        [b("sellingLabel"), amount(row.selling_amount)],
                        [b("settlement.customerBack"), amount(row.customer_refund)],
                        ...optional(row.cost_amount !== null, b("costLabel"), inner(row.cost_amount)),
                        ...optional(row.cost_amount !== null, b("settlement.supplierBack"), inner(row.supplier_refund)),
                        ...optional(row.supplier_penalty !== null, b("settlement.penalty"), inner(row.supplier_penalty)),
                        ...optional(row.agency_result !== null, b("settlement.result"), inner(row.agency_result)),
                      ]}
                    />
                    {options.maySettle && !refunded ? (
                      <SettlementForm
                        key={`settle-${since}`}
                        bookingId={booking.id}
                        item={settleable(item)}
                        cancelled
                        reasons={options.cancellationReasons}
                        refundReasons={options.refundReasons}
                      />
                    ) : null}
                  </Surface>
                </li>,
              ];
            })}
          </ul>
        </Section>
      ) : null}

      <Section id="timeline" title={crm("timeline")}>
        <Timeline t={crm} format={format} events={timeline} actors={actors} />
      </Section>
    </>
  );
}

type Item = NonNullable<Awaited<ReturnType<typeof getBooking>>>["items"][number];
type T = Awaited<ReturnType<typeof getTranslations>>;
type F = Awaited<ReturnType<typeof getFormatter>>;

/** What happened to one service beyond its status: the units named to fulfil it and its finance requests, newest first. */
function ItemHistory({ item, b, crm, format }: { item: Item; b: T; crm: T; format: F }) {
  const links = [...item.links].sort((x, y) => y.created_at.localeCompare(x.created_at));
  const approvals = [...item.approvals].sort((x, y) => y.requested_at.localeCompare(x.requested_at));
  const head = "text-sm font-medium text-muted-foreground";
  const row = "flex flex-wrap items-center gap-x-3 gap-y-1 text-sm";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {links.length ? (
        <div className="flex flex-col gap-2">
          <h4 className={head}>{b("internalLinks")}</h4>
          <ul className="flex flex-col gap-1.5" data-testid="internal-links">
            {links.map((l) => (
              <li key={l.id} className={row}>
                <span>{[l.branch?.name, l.department?.name].filter(Boolean).join(" · ")}</span>
                <span className="text-xs text-muted-foreground">
                  <When value={l.created_at} format={format} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {approvals.length ? (
        <div className="flex flex-col gap-2">
          <h4 className={head}>{b("approvals")}</h4>
          <ul className="flex flex-col gap-1.5" data-testid="approvals">
            {approvals.map((a) => (
              <li key={a.id} className={row} data-status={a.approval_status_code}>
                <span className="rounded-full border px-2 py-0.5 text-xs">{codeLabel(crm, "approvalStatus", a.approval_status_code)}</span>
                <span className="text-xs text-muted-foreground">
                  <When value={a.reviewed_at ?? a.requested_at} format={format} />
                </span>
                {a.rejection_reason || a.reason ? <span className="basis-full text-muted-foreground">{a.rejection_reason ?? a.reason}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
