"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { addPriceCap, addSeasonPlaces, endPriceCap, endSeasonPlaces, saveCompanyDetails, saveCompanySettings, saveMinimumMarkup, saveOwnPhone, saveReminders, saveTripPackage } from "@/app/actions/settings";
import { AmountField } from "@/components/crm/finance-forms";
import { CodeSelect, TICK, TICK_ROW, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { isPilgrimage, PACKAGE_LINES_MAX, PILGRIMAGE_SERVICES, type ReminderKind } from "@/lib/crm-forms";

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

/** The Hajj or Umrah places the company has for the trips of a season, and where the number comes from. */
export function SeasonPlacesForm({ categories }: { categories: string[] }) {
  const s = useTranslations("Settings");
  const t = useTranslations("Seasons");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addSeasonPlaces, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("add")}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect id="places-service" name="service" label={s("capService")} group="serviceType" codes={[...PILGRIMAGE_SERVICES]} required value={v?.service} />
          <CodeSelect id="places-category" name="category" label={s("capCategory")} group="pilgrimageCategory" codes={categories} empty={t("allCategories")} value={v?.category} />
          <Field>
            <FieldLabel htmlFor="places-season">{s("capSeason")}</FieldLabel>
            <Input id="places-season" name="season" maxLength={60} required autoComplete="off" defaultValue={v?.season} />
          </Field>
          <Field>
            <FieldLabel htmlFor="places-count">{t("howMany")}</FieldLabel>
            <Input id="places-count" name="places" type="number" dir="ltr" min={1} max={99999} step={1} required defaultValue={v?.places} />
          </Field>
          <Field>
            <FieldLabel htmlFor="places-from">{t("from")}</FieldLabel>
            <Input id="places-from" name="from" type="date" dir="ltr" required defaultValue={v?.from} />
          </Field>
          <Field>
            <FieldLabel htmlFor="places-to">{t("to")}</FieldLabel>
            <Input id="places-to" name="to" type="date" dir="ltr" required defaultValue={v?.to} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="places-source">{t("source")}</FieldLabel>
          <Input id="places-source" name="source" maxLength={300} required autoComplete="off" defaultValue={v?.source} aria-describedby="places-source-hint" />
          <FieldDescription id="places-source-hint">{t("sourceHint")}</FieldDescription>
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("add")}
          </Button>
          <Saved shown={Boolean(state?.saved) && !pending} />
        </div>
      </FieldGroup>
    </form>
  );
}

const SWITCH_OFF = {
  cap: { end: endPriceCap, field: "capId", testId: "price-caps", list: "capsList", none: "capsNone" },
  places: { end: endSeasonPlaces, field: "placesId", testId: "season-list", list: "placesList", none: "placesNone" },
} as const;

/**
 * The price caps or season places in use, each with its switch. One form state for the whole list: the row that is
 * switched off goes, and the word that it worked stays.
 */
