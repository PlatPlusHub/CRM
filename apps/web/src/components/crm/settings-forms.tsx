"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { addPriceCap, endPriceCap, saveCompanySettings, saveReminders } from "@/app/actions/settings";
import { AmountField } from "@/components/crm/finance-forms";
import { CodeSelect, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useHydrated } from "@/hooks/use-hydrated";
import { PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";

/** Which reminders the signed-in user receives. A new user receives them all. */
export function RemindersForm({ choices }: { choices: { kind: ReminderKind; on: boolean }[] }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveReminders, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("reminders")} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <WriteAlert error={state?.error} />
      <div className="flex flex-col gap-3">
        {choices.map(({ kind, on }) => (
          <label key={kind} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="kind" value={kind} defaultChecked={on} className="size-4 shrink-0 accent-primary" />
            {t(`reminder.${kind}`)}
          </label>
        ))}
      </div>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("save")}
      </Button>
    </form>
  );
}

export type CompanyValues = { logo: string; licenceNumber: string; expiryDays: number[]; paymentDays: number; quotationDays: number };

/** What branded documents carry and when the company's reminders are sent (MANAGE_TENANT_SETTINGS). */
export function CompanyForm({ values, logos }: { values: CompanyValues; logos: { id: string; title: string }[] }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveCompanySettings, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("companySettings")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="logo">{t("logo")}</FieldLabel>
          <NativeSelect id="logo" name="logo" defaultValue={v?.logo ?? values.logo} className="w-full" aria-describedby="logo-hint">
            <NativeSelectOption value="">{t("logoNone")}</NativeSelectOption>
            {values.logo === "current" ? <NativeSelectOption value="current">{t("logoCurrent")}</NativeSelectOption> : null}
            {logos.map(({ id, title }) => (
              <NativeSelectOption key={id} value={id}>
                {title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldDescription id="logo-hint">{t("logoHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="licenceNumber">{t("licence")}</FieldLabel>
          <Input id="licenceNumber" name="licenceNumber" maxLength={100} autoComplete="off" dir="auto" defaultValue={v?.licenceNumber ?? values.licenceNumber} />
        </Field>
        <Field>
          <FieldLabel htmlFor="expiryDays">{t("expiryDays")}</FieldLabel>
          <Input id="expiryDays" name="expiryDays" required maxLength={40} inputMode="text" autoComplete="off" dir="ltr" defaultValue={v?.expiryDays ?? values.expiryDays.join(", ")} aria-describedby="expiryDays-hint" />
          <FieldDescription id="expiryDays-hint">{t("expiryDaysHint")}</FieldDescription>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["paymentDays", 90],
              ["quotationDays", 30],
            ] as const
          ).map(([name, max]) => (
            <Field key={name}>
              <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
              <Input id={name} name={name} type="number" required min={1} max={max} step={1} inputMode="numeric" dir="ltr" defaultValue={v?.[name] ?? values[name]} />
            </Field>
          ))}
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("save")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A Hajj or Umrah price cap: the highest price of a category in a season, and the official source it comes from. */
export function PriceCapForm({ categories, currency }: { categories: string[]; currency: string }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addPriceCap, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("capAdd")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect id="cap-service" name="service" label={t("capService")} group="serviceType" codes={[...PILGRIMAGE_SERVICES]} required value={v?.service} />
          <CodeSelect id="cap-category" name="category" label={t("capCategory")} group="pilgrimageCategory" codes={categories} required value={v?.category} />
          <Field>
            <FieldLabel htmlFor="cap-season">{t("capSeason")}</FieldLabel>
            <Input id="cap-season" name="season" maxLength={60} required autoComplete="off" defaultValue={v?.season} />
          </Field>
          <AmountField id="cap-amount" name="amount" label={t("capAmountIn", { currency })} value={v?.amount} />
          <Field>
            <FieldLabel htmlFor="cap-from">{t("capFrom")}</FieldLabel>
            <Input id="cap-from" name="from" type="date" dir="ltr" required defaultValue={v?.from} />
          </Field>
          <Field>
            <FieldLabel htmlFor="cap-to">{t("capTo")}</FieldLabel>
            <Input id="cap-to" name="to" type="date" dir="ltr" required defaultValue={v?.to} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="cap-source">{t("capSource")}</FieldLabel>
          <Input id="cap-source" name="source" maxLength={300} required autoComplete="off" defaultValue={v?.source} aria-describedby="cap-source-hint" />
          <FieldDescription id="cap-source-hint">{t("capSourceHint")}</FieldDescription>
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("capAdd")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Switches one price cap off; the cap stays in the records. */
export function PriceCapEnd({ capId, label }: { capId: string; label: string }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(endPriceCap, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="capId" value={capId} />
      <WriteAlert error={state?.error} />
      <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
        {pending ? c("pending") : t("capEnd")}
      </Button>
    </form>
  );
}
