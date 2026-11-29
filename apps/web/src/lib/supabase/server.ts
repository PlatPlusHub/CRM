import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@/lib/database.types";
import { supabaseEnv } from "@/lib/env";
import { timedFetch } from "@/lib/supabase/fetch";

/** A per-request Supabase client acting as the signed-in user; RLS decides every row it sees. */
export async function createClient() {
  const cookieStore = await cookies();
  // The auth client reads the clock as it starts; mark the render as request-time before that happens.
  await connection();
  const { url, key } = supabaseEnv();
  return createServerClient<Database>(url, key, {
    global: { fetch: timedFetch },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // A Server Component cannot set cookies; the proxy refreshes the session on every request instead.
        }
      },
    },
  });
}