export function SwitchOffList({ kind, rows, mayEnd = true }: { kind: keyof typeof SWITCH_OFF; rows: { id: string; label: string; content: ReactNode }[]; mayEnd?: boolean }) {
  const { end, field, testId, list, none } = SWITCH_OFF[kind];
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(end, undefined);
  const hydrated = useHydrated();
  return (
    <div className="flex flex-col gap-3">
      <WriteAlert error={state?.error} />
      {rows.length ? (
        <ul aria-label={t(list)} className="divide-y" data-testid={testId}>
          {rows.map(({ id, label, content }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0">
              {content}
              {mayEnd ? (
                <form action={action}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name={field} value={id} />
                  <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit" aria-label={`${t("capEnd")}: ${label}`}>
                    {pending ? c("pending") : t("capEnd")}
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t(none)}</p>
      )}
      <Saved shown={Boolean(state?.saved) && !pending} />
    </div>
  );
}

type PackageLine = { service: string; category: string; description: string; price: string };
type StoredPackage = { id: string; name: string; nights: number; active: boolean; seen: string; lines: PackageLine[] };
const EMPTY_LINE: PackageLine = { service: "", category: "", description: "", price: "" };

/** The lines a package form opens with: those just refused, else the stored ones, else one empty line. */
function firstLines(values: Record<string, string> | undefined, stored: PackageLine[] | undefined) {
  const lines = values
    ? Array.from({ length: PACKAGE_LINES_MAX }, (_, row) => ({
        service: values[`l${row}service`] ?? "",
        category: values[`l${row}category`] ?? "",
        description: values[`l${row}description`] ?? "",
        price: values[`l${row}price`] ?? "",
      })).filter((entry) => Object.values(entry).some(Boolean))
    : (stored ?? []);
  return lines.length > 0 ? lines : [EMPTY_LINE];
}

type PackageLists = { services: string[]; categories: string[]; currency: string };

function PackageRow({ id, row, line, services, categories, currency, onRemove }: PackageLists & { id: string; row: number; line: PackageLine; onRemove?: () => void }) {
  const t = useTranslations("Settings");
  const [service, setService] = useState(line.service);
  return (
    <fieldset
      className="flex flex-col gap-3 rounded-lg border p-3"
      onChange={(event) => {
        const field = event.target;
        if (field instanceof HTMLSelectElement && field.name.endsWith("service")) setService(field.value);
      }}
    >
      <legend className="px-1 text-sm font-medium">{t("packageLine", { number: row + 1 })}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <CodeSelect id={`${id}-service`} name={`l${row}service`} label={t("packageService")} group="serviceType" codes={services} required value={line.service} />
        {isPilgrimage(service) ? (
          <CodeSelect id={`${id}-category`} name={`l${row}category`} label={t("packageCategory")} group="pilgrimageCategory" codes={categories} empty={t("packageNoCategory")} value={line.category} />
        ) : null}
        <Field>
          <FieldLabel htmlFor={`${id}-price`}>{t("packagePrice", { currency })}</FieldLabel>
          <Input id={`${id}-price`} name={`l${row}price`} type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={line.price} aria-describedby={`${id}-price-hint`} />
          <FieldDescription id={`${id}-price-hint`}>{t("packagePriceHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-text`}>{t("packageText")}</FieldLabel>
          <Input id={`${id}-text`} name={`l${row}description`} maxLength={500} autoComplete="off" defaultValue={line.description} />
        </Field>
      </div>
      {onRemove ? <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onRemove}>{t("packageRemoveLine", { number: row + 1 })}</Button> : null}
    </fieldset>
  );
}

/** A package's lines. A line's place gives its field names, so a removed line leaves no gap. */
function PackageRows({ id, first, ...lists }: PackageLists & { id: string; first: PackageLine[] }) {
  const t = useTranslations("Settings");
  const [rows, setRows] = useState(() => first.map((line, key) => ({ key, line })));
  return (
    <>
      {rows.map(({ key, line }, row) => (
        <PackageRow key={key} id={`${id}-l${key}`} row={row} line={line} onRemove={rows.length > 1 ? () => setRows(rows.filter((other) => other.key !== key)) : undefined} {...lists} />
      ))}
      <Button type="button" variant="outline" className="w-fit" disabled={rows.length >= PACKAGE_LINES_MAX} onClick={() => setRows([...rows, { key: Math.max(...rows.map((other) => other.key)) + 1, line: EMPTY_LINE }])}>
        {t("packageAddLine")}
      </Button>
    </>
  );
}

/** One trip package: a new one, or a stored one to change or retire. resetKey starts the fields again after a save. */
export function TripPackageForm({ pack, resetKey, ...lists }: PackageLists & { pack?: StoredPackage; resetKey: string }) {
  const t = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveTripPackage, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = `package-${pack?.id ?? "new"}`;
  return (
    <form action={action} aria-label={pack?.name ?? t("packageAdd")} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="packageId" value={pack?.id ?? ""} />
      <input type="hidden" name="seen" value={pack?.seen ?? ""} />
      <WriteAlert error={state?.error} />
      <FieldGroup key={`${resetKey}:${JSON.stringify(v ?? null)}`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>{t("packageName")}</FieldLabel>
            <Input id={`${id}-name`} name="packageName" maxLength={120} required autoComplete="off" defaultValue={v?.packageName ?? pack?.name} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-nights`}>{t("packageNights")}</FieldLabel>
            <Input id={`${id}-nights`} name="nights" type="number" inputMode="numeric" min={0} max={120} step={1} dir="ltr" required defaultValue={v?.nights ?? pack?.nights} />
          </Field>
        </div>
        <PackageRows id={id} first={firstLines(v, pack?.lines)} {...lists} />
        <Field>
          <label className={TICK_ROW}>
            <input type="checkbox" name="active" className={TICK} defaultChecked={v ? v.active === "on" : (pack?.active ?? true)} aria-describedby={`${id}-active-hint`} />
            {t("packageActive")}
          </label>
          <FieldDescription id={`${id}-active-hint`}>{t("packageActiveHint")}</FieldDescription>
        </Field>
      </FieldGroup>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">{pending ? c("pending") : t("packageSave")}</Button>
        <Saved shown={Boolean(state?.saved) && !pending} />
      </div>
    </form>
  );
}
