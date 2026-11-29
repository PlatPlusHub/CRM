import "server-only";

/**
 * Server-only Supabase settings. The browser never receives a Supabase client or key: every auth call runs in a
 * Server Component, a Server Action or the proxy. Locally, `npm run env:local` writes these from `supabase status`.
 */
export function supabaseEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set (npm run env:local)");
  return { url, key };
}
