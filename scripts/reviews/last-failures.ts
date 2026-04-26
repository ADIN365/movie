import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { createAdminClient } from "@/lib/supabase/admin";

async function main() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("sync_logs")
    .select("error, started_at")
    .eq("job_name", "claude-reviews:item")
    .order("started_at", { ascending: false })
    .limit(10);
  for (const r of data ?? []) {
    console.log(r.started_at, "→", r.error);
  }
}

main();
