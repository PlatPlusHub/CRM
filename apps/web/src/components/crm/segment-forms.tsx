"use client";

import { useLocale, useTranslations } from "next-intl";
import { archiveSegment, saveSegment } from "@/app/actions/settings";
import { codeLabel } from "@/components/crm/display";
import { AmountField } from "@/components/crm/finance-forms";
import { useLabels } from "@/components/crm/labels";
import { CountrySelect, TICK, TICK_ROW, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import type { Country } from "@/lib/countries";

export type SegmentOptions = { tags: string[]; months: { value: number; label: string }[]; countries: Country[]; currency: string | null; maySpend: boolean };
export type SegmentValues = { id: string; name: string; tags: string[]; lastTripMin: number | null; lastTripMax: number | null; country: string | null; months: number[]; minSpend: number | null };

function Ticks({ legend, hint, name, options, chosen }: { legend: string; hint: string; name: string; options: { value: string; label: string }[]; chosen: string[] }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <div className="flex flex-wrap gap-x-5">
        {options.map(({ value, label }) => (
          <label key={value} className={TICK_ROW}>
            <input type="checkbox" name={name} value={value} defaultChecked={chosen.includes(value)} className={TICK} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A new segment, or `segment`'s rules changed (save_customer_segment writes every rule, so the form always holds them all). */
export function SegmentForm({ options, segment }: { options: SegmentOptions; segment?: SegmentValues }) {
  const t = useTranslations("Segments");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveSegment, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const number = (value: number | null | undefined) => (value === null || value === undefined ? undefined : String(value));
  const list = (sent: string | undefined, saved: (string | number)[] = []) => (v ? (sent ?? "").split(",") : saved.map(String));
  const label = segment ? t("edit") : t("new");
  return (
    <form action={action} aria-label={label}>
      <input type="hidden" name="locale" value={locale} />
      {segment ? <input type="hidden" name="segmentId" value={segment.id} /> : null}
      <FieldGroup>
        <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("nameTaken") : undefined} />
        <Field>
          <FieldLabel htmlFor="segmentName">{t("name")}</FieldLabel>
          <Input id="segmentName" name="name" required maxLength={100} autoComplete="off" defaultValue={v?.name ?? segment?.name} aria-describedby="segmentName-hint" />
          <FieldDescription id="segmentName-hint">{t("nameHint")}</FieldDescription>
        </Field>
        <Ticks
          legend={t("tags")}
          hint={t("tagsHint")}
          name="tag"
          options={options.tags.map((tag) => ({ value: tag, label: codeLabel(crm, "tag", tag) ?? tag }))}
          chosen={list(v?.tag, segment?.tags)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {(["lastTripMin", "lastTripMax"] as const).map((name) => (
            <Field key={name}>
              <FieldLabel htmlFor={name}>{t(name)}</FieldLabel>
              <Input id={name} name={name} type="number" min={0} max={36500} step={1} inputMode="numeric" dir="ltr" defaultValue={v?.[name] ?? number(segment?.[name])} aria-describedby={`${name}-hint`} />
              <FieldDescription id={`${name}-hint`}>{name === "lastTripMin" ? t("lastTripMinHint") : t("lastTripMaxHint")}</FieldDescription>
            </Field>
          ))}
        </div>
        <CountrySelect id="segmentCountry" name="country" label={t("country")} countries={options.countries} value={v?.country ?? segment?.country ?? undefined} />
        <Ticks
          legend={t("months")}
          hint={t("monthsHint")}
          name="month"
          options={options.months.map((m) => ({ value: String(m.value), label: m.label }))}
          chosen={list(v?.month, segment?.months)}
        />
        {options.maySpend && options.currency ? (
          <AmountField id="minSpend" required={false} label={t("minSpend", { currency: options.currency })} hint={t("minSpendHint")} value={v?.minSpend ?? number(segment?.minSpend)} />
        ) : null}
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : segment ? t("save") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Archive a segment: it leaves the list and its name is free again. The customers in it are untouched. */
export function SegmentArchive({ segmentId }: { segmentId: string }) {
  const t = useTranslations("Segments");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(archiveSegment, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("archive")} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="segmentId" value={segmentId} />
      <p className="text-sm text-muted-foreground">{t("archiveHint")}</p>
      <WriteAlert error={state?.error} />
      <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("archive")}
      </Button>
    </form>
  );
}
