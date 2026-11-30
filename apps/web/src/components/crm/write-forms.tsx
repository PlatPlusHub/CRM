"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { claimMembership, createLead, recordInteraction } from "@/app/actions/crm";
import { codeLabel } from "@/components/crm/display";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

/**
 * The FE-3 forms. Each carries the idempotency key its server page generated; the page renders again with a new key
 * after a success, and the caller remounts the form on that key, so one rendered form is one request however often it
 * is sent. After a refusal the same key stays, so a corrected resend is still that one request.
 */

type Place = { value: string; branch: string; department: string };
export type LeadFormOptions = { leadSources: string[]; serviceTypes: string[]; priorities: string[]; places: Place[]; defaultPlace: string | null };

function WriteAlert({ error }: { error: string | undefined }) {
  const t = useTranslations("Crm.write");
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription data-error={error}>{t(`error.${error}`)}</AlertDescription>
    </Alert>
  );
}

export function LeadForm({ idempotencyKey, options, customer }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createLead, undefined);
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.newLead")}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      {customer ? <input type="hidden" name="customerId" value={customer.id} /> : null}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        {customer ? <p className="text-sm">{t("write.forCustomer", { name: customer.full_name })}</p> : null}
        <Field>
          <FieldLabel htmlFor="title">{t("write.title")}</FieldLabel>
          <Input id="title" name="title" maxLength={200} required defaultValue={v?.title} />
        </Field>
        <Field>
          <FieldLabel htmlFor="placement">{t("department")}</FieldLabel>
          <NativeSelect id="placement" name="placement" required defaultValue={v?.placement ?? options.defaultPlace ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {t("write.choose")}
            </NativeSelectOption>
            {options.places.map((p) => (
              <NativeSelectOption key={p.value} value={p.value}>
                {`${p.branch} · ${p.department}`}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="leadSource">{t("source")}</FieldLabel>
            <NativeSelect id="leadSource" name="leadSource" required defaultValue={v?.leadSource ?? (options.leadSources.includes("manual_entry") ? "manual_entry" : "")} className="w-full">
              <NativeSelectOption value="" disabled>
                {t("write.choose")}
              </NativeSelectOption>
              {options.leadSources.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {codeLabel(t, "leadSource", c)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="serviceType">{t("service")}</FieldLabel>
            <NativeSelect id="serviceType" name="serviceType" defaultValue={v?.serviceType ?? ""} className="w-full">
              <NativeSelectOption value="">{t("write.notSpecified")}</NativeSelectOption>
              {options.serviceTypes.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {codeLabel(t, "serviceType", c)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="priority">{t("priority")}</FieldLabel>
            <NativeSelect id="priority" name="priority" defaultValue={v?.priority ?? (options.priorities.includes("normal") ? "normal" : "")} className="w-full">
              <NativeSelectOption value="">{t("write.notSpecified")}</NativeSelectOption>
              {options.priorities.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {codeLabel(t, "priorityCode", c)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        {customer ? null : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="customerName">{t("write.customerName")}</FieldLabel>
              <Input id="customerName" name="customerName" maxLength={200} autoComplete="off" defaultValue={v?.customerName} />
            </Field>
            <Field>
              <FieldLabel htmlFor="customerPhone">{t("phone")}</FieldLabel>
              <Input id="customerPhone" name="customerPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.customerPhone} />
            </Field>
          </div>
        )}
        <Field>
          <FieldLabel htmlFor="expectedValue">{t("expectedValue")}</FieldLabel>
          <Input id="expectedValue" name="expectedValue" inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" dir="ltr" defaultValue={v?.expectedValue} />
        </Field>
        <Button type="submit" disabled={pending} className="w-fit">
          {pending ? t("write.pending") : t("write.createLead")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordInteraction, undefined);
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.logInteraction")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="leadId" value={leadId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="interactionType">{t("write.interactionType")}</FieldLabel>
          <NativeSelect id="interactionType" name="interactionType" required defaultValue={v?.interactionType ?? ""} className="w-full sm:w-64">
            <NativeSelectOption value="" disabled>
              {t("write.choose")}
            </NativeSelectOption>
            {types.map((c) => (
              <NativeSelectOption key={c} value={c}>
                {codeLabel(t, "interactionType", c)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="summary">{t("write.summary")}</FieldLabel>
          <Textarea id="summary" name="summary" maxLength={2000} rows={3} defaultValue={v?.summary} />
        </Field>
        <Button type="submit" disabled={pending} className="w-fit">
          {pending ? t("write.pending") : t("write.logInteraction")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ClaimForm() {
  const t = useTranslations("App");
  const locale = useLocale();
  const [state, action, pending] = useActionState(claimMembership, undefined);
  return (
    <form action={action} aria-label={t("claim")} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <p className="text-sm text-muted-foreground">{t("claimHint")}</p>
      {state?.error ? (
        <Alert variant="destructive">
          <AlertDescription data-error={state.error}>{t(state.error === "none" ? "claimNone" : "claimFailed")}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? t("claiming") : t("claim")}
      </Button>
    </form>
  );
}
