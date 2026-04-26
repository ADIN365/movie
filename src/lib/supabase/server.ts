import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

import { getEnv } from "@/lib/env";
import type { Database } from "./types";

export async function createClient() {
  const env = getEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Ignored when called from a Server Component (cookies are immutable there).
            // Middleware/Route Handlers/Server Actions handle the actual cookie writes.
          }
        },
      },
    },
  );
}
