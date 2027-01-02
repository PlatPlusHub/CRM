import { Download, UsersRound } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { BackLink, Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty, Facts, Ltr, money } from "@/components/crm/display";
import { Day } from "@/components/crm/finance-list";
import { NUMBER } from "@/components/crm/profit";
import { SegmentArchive, SegmentForm } from "@/components/crm/segment-forms";
import { segmentCriteria } from "@/components/crm/segment-criteria";
import { WhatsApp } from "@/components/crm/whatsapp";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPathname, Link } from "@/i18n/navigation";
import { getChatPhones, getSegment, getSegmentOptions, listSegmentCustomers } from "@/lib/crm";
import { isUuid } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** Rows the page shows; the CSV file holds every customer. */
const SHOWN = 100;

/** One segment: its rules, how many customers are in it now, the customers, and its CSV file. */
export default function SegmentPage({ params }: PageProps<"/[locale]/app/segments/[id]">) {
  return (
    <Page accent="marketing">
      <Suspense fallback={<Busy />}>
        <Segment params={params} />
      </Suspense>
    </Page>
  );
}

async function Segment({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStaff(locale);
  const [t, format, keys] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getFormatter({ locale }), getPermissionKeys()]);
  const back = <BackLink href="/app/segments">{t("title")}</BackLink>;
  if (!keys.has("MANAGE_MARKETING_CAMPAIGN")) {
    return (
      <>
        <PageHeader icon={UsersRound} title={t("title")} description={t("intro")} />
        <Empty icon={UsersRound}>{t("noKey")}</Empty>
      </>
    );
  }
  const segment = isUuid(id) ? await getSegment(id) : null;
  if (!segment || segment.is_archived) notFound();
  if (segment.min_spend !== null && !keys.has("VIEW_FINANCIAL_DOCUMENTS")) {
    return (
      <>
        <PageHeader icon={UsersRound} title={segment.name}>
          {back}
        </PageHeader>
        <Empty icon={UsersRound}>{t("noSpendKey")}</Empty>
      </>
    );
  }
  const [criteria, options, customers] = await Promise.all([segmentCriteria(locale, segment), getSegmentOptions(locale), listSegmentCustomers(id)]);
  const chats = await getChatPhones(customers.slice(0, SHOWN).filter((c) => c.marketing_opt_in).map((c) => c.customer_id));
  const spend = segment.min_spend !== null;
  return (
    <>
      <PageHeader
        icon={UsersRound}
        title={segment.name}
        description={t("count", { count: customers.length })}
        actions={
          customers.length ? (
            <a href={`${getPathname({ href: `/app/segments/${id}`, locale })}/export`} download className={buttonVariants({ variant: "outline" })}>
              <Download aria-hidden />
              {t("export")}
            </a>
          ) : null
        }
      >
        {back}
      </PageHeader>
      {criteria.length ? <Facts items={criteria} /> : <p className="text-sm text-muted-foreground">{t("everyone")}</p>}
      {customers.length === 0 ? (
        <Empty icon={UsersRound}>{t("noCustomers")}</Empty>
      ) : (
        <>
          <div className="surface">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("customer")}</TableHead>
                  <TableHead>{t("phone")}</TableHead>
                  <TableHead>{t("lastTripOn")}</TableHead>
                  <TableHead>{t("optIn")}</TableHead>
                  {spend ? <TableHead className={NUMBER}>{t("spend")}</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.slice(0, SHOWN).map((c) => (
                  <TableRow key={c.customer_id} data-testid="segment-customer">
                    <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                      <Link href={`/app/customers/${c.customer_id}`} className="font-medium underline-offset-4 hover:text-mod hover:underline">
                        {c.full_name}
                      </Link>
                    </TableHead>
                    <TableCell>{c.primary_phone ? <Ltr>{c.primary_phone}</Ltr> : "—"}</TableCell>
                    <TableCell>{c.last_trip_on ? <Day value={c.last_trip_on} format={format} /> : "—"}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        {c.marketing_opt_in ? t("yes") : t("no")}
                        {c.marketing_opt_in ? <WhatsApp locale={locale} phone={chats.get(c.customer_id)} messages={[["hello", { name: c.full_name }]]} /> : null}
                      </span>
                    </TableCell>
                    {spend ? <TableCell className={NUMBER}>{money(format, Number(c.spend ?? 0), c.spend_currency_code ?? "")}</TableCell> : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">{customers.length > SHOWN ? t("shown", { shown: SHOWN }) : t("optInNote")}</p>
        </>
      )}
      <Disclosure title={t("edit")}>
        <SegmentForm
          options={{ ...options, currency: segment.spend_currency_code ?? options.currency }}
          segment={{
            id,
            name: segment.name,
            tags: segment.tag_codes ?? [],
            lastTripMin: segment.last_trip_min_days_ago,
            lastTripMax: segment.last_trip_max_days_ago,
            country: segment.destination_country_code,
            months: segment.season_months ?? [],
            minSpend: segment.min_spend === null ? null : Number(segment.min_spend),
          }}
        />
      </Disclosure>
      <Disclosure title={t("archive")}>
        <SegmentArchive segmentId={id} />
      </Disclosure>
    </>
  );
}
