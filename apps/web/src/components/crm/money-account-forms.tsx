"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { addExchangeRate, addMoneyAccount, changeMoneyAccount, markStatement, placeMoney } from "@/app/actions/money-accounts";
import type { SavedState } from "@/app/actions/crm";
import { Ltr, money } from "@/components/crm/display";
import { CodeSelect, TICK, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { keepTyped, useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { Link } from "@/i18n/navigation";
import { amountPattern, statementLineValue, tickedLines, tickOf, type StatementLine } from "@/lib/crm-forms";
import { fromUnits, toUnits } from "@/lib/sales";

// The money accounts and exchange rates. An account's currency is chosen once; a rate is never edited, a new one is
// added. The database holds each rule (CREATE_JOURNAL_ENTRY for an account, SET_EXCHANGE_RATE for a rate).

export type AccountChoice = { id: string; name: string; currency_code: string };
export type RateChoice = { id: string; from_currency_code: string; to_currency_code: string; rate: number; effective_at: string; source_note: string | null };

function Submit({ state, pending, label }: { state: SavedState; pending: boolean; label: string }) {
  const c = useTranslations("Crm.write");
  const t = useTranslations("Accounts");
  const hydrated = useHydrated();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : label}
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {state?.saved && !pending ? t("saved") : ""}
      </p>
    </div>
  );
}

