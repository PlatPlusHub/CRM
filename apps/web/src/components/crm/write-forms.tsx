"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  addContactMethod,
  addCustomerNote,
  advanceCampaign,
  advanceTask,
  assignLead,
  assignTask,
  claimMembership,
  convertLead,
  createCampaign,
  createCustomer,
  createLead,
  createTask,
  distributeLeads,
  mergeCustomer,
  moveLead,
  recordConsent,
  recordConversion,
  recordInteraction,
} from "@/app/actions/crm";
import { codeLabel } from "@/components/crm/display";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { CAMPAIGN_MOVES, TASK_MOVES } from "@/lib/crm-params";

/**
 * The FE-3 forms. Each carries the idempotency key its server page generated; the page renders again with a new key
 * after a success, and the caller remounts the form on that key, so one rendered form is one request however often it
 * is sent. After a refusal the same key stays, so a corrected resend is still that one request.
 */

type Place = { value: string; branch: string; department: string };
export type LeadFormOptions = { leadSources: string[]; serviceTypes: string[]; priorities: string[]; places: Place[]; defaultPlace: string | null };

/** A refusal in the person's words; `message` replaces the general wording where a form knows better (a duplicate campaign). */
function WriteAlert({ error, message }: { error: string | undefined; message?: string }) {
  const t = useTranslations("Crm.write");
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription data-error={error}>{message ?? t(`error.${error}`)}</AlertDescription>
    </Alert>
  );
}

/**
 * A new lead. With `call` it is a logged phone call (the Marketing "Log a call" link): the source starts at the ad call
 * and the caller's number is required, so the call can be followed up and later marked by quality for Google Ads.
 */
export function LeadForm({ idempotencyKey, options, customer, call }: { idempotencyKey: string; options: LeadFormOptions; customer: { id: string; full_name: string } | null; call?: boolean }) {
  const t = useTranslations("Crm");
  const m = useTranslations("Marketing");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createLead, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const firstSource = (call ? ["google_ads_call", "direct_call"] : ["manual_entry"]).find((c) => options.leadSources.includes(c)) ?? "";
  return (
    <form action={action} aria-label={t("write.newLead")}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      {customer ? <input type="hidden" name="customerId" value={customer.id} /> : null}
      {call ? <input type="hidden" name="call" value="on" /> : null}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        {customer ? <p className="text-sm">{t("write.forCustomer", { name: customer.full_name })}</p> : null}
        {call ? <p className="text-sm text-muted-foreground">{m("callHint")}</p> : null}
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
            <NativeSelect id="leadSource" name="leadSource" required defaultValue={v?.leadSource ?? firstSource} className="w-full">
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
              <Input id="customerPhone" name="customerPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" required={call} defaultValue={v?.customerPhone} />
            </Field>
          </div>
        )}
        <Field>
          <FieldLabel htmlFor="expectedValue">{t("expectedValue")}</FieldLabel>
          <Input id="expectedValue" name="expectedValue" inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" dir="ltr" defaultValue={v?.expectedValue} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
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
  const hydrated = useHydrated();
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
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.logInteraction")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * The lead's moves. They carry no idempotency key (the database's functions take none); each form carries what the page
 * showed (the status, or the handler) instead, so the action can tell a replay of a move that went through from a page
 * that went stale, and never repeats a move on a lead that changed meanwhile.
 */
export function MoveForm({ leadId, from, to }: { leadId: string; from: string; to: string }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(moveLead, undefined);
  const hydrated = useHydrated();
  const label = t("work.moveTo", { status: codeLabel(t, "leadStatus", to) ?? to });
  return (
    <form action={action} aria-label={label} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      <WriteAlert error={state?.error} />
      <Button type="submit" variant="outline" disabled={!hydrated || pending} className="w-fit">
        {pending ? t("write.pending") : label}
      </Button>
    </form>
  );
}

