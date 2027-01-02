import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabaseEnv } from "@/lib/env";
import { timedFetch } from "@/lib/supabase/fetch";
import { isTripCode } from "@/lib/trip-code";

type Flight = { flight: string; origin: string; destination: string; departs_at: string; arrives_at: string | null };
type Stay = { hotel: string; city: string | null; country_code: string | null; check_in_on: string; check_out_on: string };
/** What trip_by_link answers: no name, price, title or reference of anyone, only what the customer's own trip needs. */
export type Trip = {
  agency: { name: string; phone: string | null; email: string | null };
  starts_on: string | null;
  ends_on: string | null;
  country_code: string | null;
  city: string | null;
  passports_missing: number;
  services: { service: string; name: string | null; confirmed: boolean; flights: Flight[]; stays: Stay[] }[];
};

/**
 * The trip behind a customer's link, or null when the link never existed, ended or was stopped: the caller cannot tell
 * which. It asks as a signed-out visitor, with no cookie and no session, so a staff member who opens the link sees
 * exactly what the customer sees.
 */
export async function getTripByCode(code: string): Promise<Trip | null> {
  if (!isTripCode(code)) return null;
  const { url, key } = supabaseEnv();
  const visitor = createClient<Database>(url, key, {
    global: { fetch: timedFetch },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await visitor.rpc("trip_by_link", { p_code: code });
  if (error) throw new Error(`reading the trip failed (${error.code ?? "no code"})`);
  return data as Trip | null;
}
