// Re-run KMDB matching for movies that have kmdb_id IS NULL.
// These are likely victims of the previous Result/Data schema bug.
//
// Run via:  pnpm exec tsx scripts/backfill-kmdb.ts
//   add --dry-run to skip DB writes

import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import { createClient } from "@supabase/supabase-js";
import { matchKmdbToTmdb } from "@/lib/kmdb";
import type { Database } from "@/lib/supabase/types";
import type { TmdbMovieDetail } from "@/lib/tmdb.types";

const DRY = process.argv.includes("--dry-run");

function log(...args: unknown[]) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}]`, ...args);
}

async function main() {
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );

  log("backfill start", DRY ? "[DRY RUN]" : "[LIVE]");

  const { data: rows, error } = await supabase
    .from("contents")
    .select("id, tmdb_id, title_ko, original_title, release_date, year")
    .eq("type", "movie")
    .is("kmdb_id", null);

  if (error) throw error;
  log(`candidates: ${rows?.length ?? 0}`);

  let matched = 0;
  let unmatched = 0;
  let errored = 0;

  for (const [i, row] of (rows ?? []).entries()) {
    const releaseDate =
      row.release_date ?? (row.year ? `${row.year}-01-01` : null);

    const fakeDetail = {
      id: row.tmdb_id ?? 0,
      title: row.title_ko,
      original_title: row.original_title,
      release_date: releaseDate,
      credits: { cast: [], crew: [] },
    } as unknown as TmdbMovieDetail;

    try {
      const match = await matchKmdbToTmdb(fakeDetail);
      if (!match) {
        unmatched++;
        if (i < 5 || i % 20 === 0) {
          log(`  [${i + 1}/${rows!.length}] no match: ${row.title_ko ?? row.original_title}`);
        }
        continue;
      }

      matched++;
      log(
        `  [${i + 1}/${rows!.length}] match ${match.kmdb.kmdbId} ${match.kmdb.titleKo} ` +
          `(score=${match.score.toFixed(2)} t=${match.breakdown.title.toFixed(2)} ` +
          `y=${match.breakdown.year.toFixed(2)})`,
      );

      if (!DRY) {
        const update: Database["public"]["Tables"]["contents"]["Update"] = {
          kmdb_id: match.kmdb.kmdbId,
        };
        if (!row.title_ko && match.kmdb.titleKo) {
          update.title_ko = match.kmdb.titleKo;
        }
        const { error: updErr } = await supabase
          .from("contents")
          .update(update)
          .eq("id", row.id);
        if (updErr) {
          errored++;
          log(`    update failed: ${updErr.message}`);
        }
      }
    } catch (err) {
      errored++;
      log(`  [${i + 1}/${rows!.length}] ERR: ${(err as Error).message}`);
    }
  }

  log(
    `done: matched=${matched} unmatched=${unmatched} errored=${errored} total=${rows?.length ?? 0}`,
  );
}

main().catch((err) => {
  console.error("[backfill-kmdb] FAILED:", err);
  process.exit(1);
});
