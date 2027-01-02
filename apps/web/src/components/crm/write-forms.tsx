"use client";

import { Check as CheckMark, Plus } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useLabels } from "@/components/crm/labels";
import { PassportReader } from "@/components/crm/passport-reader";
import { typedFields, useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  addContactMethod,
  addCustomerNote,
  addBookingItem,
  addPassenger,
  addPackageToQuotation,
  addQuotationItem,
  correctQuotationItem,
  addQuotationLines,
  advanceBooking,
  advanceBookingItem,
  advanceCampaign,
  advanceQuotation,
  advanceTask,
  assignLead,
  assignLeads,
  assignTask,
  changeTasks,
  claimMembership,
  confirmDocumentFile,
  convertLead,
  createBooking,
  createCampaign,
  createCustomer,
  createLead,
  createQuotation,
  renewQuotation,
  createSupplier,
  createTask,
  distributeLeads,
  mergeCustomer,
  moveCustomerBranch,
  moveLead,
  recordConsent,
  recordConversion,
  recordInteraction,
  saveItemCost,
  uploadDocument,
  addDocumentVersion,
  type FileState,
  type WriteState,
  archiveDocument,
  setDocumentHold,
  reassignBookingItem,
  correctManifest,
  linkInternalSupplier,
  markNotificationsRead,
  requestFinanceApproval,
  reviewFinanceApproval,
  withdrawFinanceApproval,
  addServiceDetail,
  removeServiceDetail,
  setTag,
  type BulkResult,
} from "@/app/actions/crm";
import { Disclosure, GroupTitle } from "@/components/app/disclosure";
import { codeLabel } from "@/components/crm/display";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Link, useRouter } from "@/i18n/navigation";
import { BATCH_MAX, DOCUMENT_ACCEPT, isPilgrimage } from "@/lib/crm-forms";
import { fileIdentity, sendFile } from "@/lib/send-file";
import type { Country } from "@/lib/countries";
import { DETAIL_CATALOGS, type DetailCatalog, type DetailField, type DetailKind, detailKindsFor, SERVICE_DETAILS, type ServiceDetail } from "@/lib/service-details";
import { BOOKING_ITEM_MOVES, CAMPAIGN_MOVES, QUOTATION_MOVE_PERMISSION, QUOTATION_MOVES, TASK_MOVES, type DocumentTarget } from "@/lib/crm-params";

/**
 * The FE-3 forms. Each carries the idempotency key its server page generated; the page renders again with a new key
 * after a success, and the caller remounts the form on that key, so one rendered form is one request however often it
 * is sent. After a refusal the same key stays, so a corrected resend is still that one request.
 */

type Place = { value: string; branch: string; department: string };
export type LeadFormOptions = { leadSources: string[]; serviceTypes: string[]; priorities: string[]; places: Place[]; defaultPlace: string | null };

/** A tick box and its row in a list, 24 and 44 px high: rows closer than that fail the 24 px target rule as soon as the top bar covers part of one. */
export const TICK = "size-6 shrink-0 accent-primary";
export const TICK_ROW = "flex min-h-11 items-center gap-3 text-sm";

/** A refusal in the person's words; `message` replaces the general wording where a form knows better (a duplicate campaign). */
export function WriteAlert({ error, message }: { error: string | undefined; message?: string }) {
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
  const t = useLabels();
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
        <GroupTitle title={t("write.mainDetails")} need="mandatory" />
        {customer ? <p className="text-sm">{t("write.forCustomer", { name: customer.full_name })}</p> : null}
        {call ? <p className="text-sm text-muted-foreground">{m("callHint")}</p> : null}
        <Field>
          <FieldLabel htmlFor="title">{t("write.title")}</FieldLabel>
          <Input id="title" name="title" maxLength={200} required defaultValue={v?.title} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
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
        <Disclosure title={t("write.moreDetails")} need="optional" remember="lead-more" open={!!state?.error && !!(v?.serviceType || v?.expectedValue)} className="shadow-none">
          <div className="grid gap-4 sm:grid-cols-3">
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
            <Field>
              <FieldLabel htmlFor="expectedValue">{t("expectedValue")}</FieldLabel>
              <Input id="expectedValue" name="expectedValue" inputMode="decimal" pattern="\d{1,12}(\.\d{1,2})?" dir="ltr" defaultValue={v?.expectedValue} />
            </Field>
          </div>
        </Disclosure>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.createLead")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function InteractionForm({ idempotencyKey, leadId, types }: { idempotencyKey: string; leadId: string; types: string[] }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordInteraction, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.logInteraction")} className="surface p-4">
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
  const t = useLabels();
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
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(moveLead, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("work.close")} className="surface p-4">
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
  const t = useLabels();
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
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(assignLead, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const label = current ? t("work.reassign") : t("work.assign");
  return (
    <form action={action} aria-label={label} className="surface p-4">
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
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(distributeLeads, undefined);
  const hydrated = useHydrated();
  return (
    <Disclosure title={t("routing.title", { count: leads.length })} open={!!state?.error}>
      <form action={action} aria-label={t("routing.title", { count: leads.length })} className="flex flex-col gap-3">
        <input type="hidden" name="locale" value={locale} />
        <WriteAlert error={state?.error} />
        <fieldset className="flex flex-col">
          <legend className="mb-2 text-sm text-muted-foreground">{t("routing.hint")}</legend>
          {leads.map((lead) => (
            <label key={lead.id} className={TICK_ROW}>
              <input type="checkbox" name="leadId" value={lead.id} className={TICK} />
              <span className="min-w-0 break-words">{lead.title}</span>
            </label>
          ))}
        </fieldset>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("routing.send")}
        </Button>
      </form>
    </Disclosure>
  );
}

/** A record a bulk form offers: the value its tick box sends says what the page showed, so a later change is refused. */
type BulkRow = { id: string; title: string; value: string };
type BulkReport = { error: NonNullable<BulkResult["error"]> } | { error?: undefined; done: number; refused: (BulkResult["refused"][number] & { title: string })[] };

/**
 * One action on several ticked records of the page (28). Every record is written on its own, so the answer names how
 * many went through and which were refused, and why. The report outlives the list: a record that was the last to offer
 * leaves the page with the answer still on it. The ticks go with the send, so a second press can never repeat one.
 */
