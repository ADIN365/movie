// Seed the kdb database with TMDB content + KMDB enrichment.
// Run via:  pnpm seed                 (everything)
//           pnpm seed:contents        (skip syncGenres)

import { loadEnvConfig } from "@next/env";

// Load .env.local / .env exactly the way Next.js does, BEFORE importing
// any module that calls getEnv() at evaluation time.
loadEnvConfig(process.cwd());

import { syncContents, syncGenres } from "@/lib/sync";
import type { ContentType } from "@/lib/supabase/types";

const TYPES: ContentType[] = ["movie", "drama", "variety", "anime"];
const PAGES_PER_TYPE = 10; // ~20 results/page → ~200/type

interface CliFlags {
  only: "contents" | null;
  pages: number;
}

function parseArgs(): CliFlags {
  const args = process.argv.slice(2);
  let only: CliFlags["only"] = null;
  let pages = PAGES_PER_TYPE;
  for (const arg of args) {
    if (arg === "--only=contents") only = "contents";
    else if (arg.startsWith("--pages=")) {
      const n = Number(arg.slice("--pages=".length));
      if (Number.isFinite(n) && n > 0) pages = Math.min(20, n);
    }
  }
  return { only, pages };
}

function ts() {
  return new Date().toISOString().split("T")[1].slice(0, 8);
}

function log(msg: string) {
  console.log(`[${ts()}] ${msg}`);
}

async function main() {
  const flags = parseArgs();
  const startedAt = Date.now();

  log(`seed start  flags=${JSON.stringify(flags)}`);

  if (flags.only !== "contents") {
    log("step 1/2  syncGenres");
    const result = await syncGenres();
    log(
      `         → ok=${result.ok} processed=${result.itemsProcessed}` +
        (result.error ? ` error=${result.error}` : ""),
    );
  } else {
    log("step 1/2  syncGenres SKIPPED (--only=contents)");
  }

  log(`step 2/2  syncContents × ${TYPES.length} types, pages=${flags.pages}`);
  const summary: Record<string, { ok: boolean; processed: number; error: string | null }> = {};

  for (let i = 0; i < TYPES.length; i++) {
    const type = TYPES[i];
    log(`  [${i + 1}/${TYPES.length}] ${type} — discovering pages 1..${flags.pages}`);
    const t0 = Date.now();
    const result = await syncContents(type, flags.pages);
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    summary[type] = {
      ok: result.ok,
      processed: result.itemsProcessed,
      error: result.error ?? null,
    };
    log(
      `  [${i + 1}/${TYPES.length}] ${type} done in ${elapsed}s — ` +
        `ok=${result.ok} processed=${result.itemsProcessed}` +
        (result.error ? ` error=${result.error}` : ""),
    );
  }

  const total = ((Date.now() - startedAt) / 1000).toFixed(1);
  log(`seed complete in ${total}s`);
  console.log("\n=== summary ===");
  console.table(summary);

  // Note: queueAiReviews intentionally NOT called here — Phase 2.5 handles
  // AI reviews separately via Claude Code.
}

main().catch((err) => {
  console.error("[seed] fatal:", err);
  process.exit(1);
});
