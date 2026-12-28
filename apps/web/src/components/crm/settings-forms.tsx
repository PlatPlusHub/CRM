"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode } from "react";
import { addPriceCap, endPriceCap, saveCompanyDetails, saveCompanySettings, saveMinimumMarkup, saveOwnPhone, saveReminders } from "@/app/actions/settings";
import { AmountField } from "@/components/crm/finance-forms";
import { CodeSelect, TICK, TICK_ROW, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";

/** The word that a form's save worked, beside its button; always on the page, so a screen reader hears it arrive. */
function Saved({ shown }: { shown: boolean }) {
  const t = useTranslations("Settings");
  return (
    <p role="status" className="text-sm font-medium" data-testid="settings-saved">
      {shown ? t("saved") : null}
    </p>
  );
}

/** The signed-in user's own phone, the one detail of the profile they keep themselves. */
export function OwnPhoneForm({ phone }: { phone: string }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveOwnPhone, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("ownPhone")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="ownPhone">{t("ownPhone")}</FieldLabel>
          <Input id="ownPhone" name="ownPhone" type="tel" maxLength={40} autoComplete="tel" dir="ltr" defaultValue={state?.values?.ownPhone ?? phone} aria-describedby="ownPhone-hint" />
          <FieldDescription id="ownPhone-hint">{t("phoneHint")}</FieldDescription>
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("save")}
          </Button>
          <Saved shown={Boolean(state?.saved) && !pending} />
        </div>
      </FieldGroup>
    </form>
  );
}

export type CompanyDetails = { companyName: string; legalName: string; companyPhone: string; companyEmail: string };

/** Who the company is and how to reach it. */
export function CompanyDetailsForm({ values }: { values: CompanyDetails }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveCompanyDetails, undefined);
  const hydrated = useHydrated();
  const v = { ...values, ...state?.values };
  return (
    <form action={action} aria-label={t("companyDetails")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="companyName">{t("companyName")}</FieldLabel>
          <Input id="companyName" name="companyName" required maxLength={200} autoComplete="organization" dir="auto" defaultValue={v.companyName} />
        </Field>
        <Field>
          <FieldLabel htmlFor="legalName">{t("legalName")}</FieldLabel>
          <Input id="legalName" name="legalName" maxLength={200} autoComplete="off" dir="auto" defaultValue={v.legalName} aria-describedby="legalName-hint" />
          <FieldDescription id="legalName-hint">{t("legalNameHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="companyPhone">{t("companyPhone")}</FieldLabel>
          <Input id="companyPhone" name="companyPhone" type="tel" maxLength={40} autoComplete="off" dir="ltr" defaultValue={v.companyPhone} aria-describedby="companyPhone-hint" />
          <FieldDescription id="companyPhone-hint">{t("phoneHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="companyEmail">{t("companyEmail")}</FieldLabel>
          <Input id="companyEmail" name="companyEmail" type="email" maxLength={254} autoComplete="off" dir="ltr" defaultValue={v.companyEmail} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("save")}
          </Button>
          <Saved shown={Boolean(state?.saved) && !pending} />
        </div>
      </FieldGroup>
    </form>
  );
}

/** Which reminders the signed-in user receives. A new user receives them all. */
export function RemindersForm({ choices }: { choices: { kind: ReminderKind; on: boolean }[] }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveReminders, undefined);
  const hydrated = useHydrated();
  const sent = state?.error === "unsure" ? (state.values.kind ?? "").split(",") : null;
  return (
    <form action={action} aria-label={t("reminders")} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <WriteAlert error={state?.error} />
      <div className="flex flex-col">
        {choices.map(({ kind, on }) => (
          <label key={kind} className={TICK_ROW}>
            <input type="checkbox" name="kind" value={kind} defaultChecked={sent ? sent.includes(kind) : on} className={TICK} />
            {t(`reminder.${kind}`)}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("save")}
        </Button>
        <Saved shown={Boolean(state?.saved) && !pending} />
      </div>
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
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("save")}
          </Button>
          <Saved shown={Boolean(state?.saved) && !pending} />
        </div>
      </FieldGroup>
    </form>
  );
}

/** The lowest markup a service is sold at without a finance approval (MANAGE_TENANT_SETTINGS); empty means no rule. */
export function MinimumMarkupForm({ percent }: { percent: number | null }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveMinimumMarkup, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("markup")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="markup">{t("markupPercent")}</FieldLabel>
          <Input id="markup" name="markup" type="number" min={0} max={100} step={0.01} inputMode="decimal" autoComplete="off" dir="ltr" defaultValue={state?.values?.markup ?? percent ?? ""} aria-describedby="markup-hint" />
          <FieldDescription id="markup-hint">{t("markupPercentHint")}</FieldDescription>
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("save")}
          </Button>
          <Saved shown={Boolean(state?.saved) && !pending} />
        </div>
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
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("capAdd")}
          </Button>
          <Saved shown={Boolean(state?.saved) && !pending} />
        </div>
      </FieldGroup>
    </form>
  );
}

/**
 * The price caps in use, each with its switch. One form state for the whole list: the row that is switched off goes, and
 * the word that it worked stays.
 */
export function PriceCapList({ caps }: { caps: { id: string; label: string; content: ReactNode }[] }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(endPriceCap, undefined);
  const hydrated = useHydrated();
  return (
    <div className="flex flex-col gap-3">
      <WriteAlert error={state?.error} />
      {caps.length ? (
        <ul aria-label={t("capsList")} className="divide-y" data-testid="price-caps">
          {caps.map(({ id, label, content }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0">
              {content}
              <form action={action}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="capId" value={id} />
                <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
                  {pending ? c("pending") : t("capEnd")}
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("capsNone")}</p>
      )}
      <Saved shown={Boolean(state?.saved) && !pending} />
    </div>
  );
}
