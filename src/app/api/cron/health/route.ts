import { NextResponse } from "next/server";

import { assertCronSecret, UnauthorizedError } from "@/lib/cron-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    assertCronSecret(req);
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
    throw err;
  }

  const supabase = createAdminClient();
  const checkedAt = new Date().toISOString();

  let dbOk = false;
  let dbError: string | null = null;
  let contentCount: number | null = null;

  try {
    const { count, error } = await supabase
      .from("contents")
      .select("id", { count: "exact", head: true });
    if (error) throw error;
    dbOk = true;
    contentCount = count ?? null;
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }

  let recentLogs: Array<Record<string, unknown>> = [];
  try {
    const { data, error } = await supabase
      .from("sync_logs")
      .select("id, job_name, status, items_processed, started_at, finished_at, error")
      .order("started_at", { ascending: false, nullsFirst: false })
      .limit(10);
    if (error) throw error;
    recentLogs = data ?? [];
  } catch (err) {
    if (!dbError) dbError = err instanceof Error ? err.message : String(err);
  }

  const status = dbOk ? 200 : 503;
  return NextResponse.json(
    {
      ok: dbOk,
      checkedAt,
      db: { ok: dbOk, error: dbError, contentCount },
      recentLogs,
    },
    { status },
  );
}
