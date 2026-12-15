import "server-only";
import { type WriteError, writeError } from "@/lib/crm-forms";
import { getMfaState, getSession } from "@/lib/dal";

/** The caller's client when they may write at all: signed in and past the TOTP step their role requires. */
export async function writer() {
  const session = await getSession();
  if (!session) return null;
  const { step } = await getMfaState();
  return step === "ok" ? session.supabase : null;
}

type Refusal = { code?: string | null; message?: string | null };

/**
 * The moves with no idempotency key (advance_lead, convert_lead, assign_lead, reassign_lead, advance_task, assign_task,
 * advance_quotation, advance_booking, the desk moves and others) read the record again when the database refuses. A
 * record that already holds what was asked is a replay of a request that went through (a double submit, a retry after a
 * lost reply): the page shows it as done. A record that no longer holds what the page showed changed meanwhile: stale.
 * Anything else is the database's own refusal, sorted as usual.
 */
export async function settle<S>(state: Promise<S | null>, error: Refusal, done: (now: S) => boolean, unchanged: (now: S) => boolean): Promise<WriteError | null> {
  const now = await state;
  if (!now) return writeError(error);
  if (done(now)) return null;
  if (!unchanged(now)) return "stale";
  return writeError(error);
}
