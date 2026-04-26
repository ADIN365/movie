// Quick status: how many contents exist and how many still need ai_review.
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentType } from "@/lib/supabase/types";

const TYPES: ContentType[] = ["movie", "drama", "variety", "anime"];

async function main() {
  const supabase = createAdminClient();
  for (const t of TYPES) {
    const { count: total } = await supabase
      .from("contents")
      .select("id", { count: "exact", head: true })
      .eq("type", t);
    const { count: missing } = await supabase
      .from("contents")
      .select("id", { count: "exact", head: true })
      .eq("type", t)
      .is("ai_review", null);
    console.log(
      `${t.padEnd(8)} total=${String(total ?? 0).padStart(4)}  ai_review_null=${String(missing ?? 0).padStart(4)}`,
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
