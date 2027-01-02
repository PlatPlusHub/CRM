import { getFormatter, getTranslations } from "next-intl/server";
import { Surface } from "@/components/app/page";
import { money } from "@/components/crm/display";
import { NUMBER } from "@/components/crm/profit";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import type { Collectors, DebtAgeRow, DebtAgeTotal } from "@/lib/crm";
import { COLLECT_TASK, DEBT_AGES } from "@/lib/crm-params";

/**
 * What each customer still owes by how late it is, the longest overdue first, with the whole company's total per
 * currency. Under a late customer stands who collects it, or, for someone who may create a task, the way to ask for it.
 */
export async function DebtAge({
  locale,
  rows,
  totals,
  collectors,
  mayAsk,
}: {
  locale: string;
  rows: DebtAgeRow[];
  totals: DebtAgeTotal[];
  collectors: Collectors;
  mayAsk: boolean;
}) {
  const [t, format] = await Promise.all([getTranslations({ locale, namespace: "Statements" }), getFormatter({ locale })]);
  const day = (value: string) => format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  const collection = (row: DebtAgeRow) => {
    const by = collectors.get(row.customer_id);
    if (by) {
      const text = by.due ? t("collectingBy", { name: by.name, date: format.dateTime(new Date(by.due), { dateStyle: "medium" }) }) : t("collecting", { name: by.name });
      return <span className="block text-xs text-muted-foreground">{text}</span>;
    }
    if (!mayAsk || !(row.late_1_30 || row.late_31_60 || row.late_61_90 || row.late_over_90)) return null;
    return (
      <Link
        href={`/app/customers/${row.customer_id}?task=${COLLECT_TASK}#tasks`}
        aria-label={`${t("askCollect")}: ${row.full_name}`}
        className="mt-1 block text-xs underline underline-offset-4"
        data-print="hide"
      >
        {t("askCollect")}
      </Link>
    );
  };
  const cells = (row: DebtAgeRow | DebtAgeTotal) =>
    [...DEBT_AGES, "other_amount" as const].map((age) => (
      <TableCell key={age} className={`${NUMBER} ${age === "late_over_90" && row[age] ? "font-semibold text-destructive" : ""}`}>
        {row[age] ? money(format, row[age], row.currency_code) : "–"}
      </TableCell>
    ));
  return (
    <Surface className="overflow-hidden">
      <Table aria-label={t("age")}>
        <TableHeader>
          <TableRow>
            <TableHead>{t("customer")}</TableHead>
            <TableHead className={NUMBER}>{t("outstanding")}</TableHead>
            {[...DEBT_AGES, "other_amount" as const].map((age) => (
              <TableHead key={age} className={NUMBER}>
                {t(`ages.${age}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={`${row.customer_id}-${row.currency_code}`} data-testid="debt-age-row">
              <TableCell className="whitespace-normal">
                <Link href={{ pathname: `/app/statements/customer/${row.customer_id}`, query: { currency: row.currency_code } }} className="font-medium underline underline-offset-4">
                  <bdi>{row.full_name}</bdi>
                </Link>
                {row.oldest_due_date ? <span className="block text-xs text-muted-foreground">{t("oldestDue", { date: day(row.oldest_due_date) })}</span> : null}
                {collection(row)}
              </TableCell>
              <TableCell className={`${NUMBER} font-semibold`}>{money(format, row.outstanding_balance, row.currency_code)}</TableCell>
              {cells(row)}
            </TableRow>
          ))}
        </TableBody>
        <tfoot className="border-t bg-muted/50">
          {totals.map((row) => (
            <TableRow key={row.currency_code} data-testid="debt-age-total">
              <TableCell className="whitespace-normal">{t("allCustomers", { currency: row.currency_code })}</TableCell>
              <TableCell className={`${NUMBER} font-semibold`}>{money(format, row.outstanding_balance, row.currency_code)}</TableCell>
              {cells(row)}
            </TableRow>
          ))}
        </tfoot>
      </Table>
    </Surface>
  );
}
