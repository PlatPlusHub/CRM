import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { timedFetch } from "@/lib/supabase/fetch";

/**
 * Refreshes the Supabase session for this request and writes any new auth cookies onto `response` (the next-intl
 * response). Only an optimistic refresh: authorization lives in the database (RLS, app.authorize) and in the DAL.
 */
export async function updateSession(request: NextRequest, response: NextResponse) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    global: { fetch: timedFetch },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });
  // Do not run code between createServerClient and getClaims: it can make sessions end at random.
  await supabase.auth.getClaims();
  return response;
}