function BulkForm({ name, rows, send, submit, children }: { name: string; rows: BulkRow[]; send: (data: FormData) => Promise<BulkResult>; submit: string; children: (ticked: string[]) => React.ReactNode }) {
  const t = useLabels();
  const locale = useLocale();
  const hydrated = useHydrated();
  const [ticked, setTicked] = useState<string[]>([]);
  const [state, action, pending] = useActionState(async (_: BulkReport | undefined, data: FormData): Promise<BulkReport> => {
    const { error, ...result } = await send(data);
    return error ? { error } : { ...result, refused: result.refused.map((r) => ({ ...r, title: rows.find((row) => row.id === r.id)?.title ?? "" })) };
  }, undefined);
  const count = (form: HTMLFormElement) => setTicked(new FormData(form).getAll("row").map(String));
  const tickAll = (form: HTMLFormElement) => {
    form.querySelectorAll<HTMLInputElement>('input[name="row"]').forEach((box, i) => {
      box.checked = i < BATCH_MAX;
    });
    count(form);
  };
  if (!rows.length && !state) return null;
  return (
    <Disclosure title={name} open={!!state}>
      <div className="flex flex-col gap-4">
        <WriteAlert error={state?.error} />
        {state && !state.error ? (
          <div role="status" className="flex flex-col gap-1 text-sm">
            <p className="font-medium">{t("bulk.done", { count: state.done })}</p>
            {state.refused.length ? (
              <>
                <p>{t("bulk.refused", { count: state.refused.length })}</p>
                <ul className="flex list-disc flex-col gap-1 ps-5">
                  {state.refused.map((r) => (
                    <li key={r.id} data-error={r.error} className="break-words">
                      <span className="font-medium">{r.title}</span>: {t(`write.error.${r.error}`)}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}
        {rows.length ? (
          <form action={action} aria-label={name} onChange={(event) => count(event.currentTarget)} onReset={() => setTicked([])} className="flex flex-col gap-4">
            <input type="hidden" name="locale" value={locale} />
            <fieldset className="flex flex-col">
              <legend className="mb-2 text-sm text-muted-foreground">{t("bulk.hint", { max: BATCH_MAX })}</legend>
              {rows.map((row) => (
                <label key={row.id} className={TICK_ROW}>
                  <input type="checkbox" name="row" value={row.value} className={TICK} />
                  <span className="min-w-0 break-words">{row.title}</span>
                </label>
              ))}
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" size="sm" disabled={!hydrated || pending} onClick={(event) => event.currentTarget.form && tickAll(event.currentTarget.form)}>
                {rows.length > BATCH_MAX ? t("bulk.first", { max: BATCH_MAX }) : t("bulk.all")}
              </Button>
              <p className="text-sm text-muted-foreground">{t("bulk.ticked", { count: ticked.length })}</p>
            </div>
            <FieldGroup>{children(ticked)}</FieldGroup>
            <Button type="submit" disabled={!hydrated || pending || !ticked.length || ticked.length > BATCH_MAX} className="w-fit">
              {pending ? t("write.pending") : submit}
            </Button>
          </form>
        ) : null}
      </div>
    </Disclosure>
  );
}

const personName = (a: Assignee) => (a.email ? `${a.full_name} · ${a.email}` : a.full_name);

/** Several leads to one person. A lead somebody already holds is reassigned, and that asks for a reason, as on its page. */
export function BulkAssignForm({ leads, assignees }: { leads: { id: string; title: string; handler: string | null }[]; assignees: Assignee[] }) {
  const t = useLabels();
  const rows = leads.map((lead) => ({ id: lead.id, title: lead.title, value: `${lead.id}|${lead.handler ?? ""}` }));
  return (
    <BulkForm name={t("bulk.leads")} rows={rows} send={assignLeads} submit={t("work.assign")}>
      {(ticked) => {
        const held = ticked.some((value) => !value.endsWith("|"));
        return (
          <>
            <Field>
              <FieldLabel htmlFor="bulkAssignee">{t("work.handler")}</FieldLabel>
              <NativeSelect id="bulkAssignee" name="assignee" required defaultValue="" className="w-full">
                <NativeSelectOption value="" disabled>
                  {t("write.choose")}
                </NativeSelectOption>
                {assignees.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {personName(a)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="bulkReason">{held ? t("work.why") : t("work.note")}</FieldLabel>
              <Textarea id="bulkReason" name="reason" maxLength={500} rows={2} required={held} />
            </Field>
          </>
        );
      }}
    </BulkForm>
  );
}

/** Several open tasks completed, cancelled or handed to one person; the choices follow what the reader may do. */
export function BulkTasksForm({ tasks, mayMove, assignees }: { tasks: { id: string; title: string; status: string; owner: string | null }[]; mayMove: boolean; assignees: Assignee[] }) {
  const t = useLabels();
  const rows = tasks.map((task) => ({ id: task.id, title: task.title, value: `${task.id}|${task.status}|${task.owner ?? ""}` }));
  return (
    <BulkForm name={t("bulk.tasks")} rows={rows} send={changeTasks} submit={t("bulk.apply")}>
      {() => (
        <>
          <Field>
            <FieldLabel htmlFor="bulkDo">{t("bulk.do")}</FieldLabel>
            <NativeSelect id="bulkDo" name="do" required defaultValue="" className="w-full">
              <NativeSelectOption value="" disabled>
                {t("write.choose")}
              </NativeSelectOption>
              {mayMove
                ? (["completed", "cancelled"] as const).map((status) => (
                    <NativeSelectOption key={status} value={`status:${status}`}>
                      {t(`tasks.move.${status}`)}
                    </NativeSelectOption>
                  ))
                : null}
              {assignees.length ? (
                <NativeSelectOptGroup label={t("tasks.handOver")}>
                  {assignees.map((a) => (
                    <NativeSelectOption key={a.id} value={`owner:${a.id}`}>
                      {personName(a)}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ) : null}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="bulkNote">{t("tasks.note")}</FieldLabel>
            <Textarea id="bulkNote" name="reason" maxLength={500} rows={2} />
          </Field>
        </>
      )}
    </BulkForm>
  );
}

type MergeCandidate = { customer_id: string; full_name: string; matched_signal_type: string; matched_value: string };

/**
 * Merge this customer into another record of the same person. The source (this page) is archived and the target keeps
 * everything; it cannot be undone here, so the form needs a reason and a ticked confirmation, and the database checks
 * the permission (MERGE_CUSTOMER_IDENTITY), the tenant and that neither record was merged already.
 */
export function MergeForm({ sourceId, name, candidates }: { sourceId: string; name: string; candidates: MergeCandidate[] }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(mergeCustomer, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("merge.title")} className="surface p-4">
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
export function Check({ id, name = id, label, hint, defaultChecked }: { id: string; name?: string; label: string; hint?: string; defaultChecked?: boolean }) {
  return (
    <Field orientation="horizontal">
      <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} className={TICK} aria-describedby={hint ? `${id}-hint` : undefined} />
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      </div>
    </Field>
  );
}

/** `name` only where one page repeats the form per record, so ids stay unique while the action reads the same field. */
export function CodeSelect({ id, name = id, label, group, codes, value, required, empty }: { id: string; name?: string; label: string; group: string; codes: string[]; value?: string; required?: boolean; empty?: string }) {
  const t = useLabels();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} name={name} required={required} defaultValue={value ?? ""} className="w-full">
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
  const t = useLabels();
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
          <section aria-labelledby="duplicates-title" data-testid="duplicates" className="flex flex-col gap-2 surface p-4 text-sm">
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
        <GroupTitle title={t("write.mainDetails")} need="mandatory" />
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="primaryPhone">{t("phone")}</FieldLabel>
            <Input id="primaryPhone" name="primaryPhone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.primaryPhone} />
          </Field>
          <Field>
            <FieldLabel htmlFor="primaryEmail">{t("email")}</FieldLabel>
            <Input id="primaryEmail" name="primaryEmail" type="email" maxLength={254} dir="ltr" autoComplete="off" defaultValue={v?.primaryEmail} />
          </Field>
        </div>
        <Disclosure title={t("write.moreDetails")} need="optional" remember="customer-more" open={!!state?.error && !!(v?.whatsapp || v?.preferredContact || v?.marketingOptIn)} className="shadow-none">
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="whatsapp">{t("contactType.whatsapp")}</FieldLabel>
                <Input id="whatsapp" name="whatsapp" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.whatsapp} />
              </Field>
              <CodeSelect
                id="preferredContact"
                label={t("preferredContact")}
                group="preferredContactCode"
                codes={options.preferredContacts}
                value={v?.preferredContact}
                empty={t("write.notSpecified")}
              />
            </div>
            <Check id="marketingOptIn" label={t("marketingOptIn")} defaultChecked={v?.marketingOptIn === "on"} />
          </FieldGroup>
        </Disclosure>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? t("write.pending") : t("write.createCustomer")}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ContactForm({ customerId, types }: { customerId: string; types: string[] }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(addContactMethod, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.addContact")} className="surface p-4">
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

/** The branch a customer belongs to; only holders of VIEW_ALL_BRANCHES may move one, and only to an open branch. */
export function CustomerBranchForm({ customerId, branchId, branches }: { customerId: string; branchId: string | null; branches: { id: string; name: string }[] }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(moveCustomerBranch, undefined);
  const hydrated = useHydrated();
  const others = branches.filter((b) => b.id !== branchId);
  return (
    <form action={action} aria-label={t("write.moveBranch")} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="customerId" value={customerId} />
      <WriteAlert error={state?.error} />
      <p className="text-sm text-muted-foreground">{t("write.moveBranchHint")}</p>
      <Field>
        <FieldLabel htmlFor="branchId">{t("write.newBranch")}</FieldLabel>
        <NativeSelect id="branchId" name="branchId" required defaultValue={state?.values.branchId ?? ""} className="w-full sm:w-80">
          <NativeSelectOption value="" disabled>
            {t("write.choose")}
          </NativeSelectOption>
          {others.map((b) => (
            <NativeSelectOption key={b.id} value={b.id}>
              {b.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? t("write.pending") : t("write.moveBranch")}
      </Button>
    </form>
  );
}

/**
 * A customer's or a lead's tags. Whoever may change them sees every tag as a button, pressed when it is on; everyone
 * else sees the ones that are on.
 */
export function Tags({ on, id, tags, codes, mayChange }: { on: "customer" | "lead"; id: string; tags: string[]; codes: string[]; mayChange: boolean }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(setTag, undefined);
  const hydrated = useHydrated();
  // A tag that is on but no longer offered can still be taken off.
  const all = [...codes, ...tags.filter((tag) => !codes.includes(tag))];
  if (!mayChange) {
    return tags.length === 0 ? (
      <p className="text-sm text-muted-foreground">{t("noTags")}</p>
    ) : (
      <ul aria-label={t("tags")} className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li key={tag}>
            <Badge variant="secondary">{codeLabel(t, "tag", tag)}</Badge>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <form action={action} aria-label={t("tags")} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="on" value={on} />
      <input type="hidden" name="id" value={id} />
      <WriteAlert error={state?.error} />
      <div className="flex flex-wrap gap-2">
        {all.map((tag) => {
          const isOn = tags.includes(tag);
          return (
            <Button key={tag} type="submit" name="tag" value={`${isOn ? "remove" : "add"}:${tag}`} variant={isOn ? "default" : "outline"} size="sm" aria-pressed={isOn} disabled={!hydrated || pending} className="rounded-full">
              {isOn ? <CheckMark aria-hidden /> : <Plus aria-hidden />}
              {codeLabel(t, "tag", tag)}
            </Button>
          );
        })}
      </div>
    </form>
  );
}

export function NoteForm({ customerId, idempotencyKey }: { customerId: string; idempotencyKey: string }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(addCustomerNote, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.addNote")} className="surface p-4">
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
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(recordConsent, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("write.recordConsent")} className="surface p-4">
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
export function TaskForm({ idempotencyKey, back, options, related, taskType = "follow_up" }: { idempotencyKey: string; back: string; options: TaskFormOptions; related?: { type: "lead" | "customer"; id: string }; taskType?: string }) {
  const t = useLabels();
  const locale = useLocale();
  const [state, action, pending] = useActionState(createTask, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("tasks.new")} className="surface p-4">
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
        <GroupTitle title={t("write.mainDetails")} need="mandatory" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field>
              <FieldLabel htmlFor="taskTitle">{t("tasks.name")}</FieldLabel>
              <Input id="taskTitle" name="title" maxLength={200} required autoComplete="off" defaultValue={v?.title} />
            </Field>
          </div>
          <CodeSelect id="taskType" label={t("tasks.type")} group="taskType" codes={options.types} required value={v?.taskType ?? (options.types.includes(taskType) ? taskType : "")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="dueAt">{t("tasks.due")}</FieldLabel>
            <Input id="dueAt" name="dueAt" type="datetime-local" dir="ltr" aria-describedby="dueAt-hint" defaultValue={v?.dueAt} />
            <FieldDescription id="dueAt-hint">{t("tasks.dueHint")}</FieldDescription>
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
        <Disclosure title={t("write.moreDetails")} need="optional" remember="task-more" open={!!state?.error && !!v?.description} className="shadow-none">
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-3">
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
            </div>
            <Field>
              <FieldLabel htmlFor="taskDescription">{t("tasks.details")}</FieldLabel>
              <Textarea id="taskDescription" name="description" maxLength={2000} rows={2} defaultValue={v?.description} />
            </Field>
          </FieldGroup>
        </Disclosure>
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
  const t = useLabels();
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
  const t = useLabels();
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
    <form action={action} aria-label={t("new")} className="surface p-4">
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
    <form action={action} aria-label={t("recordTitle")} className="surface p-4">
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

/**
 * A new draft quotation for one customer, from one of their leads when the page came from it. The currency is the
 * company's and the number the database's; the browser sends only the customer, the lead, the validity date and the
 * form's key, under which the database makes one quotation. With `copy` it also offers the lines of another quotation,
 * each to keep, change or leave out before the draft is made.
 */
export function QuotationForm({
  idempotencyKey,
  customer,
  lead,
  currency,
  copy,
}: {
  idempotencyKey: string;
  customer: { id: string; full_name: string };
  lead: { id: string; title: string } | null;
  currency: string | null;
  copy?: { id: string; number: string; currency: string | null; items: CopiedItem[] };
}) {
  const t = useTranslations("Quotations");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createQuotation, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="customerId" value={customer.id} />
      <input type="hidden" name="currency" value={currency ?? ""} />
      {lead ? <input type="hidden" name="leadId" value={lead.id} /> : null}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("customer")}</dt>
            <dd className="font-medium">{customer.full_name}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("lead")}</dt>
            <dd className="font-medium">{lead?.title ?? t("noLead")}</dd>
          </div>
        </dl>
        <Field>
          <FieldLabel htmlFor="validUntil">{t("validUntil")}</FieldLabel>
          <Input id="validUntil" name="validUntil" type="date" dir="ltr" className="w-fit" aria-describedby="validUntil-hint" defaultValue={v?.validUntil} />
          <FieldDescription id="validUntil-hint">{currency ? t("validHint", { currency }) : t("validHintNoCurrency")}</FieldDescription>
        </Field>
        {copy ? (
          <>
            <input type="hidden" name="from" value={copy.id} />
            {copy.currency !== currency ? <p className="text-sm font-medium">{t("copyCurrency", { number: copy.number, currency: copy.currency ?? "—" })}</p> : null}
            {copy.items.map((item) => (
              <CopiedLine key={item.id} item={item} currency={currency} priced={copy.currency === currency} values={v} hydrated={hydrated} />
            ))}
          </>
        ) : null}
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

type CopiedItem = { id: string; service_type_code: string; program_category_code: string | null; description: string | null; quantity: number; unit_price: number };

/**
 * One line of the quotation being copied. The tick is uncontrolled with its default kept in step, so React's form reset
 * after a refusal keeps a line that was left out; a line left out sends nothing and its empty price blocks nothing.
 */
function CopiedLine({ item, currency, priced, values, hydrated }: { item: CopiedItem; currency: string | null; priced: boolean; values: Record<string, string> | undefined; hydrated: boolean }) {
  const t = useTranslations("Quotations");
  const crm = useLabels();
  const [use, setUse] = useState(true);
  const id = (name: string) => `${name}-${item.id}`;
  const first = (name: string, own: string) => values?.[id(name)] ?? own;
  return (
    <fieldset data-testid="copied-line" className="flex flex-col gap-3 rounded-lg border p-3 sm:p-4">
      <legend className="px-1 text-sm font-medium">
        {codeLabel(crm, "serviceType", item.service_type_code)}
        {item.program_category_code ? ` · ${codeLabel(crm, "pilgrimageCategory", item.program_category_code)}` : null}
      </legend>
      <label className={TICK_ROW}>
        <input type="checkbox" name="use" value={item.id} defaultChecked={use} disabled={!hydrated} onChange={(event) => setUse(event.target.checked)} className={TICK} />
        {t("copyUse")}
      </label>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor={id("description")}>{t("description")}</FieldLabel>
          <Input id={id("description")} name={id("description")} maxLength={500} dir="auto" disabled={!use} defaultValue={first("description", item.description ?? "")} />
        </Field>
        <Field>
          <FieldLabel htmlFor={id("quantity")}>{t("quantity")}</FieldLabel>
          <Input id={id("quantity")} name={id("quantity")} type="number" inputMode="decimal" min="0.01" max={10000} step="0.01" dir="ltr" required disabled={!use} defaultValue={first("quantity", String(item.quantity))} />
        </Field>
        <Field>
          <FieldLabel htmlFor={id("unitPrice")}>{currency ? t("unitPrice", { currency }) : t("unitPriceLabel")}</FieldLabel>
          <Input id={id("unitPrice")} name={id("unitPrice")} type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required disabled={!use} defaultValue={first("unitPrice", priced ? String(item.unit_price) : "")} />
        </Field>
      </div>
    </fieldset>
  );
}

/** A line on a draft quotation: a service, how many and the unit price in the quotation's currency; the database totals it. */
export function QuotationItemForm({
  quotationId,
  since,
  services,
  categories,
  caps,
  currency,
}: {
  quotationId: string;
  since: string;
  services: string[];
  categories: string[];
  /** Today's price caps in the quotation's currency; a service with any cap needs a category. */
  caps: { service: string; category: string; amount: number }[];
  currency: string;
}) {
  const crm = useLabels();
  const format = useFormatter();
  const t = useTranslations("Quotations");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addQuotationItem, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const [service, setService] = useState("");
  const capped = caps.filter((cap) => cap.service === service);
  return (
    <form
      action={action}
      aria-label={t("addItem")}
      className="surface p-4"
      onChange={(event) => {
        const field = event.target;
        if (field instanceof HTMLSelectElement && field.name === "serviceType") setService(field.value);
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <input type="hidden" name="quotationId" value={quotationId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <CodeSelect id="serviceType" label={t("service")} group="serviceType" codes={services} required value={v?.serviceType} />
          </div>
          <Field>
            <FieldLabel htmlFor="quantity">{t("quantity")}</FieldLabel>
            <Input id="quantity" name="quantity" type="number" inputMode="numeric" min={1} max={10000} step={1} dir="ltr" required defaultValue={v?.quantity ?? "1"} />
          </Field>
          <Field>
            <FieldLabel htmlFor="unitPrice">{t("unitPrice", { currency })}</FieldLabel>
            <Input id="unitPrice" name="unitPrice" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={v?.unitPrice} />
          </Field>
        </div>
        {isPilgrimage(service) ? (
          <div className="flex flex-col gap-2">
            <CodeSelect
              id="category"
              label={t("category")}
              group="pilgrimageCategory"
              codes={categories}
              required={capped.length > 0}
              empty={capped.length > 0 ? undefined : t("noCategory")}
              value={v?.category}
            />
            {capped.length > 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="cap-hint">
                {t("capHint", {
                  caps: capped.map((cap) => `${codeLabel(crm, "pilgrimageCategory", cap.category) ?? cap.category} ${format.number(cap.amount, { style: "currency", currency })}`).join(" · "),
                })}
              </p>
            ) : null}
          </div>
        ) : null}
        <Field>
          <FieldLabel htmlFor="description">{t("description")}</FieldLabel>
          <Textarea id="description" name="description" maxLength={500} rows={2} defaultValue={v?.description} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("addItem")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** One line of a draft quotation, corrected in place or taken off. Its service stays: another service is another line. */
export function QuotationLineForm({
  quotationId,
  line,
  name,
}: {
  quotationId: string;
  line: { id: string; quantity: number; unit_price: number; description: string | null; currency_code: string };
  name: string;
}) {
  const t = useTranslations("Quotations");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [state, action, pending] = useActionState(correctQuotationItem, undefined);
  const v = state?.values;
  return (
    <form id="correct" action={action} aria-label={t("correctNamed", { name })} className="surface scroll-mt-20 p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="itemId" value={line.id} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <p className="font-medium">{t("correctNamed", { name })}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="quantity">{t("quantity")}</FieldLabel>
            <Input id="quantity" name="quantity" type="number" inputMode="decimal" min={0.01} max={10000} step="0.01" dir="ltr" required defaultValue={v?.quantity ?? line.quantity} />
          </Field>
          <Field>
            <FieldLabel htmlFor="unitPrice">{t("unitPrice", { currency: line.currency_code })}</FieldLabel>
            <Input id="unitPrice" name="unitPrice" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={v?.unitPrice ?? line.unit_price} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="description">{t("description")}</FieldLabel>
          <Textarea id="description" name="description" maxLength={500} rows={2} defaultValue={v?.description ?? line.description ?? ""} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!hydrated || pending}>
            {pending ? c("pending") : t("correctSave")}
          </Button>
          <Button type="submit" name="do" value="remove" variant="outline" formNoValidate disabled={!hydrated || pending}>
            {t("correctRemove")}
          </Button>
          <Button asChild variant="ghost">
            <Link href={`/app/quotations/${quotationId}`}>{t("correctLeave")}</Link>
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

/** Fill a draft quotation from a trip package: every line at its price per person, for the travellers named. */
export function UsePackageForm({ quotationId, linesSeen, packages }: { quotationId: string; linesSeen: number; packages: { id: string; name: string; price: string; seen: string }[] }) {
  const t = useTranslations("Quotations");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [state, action, pending] = useActionState(addPackageToQuotation, undefined);
  const v = state?.values;
  return (
    <form action={action} aria-label={t("usePackage")} className="surface p-4" data-print="hide">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="quotationId" value={quotationId} />
      <input type="hidden" name="linesSeen" value={linesSeen} />
      {/* The version of each package this page shows: the one picked is refused when it has changed since. */}
      {packages.map((pack) => <input key={pack.id} type="hidden" name={`seen-${pack.id}`} value={pack.seen} />)}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="use-package">{t("packagePick")}</FieldLabel>
            <NativeSelect id="use-package" name="packageId" required defaultValue={v?.packageId ?? ""} aria-describedby="use-package-hint">
              <NativeSelectOption value="" disabled>{c("choose")}</NativeSelectOption>
              {packages.map((pack) => <NativeSelectOption key={pack.id} value={pack.id}>{t("packageOption", { name: pack.name, price: pack.price })}</NativeSelectOption>)}
            </NativeSelect>
            <FieldDescription id="use-package-hint">{t("usePackageHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="use-travellers">{t("packageTravellers")}</FieldLabel>
            <Input id="use-travellers" name="travellers" type="number" inputMode="numeric" min={1} max={999} step={1} dir="ltr" required defaultValue={v?.travellers ?? 1} />
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">{pending ? c("pending") : t("usePackageAdd")}</Button>
      </FieldGroup>
    </form>
  );
}

/**
 * A quotation's moves (advance_quotation), only those the caller's permissions allow: send, accept or reject, expire,
 * cancel, or reopen a rejected or expired one as a draft. A rejection may carry its reason. It carries the status the
 * page showed, so a move on a quotation that changed meanwhile is refused as stale.
 */
export function QuotationMoves({ quotationId, from, keys, hasItems }: { quotationId: string; from: string; keys: readonly string[]; hasItems: boolean }) {
  const t = useTranslations("Quotations");
  const locale = useLocale();
  const [state, action, pending] = useActionState(advanceQuotation, undefined);
  const hydrated = useHydrated();
  const allowed = (QUOTATION_MOVES[from] ?? []).filter((to) => keys.includes(QUOTATION_MOVE_PERMISSION[`${from}>${to}`] ?? ""));
  // The database sends no quotation without an item (advance_quotation); the page says so instead of offering a refused move.
  const needsItem = !hasItems && allowed.includes("sent");
  const moves = needsItem ? allowed.filter((to) => to !== "sent") : allowed;
  if (!moves.length && !needsItem) return null;
  const tone = (to: string) => (to === "sent" || to === "accepted" ? "default" : to === "rejected" || to === "cancelled" ? "destructive" : "outline");
  return (
    <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="quotationId" value={quotationId} />
      <input type="hidden" name="from" value={from} />
      <WriteAlert error={state?.error} />
      {needsItem ? <p className="text-sm text-muted-foreground">{t("sendNeedsItem")}</p> : null}
      {moves.includes("rejected") ? (
        <Field>
          <FieldLabel htmlFor="reason">{t("reason")}</FieldLabel>
          <Input id="reason" name="reason" maxLength={500} autoComplete="off" defaultValue={state?.values?.reason} />
        </Field>
      ) : null}
      {moves.length ? (
        <div className="flex flex-wrap gap-2">
          {moves.map((to) => (
            <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
              {t(`move.${to}`)}
            </Button>
          ))}
        </div>
      ) : null}
    </form>
  );
}

/** A sent quotation given a later last day, instead of a new quotation with the same prices (renew_quotation). */
export function QuotationRenewal({ quotationId }: { quotationId: string }) {
  const t = useTranslations("Quotations");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(renewQuotation, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("renew")} className="flex flex-col gap-3 surface p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="quotationId" value={quotationId} />
      <WriteAlert error={state?.error} />
      <Field>
        <FieldLabel htmlFor="validUntil">{t("renewUntil")}</FieldLabel>
        <Input id="validUntil" name="validUntil" type="date" dir="ltr" required className="w-fit" aria-describedby="validUntil-hint" defaultValue={state?.values?.validUntil} />
        <FieldDescription id="validUntil-hint">{t("renewHint")}</FieldDescription>
      </Field>
      <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("renew")}
      </Button>
    </form>
  );
}

/** A country select, named and sorted by the server; `id` is unique on the page, `name` is the field the parser reads. */
export function CountrySelect({ id, name, label, countries, value }: { id: string; name: string; label: string; countries: readonly Country[]; value?: string }) {
  const t = useTranslations("Crm.write");
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} name={name} defaultValue={value ?? ""} className="w-full">
        <NativeSelectOption value="">{t("notSpecified")}</NativeSelectOption>
        {countries.map((c) =>
          c.active ? (
            <NativeSelectOption key={c.code} value={c.code}>
              {c.name}
            </NativeSelectOption>
          ) : null,
        )}
      </NativeSelect>
    </Field>
  );
}

export type BookingFormOptions = { places: Place[]; defaultPlace: string | null; countries: Country[] };

/**
 * A new draft booking for one customer: direct, from their accepted quotation or from their lead. The reference is the
 * database's and the caller its owner; the browser sends the parties, the place, the title and the trip. It carries
 * `since`, so a resend finds the booking this user already made for them and opens it.
 */
export function BookingForm({
  since,
  customer,
  quotation,
  lead,
  options,
}: {
  since: string;
  customer: { id: string; full_name: string };
  quotation: { id: string; quotation_number: string } | null;
  lead: { id: string; title: string } | null;
  options: BookingFormOptions;
}) {
  const t = useTranslations("Bookings");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createBooking, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className="surface p-4 sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <input type="hidden" name="customerId" value={customer.id} />
      {quotation ? <input type="hidden" name="quotationId" value={quotation.id} /> : null}
      {lead ? <input type="hidden" name="leadId" value={lead.id} /> : null}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("customer")}</dt>
            <dd className="font-medium">{customer.full_name}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("quotation")}</dt>
            <dd className="font-medium" dir={quotation ? "ltr" : undefined}>
              {quotation?.quotation_number ?? t("noQuotation")}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("lead")}</dt>
            <dd className="font-medium">{lead?.title ?? t("noLead")}</dd>
          </div>
        </dl>
        <Field>
          <FieldLabel htmlFor="title">{t("bookingTitle")}</FieldLabel>
          <Input id="title" name="title" required maxLength={200} autoComplete="off" defaultValue={v?.title ?? lead?.title} />
        </Field>
        <Field>
          <FieldLabel htmlFor="placement">{crm("department")}</FieldLabel>
          <NativeSelect id="placement" name="placement" required defaultValue={v?.placement ?? options.defaultPlace ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {c("choose")}
            </NativeSelectOption>
            {options.places.map((p) => (
              <NativeSelectOption key={p.value} value={p.value}>{`${p.branch} · ${p.department}`}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="travelStart">{t("travelStart")}</FieldLabel>
            <Input id="travelStart" name="travelStart" type="date" dir="ltr" defaultValue={v?.travelStart} />
          </Field>
          <Field>
            <FieldLabel htmlFor="travelEnd">{t("travelEnd")}</FieldLabel>
            <Input id="travelEnd" name="travelEnd" type="date" dir="ltr" defaultValue={v?.travelEnd} />
          </Field>
          <CountrySelect id="country" name="country" label={t("country")} countries={options.countries} value={v?.country} />
          <Field>
            <FieldLabel htmlFor="city">{t("city")}</FieldLabel>
            <Input id="city" name="city" maxLength={100} autoComplete="off" defaultValue={v?.city} />
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * A booking's moves (advance_booking): the server page passes only those the caller's permissions allow. Every cancel
 * needs a reason, which the database demands; the field shows whenever a cancel is offered. It carries the status the
 * page showed, so a move on a booking that changed meanwhile is refused as stale.
 */
export function BookingMoves({ bookingId, from, moves }: { bookingId: string; from: string; moves: readonly string[] }) {
  const t = useTranslations("Bookings");
  const locale = useLocale();
  const [state, action, pending] = useActionState(advanceBooking, undefined);
  const hydrated = useHydrated();
  if (!moves.length) return null;
  const tone = (to: string) => (to === "cancelled" || to === "void" || to === "refunded" ? "destructive" : to === "reissue" ? "outline" : "default");
  return (
    <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 surface p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="from" value={from} />
      <WriteAlert error={state?.error} />
      {moves.includes("cancelled") ? (
        <Field>
          <FieldLabel htmlFor="reason">{t("reason")}</FieldLabel>
          <Input id="reason" name="reason" maxLength={500} autoComplete="off" aria-describedby="reason-hint" defaultValue={state?.values?.reason} />
          <FieldDescription id="reason-hint">{t("reasonHint")}</FieldDescription>
        </Field>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {moves.map((to) => (
          <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
            {t(`move.${to}`)}
          </Button>
        ))}
      </div>
    </form>
  );
}

/**
 * A service on a booking: what it is, what it costs and sells for in the company's currency, who supplies it and
 * whether finance must approve it before work starts. The database refuses a completed or cancelled booking.
 */
export function BookingItemForm({ bookingId, since, services, currency, suppliers }: { bookingId: string; since: string; services: string[]; currency: string; suppliers: { id: string; name: string }[] }) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addBookingItem, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("addItem")} className="surface p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="currency" value={currency} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <CodeSelect id="serviceType" label={t("service")} group="serviceType" codes={services} required value={v?.serviceType} />
          </div>
          <Field>
            <FieldLabel htmlFor="costAmount">{t("cost", { currency })}</FieldLabel>
            <Input id="costAmount" name="costAmount" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={v?.costAmount} />
          </Field>
          <Field>
            <FieldLabel htmlFor="sellingAmount">{t("selling", { currency })}</FieldLabel>
            <Input id="sellingAmount" name="sellingAmount" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" required defaultValue={v?.sellingAmount} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="supplier">{t("supplier")}</FieldLabel>
          <NativeSelect id="supplier" name="supplier" defaultValue={v?.supplier ?? ""} className="w-full">
            <NativeSelectOption value="">{t("noSupplier")}</NativeSelectOption>
            {suppliers.map((s) => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Check id="financeApproval" label={t("financeApproval")} hint={t("financeHint")} defaultChecked={v?.financeApproval === "on"} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("addItem")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * One service's moves (advance_booking_item, UPDATE_BOOKING_ITEM_STATUS): a cancel carries its reason code, which the
 * database demands. A service waiting for finance can neither start nor be done, not even when it is already under way:
 * the form says so and offers neither move until finance approves.
 * Ids carry the item, so several services' forms share a page.
 */
export function BookingItemMoves({ bookingId, itemId, from, reasons, waitsForFinance }: { bookingId: string; itemId: string; from: string; reasons: string[]; waitsForFinance: boolean }) {
  const t = useTranslations("Bookings");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(advanceBookingItem, undefined);
  const hydrated = useHydrated();
  const held = waitsForFinance ? ["in_progress", "completed"] : [];
  const all = BOOKING_ITEM_MOVES[from] ?? [];
  const moves = all.filter((to) => !held.includes(to));
  if (!moves.length) return null;
  const tone = (to: string) => (to === "cancelled" || to === "no_show" ? "destructive" : to === "pending" ? "outline" : "default");
  const id = (name: string) => `${itemId}-${name}`;
  return (
    <form action={action} aria-label={t("itemMoves")} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="from" value={from} />
      <WriteAlert error={state?.error} />
      {moves.length < all.length ? <p className="text-sm text-muted-foreground">{t("financeBlocked")}</p> : null}
      {moves.includes("cancelled") ? (
        <Field>
          <FieldLabel htmlFor={id("cancellationReason")}>{t("cancellationReason")}</FieldLabel>
          <NativeSelect id={id("cancellationReason")} name="cancellationReason" defaultValue={state?.values?.cancellationReason ?? ""} className="w-full sm:w-80" aria-describedby={id("cancellationReason-hint")}>
            <NativeSelectOption value="">{c("choose")}</NativeSelectOption>
            {reasons.map((code) => (
              <NativeSelectOption key={code} value={code}>
                {codeLabel(crm, "cancellationReason", code)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldDescription id={id("cancellationReason-hint")}>{t("cancellationHint")}</FieldDescription>
        </Field>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {moves.map((to) => (
          <Button key={to} type="submit" name="to" value={to} size="sm" variant={tone(to)} disabled={!hydrated || pending}>
            {t(`itemMove.${to}`)}
          </Button>
        ))}
      </div>
    </form>
  );
}

export type PassengerFormOptions = { passengers: { id: string; full_name: string }[]; types: string[]; countries: Country[] };

/**
 * A traveller on one service: someone already on the customer's file, or a new person named here with an optional
 * passport. Folded under its title, open again after a refusal. Ids carry the item, so several services share a page.
 */
export function PassengerForm({ bookingId, itemId, customerId, since, options }: { bookingId: string; itemId: string; customerId: string; since: string; options: PassengerFormOptions }) {
  const t = useTranslations("Bookings");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addPassenger, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = (name: string) => `${itemId}-${name}`;
  return (
    <Disclosure title={t("addTraveller")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("addTraveller")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="since" value={since} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <input type="hidden" name="customerId" value={customerId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          {options.passengers.length ? (
            <Field>
              <FieldLabel htmlFor={id("passengerId")}>{t("onFile")}</FieldLabel>
              <NativeSelect id={id("passengerId")} name="passengerId" defaultValue={v?.passengerId ?? ""} className="w-full" aria-describedby={id("passengerId-hint")}>
                <NativeSelectOption value="">{t("newTraveller")}</NativeSelectOption>
                {options.passengers.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.full_name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldDescription id={id("passengerId-hint")}>{t("onFileHint")}</FieldDescription>
            </Field>
          ) : null}
          <PassportReader id={itemId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={id("firstName")}>{t("firstName")}</FieldLabel>
              <Input id={id("firstName")} name="firstName" maxLength={100} autoComplete="off" defaultValue={v?.firstName} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("familyName")}>{t("familyName")}</FieldLabel>
              <Input id={id("familyName")} name="familyName" maxLength={100} autoComplete="off" defaultValue={v?.familyName} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("passengerType")}>{t("passengerType")}</FieldLabel>
              <NativeSelect id={id("passengerType")} name="passengerType" defaultValue={v?.passengerType ?? ""} className="w-full">
                <NativeSelectOption value="">{c("notSpecified")}</NativeSelectOption>
                {options.types.map((code) => (
                  <NativeSelectOption key={code} value={code}>
                    {codeLabel(crm, "passengerType", code)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor={id("birthDate")}>{t("birthDate")}</FieldLabel>
              <Input id={id("birthDate")} name="birthDate" type="date" dir="ltr" defaultValue={v?.birthDate} />
            </Field>
            <CountrySelect id={id("nationality")} name="nationality" label={t("nationality")} countries={options.countries} value={v?.nationality} />
            <Field>
              <FieldLabel htmlFor={id("passportNumber")}>{t("passport")}</FieldLabel>
              <Input id={id("passportNumber")} name="passportNumber" maxLength={20} autoComplete="off" dir="ltr" defaultValue={v?.passportNumber} />
            </Field>
            <Field>
              <FieldLabel htmlFor={id("passportExpiry")}>{t("passportExpiry")}</FieldLabel>
              <Input id={id("passportExpiry")} name="passportExpiry" type="date" dir="ltr" defaultValue={v?.passportExpiry} />
            </Field>
          </div>
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("addTraveller")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

export type SupplierFormOptions = { types: string[]; terms: string[]; currency: string | null; mayManageCredit: boolean };

/**
 * A new supplier (create_supplier). The credit limit field shows only to holders of MANAGE_SUPPLIER_CREDIT, and is in
 * the company currency, which the server reads; a resent form that already went through returns to the list.
 */
export function SupplierForm({ since, options }: { since: string; options: SupplierFormOptions }) {
  const t = useTranslations("Suppliers");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(createSupplier, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className="surface p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <FieldGroup>
        <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("duplicate") : undefined} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="supplierName">{t("name")}</FieldLabel>
            <Input id="supplierName" name="supplierName" maxLength={200} required autoComplete="off" defaultValue={v?.supplierName} />
          </Field>
          <CodeSelect id="supplierType" label={t("type")} group="supplierType" codes={options.types} required value={v?.supplierType} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
            <Input id="phone" name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.phone} />
          </Field>
          <Field>
            <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
            <Input id="email" name="email" type="email" maxLength={254} dir="ltr" autoComplete="off" spellCheck={false} defaultValue={v?.email} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect id="paymentTerm" label={t("paymentTerm")} group="supplierPaymentTerm" codes={options.terms} value={v?.paymentTerm} empty={t("noTerm")} />
          {options.mayManageCredit && options.currency ? (
            <Field>
              <FieldLabel htmlFor="creditLimit">{t("creditLimit", { currency: options.currency })}</FieldLabel>
              <Input id="creditLimit" name="creditLimit" type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" aria-describedby="creditLimit-hint" defaultValue={v?.creditLimit} />
              <FieldDescription id="creditLimit-hint">{t("creditHint")}</FieldDescription>
            </Field>
          ) : null}
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * A form with a document's file. The app gets the file's name, type and size and answers with a link; the browser then
 * sends the file there itself, because a host takes a request of about 4.5 MB at most and a document may have 10 MB. The
 * document changes only when the database has seen the file. Each chosen file has its own key, the first one the page's:
 * the same file sent again continues the same upload, and another file is another upload.
 */
function useFileForm(idempotencyKey: string, save: (prev: WriteState, data: FormData) => Promise<FileState>, done: () => void) {
  const keys = useRef(new Map<string, string>());
  return useActionState(async (prev: WriteState, data: FormData): Promise<WriteState> => {
    const file = data.get("file");
    data.delete("file");
    if (!(file instanceof File)) return { error: "invalid", values: {} };
    const chosen = await fileIdentity(file).catch(() => null);
    if (!chosen) return { error: "failed", values: typedFields(data) };
    const key = keys.current.get(chosen) ?? (keys.current.size === 0 ? idempotencyKey : crypto.randomUUID());
    keys.current.set(chosen, key);
    data.set("idempotencyKey", key);
    data.set("fileName", file.name);
    data.set("fileType", file.type);
    data.set("fileSize", String(file.size));
    const next = await save(prev, data);
    if (!next || !("version" in next)) return next;
    if (next.link) await sendFile(next.link, file);
    const refused = await confirmDocumentFile(next.version);
    if (refused) return { error: refused, values: next.values };
    done();
    return undefined;
  }, undefined);
}

export type DocumentFormOptions = { target: DocumentTarget; types: readonly string[]; choices: { id: string; label: string; service: string | null }[]; selected: string | null };

/**
 * A new document (upload_document, then its file to private storage). The record kind is the page's (its chips), so the
 * type list is only the types placed on that kind; the database refuses any other.
 */
export function DocumentForm({ idempotencyKey, options }: { idempotencyKey: string; options: DocumentFormOptions }) {
  const t = useTranslations("Documents");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const router = useRouter();
  const [state, action, pending] = useFileForm(idempotencyKey, uploadDocument, () => router.push("/app/documents"));
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className="surface p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="targetType" value={options.target} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="file">{t("file")}</FieldLabel>
          <Input id="file" name="file" type="file" required accept={DOCUMENT_ACCEPT} aria-describedby="file-hint" className="cursor-pointer" />
          <FieldDescription id="file-hint">{t("fileHint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="targetId">{t(`attach.${options.target}`)}</FieldLabel>
          <NativeSelect id="targetId" name="targetId" required defaultValue={v?.targetId ?? options.selected ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {c("choose")}
            </NativeSelectOption>
            {options.choices.map((r) => (
              <NativeSelectOption key={r.id} value={r.id}>
                {r.service ? `${r.label} · ${codeLabel(crm, "serviceType", r.service)}` : r.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect id="documentType" label={t("type")} group="documentType" codes={[...options.types]} required value={v?.documentType} />
          <Field>
            <FieldLabel htmlFor="expiresOn">{t("expiresOn")}</FieldLabel>
            <Input id="expiresOn" name="expiresOn" type="date" dir="ltr" aria-describedby="expiresOn-hint" defaultValue={v?.expiresOn} />
            <FieldDescription id="expiresOn-hint">{t("expiresHint")}</FieldDescription>
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="title">{t("name")}</FieldLabel>
          <Input id="title" name="title" maxLength={200} required autoComplete="off" defaultValue={v?.title} />
        </Field>
        <Check id="confidential" label={t("confidential")} hint={t("confidentialHint")} defaultChecked={v?.confidential === "on"} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("upload")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** The reason a change carries, as the database keeps it: one short text, at most 500 characters. */
export function ReasonField({ id, label, hint, required, value }: { id: string; label: string; hint?: string; required?: boolean; value?: string }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea id={id} name="reason" rows={2} maxLength={500} required={required} defaultValue={value} aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
    </Field>
  );
}

/** A new version of a document's file (add_document_version); the page draws it again with a new key after each version. */
export function DocumentVersionForm({ documentId, idempotencyKey }: { documentId: string; idempotencyKey: string }) {
  const t = useTranslations("Documents");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const router = useRouter();
  const [state, action, pending] = useFileForm(idempotencyKey, addDocumentVersion, () => router.refresh());
  const hydrated = useHydrated();
  return (
    <Disclosure title={t("addVersion")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("addVersion")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="documentId" value={documentId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <Field>
            <FieldLabel htmlFor="version-file">{t("file")}</FieldLabel>
            <Input id="version-file" name="file" type="file" required accept={DOCUMENT_ACCEPT} aria-describedby="version-file-hint" className="cursor-pointer" />
            <FieldDescription id="version-file-hint">{t("versionHint")}</FieldDescription>
          </Field>
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("addVersion")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/** Archive a document with its reason (archive_document): it stays readable, takes no new version, and leaves the lists. */
export function ArchiveDocumentForm({ documentId }: { documentId: string }) {
  const t = useTranslations("Documents");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(archiveDocument, undefined);
  const hydrated = useHydrated();
  return (
    <Disclosure title={t("archive")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("archive")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="documentId" value={documentId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <ReasonField id="archive-reason" label={t("archiveReason")} hint={t("archiveHint")} required value={state?.values.reason} />
          <Button type="submit" size="sm" variant="destructive" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("archive")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/** Place or release a legal hold with its reason (set_document_legal_hold); `active` is the hold as the page read it. */
export function DocumentHoldForm({ documentId, active }: { documentId: string; active: boolean }) {
  const t = useTranslations("Documents");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(setDocumentHold, undefined);
  const hydrated = useHydrated();
  const label = active ? t("releaseHold") : t("placeHold");
  return (
    <Disclosure title={label} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={label}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="documentId" value={documentId} />
        <input type="hidden" name="active" value={String(!active)} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <ReasonField id="hold-reason" label={t("holdReason")} required value={state?.values.reason} />
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : label}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

type Owners = { owner: string | null; salesOwner: string | null; operationalOwner: string | null };

/** Hand a booked service to new owners (reassign_booking_item): an owner left on "keep" stays; the reason is required. */
export function ReassignItemForm({ bookingId, itemId, staff, current }: { bookingId: string; itemId: string; staff: Assignee[]; current: Owners }) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(reassignBookingItem, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = (name: string) => `${itemId}-reassign-${name}`;
  const roles = [
    ["owner", t("owner")],
    ["salesOwner", t("salesOwner")],
    ["operationalOwner", t("operationalOwner")],
  ] as const;
  return (
    <Disclosure title={t("reassign")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("reassign")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <div className="grid gap-4 sm:grid-cols-3">
            {roles.map(([name, label]) => (
              <Field key={name}>
                <FieldLabel htmlFor={id(name)}>{label}</FieldLabel>
                <NativeSelect id={id(name)} name={name} defaultValue={v?.[name] ?? ""} className="w-full">
                  <NativeSelectOption value="">{t("keepOwner")}</NativeSelectOption>
                  {staff
                    .filter((a) => a.id !== current[name])
                    .map((a) => (
                      <NativeSelectOption key={a.id} value={a.id}>
                        {a.email ? `${a.full_name} · ${a.email}` : a.full_name}
                      </NativeSelectOption>
                    ))}
                </NativeSelect>
              </Field>
            ))}
          </div>
          <ReasonField id={id("reason")} label={t("changeReason")} hint={t("changeReasonHint")} required value={v?.reason} />
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("reassign")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/** Point one manifest entry at the right person on the customer's file (correct_passenger_manifest), with a reason. */
export function ManifestForm({
  bookingId,
  itemId,
  entries,
  passengers,
}: {
  bookingId: string;
  itemId: string;
  entries: { id: string; name: string }[];
  passengers: { id: string; full_name: string }[];
}) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(correctManifest, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = (name: string) => `${itemId}-manifest-${name}`;
  return (
    <Disclosure title={t("manifest")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("manifest")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={id("linkId")}>{t("manifestEntry")}</FieldLabel>
              <NativeSelect id={id("linkId")} name="linkId" required defaultValue={v?.linkId ?? (entries.length === 1 ? entries[0].id : "")} className="w-full">
                <NativeSelectOption value="" disabled>
                  {c("choose")}
                </NativeSelectOption>
                {entries.map((e) => (
                  <NativeSelectOption key={e.id} value={e.id}>
                    {e.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor={id("passengerId")}>{t("manifestPassenger")}</FieldLabel>
              <NativeSelect id={id("passengerId")} name="passengerId" required defaultValue={v?.passengerId ?? ""} className="w-full">
                <NativeSelectOption value="" disabled>
                  {c("choose")}
                </NativeSelectOption>
                {passengers.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.full_name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <ReasonField id={id("reason")} label={t("changeReason")} required value={v?.reason} />
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("manifest")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/** Name the branch and department that fulfil a booked service (link_internal_supplier); each link is kept as history. */
export function InternalLinkForm({ bookingId, itemId, since, places, defaultPlace }: { bookingId: string; itemId: string; since: string; places: Place[]; defaultPlace: string | null }) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(linkInternalSupplier, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = (name: string) => `${itemId}-link-${name}`;
  return (
    <Disclosure title={t("internalLink")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("internalLink")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="since" value={since} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <Field>
            <FieldLabel htmlFor={id("placement")}>{t("providerUnit")}</FieldLabel>
            <NativeSelect id={id("placement")} name="placement" required defaultValue={v?.placement ?? defaultPlace ?? ""} className="w-full">
              <NativeSelectOption value="" disabled>
                {c("choose")}
              </NativeSelectOption>
              {places.map((p) => (
                <NativeSelectOption key={p.value} value={p.value}>
                  {`${p.branch} · ${p.department}`}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <ReasonField id={id("reason")} label={t("optionalReason")} value={v?.reason} />
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("internalLink")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/**
 * One press that turns the accepted quotation's remaining lines into services of the booking. When services were already
 * typed by hand (`choose`) no line is ticked until the person ticks it, so nothing already on the booking is booked a second time.
 */
export function QuotationLinesForm({
  bookingId,
  title,
  choose,
  lines,
}: {
  bookingId: string;
  title: string;
  choose: boolean;
  lines: { id: string; text: string; amount: React.ReactNode }[];
}) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addQuotationLines, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("addQuotationLines")} className="surface flex flex-col gap-3 p-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="bookingId" value={bookingId} />
      {choose ? <input type="hidden" name="choose" value="1" /> : null}
      <WriteAlert error={state?.error} />
      <h3 className="font-medium">{title}</h3>
      {choose ? <p className="text-sm font-medium">{t("quotationLinesChoose")}</p> : null}
      <ul className="flex flex-col gap-1 text-sm">
        {lines.map((line) => (
          <li key={line.id} className="flex flex-wrap items-center justify-between gap-x-4">
            {choose ? (
              <label className={TICK_ROW}>
                <input type="checkbox" name="line" value={line.id} disabled={!hydrated} className={TICK} />
                {line.text}
              </label>
            ) : (
              <span>{line.text}</span>
            )}
            <span>{line.amount}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">{t("quotationLinesHint")}</p>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : choose ? t("addChosenLines") : t("addQuotationLines")}
      </Button>
    </form>
  );
}

type Named = { id: string; name: string };

/** A booked service's cost and supplier: the cost only for who may enter it, and a supplier is replaced, never emptied. */
export function ItemCostForm({
  bookingId,
  itemId,
  currency,
  cost,
  supplier,
  suppliers,
}: {
  bookingId: string;
  itemId: string;
  currency: string;
  cost: number | null;
  supplier: Named | null;
  suppliers: Named[] | null;
}) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(saveItemCost, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = (name: string) => `${itemId}-cost-${name}`;
  const known = supplier && suppliers && !suppliers.some((s) => s.id === supplier.id) ? [supplier, ...suppliers] : suppliers;
  return (
    <Disclosure title={t("costAndSupplier")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("costAndSupplier")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <input type="hidden" name="supplierWas" value={supplier?.id ?? ""} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          {cost === null ? null : (
            <Field>
              <input type="hidden" name="costWas" value={cost} />
              <FieldLabel htmlFor={id("amount")}>{t("cost", { currency })}</FieldLabel>
              <Input
                id={id("amount")}
                name="costAmount"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                dir="ltr"
                required
                defaultValue={v?.costAmount ?? cost}
              />
            </Field>
          )}
          {known ? (
            <Field>
              <FieldLabel htmlFor={id("supplier")}>{t("supplier")}</FieldLabel>
              <NativeSelect id={id("supplier")} name="supplier" defaultValue={v?.supplier ?? supplier?.id ?? ""} className="w-full">
                {supplier ? null : <NativeSelectOption value="">{t("noSupplier")}</NativeSelectOption>}
                {known.map((s) => (
                  <NativeSelectOption key={s.id} value={s.id}>
                    {s.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          ) : null}
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("saveCost")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/**
 * Ask finance to approve a booked service (request_finance_approval); the service waits for the answer to confirm.
 * With `again` a request at the old price is waiting: the database cancels it and opens one at the new price.
 */
export function FinanceRequestForm({ bookingId, itemId, again = false }: { bookingId: string; itemId: string; again?: boolean }) {
  const t = useTranslations("Bookings");
  const title = t(again ? "financeAgain" : "financeRequest");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(requestFinanceApproval, undefined);
  const hydrated = useHydrated();
  const id = (name: string) => `${itemId}-finance-${name}`;
  return (
    <Disclosure title={title} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={title}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <ReasonField id={id("reason")} label={t("optionalReason")} value={state?.values.reason} />
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : title}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/**
 * Decide a pending finance request (review_finance_approval). Approve and reject show to holders of APPROVE_FINANCE,
 * cancel to those who may request; the database still checks who asked. The pressed button carries the decision.
 * A request whose price moved cannot be approved, so `moved` leaves only the ways to close it.
 */
export function FinanceReviewForm({ bookingId, approvalId, seen, moved, mayDecide, mayCancel }: { bookingId: string; approvalId: string; seen: string; moved: boolean; mayDecide: boolean; mayCancel: boolean }) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(reviewFinanceApproval, undefined);
  const hydrated = useHydrated();
  const id = `${approvalId}-review-reason`;
  const busy = !hydrated || pending;
  return (
    <Disclosure title={t("financeReview")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("financeReview")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="seen" value={seen} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="approvalId" value={approvalId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <ReasonField id={id} label={t("optionalReason")} value={state?.values.reason} />
          <div className="flex flex-wrap gap-2">
            {mayDecide ? (
              <>
                {moved ? null : (
                  <Button type="submit" size="sm" name="decision" value="approved" disabled={busy}>
                    {pending ? c("pending") : t("approve")}
                  </Button>
                )}
                <Button type="submit" size="sm" variant="destructive" name="decision" value="rejected" disabled={busy}>
                  {t("reject")}
                </Button>
              </>
            ) : null}
            {mayCancel ? (
              <Button type="submit" size="sm" variant="outline" name="decision" value="cancelled" disabled={busy}>
                {t("cancelRequest")}
              </Button>
            ) : null}
          </div>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/** Drop a booked service's finance approval requirement with a reason (withdraw_finance_approval). */
export function FinanceWithdrawForm({ bookingId, itemId }: { bookingId: string; itemId: string }) {
  const t = useTranslations("Bookings");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(withdrawFinanceApproval, undefined);
  const hydrated = useHydrated();
  const id = (name: string) => `${itemId}-withdraw-${name}`;
  return (
    <Disclosure title={t("financeWithdraw")} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={t("financeWithdraw")}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <ReasonField id={id("reason")} label={t("changeReason")} hint={t("financeWithdrawHint")} required value={state?.values.reason} />
          <Button type="submit" size="sm" variant="destructive" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("financeWithdraw")}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}

/**
 * One notification marked read (`id`), or every unread one of the caller's (no `id`). `about` names the notification for
 * a screen reader, so each row's button says which one it marks.
 */
export function NotificationRead({ id, view, about }: { id?: string; view: "all" | "unread"; about?: string }) {
  const t = useTranslations("Notifications");
  const locale = useLocale();
  const [state, action, pending] = useActionState(markNotificationsRead, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="view" value={view} />
      {id && <input type="hidden" name="id" value={id} />}
      <WriteAlert error={state?.error} />
      <Button type="submit" size="sm" variant={id ? "ghost" : "outline"} disabled={!hydrated || pending}>
        {id ? t("markRead") : t("markAllRead")}
        {about && <span className="sr-only">: {about}</span>}
      </Button>
    </form>
  );
}

export type ServiceDetailOptions = { countries: Country[]; catalogs: Record<DetailCatalog, string[]>; travellers: { id: string; full_name: string }[] };

/**
 * The typed details of one booked service (G7): the live ones listed with their labelled values, and while the service
 * is open and the user may add to it, a folded form for each kind its service type carries and a remove button on each
 * detail. The database guard decides every write; the page only offers what fits.
 */
export function ServiceDetails({
  bookingId,
  itemId,
  serviceType,
  since,
  details,
  options,
  mayEdit,
}: {
  bookingId: string;
  itemId: string;
  serviceType: string;
  since: string;
  details: ServiceDetail[];
  options: ServiceDetailOptions;
  mayEdit: boolean;
}) {
  const t = useTranslations("Bookings");
  const kinds = detailKindsFor(serviceType);
  if (!kinds.length && !details.length) return null;
  return (
    <div className="flex flex-col gap-3" data-service-details={itemId}>
      <div className="text-sm font-medium">{t("serviceDetails.title")}</div>
      {details.length ? (
        <ul className="flex flex-col gap-2">
          {details.map((detail) => (
            <ServiceDetailRow key={detail.id} bookingId={bookingId} detail={detail} options={options} mayEdit={mayEdit} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("serviceDetails.none")}</p>
      )}
      {mayEdit && kinds.map((kind) => <ServiceDetailForm key={kind} bookingId={bookingId} itemId={itemId} kind={kind} since={since} options={options} />)}
    </div>
  );
}

/** One live detail: its kind, its filled values in the person's words, and a remove button when the user may change it. */
function ServiceDetailRow({ bookingId, detail, options, mayEdit }: { bookingId: string; detail: ServiceDetail; options: ServiceDetailOptions; mayEdit: boolean }) {
  const t = useTranslations("Bookings");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const format = useFormatter();
  const [state, action, pending] = useActionState(removeServiceDetail, undefined);
  const hydrated = useHydrated();
  const kindName = t(`serviceDetails.kinds.${detail.kind}`);
  const shown = (field: DetailField, value: string | number): React.ReactNode => {
    switch (field.type) {
      case "datetime":
        return <time dateTime={String(value)}>{format.dateTime(new Date(String(value)), { dateStyle: "medium", timeStyle: "short" })}</time>;
      case "date":
        return <time dateTime={String(value)}>{format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</time>;
      case "country":
        return options.countries.find((country) => country.code === value)?.name ?? String(value);
      case "code":
        return codeLabel(crm, DETAIL_CATALOGS[field.catalog], String(value));
      case "passenger":
        return options.travellers.find((p) => p.id === value)?.full_name ?? t("serviceDetails.formerTraveller");
      case "int":
        return format.number(Number(value));
      default:
        return <span dir={field.pattern ? "ltr" : undefined}>{String(value)}</span>;
    }
  };
  const filled = SERVICE_DETAILS[detail.kind].fields.filter((f) => detail.values[f.name] != null && detail.values[f.name] !== "");
  return (
    <li className="flex flex-col gap-2 rounded-md border p-3" data-detail-kind={detail.kind}>
      <div className="text-sm font-medium">{kindName}</div>
      <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        {filled.map((field) => (
          <div key={field.name} className="flex min-w-0 gap-2">
            <dt className="text-muted-foreground">{t(`serviceDetails.fields.${field.name}`)}</dt>
            <dd className="min-w-0 break-words">{shown(field, detail.values[field.name] as string | number)}</dd>
          </div>
        ))}
      </dl>
      {mayEdit && (
        <form action={action} className="flex flex-col gap-2">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="bookingId" value={bookingId} />
          <input type="hidden" name="itemId" value={detail.itemId} />
          <input type="hidden" name="kind" value={detail.kind} />
          <input type="hidden" name="detailId" value={detail.id} />
          <WriteAlert error={state?.error} />
          <Button type="submit" size="sm" variant="outline" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : t("serviceDetails.remove")}
            <span className="sr-only">: {kindName}</span>
          </Button>
        </form>
      )}
    </li>
  );
}

/** One kind's add form, built from its field list; folded under its title and open again after a refusal. */
function ServiceDetailForm({ bookingId, itemId, kind, since, options }: { bookingId: string; itemId: string; kind: DetailKind; since: string; options: ServiceDetailOptions }) {
  const t = useTranslations("Bookings");
  const crm = useLabels();
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(addServiceDetail, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const id = (name: string) => `${itemId}-${kind}-${name}`;
  const title = t(`serviceDetails.add.${kind}`);
  const field = (f: DetailField) => {
    const label = t(`serviceDetails.fields.${f.name}`);
    const value = v?.[f.name];
    switch (f.type) {
      case "country":
        return <CountrySelect key={f.name} id={id(f.name)} name={f.name} label={label} countries={options.countries} value={value} />;
      case "code":
      case "passenger": {
        const choices = f.type === "code" ? options.catalogs[f.catalog].map((code) => ({ value: code, label: codeLabel(crm, DETAIL_CATALOGS[f.catalog], code) })) : options.travellers.map((p) => ({ value: p.id, label: p.full_name }));
        return (
          <Field key={f.name}>
            <FieldLabel htmlFor={id(f.name)}>{label}</FieldLabel>
            <NativeSelect id={id(f.name)} name={f.name} required={f.required} defaultValue={value ?? ""} className="w-full">
              <NativeSelectOption value="">{c("notSpecified")}</NativeSelectOption>
              {choices.map((o) => (
                <NativeSelectOption key={o.value} value={o.value}>
                  {o.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        );
      }
      default: {
        const typed =
          f.type === "int"
            ? { type: "number", min: 1, max: f.max, inputMode: "numeric" as const }
            : f.type === "date"
              ? { type: "date", dir: "ltr" }
              : f.type === "datetime"
                ? { type: "datetime-local", dir: "ltr" }
                : f.type === "text"
                  ? { maxLength: f.max, dir: f.pattern ? "ltr" : undefined, className: f.upper ? "uppercase" : undefined }
                  : {};
        return (
          <Field key={f.name}>
            <FieldLabel htmlFor={id(f.name)}>{label}</FieldLabel>
            <Input id={id(f.name)} name={f.name} required={f.required} autoComplete="off" defaultValue={value} {...typed} />
          </Field>
        );
      }
    }
  };
  return (
    <Disclosure title={title} open={!!state?.error} className="shadow-none">
      <form action={action} aria-label={title}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="since" value={since} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="itemId" value={itemId} />
        <input type="hidden" name="kind" value={kind} />
        <FieldGroup>
          <WriteAlert error={state?.error} />
          <div className="grid gap-4 sm:grid-cols-2">{SERVICE_DETAILS[kind].fields.map(field)}</div>
          <Button type="submit" size="sm" disabled={!hydrated || pending} className="w-fit">
            {pending ? c("pending") : title}
          </Button>
        </FieldGroup>
      </form>
    </Disclosure>
  );
}
