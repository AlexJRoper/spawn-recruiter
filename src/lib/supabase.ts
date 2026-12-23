import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// The dashboard "Project URL" is the origin only. If an API URL was copied by
// mistake, drop the REST path and trailing slash so the client still works.
export const SUPABASE_URL = rawUrl
  .replace(/\/+$/, "")
  .replace(/\/rest\/v1$/i, "");

export const isSupabaseConfigured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) && anonKey.length > 0;

let browserClient: SupabaseClient | null = null;

/** Browser-only Supabase client. Reused across the page. */
export function getSupabase(): SupabaseClient {
  if (!browserClient) {
    browserClient = createClient(SUPABASE_URL, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "implicit",
      },
    });
  }
  return browserClient;
}
