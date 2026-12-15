"use server";

import type { WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { findOwnCase, findOwnConversation, findOwnMessage, getComplaintState, getConversationState, getServiceRequestState } from "@/lib/crm";
import {
  type CaseInput,
  type DeskMoveInput,
  echo,
  parseComplaintForm,
  parseComplaintMoveForm,
  parseConversationForm,
  parseConversationMoveForm,
  parseMessageForm,
  parseServiceRequestForm,
  parseServiceRequestMoveForm,
  writeError,
} from "@/lib/crm-forms";
import { settle, writer } from "@/lib/writes";

// FE-6: the service desk's writes. Each goes through its own RPC as the signed-in user (the database checks the key,
// the tenant and the move); a keyless create is replay-checked against the caller's own rows made since the form opened.

const CASE_FIELDS = ["customerId", "title", "kind", "severity", "description", "bookingId"] as const;
const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

type CaseTable = "service_requests" | "complaints";
const CASE_PATH: Record<CaseTable, string> = { service_requests: "/app/service-requests", complaints: "/app/complaints" };

async function fileCase(table: CaseTable, formData: FormData, parsed: { ok: true; value: CaseInput } | { ok: false }): Promise<WriteState> {
  const values = echo(formData, CASE_FIELDS);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const seen = input.since ? await findOwnCase(table, { customerId: input.customerId, title: input.title, since: input.since }) : null;
  if (seen) return page(`${CASE_PATH[table]}/${seen}`, formData);
  const { data, error } =
    table === "service_requests"
      ? await supabase.rpc("create_service_request", {
          p_customer_id: input.customerId,
          p_title: input.title,
          p_service_request_type_code: input.kindCode,
          p_service_request_severity_code: input.severityCode ?? undefined,
          p_description: input.description ?? undefined,
          p_booking_id: input.bookingId ?? undefined,
        })
      : await supabase.rpc("create_complaint", {
          p_customer_id: input.customerId,
          p_title: input.title,
          p_complaint_category_code: input.kindCode,
          p_complaint_severity_code: input.severityCode ?? undefined,
          p_description: input.description ?? undefined,
          p_booking_id: input.bookingId ?? undefined,
        });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return page(`${CASE_PATH[table]}/${data}`, formData);
}

/** A service request for a customer (create_service_request, CREATE_SERVICE_REQUEST), filed under the caller's branch. */
export async function createServiceRequest(_prev: WriteState, formData: FormData): Promise<WriteState> {
  return fileCase("service_requests", formData, parseServiceRequestForm(formData));
}

/** A complaint from a customer (create_complaint, CREATE_COMPLAINT), filed under the caller's branch. */
export async function createComplaint(_prev: WriteState, formData: FormData): Promise<WriteState> {
  return fileCase("complaints", formData, parseComplaintForm(formData));
}

/** A conversation on a channel (start_conversation, SEND_MESSAGE), owned by the caller, with or without a customer. */
export async function startConversation(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["channel", "customerId"]);
  const parsed = parseConversationForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const seen = input.since ? await findOwnConversation({ channelCode: input.channelCode, customerId: input.customerId, since: input.since }) : null;
  if (seen) return page(`/app/conversations/${seen}`, formData);
  const { data, error } = await supabase.rpc("start_conversation", { p_channel_code: input.channelCode, p_customer_id: input.customerId ?? undefined });
  if (error || !data) return { error: error ? writeError(error) : "failed", values };
  return page(`/app/conversations/${data}`, formData);
}

/**
 * A message on a conversation (send_conversation_message, SEND_MESSAGE); a closed conversation refuses it. Keyless: a
 * replay since the page loaded is found as the caller's same message, and writes nothing.
 */
export async function sendMessage(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const values = echo(formData, ["direction", "body"]);
  const parsed = parseMessageForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const path = `/app/conversations/${input.conversationId}`;
  if (input.since && (await findOwnMessage({ conversationId: input.conversationId, direction: input.direction, body: input.body, since: input.since }))) return page(path, formData);
  const { error } = await supabase.rpc("send_conversation_message", {
    p_conversation_id: input.conversationId,
    p_message_direction_code: input.direction,
    p_sender_type_code: input.senderType,
    p_body: input.body,
  });
  if (error) return { error: writeError(error), values };
  return page(path, formData);
}

type Move = { ok: true; value: DeskMoveInput } | { ok: false };

async function move(
  formData: FormData,
  parsed: Move,
  path: string,
  run: (input: DeskMoveInput, supabase: NonNullable<Awaited<ReturnType<typeof writer>>>) => PromiseLike<{ error: { code?: string | null; message?: string | null } | null }>,
  status: (id: string) => Promise<string | null | undefined>,
): Promise<WriteState> {
  const values = echo(formData, ["reason"]);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const input = parsed.value;
  const { error } = await run(input, supabase);
  if (error) {
    const now = status(input.id).then((code) => (code === undefined ? null : { code }));
    const refused = await settle(now, error, (x) => x.code === input.to, (x) => x.code === input.from);
    if (refused) return { error: refused, values };
  }
  return page(`${path}/${input.id}`, formData);
}

/** Move a service request on (advance_service_request); the database's table and the caller's keys decide. */
export async function advanceServiceRequest(_prev: WriteState, formData: FormData): Promise<WriteState> {
  return move(
    formData,
    parseServiceRequestMoveForm(formData),
    "/app/service-requests",
    (input, db) => db.rpc("advance_service_request", { p_service_request_id: input.id, p_to_status: input.to, p_reason: input.reason ?? undefined }),
    async (id) => (await getServiceRequestState(id))?.service_request_status_code,
  );
}

/** Move a complaint on (advance_complaint); a move to resolved records its reason as the resolution note. */
export async function advanceComplaint(_prev: WriteState, formData: FormData): Promise<WriteState> {
  return move(
    formData,
    parseComplaintMoveForm(formData),
    "/app/complaints",
    (input, db) => db.rpc("advance_complaint", { p_complaint_id: input.id, p_to_status: input.to, p_reason: input.reason ?? undefined }),
    async (id) => (await getComplaintState(id))?.complaint_status_code,
  );
}

/** Move a conversation on (advance_conversation): wait on the customer, close or reopen it. */
export async function advanceConversation(_prev: WriteState, formData: FormData): Promise<WriteState> {
  return move(
    formData,
    parseConversationMoveForm(formData),
    "/app/conversations",
    (input, db) => db.rpc("advance_conversation", { p_conversation_id: input.id, p_to_status: input.to, p_reason: input.reason ?? undefined }),
    async (id) => (await getConversationState(id))?.conversation_status_code,
  );
}
