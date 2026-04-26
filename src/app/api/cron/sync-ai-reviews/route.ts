import { NextResponse } from "next/server";

import { assertCronSecret, UnauthorizedError } from "@/lib/cron-auth";
import { queueAiReviews } from "@/lib/sync";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const DEFAULT_BATCH = 50;
const MAX_BATCH = 200;

export async function POST(req: Request) {
  try {
    assertCronSecret(req);
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
    throw err;
  }

  const url = new URL(req.url);
  const raw = Number(url.searchParams.get("batch_size") ?? DEFAULT_BATCH);
  const batchSize = Math.max(1, Math.min(MAX_BATCH, Number.isFinite(raw) ? raw : DEFAULT_BATCH));

  const startedAt = new Date().toISOString();
  const result = await queueAiReviews(batchSize);

  return NextResponse.json({
    ok: result.ok,
    startedAt,
    finishedAt: new Date().toISOString(),
    batchSize,
    itemsProcessed: result.itemsProcessed,
    data: result.data,
    error: result.error ?? null,
  });
}
