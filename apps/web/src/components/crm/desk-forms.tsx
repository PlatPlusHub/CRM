"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  advanceComplaint,
  advanceConversation,
  advanceServiceRequest,
  createComplaint,
  createServiceRequest,
  sendMessage,
  startConversation,
} from "@/app/actions/desk";
import { CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";
import { codeLabel } from "@/components/crm/display";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { MESSAGE_MAX } from "@/lib/crm-forms";
import { COMPLAINT_MOVES, CONVERSATION_MOVE_PERMISSION, CONVERSATION_MOVES, MESSAGE_DIRECTIONS, SERVICE_REQUEST_MOVES } from "@/lib/crm-params";

// FE-6: the service desk's forms. Each posts to its own action in app/actions/desk.ts, which writes through the RPC as
// the signed-in user; a keyless create carries `since` (when the page was read) so a resend finds what the first made.

type Party = { id: string; full_name: string };
type BookingChoice = { id: string; title: string; booking_reference: string | null };

/** A new service request or complaint for one customer, optionally about one of their bookings. */
export function CaseForm({
  kind,
  since,
  customer,
  bookings,
  codes,
  severities,
}: {
  kind: "request" | "complaint";
  since: string;
  customer: Party;
  bookings: BookingChoice[];
  codes: string[];
  severities: string[];
}) {
  const request = kind === "request";
  const t = useTranslations(request ? "ServiceRequests" : "Complaints");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(request ? createServiceRequest : createComplaint, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("new")} className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <input type="hidden" name="customerId" value={customer.id} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("customer")}</dt>
            <dd className="font-medium">
              <bdi>{customer.full_name}</bdi>
            </dd>
          </div>
        </dl>
        <Field>
          <FieldLabel htmlFor="title">{t("titleLabel")}</FieldLabel>
          <Input id="title" name="title" maxLength={200} required autoComplete="off" defaultValue={v?.title} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <CodeSelect
            id="kind"
            label={request ? t("type") : t("category")}
            group={request ? "serviceRequestType" : "complaintCategory"}
            codes={codes}
            value={v?.kind}
            required
          />
          <CodeSelect
            id="severity"
            label={t("severity")}
            group={request ? "serviceRequestSeverity" : "complaintSeverity"}
            codes={severities}
            value={v?.severity ?? "normal"}
          />
        </div>
        <Field>
          <FieldLabel htmlFor="bookingId">{t("booking")}</FieldLabel>
          <NativeSelect id="bookingId" name="bookingId" defaultValue={v?.bookingId ?? ""} className="w-full">
            <NativeSelectOption value="">{t("noBooking")}</NativeSelectOption>
            {bookings.map((b) => (
              <NativeSelectOption key={b.id} value={b.id}>
                {b.booking_reference ? `${b.booking_reference} · ${b.title}` : b.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="description">{t("description")}</FieldLabel>
          <Textarea id="description" name="description" rows={4} maxLength={4000} defaultValue={v?.description} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A new conversation on a channel, with the customer when one was chosen. */
export function ConversationForm({ since, customer, channels }: { since: string; customer: Party | null; channels: string[] }) {
  const t = useTranslations("Conversations");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(startConversation, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("new")} className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      {customer ? <input type="hidden" name="customerId" value={customer.id} /> : null}
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{t("customer")}</dt>
            <dd className="font-medium">{customer ? <bdi>{customer.full_name}</bdi> : t("noCustomer")}</dd>
          </div>
        </dl>
        <CodeSelect id="channel" label={t("channel")} group="channel" codes={channels} value={state?.values?.channel} required />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("create")}
        </Button>
      </FieldGroup>
    </form>
  );
}

type MoveAction = typeof advanceServiceRequest;

/** The moves a desk record may make from its status, one button each, with an optional note kept in its history. */
function DeskMoves({
  ns,
  action: run,
  id,
  from,
  moves,
  reasonLabel,
  reasonHint,
}: {
  ns: "ServiceRequests" | "Complaints" | "Conversations";
  action: MoveAction;
  id: string;
  from: string;
  moves: readonly string[];
  reasonLabel?: string;
  reasonHint?: string;
}) {
  const t = useTranslations(ns);
  const locale = useLocale();
  const [state, action, pending] = useActionState(run, undefined);
  const hydrated = useHydrated();
  if (!moves.length) return null;
  const tone = (to: string) =>
    to === "resolved" || to === "in_progress" || to === "assigned" || to === "acknowledged" ? "default" : to === "escalated" ? "destructive" : "outline";
  return (
    <form action={action} aria-label={t("moves")} className="flex flex-col gap-3 rounded-xl border bg-background p-4 shadow-xs">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="from" value={from} />
      <WriteAlert error={state?.error} />
      <ReasonField id="reason" label={reasonLabel ?? t("reason")} hint={reasonHint ?? t("reasonHint")} value={state?.values?.reason} />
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

/** A service request's moves; every one needs RESOLVE_SERVICE_REQUEST, which the page passes as `mayMove`. */
export function ServiceRequestMoves({ id, from, mayMove }: { id: string; from: string; mayMove: boolean }) {
  return <DeskMoves ns="ServiceRequests" action={advanceServiceRequest} id={id} from={from} moves={mayMove ? (SERVICE_REQUEST_MOVES[from] ?? []) : []} />;
}

/** A complaint's moves (RESOLVE_COMPLAINT); when resolving is offered, the note is labelled as the resolution it becomes. */
export function ComplaintMoves({ id, from, mayMove }: { id: string; from: string; mayMove: boolean }) {
  const t = useTranslations("Complaints");
  const moves = mayMove ? (COMPLAINT_MOVES[from] ?? []) : [];
  const resolves = moves.includes("resolved");
  return (
    <DeskMoves
      ns="Complaints"
      action={advanceComplaint}
      id={id}
      from={from}
      moves={moves}
      reasonLabel={resolves ? t("resolution") : undefined}
      reasonHint={resolves ? t("resolutionHint") : undefined}
    />
  );
}

/** A conversation's moves, each offered only when the caller holds the key the database asks for it. */
export function ConversationMoves({ id, from, keys }: { id: string; from: string; keys: readonly string[] }) {
  const moves = (CONVERSATION_MOVES[from] ?? []).filter((to) => keys.includes(CONVERSATION_MOVE_PERMISSION[`${from}>${to}`] ?? ""));
  return <DeskMoves ns="Conversations" action={advanceConversation} id={id} from={from} moves={moves} />;
}

/**
 * A message added to a conversation: what we sent, what the customer sent us (logged from a call or a chat), or an
 * internal note. A closed conversation, or a caller without SEND_MESSAGE, gets the reason instead of a form.
 */
export function MessageComposer({ conversationId, since, closed, maySend }: { conversationId: string; since: string; closed: boolean; maySend: boolean }) {
  const t = useTranslations("Conversations");
  const crm = useTranslations("Crm");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const [state, action, pending] = useActionState(sendMessage, undefined);
  const hydrated = useHydrated();
  if (!maySend || closed) return <p className="rounded-xl border border-dashed bg-background/60 p-4 text-sm text-muted-foreground">{t(closed ? "closedNote" : "noSendKey")}</p>;
  const v = state?.values;
  return (
    <form action={action} aria-label={t("send")} className="rounded-xl border bg-background p-4 shadow-xs">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="since" value={since} />
      <input type="hidden" name="conversationId" value={conversationId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="direction">{t("direction")}</FieldLabel>
          <NativeSelect id="direction" name="direction" defaultValue={v?.direction ?? "outbound"} className="w-full sm:w-64">
            {MESSAGE_DIRECTIONS.map((d) => (
              <NativeSelectOption key={d} value={d}>
                {codeLabel(crm, "messageDirection", d)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="body">{t("body")}</FieldLabel>
          <Textarea id="body" name="body" rows={3} maxLength={MESSAGE_MAX} required defaultValue={v?.body} />
        </Field>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("send")}
        </Button>
      </FieldGroup>
    </form>
  );
}
