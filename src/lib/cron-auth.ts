import "server-only";

import { getEnv } from "@/lib/env";

const HEADER = "x-cron-secret";

export class UnauthorizedError extends Error {}

/**
 * Compares the incoming `x-cron-secret` header with CRON_SECRET in constant
 * time. Returns the matched secret on success; throws UnauthorizedError otherwise.
 */
export function assertCronSecret(req: Request) {
  const env = getEnv();
  const provided = req.headers.get(HEADER);
  if (!provided || !timingSafeEqual(provided, env.CRON_SECRET)) {
    throw new UnauthorizedError("invalid cron secret");
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
