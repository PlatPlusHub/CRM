"use client";

import { Plus, X } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { createInstalmentPlan, settleCancellation } from "@/app/actions/finance";
import { Disclosure } from "@/components/app/disclosure";
import { money } from "@/components/crm/display";
import { AMOUNT_PATTERN, AmountField } from "@/components/crm/finance-forms";
import { CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { agencyKeeps, type Instalment, leftToPlan, MAX_INSTALMENTS, splitEvenly } from "@/lib/instalments";

// F3: the money of one booking. Both forms only prepare what the database then checks: the instalments against the
// booking's price, and the two refunds against what the customer pays and what the supplier charged.

type Row = Instalment & { key: number };

const numbered = (rows: Instalment[], from = 0): Row[] => rows.map((row, i) => ({ ...row, key: from + i }));

/** The booking's price in one currency as dated instalments; each becomes an issued invoice (create_instalment_plan). */
export function InstalmentPlanForm({ bookingId, currency, price, today }: { bookingId: string; currency: string; price: number; today: string }) {
  const t = useTranslations("Bookings.payments");
  const c = useTranslations("Crm.write");
  const format = useFormatter();
  const locale = useLocale();
  const hydrated = useHydrated();
  const [state, action, pending] = useActionState(createInstalmentPlan, undefined);
  const [rows, setRows] = useState(() => numbered(splitEvenly(price, 2, today)));
  const [count, setCount] = useState("2");
  const [first, setFirst] = useState(today);
  const id = (name: string) => `plan-${currency}-${name}`;
  const left = leftToPlan(price, rows);
  const next = Math.max(...rows.map((r) => r.key)) + 1;
  const parts = Number(count);
  const maySplit = Number.isInteger(parts) && parts >= 1 && parts <= MAX_INSTALMENTS && !!first;
  const repeated = new Set(rows.map((r) => r.dueDate)).size < rows.length;
  const change = (key: number, value: Partial<Instalment>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...value } : r)));
  return (
    <Disclosure title={t("plan", { currency })} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("plan", { currency })}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="currency" value={currency} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <FieldDescription>{t("planHint", { price: money(format, price, currency) ?? "" })}</FieldDescription>
          <div className="grid items-end gap-3 sm:grid-cols-[8rem_12rem_auto]">
            <Field>
              <FieldLabel htmlFor={id("count")}>{t("count")}</FieldLabel>
              <Input id={id("count")} type="number" min={1} max={MAX_INSTALMENTS} step={1} dir="ltr" value={count} onChange={(e) => setCount(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("first")}>{t("first")}</FieldLabel>
              <Input id={id("first")} type="date" dir="ltr" value={first} onChange={(e) => setFirst(e.target.value)} />
            </Field>
            <Button type="button" variant="outline" className="w-fit" disabled={!hydrated || !maySplit} onClick={() => setRows(numbered(splitEvenly(price, parts, first), next))}>
              {t("split")}
            </Button>
          </div>
          <ol className="flex flex-col gap-2">
            {rows.map((row, i) => (
              <li key={row.key} data-testid="instalment" className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                <Field>
                  <FieldLabel htmlFor={id(`due-${row.key}`)}>{t("dueOf", { number: i + 1 })}</FieldLabel>
                  <Input id={id(`due-${row.key}`)} name="dueDate" type="date" dir="ltr" required value={row.dueDate} onChange={(e) => change(row.key, { dueDate: e.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor={id(`amount-${row.key}`)}>{t("amountOf", { number: i + 1 })}</FieldLabel>
                  <Input
                    id={id(`amount-${row.key}`)}
                    name="instalment"
                    inputMode="decimal"
                    pattern={AMOUNT_PATTERN}
                    required
                    autoComplete="off"
                    dir="ltr"
                    value={row.amount}
                    onChange={(e) => change(row.key, { amount: e.target.value })}
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("removeRow", { number: i + 1 })}
                  disabled={!hydrated || rows.length === 1}
                  onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ol>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            disabled={!hydrated || rows.length >= MAX_INSTALMENTS}
            onClick={() => setRows((all) => [...all, { key: next, dueDate: "", amount: left > 0 ? left.toFixed(2) : "" }])}
          >
            <Plus aria-hidden />
            {t("addRow")}
          </Button>
          <p role="status" data-testid="plan-left" className={left === 0 && !repeated ? "text-sm text-muted-foreground" : "text-sm font-medium text-destructive"}>
            {repeated
              ? t("sameDay")
              : left === 0
                ? t("matches", { price: money(format, price, currency) ?? "" })
                : t(left > 0 ? "left" : "over", { amount: money(format, Math.abs(left), currency) ?? "" })}
          </p>
          <Button type="submit" size="sm" disabled={!hydrated || pending || left !== 0 || repeated} className="w-fit">
            {pending ? c("pending") : t("create")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

const amountOf = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/** Cancels a service with what each side gives back: the customer's refund, and the supplier's when its cost is known. */
export function SettlementForm({
  bookingId,
  item,
  cancelled,
  reasons,
  refundReasons,
}: {
  bookingId: string;
  item: { id: string; selling: number; cost: number | null; currency: string; supplier: string | null };
  cancelled: boolean;
  reasons: string[];
  refundReasons: string[];
}) {
  const t = useTranslations("Bookings.settlement");
  const b = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const format = useFormatter();
  const locale = useLocale();
  const hydrated = useHydrated();
  const [state, action, pending] = useActionState(settleCancellation, undefined);
  const [refunds, setRefunds] = useState({ customerRefund: "0", supplierRefund: "0" });
  const id = (name: string) => `${item.id}-settle-${name}`;
  const v = state?.values;
  const keeps =
    item.cost === null
      ? null
      : agencyKeeps({ selling: item.selling, cost: item.cost, customerRefund: amountOf(refunds.customerRefund), supplierRefund: amountOf(refunds.supplierRefund) });
  const title = cancelled ? t("settle") : t("cancel");
  return (
    <Disclosure title={title} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={title}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={item.id} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <AmountField
              id={id("customer")}
              name="customerRefund"
              label={t("customerRefund", { currency: item.currency })}
              hint={t("upTo", { amount: money(format, item.selling, item.currency) ?? "" })}
              value={refunds.customerRefund}
              onChange={(customerRefund) => setRefunds((r) => ({ ...r, customerRefund }))}
            />
            {item.supplier && item.cost !== null ? (
              <AmountField
                id={id("supplier")}
                name="supplierRefund"
                label={t("supplierRefund", { supplier: item.supplier, currency: item.currency })}
                hint={t("upTo", { amount: money(format, item.cost, item.currency) ?? "" })}
                value={refunds.supplierRefund}
                onChange={(supplierRefund) => setRefunds((r) => ({ ...r, supplierRefund }))}
              />
            ) : null}
          </div>
          {keeps === null ? null : (
            <p role="status" data-testid="agency-keeps" className={keeps < 0 ? "text-sm font-medium text-destructive" : "text-sm text-muted-foreground"}>
              {t(keeps < 0 ? "loses" : "keeps", { amount: money(format, Math.abs(keeps), item.currency) ?? "" })}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {cancelled ? null : (
              <CodeSelect id={id("reason-code")} name="cancellationReason" label={b("cancellationReason")} group="cancellationReason" codes={reasons} required value={v?.cancellationReason} />
            )}
            <CodeSelect id={id("refund-reason")} name="refundReason" label={t("refundReason")} group="refundReason" codes={refundReasons} required value={v?.refundReason ?? "customer_cancelled"} />
          </div>
          <ReasonField id={id("note")} label={b("optionalReason")} hint={t("hint")} value={v?.reason} />
          <Button type="submit" size="sm" variant={cancelled ? "default" : "destructive"} disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : title}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}
