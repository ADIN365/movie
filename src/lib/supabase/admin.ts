import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { getEnv } from "@/lib/env";
import type { Database } from "./types";

let cached: ReturnType<typeof createSupabaseClient<Database>> | null = null;

export function createAdminClient() {
  if (cached) return cached;
  const env = getEnv();
  cached = createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: { "X-Client-Info": "kdb-admin" },
      },
    },
  );
  return cached;
}
