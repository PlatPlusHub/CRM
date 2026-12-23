import { FileText, FolderOpen, Inbox, type LucideIcon, Plane, Search, Truck, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Page, PageHeader, Surface } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, Ltr } from "@/components/crm/display";
import { SearchForm } from "@/components/crm/search-form";
import { Link } from "@/i18n/navigation";
import { getLabels } from "@/lib/company-names";
import { listBookings, listCustomers, listDocuments, listLeads, listQuotations, listSuppliers } from "@/lib/crm";
import { searchTerm } from "@/lib/crm-params";
import { getModules, requireStaff } from "@/lib/dal";

/** How many hits each list shows here; "see all" opens the list itself with the same term. */
const SHOWN = 5;

type Kind = "customers" | "leads" | "quotations" | "bookings" | "suppliers" | "documents";
/** detail: a second line; ltr when it is a phone, email or reference, which read left to right in either language. */
type Hit = { id: string; title: string; detail?: string | null; ltr?: boolean; href: string };
type Found = { kind: Kind; icon: LucideIcon; total: number; hits: Hit[] };

export default function SearchPage({ params, searchParams }: PageProps<"/[locale]/app/search">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Search");
  return (
    <Page accent="workspace">
      <PageHeader icon={Search} title={t("title")} />
      <Suspense fallback={<Busy />}>
        <Results locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

/**
 * One term across every list the caller's modules open, the first page of each as that list orders it. The rows are
 * what the database's row security lets the caller read; this page only chooses which lists to ask.
 */
async function Results({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const q = searchTerm((await searchParams).q);
  const [modules, t, crm, nav] = await Promise.all([
    getModules(),
    getTranslations({ locale, namespace: "Search" }),
    getLabels(locale),
    getTranslations({ locale, namespace: "Nav" }),
  ]);
  const has = (m: string) => modules.some((x) => x.module === m);
  const found = q ? await search(q, has("CRM"), has("Booking"), has("Documents")) : [];
  const shown = found.filter((f) => f.total > 0);
  return (
    <>
      <SearchForm locale={locale} pathname="/app/search" q={q} label={t("label")} placeholder={t("placeholder")} submit={crm("searchSubmit")} clear={crm("clear")} />
      {!q ? (
        <Empty icon={Search}>{t("prompt")}</Empty>
      ) : shown.length === 0 ? (
        <Empty icon={Search}>{t("nothing", { q })}</Empty>
      ) : (
        <section aria-label={t("results")} className="grid gap-4 lg:grid-cols-2">
          {shown.map(({ kind, icon: Icon, total, hits }) => (
            <Surface key={kind} className="flex flex-col gap-2 p-4" data-accent={kind}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-medium">
                  <Icon aria-hidden className="size-4 text-mod" />
                  {nav(kind)}
                </h2>
                {total > hits.length ? (
                  <Link href={{ pathname: `/app/${kind}`, query: { q } }} className="text-sm text-muted-foreground underline-offset-4 hover:text-mod hover:underline">
                    {t("seeAll", { count: total })}
                  </Link>
                ) : null}
              </div>
              <ul className="flex flex-col divide-y">
                {hits.map((h) => (
                  <li key={h.id} data-testid={`hit-${kind}`} className="py-2">
                    <Link href={h.href} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                      {h.title}
                    </Link>
                    {h.detail ? (
                      <p className="text-xs text-muted-foreground">{h.ltr ? <Ltr>{h.detail}</Ltr> : h.detail}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Surface>
          ))}
        </section>
      )}
    </>
  );
}

const first = <T,>(rows: T[]) => rows.slice(0, SHOWN);

async function search(q: string, crm: boolean, booking: boolean, documents: boolean): Promise<Found[]> {
  const [customers, leads, quotations, bookings, suppliers, docs] = await Promise.all([
    crm ? listCustomers({ q, page: 1 }) : null,
    crm ? listLeads({ status: "all", priority: null, page: 1, q }) : null,
    crm ? listQuotations({ status: null, page: 1, q }) : null,
    booking ? listBookings({ status: null, page: 1, q }) : null,
    booking ? listSuppliers({ type: null, page: 1, credit: false, q }) : null,
    documents ? listDocuments({ view: "all", page: 1, q }) : null,
  ]);
  const found: Found[] = [];
  if (customers)
    found.push({
      kind: "customers",
      icon: Users,
      total: customers.total,
      hits: first(customers.rows).map((c) => ({ id: c.id, title: c.full_name, detail: c.primary_phone ?? c.primary_email, ltr: true, href: `/app/customers/${c.id}` })),
    });
  if (leads)
    found.push({
      kind: "leads",
      icon: Inbox,
      total: leads.total,
      hits: first(leads.rows).map((l) => ({ id: l.id, title: l.title, detail: l.customer?.full_name ?? l.customer_name_snapshot, href: `/app/leads/${l.id}` })),
    });
  if (quotations)
    found.push({
      kind: "quotations",
      icon: FileText,
      total: quotations.total,
      hits: first(quotations.rows).map((r) => ({ id: r.id, title: r.quotation_number, detail: r.customer?.full_name, href: `/app/quotations/${r.id}` })),
    });
  if (bookings)
    found.push({
      kind: "bookings",
      icon: Plane,
      total: bookings.total,
      hits: first(bookings.rows).map((b) => ({ id: b.id, title: b.title, detail: b.booking_reference, ltr: true, href: `/app/bookings/${b.id}` })),
    });
  if (suppliers)
    // Suppliers have no record page: a hit opens the supplier list narrowed to that name.
    found.push({
      kind: "suppliers",
      icon: Truck,
      total: suppliers.total,
      hits: first(suppliers.rows).map((s) => ({ id: s.id, title: s.name, detail: s.phone ?? s.email, ltr: true, href: `/app/suppliers?q=${encodeURIComponent(s.name)}` })),
    });
  if (docs)
    found.push({
      kind: "documents",
      icon: FolderOpen,
      total: docs.total,
      hits: first(docs.rows).map((d) => ({ id: d.id, title: d.title, href: `/app/documents/${d.id}` })),
    });
  return found;
}