export function CloseForm({ leadId, from, targets, reasons }: { leadId: string; from: string; targets: readonly string[]; reasons: string[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(moveLead, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("work.close")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="from" value={from} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="closeTo">{t("work.closeAs")}</FieldLabel>
            <NativeSelect id="closeTo" name="to" required defaultValue={v?.to ?? (targets.length === 1 ? targets[0] : "")} className="w-full">
              <NativeSelectOption value="" disabled>
                {t("write.choose")}
              </NativeSelectOption>
              {targets.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {codeLabel(t, "leadStatus", c)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="closureReason">{t("closureReasonLabel")}</FieldLabel>
            <NativeSelect id="closureReason" name="closureReason" required defaultValue={v?.closureReason ?? ""} className="w-full">
              <NativeSelectOption value="" disabled>
                {t("write.choose")}
              </NativeSelectOption>
              {reasons.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {codeLabel(t, "closureReason", c)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="closeNote">{t("work.note")}</FieldLabel>
          <Textarea id="closeNote" name="reason" maxLength={500} rows={2} defaultValue={v?.reason} />
        </Field>
        <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("work.close")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ConvertForm({ leadId, customer }: { leadId: string; customer: string }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(convertLead, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("work.convert")} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="leadId" value={leadId} />
      <WriteAlert error={state?.error} />
      <p className="text-sm text-muted-foreground">{t("work.convertHint", { name: customer })}</p>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? t("write.pending") : t("work.convert")}
      </Button>
    </form>
  );
}

type Assignee = { id: string; full_name: string; email: string | null };

export function AssignForm({ leadId, current, assignees }: { leadId: string; current: string | null; assignees: Assignee[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(assignLead, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const label = current ? t("work.reassign") : t("work.assign");
  return (
    <form action={action} aria-label={label} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="current" value={current ?? ""} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="assignee">{t("work.handler")}</FieldLabel>
          <NativeSelect id="assignee" name="assignee" required defaultValue={v?.assignee ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {t("write.choose")}
            </NativeSelectOption>
            {assignees
              .filter((a) => a.id !== current)
              .map((a) => (
                // Names repeat across a tenant; the email tells two people with one name apart.
                <NativeSelectOption key={a.id} value={a.id}>
                  {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </Field>
        <Field>
          {/* A reassignment takes a lead from someone, so it says why; the first assignment may. */}
          <FieldLabel htmlFor="assignNote">{current ? t("work.why") : t("work.note")}</FieldLabel>
          <Textarea id="assignNote" name="reason" maxLength={500} rows={2} required={!!current} defaultValue={v?.reason} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : label}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * The inbox's round-robin distribution: the new, unassigned leads on this page, each ticked by hand (none is ticked at
 * first, so a send never hands out a lead nobody looked at). The database picks each handler: the eligible person of
 * the lead's branch and department who was assigned least recently.
 */
export function DistributeForm({ leads }: { leads: { id: string; title: string }[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(distributeLeads, undefined);
  const hydrated = useHydrated();
  return (
    <details className="rounded-lg border bg-muted/30 p-3" open={!!state?.error}>
      <summary className="cursor-pointer text-sm font-medium">{t("routing.title", { count: leads.length })}</summary>
      <form action={action} aria-label={t("routing.title", { count: leads.length })} className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="locale" value={locale} />
        <WriteAlert error={state?.error} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-muted-foreground">{t("routing.hint")}</legend>
          {leads.map((lead) => (
            <label key={lead.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="leadId" value={lead.id} className="size-4 shrink-0 accent-primary" />
              <span className="min-w-0 break-words">{lead.title}</span>
            </label>
          ))}
        </fieldset>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("routing.send")}
        </Button>
      </form>
    </details>
  );
}

type MergeCandidate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };

/**
 * Merge this customer into another record of the same person. The source (this page) is archived and the target keeps
 * everything; it cannot be undone here, so the form needs a reason and a ticked confirmation, and the database checks
 * the permission (MERGE_CUSTOMER_IDENTITY), the tenant and that neither record was merged already.
 */
export function MergeForm({ sourceId, name, candidates }: { sourceId: string; name: string; candidates: MergeCandidate[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(mergeCustomer, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("merge.title")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="sourceId" value={sourceId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="targetId">{t("merge.target")}</FieldLabel>
          <NativeSelect id="targetId" name="targetId" required defaultValue={v?.targetId ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {t("write.choose")}
            </NativeSelectOption>
            {candidates.map((c) => (
              <NativeSelectOption key={c.customer_id} value={c.customer_id}>
                {`${c.full_name} · ${c.matched_value}`}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="mergeReason">{t("work.why")}</FieldLabel>
          <Textarea id="mergeReason" name="reason" maxLength={500} rows={2} required defaultValue={v?.reason} />
        </Field>
        <Check id="confirm" label={t("merge.confirm", { name })} hint={t("merge.hint")} />
        <Button type="submit" variant="destructive" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("merge.send")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A yes/no field: the browser's own checkbox, sent as "on" when ticked, which is what the parsers read. */
function Check({ id, label, hint, defaultChecked }: { id: string; label: string; hint?: string; defaultChecked?: boolean }) {
  return (
    <Field orientation="horizontal">
      <input id={id} name={id} type="checkbox" defaultChecked={defaultChecked} className="size-4 shrink-0 accent-primary" aria-describedby={hint ? `${id}-hint` : undefined} />
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      </div>
    </Field>
  );
}

function CodeSelect({ id, label, group, codes, value, required, empty }: { id: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
  const t = useTranslations("Crm");
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} name={id} required={required} defaultValue={value ?? ""} className="w-full">
        <NativeSelectOption value="" disabled={required}>
          {empty ?? t("write.choose")}
        </NativeSelectOption>
        {codes.map((c) => (
          <NativeSelectOption key={c} value={c}>
            {codeLabel(t, group, c)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export type CustomerFormOptions = { customerTypes: string[]; preferredContacts: string[]; contactTypes: string[]; channels: string[] };

/**
 * The customer, note and consent forms each carry their own idempotency key, made by their page: a resend of a write
 * that went through returns the row it made rather than writing a second. A key is never shared between two forms,
 * because the database refuses the same key for a different request.
 */
export function CustomerForm({ idempotencyKey, options }: { idempotencyKey: string; options: CustomerFormOptions }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createCustomer, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const duplicates = state?.duplicates ?? [];
  return (
    <form action={action} aria-label={t("write.newCustomer")}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        {duplicates.length ? (
          <section aria-labelledby="duplicates-title" data-testid="duplicates" className="flex flex-col gap-2 rounded-lg border bg-background p-4 text-sm">
            <h2 id="duplicates-title" className="font-medium">
              {t("write.duplicatesTitle")}
            </h2>
            <ul className="flex flex-col gap-1">
              {duplicates.map((d) => (
                <li key={d.customer_id} className="flex flex-wrap gap-x-2">
                  <Link href={`/app/customers/${d.customer_id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                    {d.full_name}
                  </Link>
                  <span className="text-muted-foreground">
                    {codeLabel(t, "write.signal", d.matched_signal_type)} · <bdi dir="ltr">{d.matched_value}</bdi>
                  </span>
                </li>
              ))}
            </ul>
            <Check id="allowDuplicate" label={t("write.createAnyway")} hint={t("write.createAnywayHint")} />
          </section>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field>
              <FieldLabel htmlFor="fullName">{t("name")}</FieldLabel>
              <Input id="fullName" name="fullName" maxLength={200} required autoComplete="off" defaultValue={v?.fullName} />
            </Field>
          </div>
          <CodeSelect
            id="customerType"
            label={t("type")}
            group="customerType"
            codes={options.customerTypes}
            required
            value={v?.customerType ?? (options.customerTypes.includes("person") ? "person" : "")}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="primaryPhone">{t("phone")}</FieldLabel>
            <Input id="primaryPhone" name="primaryPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.primaryPhone} />
          </Field>
          <Field>
            <FieldLabel htmlFor="whatsapp">{t("contactType.whatsapp")}</FieldLabel>
            <Input id="whatsapp" name="whatsapp" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.whatsapp} />
          </Field>
          <Field>
            <FieldLabel htmlFor="primaryEmail">{t("email")}</FieldLabel>
            <Input id="primaryEmail" name="primaryEmail" type="email" maxLength={254} dir="ltr" autoComplete="off" defaultValue={v?.primaryEmail} />
          </Field>
        </div>
        <CodeSelect
          id="preferredContact"
          label={t("preferredContact")}
          group="preferredContactCode"
          codes={options.preferredContacts}
          value={v?.preferredContact}
          empty={t("write.notSpecified")}
        />
        <Check id="marketingOptIn" label={t("marketingOptIn")} defaultChecked={v?.marketingOptIn === "on"} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.createCustomer")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addContactMethod, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.addContact")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="customerId" value={customerId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect id="contactType" label={t("write.contactType")} group="contactType" codes={types} required value={v?.contactType} />
          <Field>
            <FieldLabel htmlFor="contactValue">{t("write.contactValue")}</FieldLabel>
            <Input id="contactValue" name="contactValue" maxLength={254} required dir="ltr" autoComplete="off" defaultValue={v?.contactValue} />
          </Field>
        </div>
        <Check id="isPrimary" label={t("write.makePrimary")} defaultChecked={v?.isPrimary === "on"} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.addContact")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addCustomerNote, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.addNote")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="noteText">{t("write.noteText")}</FieldLabel>
          <Textarea id="noteText" name="noteText" maxLength={2000} rows={3} required defaultValue={v?.noteText} />
        </Field>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <Check id="isPinned" label={t("write.pin")} defaultChecked={v?.isPinned === "on"} />
          <Check id="isConfidential" label={t("confidential")} hint={t("write.confidentialHint")} defaultChecked={v?.isConfidential === "on"} />
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.addNote")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** The one purpose the database takes today is advertising data use (ad_user_data); it refuses any other. */
export function ConsentForm({ customerId, idempotencyKey, channels }: { customerId: string; idempotencyKey: string; channels: string[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordConsent, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.recordConsent")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="purpose" value="ad_user_data" />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <p className="text-sm text-muted-foreground">{t("write.consentHint")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect id="consentStatus" label={t("write.consentDecision")} group="consentStatus" codes={["granted", "denied"]} required value={v?.consentStatus} />
          <CodeSelect id="consentChannel" label={t("write.consentChannel")} group="channel" codes={channels} required value={v?.consentChannel} />
        </div>
        <Field>
          <FieldLabel htmlFor="evidence">{t("write.evidence")}</FieldLabel>
          <Input id="evidence" name="evidence" maxLength={500} autoComplete="off" defaultValue={v?.evidence} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.recordConsent")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ClaimForm() {
  const t = useTranslations("App");
  const locale = useLocale();
  const [state, action, pending] = useActionState(claimMembership, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("claim")} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <p className="text-sm text-muted-foreground">{t("claimHint")}</p>
      {state?.error ? (
        <Alert variant="destructive">
          <AlertDescription data-error={state.error}>{t(state.error === "none" ? "claimNone" : "claimFailed")}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? t("claiming") : t("claim")}
      </Button>
    </form>
  );
}

export type TaskFormOptions = { types: string[]; priorities: string[]; mayAssign: boolean; staffId: string | null; assignees: Assignee[] };

/**
 * A new task. The form carries its own idempotency key, made by its page: a resend of a create that went through returns
 * without a second task. `back` is the page to return
 * to; the action accepts only the task list, a lead or a customer. The due time is read as Cairo wall-clock time.
 */
export function TaskForm({ idempotencyKey, back, options, related }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string } }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createTask, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("tasks.new")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="back" value={back} />
      {related ? (
        <>
          <input type="hidden" name="relatedType" value={related.type} />
          <input type="hidden" name="relatedId" value={related.id} />
        </>
      ) : null}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field>
              <FieldLabel htmlFor="taskTitle">{t("tasks.name")}</FieldLabel>
              <Input id="taskTitle" name="title" maxLength={200} required autoComplete="off" defaultValue={v?.title} />
            </Field>
          </div>
          <CodeSelect id="taskType" label={t("tasks.type")} group="taskType" codes={options.types} required value={v?.taskType ?? (options.types.includes("follow_up") ? "follow_up" : "")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="dueAt">{t("tasks.due")}</FieldLabel>
            <Input id="dueAt" name="dueAt" type="datetime-local" dir="ltr" aria-describedby="dueAt-hint" defaultValue={v?.dueAt} />
            <FieldDescription id="dueAt-hint">{t("tasks.dueHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="taskPriority">{t("priority")}</FieldLabel>
            <NativeSelect id="taskPriority" name="priority" defaultValue={v?.priority ?? (options.priorities.includes("normal") ? "normal" : "")} className="w-full">
              <NativeSelectOption value="">{t("write.notSpecified")}</NativeSelectOption>
              {options.priorities.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {codeLabel(t, "priorityCode", c)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          {options.mayAssign ? (
            <Field>
              <FieldLabel htmlFor="taskOwner">{t("tasks.owner")}</FieldLabel>
              <NativeSelect id="taskOwner" name="owner" defaultValue={v?.owner ?? ""} className="w-full">
                <NativeSelectOption value="">{t("tasks.me")}</NativeSelectOption>
                {options.assignees
                  .filter((a) => a.id !== options.staffId)
                  .map((a) => (
                    <NativeSelectOption key={a.id} value={a.id}>
                      {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
            </Field>
          ) : null}
        </div>
        <Field>
          <FieldLabel htmlFor="taskDescription">{t("tasks.details")}</FieldLabel>
          <Textarea id="taskDescription" name="description" maxLength={2000} rows={2} defaultValue={v?.description} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("tasks.add")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * The moves a task may make from its status (advance_task's table), as one form with a button per move. Like the lead
 * moves it carries the status the page showed, so a replay of a move that went through is told apart from a stale page.
 */
export function TaskMoves({ taskId, from, back }: { taskId: string; from: string; back: string }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(advanceTask, undefined);
  const hydrated = useHydrated();
  const moves = TASK_MOVES[from] ?? [];
  if (!moves.length) return null;
  return (
    <form action={action} aria-label={t("tasks.moves")} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="back" value={back} />
      <WriteAlert error={state?.error} />
      <div className="flex flex-wrap gap-2">
        {moves.map((to) => (
          <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "completed" ? "default" : to === "cancelled" ? "ghost" : "outline"} disabled={!hydrated || pending}>
            {t(`tasks.move.${to}`)}
          </Button>
        ))}
      </div>
    </form>
  );
}

/** Hand an open task to someone else (assign_task); it carries the owner the page showed, as the lead assignment does. */
export function TaskHandOver({ taskId, current, back, assignees }: { taskId: string; current: string; back: string; assignees: Assignee[] }) {
  const t = useTranslations("Crm");
  const locale = useLocale();
  const [state, action, pending] = useActionState(assignTask, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = `owner-${taskId}`;
  return (
    <details className="text-sm" open={!!state?.error}>
      <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">{t("tasks.handOver")}</summary>
      <form action={action} aria-label={t("tasks.handOver")} className="mt-2 flex flex-col gap-3">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="taskId" value={taskId} />
        <input type="hidden" name="current" value={current} />
        <input type="hidden" name="back" value={back} />
        <WriteAlert error={state?.error} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={id}>{t("tasks.handOverTo")}</FieldLabel>
            <NativeSelect id={id} name="owner" required defaultValue={v?.owner ?? ""} className="w-full">
              <NativeSelectOption value="" disabled>
                {t("write.choose")}
              </NativeSelectOption>
              {assignees
                .filter((a) => a.id !== current)
                .map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-note`}>{t("tasks.note")}</FieldLabel>
            <Input id={`${id}-note`} name="reason" maxLength={500} autoComplete="off" defaultValue={v?.reason} />
          </Field>
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("tasks.handOver")}
        </Button>
      </form>
    </details>
  );
}

/** A select over a Marketing code list, labelled from the Marketing namespace. */
function MarketingSelect({ id, label, group, codes, value, required }: { id: string; label: string; group: string; codes: readonly string[]; value?: string; required?: boolean }) {
  const t = useTranslations("Marketing");
  const c = useTranslations("Crm.write");
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} name={id} required={required} defaultValue={value ?? ""} className="w-full">
        <NativeSelectOption value="" disabled={required}>
          {c("choose")}
        </NativeSelectOption>
        {codes.map((code) => (
          <NativeSelectOption key={code} value={code}>
            {codeLabel(t, group, code)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

/**
 * A new ad campaign (create_marketing_campaign). It takes no idempotency key, so the form carries `since`: a resend finds
 * the campaign this user already added since then. The start time is Cairo wall-clock time.
 */
export function CampaignForm({ since, platforms }: { since: string; platforms: string[] }) {
  const t = useTranslations("Marketing");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createCampaign, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <FieldGroup>
        <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("duplicate") : undefined} />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field>
              <FieldLabel htmlFor="campaignName">{t("name")}</FieldLabel>
              <Input id="campaignName" name="campaignName" maxLength={200} required autoComplete="off" defaultValue={v?.campaignName} />
            </Field>
          </div>
          <MarketingSelect id="platform" label={t("platform")} group="platformCode" codes={platforms} required value={v?.platform ?? (platforms.includes("google_ads") ? "google_ads" : "")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="externalId">{t("externalId")}</FieldLabel>
            <Input id="externalId" name="externalId" maxLength={100} dir="ltr" autoComplete="off" spellCheck={false} aria-describedby="externalId-hint" defaultValue={v?.externalId} />
            <FieldDescription id="externalId-hint">{t("externalIdHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="startedAt">{t("startedAt")}</FieldLabel>
            <Input id="startedAt" name="startedAt" type="datetime-local" dir="ltr" aria-describedby="startedAt-hint" defaultValue={v?.startedAt} />
            <FieldDescription id="startedAt-hint">{t("startedHint")}</FieldDescription>
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A campaign's moves (advance_marketing_campaign), one button each; it carries the status the page showed. */
export function CampaignMoves({ campaignId, from, name }: { campaignId: string; from: string; name: string }) {
  const t = useTranslations("Marketing");
  const locale = useLocale();
  const [state, action, pending] = useActionState(advanceCampaign, undefined);
  const hydrated = useHydrated();
  const moves = CAMPAIGN_MOVES[from] ?? [];
  if (!moves.length) return null;
  return (
    <form action={action} aria-label={`${t("moves")}: ${name}`} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="campaignId" value={campaignId} />
      <input type="hidden" name="from" value={from} />
      <WriteAlert error={state?.error} />
      <div className="flex flex-wrap gap-2">
        {moves.map((to) => (
          <Button key={to} type="submit" name="to" value={to} size="sm" variant={to === "active" ? "default" : to === "archived" ? "ghost" : "outline"} disabled={!hydrated || pending}>
            {t(`move.${to}`)}
          </Button>
        ))}
      </div>
    </form>
  );
}

export type ConversionFormOptions = { conversionTypes: readonly string[]; campaigns: { id: string; campaign_name: string }[]; currency: string | null };

/**
 * Mark a lead's call or lead by quality for Google Ads (record_offline_conversion). The ad click and the currency are
 * read on the server from the lead and the company; the browser sends only the type, campaign, value and time. Like the
 * campaign form it carries `since`, so a resend finds the conversion this user already recorded for this lead.
 */
export function ConversionForm({ leadId, since, options, clickLinked }: { leadId: string; since: string; options: ConversionFormOptions; clickLinked: boolean }) {
  const t = useTranslations("Marketing");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordConversion, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("recordTitle")} className="rounded-lg border bg-background p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="since" value={since} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <p className="text-sm text-muted-foreground">
          {options.currency ? t("recordHint", { currency: options.currency }) : null}
          {clickLinked ? <span className="ms-1 font-medium text-foreground">{t("clickLinked")}</span> : null}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <MarketingSelect
            id="conversionType"
            label={t("type")}
            group="conversionType"
            codes={options.conversionTypes}
            required
            value={v?.conversionType ?? (options.conversionTypes.includes("qualified_phone_call") ? "qualified_phone_call" : "")}
          />
          <Field>
            <FieldLabel htmlFor="campaign">{t("campaign")}</FieldLabel>
            <NativeSelect id="campaign" name="campaign" defaultValue={v?.campaign ?? ""} className="w-full">
              <NativeSelectOption value="">{t("noCampaign")}</NativeSelectOption>
              {options.campaigns.map((k) => (
                <NativeSelectOption key={k.id} value={k.id}>
                  {k.campaign_name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {options.currency ? (
            <Field>
              <FieldLabel htmlFor="conversionValue">{`${t("value")} (${options.currency})`}</FieldLabel>
              <Input id="conversionValue" name="conversionValue" inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" dir="ltr" autoComplete="off" defaultValue={v?.conversionValue} />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="conversionAt">{t("conversionAt")}</FieldLabel>
            <Input id="conversionAt" name="conversionAt" type="datetime-local" dir="ltr" aria-describedby="conversionAt-hint" defaultValue={v?.conversionAt} />
            <FieldDescription id="conversionAt-hint">{t("startedHint")}</FieldDescription>
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("record")}
        </Button>
      </FieldGroup>
    </form>
  );
}
