// Fetch the next batch of contents that need an AI review.
// Output JSON contains everything the reviewer (Claude) needs:
//   id, title, year, type, directors, mainCast, genres, overview, runtime,
//   suggestedStartPattern, suggestedLength
//
// Usage: tsx scripts/reviews/fetch.ts <type> [count] [out-path]

import { writeFileSync } from "node:fs";

import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { pickLength, pickStartPattern } from "@/lib/prompts/review-templates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentType } from "@/lib/supabase/types";

const VALID_TYPES: ContentType[] = ["movie", "drama", "variety", "anime"];

const TYPE = (process.argv[2] ?? "") as ContentType;
const COUNT = Number(process.argv[3] ?? 50);
const OUT = process.argv[4] ?? "/tmp/review-batch.json";

if (!VALID_TYPES.includes(TYPE)) {
  console.error("usage: tsx scripts/reviews/fetch.ts <movie|drama|variety|anime> [count] [out]");
  process.exit(1);
}

async function main() {
  const supabase = createAdminClient();

  const { data: contents, error } = await supabase
    .from("contents")
    .select(
      "id, title_ko, original_title, year, type, overview, runtime, popularity",
    )
    .eq("type", TYPE)
    .is("ai_review", null)
    .order("popularity", { ascending: false, nullsFirst: false })
    .limit(COUNT);

  if (error) throw error;
  if (!contents || contents.length === 0) {
    console.log(`no ${TYPE} contents need reviews`);
    writeFileSync(OUT, JSON.stringify([], null, 2));
    return;
  }

  const out = [];
  for (const c of contents) {
    const { data: creditRows } = await supabase
      .from("credits")
      .select("role, order, people:person_id(name_ko, name_en)")
      .eq("content_id", c.id);

    const directors: string[] = [];
    const cast: { name: string; order: number }[] = [];
    for (const cr of (creditRows ?? []) as Array<{
      role: string | null;
      order: number | null;
      people: { name_ko: string | null; name_en: string | null } | null;
    }>) {
      const name = cr.people?.name_ko ?? cr.people?.name_en;
      if (!name) continue;
      if (cr.role === "Director") directors.push(name);
      else if (cr.role === "Cast") cast.push({ name, order: cr.order ?? 999 });
    }
    cast.sort((a, b) => a.order - b.order);

    const { data: genreRows } = await supabase
      .from("content_genres")
      .select("genres:genre_id(name_ko, name_en)")
      .eq("content_id", c.id);
    const genres: string[] = [];
    for (const g of (genreRows ?? []) as Array<{
      genres: { name_ko: string | null; name_en: string | null } | null;
    }>) {
      const n = g.genres?.name_ko ?? g.genres?.name_en;
      if (n) genres.push(n);
    }

    out.push({
      id: c.id,
      titleKo: c.title_ko ?? c.original_title ?? "",
      year: c.year,
      type: c.type,
      directors: Array.from(new Set(directors)),
      mainCast: cast.slice(0, 5).map((x) => x.name),
      genres,
      overview: c.overview ?? "",
      runtime: c.runtime,
      popularity: c.popularity,
      suggestedStartPattern: pickStartPattern(c.id),
      suggestedLength: pickLength(c.id),
    });
  }

  writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log(`wrote ${out.length} ${TYPE} items to ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
