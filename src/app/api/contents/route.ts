import { NextResponse, type NextRequest } from "next/server";

import { getContentList, type Sort } from "@/lib/queries/list";
import type { ContentType } from "@/lib/supabase/types";

export const runtime = "nodejs";

const TYPES: ContentType[] = ["movie", "drama", "variety", "anime"];
const SORTS: Sort[] = ["popularity", "latest", "rating"];

function parseInt32(v: string | null): number | null {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && Number.isInteger(n) ? n : null;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type");
  if (!type || !TYPES.includes(type as ContentType)) {
    return NextResponse.json({ error: "invalid type" }, { status: 400 });
  }
  const sortRaw = sp.get("sort") ?? "popularity";
  const sort: Sort = (SORTS as string[]).includes(sortRaw)
    ? (sortRaw as Sort)
    : "popularity";

  const page = Math.max(1, parseInt32(sp.get("page")) ?? 1);
  const genre = parseInt32(sp.get("genre"));
  const year = parseInt32(sp.get("year"));
  const ott = sp.get("ott");

  const result = await getContentList(
    type as ContentType,
    { genre, year, ott: ott && ott.length > 0 ? ott : null, sort },
    page,
  );

  return NextResponse.json(result, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
