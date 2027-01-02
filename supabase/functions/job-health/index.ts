// Readiness B5 (audit finding A-11) -- are the scheduled jobs running? One public yes or no.
//
//     THE DATABASE JUDGES.   THIS FUNCTION ONLY REPEATS THE VERDICT.
//
// `public.scheduled_job_health()` returns a row for every item a job could not finish, every job whose last runs failed,
// every job that stopped and every job that is gone. It is readable by the platform alone. This function reads it with the key the Edge runtime
// injects and answers 200 when nothing is wrong and 503 when something is, so any outside monitor can watch it without
// holding a key of ours. A postponed item (`item_deferred`) is waiting its turn, not a fault, and does not count.
//
// WHAT A STRANGER LEARNS: healthy or not. Never a job name, a count, a company or an error text; those go to the log.
// WHAT A STRANGER CAN COST US: one database read a minute per running copy, because the verdict is kept that long,
// and callers that arrive while a read is under way wait for that one.
// NO VERDICT IS A BAD VERDICT: if the database cannot be asked, the answer is 503, and it is not kept.

import { createClient } from "jsr:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const KEEP_MS = 60_000;
let kept: { ok: boolean; at: number } | null = null;
let asking: Promise<boolean> | null = null;

function reply(status: number, body: string | null): Response {
  return new Response(body, { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

async function ask(): Promise<boolean> {
  const { data, error } = await admin.rpc("scheduled_job_health");
  if (error || !Array.isArray(data)) {
    console.error(JSON.stringify({ event: "job_health_unreadable", code: error?.code ?? null }));
    return false;
  }
  const bad = data.filter((row) => row.finding_type_code !== "item_deferred");
  for (const row of bad) {
    console.error(JSON.stringify({ event: "job_unhealthy", job: row.job_name, finding: row.finding_type_code }));
  }
  kept = { ok: bad.length === 0, at: Date.now() };
  return kept.ok;
}

async function verdict(): Promise<boolean> {
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.ok;
  asking ??= ask().finally(() => {
    asking = null;
  });
  return await asking;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "GET" && req.method !== "HEAD") return reply(405, JSON.stringify({ error: "method_not_allowed" }));
  const ok = await verdict().catch(() => false);
  return reply(ok ? 200 : 503, req.method === "HEAD" ? null : JSON.stringify({ ok }));
});
