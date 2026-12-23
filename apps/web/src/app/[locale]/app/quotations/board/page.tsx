import { Building2, CalendarClock, FileText, List, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Allowed } from "@/components/app/allowed";
import { Page, PageHeader } from "@/components/app/page";
import { Board, type BoardCard, type BoardColumn } from "@/components/crm/board";
import { Busy } from "@/components/crm/busy";
import { codeLabel, Detail, money, QuotationStatusBadge, When } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { listQuotations } from "@/lib/crm";
import { QUOTATION_MOVE_PERMISSION, QUOTATION_MOVES, QUOTATION_STATUSES } from "@/lib/crm-params";
import { getPermissionKeys, requireStaff } from "@/lib/dal";

/** Board moves stop short of cancelling: a cancelled quotation has no way back, so that move stays a button on the record. */
const NOT_FROM_BOARD = new Set(["cancelled"]);

/** The quotation pipeline: one column per status, the newest of each first, moved by drag through advance_quotation. */
export default function QuotationBoardPage({ params }: PageProps<"/[locale]/app/quotations/board">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Quotations");
  const board = useTranslations("Board");
  return (
    <Page accent="quotations">
      <PageHeader
        icon={FileText}
        title={t("boardTitle")}
        description={board("hint")}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/app/quotations">
                <List aria-hidden />
                {board("list")}
              </Link>
            </Button>
            <Allowed needs="CREATE_QUOTATION">
              <Button asChild>
                <Link href="/app/quotations/new">
                  <Plus aria-hidden />
                  {t("new")}
                </Link>
              </Button>
            </Allowed>
          </>
        }
      />
      <Suspense fallback={<Busy />}>
        <QuotationBoard locale={locale} />
      </Suspense>
    </Page>
  );
}

async function QuotationBoard({ locale }: { locale: string }) {
  await requireStaff(locale);
  const branch = (await getBranchView())?.id;
  const [lists, keys, q, crm, format] = await Promise.all([
    Promise.all(QUOTATION_STATUSES.map((status) => listQuotations({ status, page: 1, branch }))),
    getPermissionKeys(),
    getTranslations({ locale, namespace: "Quotations" }),
    getLabels(locale),
    getFormatter({ locale }),
  ]);
  const columns: BoardColumn[] = QUOTATION_STATUSES.map((status, i) => ({
    status,
    name: codeLabel(crm, "quotationStatus", status) ?? status,
    badge: <QuotationStatusBadge t={crm} code={status} />,
    total: lists[i].total,
    more: lists[i].total > lists[i].rows.length ? `/app/quotations?status=${status}` : null,
  }));
  const cards: BoardCard[] = lists.flatMap(({ rows }) =>
    rows.map((row) => {
      const from = row.quotation_status_code;
      return {
        id: row.id,
        status: from,
        label: row.quotation_number,
        href: `/app/quotations/${row.id}`,
        targets: (QUOTATION_MOVES[from] ?? []).filter((to) => !NOT_FROM_BOARD.has(to) && keys.has(QUOTATION_MOVE_PERMISSION[`${from}>${to}`] ?? "")),
        title: <bdi dir="ltr">{row.quotation_number}</bdi>,
        body: (
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            {row.customer ? (
              <Detail icon={Building2} label={q("customer")}>
                {row.customer.full_name}
              </Detail>
            ) : null}
            <Detail icon={CalendarClock} label={q("validLabel")}>
              <When value={row.valid_until} format={format} fallback={q("noExpiry")} />
            </Detail>
            <span className="text-sm font-semibold text-foreground tabular-nums">
              <span className="sr-only">{q("total")}: </span>
              {money(format, row.total_amount, row.currency_code)}
            </span>
          </div>
        ),
      };
    }),
  );
  return <Board kind="quotation" columns={columns} cards={cards} />;
}
