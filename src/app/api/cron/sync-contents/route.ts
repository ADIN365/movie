import { NextResponse } from "next/server";

import { assertCronSecret, UnauthorizedError } from "@/lib/cron-auth";
import { syncContents, syncGenres } from "@/lib/sync";
import type { ContentType } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const ALL_TYPES: ContentType[] = ["movie", "drama", "variety", "anime"];

function parseType(value: string | null): ContentType[] | null {
  if (!value || value === "all") return ALL_TYPES;
  if (ALL_TYPES.includes(value as ContentType)) return [value as ContentType];
  return null;
}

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
  const types = parseType(url.searchParams.get("type"));
  if (!types) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "invalid 'type' — must be one of movie|drama|variety|anime|all",
      },
      { status: 400 },
    );
  }
  const pages = Math.max(
    1,
    Math.min(20, Number(url.searchParams.get("pages") ?? 5) || 5),
  );

  const startedAt = new Date().toISOString();

  // Genres first — populates the master table credit/content rows depend on.
  const genresResult = await syncGenres();

  const perType: Record<string, unknown> = {};
  for (const t of types) {
    // syncContents internally fans out to syncCredits, syncWatchProviders,
    // syncTrailers per item, so the route just orchestrates the type loop.
    const result = await syncContents(t, pages);
    perType[t] = {
      ok: result.ok,
      itemsProcessed: result.itemsProcessed,
      error: result.error ?? null,
    };
  }

  return NextResponse.json({
    ok: true,
    startedAt,
    finishedAt: new Date().toISOString(),
    pages,
    genres: {
      ok: genresResult.ok,
      itemsProcessed: genresResult.itemsProcessed,
      error: genresResult.error ?? null,
    },
    contents: perType,
  });
}
