"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { cancelExpense, recordCommission, recordExpense } from "@/app/actions/money-accounts";
import { AmountField, PaidFields } from "@/components/crm/finance-forms";
import { AccountFields, type AccountChoice, CurrencySelect, type RateChoice } from "@/components/crm/money-account-forms";
import { CodeSelect, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { keepTyped, useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { amountPattern, currencyDecimals } from "@/lib/crm-forms";

/** A new office expense. It may be in any currency; from an account in another one, a recorded rate is picked. */
export function ExpenseForm({
  idempotencyKey,
  categories,
  currencies,
  currency,
  branches,
  branch,
  money,
}: {
  idempotencyKey: string;
  categories: string[];
  currencies: string[];
  currency: string;
  branches: { id: string; name: string }[];
  branch: string;
  money: { accounts: AccountChoice[]; rates: RateChoice[] };
}) {
  const t = useTranslations("Expenses");
  const a = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordExpense, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const [paidIn, setPaidIn] = useState(v?.currency ?? currency);
  return (
    <form action={action} onReset={keepTyped} aria-label={t("new")} className="surface p-4 sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <CodeSelect id="category" label={t("category")} group="expenseCategory" codes={categories} value={v?.category} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <AmountField id="amount" pattern={amountPattern(paidIn)} label={t("amount")} value={v?.amount} />
          <CurrencySelect id="currency" label={t("currency")} currencies={currencies} value={paidIn} onChange={setPaidIn} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="paidTo">{t("paidToOptional")}</FieldLabel>
            <Input id="paidTo" name="paidTo" maxLength={200} autoComplete="off" defaultValue={v?.paidTo} />
          </Field>
          <Field>
            <FieldLabel htmlFor="branchId">{t("branch")}</FieldLabel>
            <NativeSelect id="branchId" name="branchId" defaultValue={v?.branchId ?? branch} className="w-full">
              <NativeSelectOption value="">{t("wholeCompany")}</NativeSelectOption>
              {branches.map(({ id, name }) => (
                <NativeSelectOption key={id} value={id}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <PaidFields label={t("paidAt")} hint={t("paidAtHint")} reference={t("referenceOptional")} values={v} />
        <AccountFields key={paidIn} label={a("paidFrom")} currency={paidIn} {...money} values={v} />
        <Field>
          <FieldLabel htmlFor="note">{t("noteOptional")}</FieldLabel>
          <Input id="note" name="note" maxLength={500} autoComplete="off" defaultValue={v?.note} aria-describedby="note-hint" />
          <FieldDescription id="note-hint">{t("noteHint")}</FieldDescription>
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Pays one employee's commission for a month in the currency it was earned in. The amount starts at the worked-out one. */
export function CommissionForm({
  userId,
  title,
  month,
  currency,
  earned,
  earnedText,
  money,
}: {
  userId: string;
  title: string;
  month: string;
  currency: string;
  earned: number;
  earnedText: string;
  money: { accounts: AccountChoice[]; rates: RateChoice[] };
}) {
  const t = useTranslations("Commission");
  const e = useTranslations("Expenses");
  const a = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordCommission, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} onReset={keepTyped} aria-label={t("record")} className="surface p-4 sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="currency" value={currency} />
      <FieldGroup>
        <h3 className="font-semibold">
          <bdi>{title}</bdi>
        </h3>
        <WriteAlert error={state?.error} />
        <AmountField id="amount" pattern={amountPattern(currency)} label={t("amountIn", { currency })} hint={t("amountHint", { amount: earnedText })} value={v?.amount ?? (earned > 0 ? String(Number(earned.toFixed(currencyDecimals(currency)))) : "")} />
        <PaidFields label={e("paidAt")} hint={e("paidAtHint")} reference={e("referenceOptional")} values={v} />
        <AccountFields label={a("paidFrom")} currency={currency} {...money} values={v} />
        <Field>
          <FieldLabel htmlFor="note">{e("noteOptional")}</FieldLabel>
          <Input id="note" name="note" maxLength={500} autoComplete="off" defaultValue={v?.note} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("save")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Cancels one expense with its reason. It stays in the list and is no longer counted. */
export function CancelExpenseForm({ id, what }: { id: string; what: string }) {
  const t = useTranslations("Expenses");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(cancelExpense, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("cancel")} className="surface p-4" data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={id} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="reason">{t("why", { what })}</FieldLabel>
          <Input id="reason" name="reason" maxLength={500} required autoComplete="off" defaultValue={state?.values?.reason} aria-describedby="reason-hint" />
          <FieldDescription id="reason-hint">{t("cancelHint")}</FieldDescription>
        </Field>
        <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("cancelThis")}
        </Button>
      </FieldGroup>
    </form>
  );
}
