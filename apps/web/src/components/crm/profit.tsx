import { Banknote } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Surface } from "@/components/app/page";
import { money } from "@/components/crm/display";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type TeamFigures, teamTotals } from "@/lib/sales";

/** A money or count cell: at the row's end, digits lined up. */
export const NUMBER = "text-end tabular-nums";

export type TotalCard = { currency: string; title: string; figures: readonly (readonly [key: string, label: string, value: string | null])[] };

/** One card per currency with its totals; figures in different currencies are never added together. */
export function TotalCards({ cards, testid }: { cards: TotalCard[]; testid: string }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2" data-testid={testid}>
      {cards.map((card) => (
        <li key={card.currency} data-currency={card.currency}>
          <Card className="h-full">
            <CardContent className="flex flex-col gap-3">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Banknote className="size-4" />
                </span>
                {card.title}
              </p>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {card.figures.map(([key, label, value]) => (
                  <div key={key} className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-semibold break-words tabular-nums" data-testid={`total-${key}`}>
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export type ProfitRow = TeamFigures & { key: string; name: React.ReactNode };

/**
 * Sales, cost and profit: totals per currency, then one row per group (a seller, a booking, a supplier, a month) and
 * currency. `linked` says the names are links, so the table itself needs no tab stop to scroll by keyboard.
 */
export async function ProfitReport({
  locale,
  rows,
  shown = rows,
  currency,
  group,
  label,
  note,
  testid,
  linked = false,
}: {
  locale: string;
  /** Every row, for the totals. */
  rows: ProfitRow[];
  /** The rows the table lists, when it lists fewer than the totals count. */
  shown?: ProfitRow[];
  currency: string | null;
  /** The first column's heading. */
  group: string;
  label: string;
  note: string;
  testid: { totals: string; row: string };
  linked?: boolean;
}) {
  const [t, format] = await Promise.all([getTranslations({ locale, namespace: "TeamSales" }), getFormatter({ locale })]);
  const cards = teamTotals(rows, currency ?? "").map((total): TotalCard => {
    const amounts = (["sales", "cost", "grossProfit", "commission", "companyProfit"] as const).map((key) => [key, t(key), money(format, total[key], total.currency || null)] as const);
    return { currency: total.currency, title: t("totalIn", { currency: total.currency || "—" }), figures: [...amounts, ["items", t("items"), format.number(total.items)]] };
  });
  return (
    <>
      <TotalCards cards={cards} testid={testid.totals} />
      <p className="text-sm text-muted-foreground" role="status">
        {note}
      </p>
      <Surface className="overflow-hidden">
        <Table region={linked ? undefined : label} aria-label={linked ? label : undefined}>
          <TableHeader>
            <TableRow>
              <TableHead>{group}</TableHead>
              <TableHead>{t("currency")}</TableHead>
              <TableHead className={NUMBER}>{t("items")}</TableHead>
              <TableHead className={NUMBER}>{t("sales")}</TableHead>
              <TableHead className={NUMBER}>{t("cost")}</TableHead>
              <TableHead className={NUMBER}>{t("grossProfit")}</TableHead>
              <TableHead className={NUMBER}>{t("commission")}</TableHead>
              <TableHead className={NUMBER}>{t("companyProfit")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((row) => {
              const amount = (value: ProfitRow["selling_total"]) => money(format, Number(value ?? 0), row.currency_code ?? currency);
              return (
                <TableRow key={row.key} data-testid={testid.row}>
                  <TableHead scope="row" className="min-w-32 font-medium whitespace-normal">
                    {row.name}
                  </TableHead>
                  <TableCell>{row.currency_code ?? currency ?? "—"}</TableCell>
                  <TableCell className={NUMBER}>{format.number(Number(row.item_count))}</TableCell>
                  <TableCell className={NUMBER}>{amount(row.selling_total)}</TableCell>
                  <TableCell className={NUMBER}>{amount(row.cost_total)}</TableCell>
                  <TableCell className={NUMBER}>{amount(row.gross_profit)}</TableCell>
                  <TableCell className={NUMBER}>{amount(row.commission_total)}</TableCell>
                  <TableCell className={`${NUMBER} font-semibold`}>{amount(row.company_profit)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Surface>
    </>
  );
}
