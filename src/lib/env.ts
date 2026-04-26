import { z } from "zod";

const EnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  TMDB_API_KEY: z.string().min(1),
  TMDB_READ_TOKEN: z.string().min(1),
  KMDB_API_KEY: z.string().min(1),
  YOUTUBE_API_KEY: z.string().min(1),
  GEMINI_API_KEY: z.string().min(1),
  CLOUDFLARE_DEPLOY_HOOK: z.string().url(),
  CRON_SECRET: z.string().min(16),
});

const ClientEnvSchema = EnvSchema.pick({
  NEXT_PUBLIC_SITE_URL: true,
  NEXT_PUBLIC_SUPABASE_URL: true,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: true,
});

export type Env = z.infer<typeof EnvSchema>;
export type ClientEnv = z.infer<typeof ClientEnvSchema>;

function format(error: z.ZodError): string {
  return error.issues
    .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    .join("\n");
}

let cachedEnv: Env | null = null;
let cachedClientEnv: ClientEnv | null = null;

export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;
  if (typeof window !== "undefined") {
    throw new Error("getEnv() is server-only. Use getClientEnv() on the client.");
  }
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment variables:\n${format(parsed.error)}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getClientEnv(): ClientEnv {
  if (cachedClientEnv) return cachedClientEnv;
  const parsed = ClientEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    throw new Error(`Invalid public environment variables:\n${format(parsed.error)}`);
  }
  cachedClientEnv = parsed.data;
  return cachedClientEnv;
}
