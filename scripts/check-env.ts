// Validate .env.local without printing any values.
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { getEnv } from "@/lib/env";

try {
  getEnv();
  console.log("OK: all env vars valid");
} catch (err) {
  console.log(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
