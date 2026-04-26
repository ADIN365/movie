// Apply a JSON map of { contentId: review } to the contents table.
// Validates each review (length >= 300 chars). Failures are written to
// sync_logs under job_name="claude-reviews:item".
//
// Usage: tsx scripts/reviews/apply.ts [in-path]

import { readFileSync } from "node:fs";

import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { createAdminClient } from "@/lib/supabase/admin";

const IN = process.argv[2] ?? "/tmp/reviews-out.json";
const MIN_LENGTH = 300;

async function logFailure(
  supabase: ReturnType<typeof createAdminClient>,
  message: string,
) {
  const now = new Date().toISOString();
  await supabase.from("sync_logs").insert({
    job_name: "claude-reviews:item",
    status: "error",
    error: message.slice(0, 500),
    started_at: now,
    finished_at: now,
    items_processed: 0,
  });
}

async function main() {
  const raw = readFileSync(IN, "utf8");
  const reviews = JSON.parse(raw) as Record<string, string>;
  const ids = Object.keys(reviews);

  const supabase = createAdminClient();
  let success = 0;
  let failed = 0;

  for (const id of ids) {
    const review = reviews[id];

    if (typeof review !== "string" || review.trim().length < MIN_LENGTH) {
      failed += 1;
      await logFailure(
        supabase,
        `id=${id} review too short or invalid (${review?.length ?? 0} chars)`,
      );
      continue;
    }

    const { error } = await supabase
      .from("contents")
      .update({
        ai_review: review,
        ai_review_generated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      failed += 1;
      await logFailure(supabase, `id=${id} ${error.message}`);
      continue;
    }
    success += 1;
  }

  console.log(`applied: success=${success} failed=${failed} total=${ids.length}`);
  if (failed > 0) process.exitCode = 2;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
