import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/types";

/**
 * Generate a Hangul-preserving URL slug.
 *
 * Rules:
 *  - Whitespace runs → "-"
 *  - Strip everything except Korean letters, ASCII letters/digits, hyphen
 *  - Collapse consecutive hyphens
 *  - Trim leading/trailing hyphens
 *  - Lowercase ASCII (Hangul has no case)
 *  - If `year` is provided, append "-{year}"
 *
 * Examples:
 *  - toSlug("기생충", 2019)         → "기생충-2019"
 *  - toSlug("Squid Game", 2021)    → "squid-game-2021"
 *  - toSlug("응답하라 1988", 2015) → "응답하라-1988-2015"
 */
export function toSlug(text: string, year?: number | null): string {
  const base = (text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  const safe = base || "untitled";
  return year ? `${safe}-${year}` : safe;
}

type SlugTable = "contents" | "people" | "collections";

/**
 * Append "-2", "-3", ... to baseSlug until it is unused in the given table.
 * `excludeId` lets the caller ignore its own row (for re-runs against the
 * same primary key).
 */
export async function ensureUniqueSlug(
  supabase: SupabaseClient<Database>,
  baseSlug: string,
  table: SlugTable = "contents",
  excludeId?: string,
): Promise<string> {
  const seed = baseSlug || "untitled";
  let candidate = seed;
  let n = 1;

  for (let i = 0; i < 50; i++) {
    let q = supabase.from(table).select("id").eq("slug", candidate).limit(1);
    if (excludeId) q = q.neq("id", excludeId);
    const { data, error } = await q;
    if (error) throw error;
    if (!data || data.length === 0) return candidate;
    n += 1;
    candidate = `${seed}-${n}`;
  }
  return `${seed}-${Math.floor(Math.random() * 9999)}`;
}