export function CurrencySelect({
  id,
  name = id,
  label,
  currencies,
  value,
  onChange,
}: {
  id: string;
  name?: string;
  label: string;
  currencies: string[];
  value?: string;
  onChange?: (code: string) => void;
}) {
  const c = useTranslations("Crm.write");
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} name={name} required {...(onChange ? { value, onChange: (event) => onChange(event.target.value) } : { defaultValue: value ?? "" })} className="w-full">
        <NativeSelectOption value="" disabled>
          {c("choose")}
        </NativeSelectOption>
        {currencies.map((code) => (
          <NativeSelectOption key={code} value={code}>
            {code}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

/** A new cash box or bank account, with what is in it on the day it is added. */
export function AccountForm({ types, currencies, currency }: { types: string[]; currencies: string[]; currency: string | null }) {
  const t = useTranslations("Accounts");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addMoneyAccount, undefined);
  const v = state?.values;
  const [kept, setKept] = useState(v?.currency ?? currency ?? "");
  return (
    <form action={action} onReset={keepTyped} aria-label={t("add")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="account-name">{t("name")}</FieldLabel>
            <Input id="account-name" name="name" maxLength={100} required autoComplete="off" defaultValue={v?.name} />
          </Field>
          <CodeSelect id="account-type" name="type" label={t("type")} group="financialAccountType" codes={types} required value={v?.type} />
          <CurrencySelect id="account-currency" name="currency" label={t("currency")} currencies={currencies} value={kept} onChange={setKept} />
          <Field>
            <FieldLabel htmlFor="account-opening">{t("opening")}</FieldLabel>
            <Input
              id="account-opening"
              name="opening"
              inputMode="decimal"
              dir="ltr"
              pattern={`-?${amountPattern(kept)}`}
              autoComplete="off"
              defaultValue={v?.opening}
              aria-describedby="account-opening-hint"
            />
            <FieldDescription id="account-opening-hint">{t("openingHint")}</FieldDescription>
          </Field>
        </div>
        <Submit state={state} pending={pending} label={t("add")} />
      </FieldGroup>
    </form>
  );
}

/** Rename an account, or switch it off (it takes no new money and keeps its history) and on again. */
export function AccountChangeForm({ id, name, active }: { id: string; name: string; active: boolean }) {
  const t = useTranslations("Accounts");
  const locale = useLocale();
  const [state, action, pending] = useActionState(changeMoneyAccount, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("change")} className="flex flex-col gap-4 surface p-4" data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={String(active)} />
      <WriteAlert error={state?.error} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field className="flex-1">
          <FieldLabel htmlFor="account-name">{t("name")}</FieldLabel>
          <Input id="account-name" name="name" maxLength={100} required autoComplete="off" defaultValue={state?.values?.name ?? name} />
        </Field>
        <Button type="submit" name="do" value="rename" disabled={!hydrated || pending}>
          {t("rename")}
        </Button>
        <Button type="submit" name="do" value={active ? "off" : "on"} variant="outline" disabled={!hydrated || pending}>
          {t(active ? "switchOff" : "switchOn")}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t(active ? "offHint" : "onHint")}</p>
      <p role="status" className="text-sm text-muted-foreground">
        {state?.saved && !pending ? t("saved") : ""}
      </p>
    </form>
  );
}

/** A rate from its day on, with where it came from. A used rate is never changed: add the next one. */
export function RateForm({ currencies, idempotencyKey }: { currencies: string[]; idempotencyKey: string }) {
  const t = useTranslations("Accounts");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addExchangeRate, undefined);
  const v = state?.values;
  return (
    <form action={action} aria-label={t("addRate")}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CurrencySelect id="rate-from" name="from" label={t("rateFrom")} currencies={currencies} value={v?.from} />
          <CurrencySelect id="rate-to" name="to" label={t("rateTo")} currencies={currencies} value={v?.to} />
          <Field>
            <FieldLabel htmlFor="rate-rate">{t("rate")}</FieldLabel>
            <Input
              id="rate-rate"
              name="rate"
              inputMode="decimal"
              dir="ltr"
              required
              pattern="\d{1,9}(\.\d{1,8})?"
              autoComplete="off"
              defaultValue={v?.rate}
              aria-describedby="rate-rate-hint"
            />
            <FieldDescription id="rate-rate-hint">{t("rateHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="rate-at">{t("rateAt")}</FieldLabel>
            <Input id="rate-at" name="paidAt" type="datetime-local" dir="ltr" defaultValue={v?.paidAt} aria-describedby="rate-at-hint" />
            <FieldDescription id="rate-at-hint">{t("rateAtHint")}</FieldDescription>
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="rate-source">{t("source")}</FieldLabel>
          <Input id="rate-source" name="source" maxLength={200} required autoComplete="off" defaultValue={v?.source} aria-describedby="rate-source-hint" />
          <FieldDescription id="rate-source-hint">{t("sourceHint")}</FieldDescription>
        </Field>
        <Submit state={state} pending={pending} label={t("addRate")} />
      </FieldGroup>
    </form>
  );
}

/**
 * Which account the money goes into or comes from (optional). When the account keeps another currency, the recorded
 * rate for exactly that pair must be picked, newest first; the database checks it again and works out the amount.
 */
export function AccountFields({
  label,
  currency,
  accounts,
  rates,
  values,
}: {
  label: string;
  currency: string;
  accounts: AccountChoice[];
  rates: RateChoice[];
  values?: Record<string, string>;
}) {
  const t = useTranslations("Accounts");
  const format = useFormatter();
  const [chosen, setChosen] = useState(values?.accountId ?? "");
  if (!accounts.length) return null;
  const account = accounts.find(({ id }) => id === chosen);
  const pair = account && account.currency_code !== currency ? rates.filter((r) => r.from_currency_code === currency && r.to_currency_code === account.currency_code) : null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="accountId">{label}</FieldLabel>
        <NativeSelect id="accountId" name="accountId" value={chosen} onChange={(event) => setChosen(event.target.value)} className="w-full">
          <NativeSelectOption value="">{t("noneChosen")}</NativeSelectOption>
          {accounts.map((a) => (
            <NativeSelectOption key={a.id} value={a.id}>
              {`${a.name} (${a.currency_code})`}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      {pair && account ? (
        pair.length ? (
          <Field>
            <FieldLabel htmlFor="rateId">{t("rateFor", { from: currency, to: account.currency_code })}</FieldLabel>
            <NativeSelect key={account.id} id="rateId" name="rateId" required defaultValue={values?.rateId || pair[0]?.id} className="w-full">
              {pair.map((r) => (
                <NativeSelectOption key={r.id} value={r.id}>
                  {[`1 ${r.from_currency_code} = ${r.rate} ${r.to_currency_code}`, format.dateTime(new Date(r.effective_at), { dateStyle: "medium", timeStyle: "short" }), r.source_note].filter(Boolean).join(" · ")}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        ) : (
          <p role="alert" className="self-end text-sm text-amber-800 dark:text-amber-300">
            {t("noRate", { from: currency, to: account.currency_code })}{" "}
            <Link href="/app/cash/accounts#rates" className="underline underline-offset-4">
              {t("setRate")}
            </Link>
          </p>
        )
      ) : null}
    </div>
  );
}

/** Names the account of money that was recorded without one. It sends back when the money it shows was last saved. */
export function PlaceMoneyForm({ kind, id, seen, currency, accounts, rates }: { kind: string; id: string; seen: string; currency: string; accounts: AccountChoice[]; rates: RateChoice[] }) {
  const t = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(placeMoney, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} onReset={keepTyped} aria-label={t("place")} className="surface p-4" data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="seen" value={seen} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <AccountFields label={t("account")} currency={currency} accounts={accounts} rates={rates} values={state?.values} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("place")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export type UnseenLine = StatementLine & { amount: number | null; date: string; kind: string; party: string | null; reference: string | null };

/**
 * Tick the lines found on the bank or box statement of one day. What the statement should say follows the ticks, so a
 * difference shows before it is saved.
 */
export function StatementForm({ accountId, currency, balance, lines, today }: { accountId: string; currency: string; balance: number; lines: UnseenLine[]; today: string }) {
  const t = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const format = useFormatter();
  const [state, action, pending] = useActionState(markStatement, undefined);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const hydrated = useHydrated();
  const { known, chosen } = tickedLines(lines, ticked);
  const all = known.length > 0 && chosen.length === known.length;
  const after = fromUnits(chosen.reduce((sum, line) => sum + toUnits(line.amount ?? 0), toUnits(balance)));
  const toggle = (which: string) => {
    const next = new Set(ticked);
    if (!next.delete(which)) next.add(which);
    setTicked(next);
  };
  return (
    <form action={action} onReset={keepTyped} aria-label={t("tickForm")} className="surface p-4 sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="accountId" value={accountId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        {lines.length ? (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-medium">{t("tickHint")}</legend>
              <Button type="button" variant="outline" size="sm" className="w-fit" disabled={!hydrated || !known.length} onClick={() => setTicked(new Set(all ? [] : known.map(tickOf)))}>
                {all ? t("tickNone") : t("tickAll")}
              </Button>
              <ul className="flex flex-col divide-y">
                {lines.map((line) => (
                  <li key={tickOf(line)} data-testid="unseen-line">
                    <label className="flex min-h-11 items-center gap-3 py-3 text-sm">
                      <input type="checkbox" name="line" value={statementLineValue(line)} checked={chosen.includes(line)} disabled={!hydrated || !line.version} onChange={() => toggle(tickOf(line))} className={TICK} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span>
                          {t.has(`kind.${line.kind}`) ? t(`kind.${line.kind}`) : line.kind} <bdi className="font-medium">{line.party}</bdi>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          <time dateTime={line.date}>{format.dateTime(new Date(`${line.date}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</time>
                          {line.reference ? (
                            <>
                              {" · "}
                              <Ltr>{line.reference}</Ltr>
                            </>
                          ) : null}
                          {line.version ? null : ` · ${t("noAmount")}`}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums">{money(format, line.amount, currency) ?? "—"}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
            <p className="font-medium" data-testid="statement-after">
              {t("statementAfter", { count: chosen.length })} <span className="tabular-nums">{money(format, after, currency)}</span>
            </p>
            <Field>
              <FieldLabel htmlFor="statement-date">{t("statementDate")}</FieldLabel>
              <Input id="statement-date" name="date" type="date" required max={today} defaultValue={state?.values?.date || today} className="w-fit" aria-describedby="statement-date-hint" />
              <FieldDescription id="statement-date-hint">{t("statementDateHint")}</FieldDescription>
            </Field>
          </>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          {lines.length ? (
            <Button type="submit" disabled={!hydrated || pending || !chosen.length} className="w-fit">
              {pending ? c("pending") : t("tickSave")}
            </Button>
          ) : (
            <p className="text-sm">{t("allSeen")}</p>
          )}
          <p role="status" className="text-sm text-muted-foreground">
            {state?.saved && !pending ? t("saved") : ""}
          </p>
        </div>
      </FieldGroup>
    </form>
  );
}

/** Takes one line's mark off, so the line can be changed or cancelled again. */
export function UnmarkForm({ accountId, line, what }: { accountId: string; line: StatementLine; what: string }) {
  const t = useTranslations("Accounts");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(markStatement, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="accountId" value={accountId} />
      <input type="hidden" name="line" value={statementLineValue(line)} />
      <input type="hidden" name="off" value="1" />
      <Button type="submit" variant="outline" size="sm" disabled={!hydrated || pending} aria-label={`${t("unmark")}: ${what}`}>
        {pending ? c("pending") : t("unmark")}
      </Button>
      <WriteAlert error={state?.error} />
    </form>
  );
}
