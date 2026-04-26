// Normalize ai_review text by inserting paragraph breaks (\n\n) after sentence
// terminators when followed by Korean syllables, an uppercase Latin letter, or
// the start of a bracketed term ([...]). Preserves text inside (), [], "", '',
// and Korean quote marks.
//
// Skips reviews that already contain 3 or more paragraph breaks.
//
// Usage: tsx scripts/normalize-reviews.ts

import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error("missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const PROGRESS_EVERY = 50;

function isHangul(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 0xac00 && code <= 0xd7a3;
}

function isAsciiUpper(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 65 && code <= 90;
}

function normalize(input: string): string {
  const text = input.replace(/\r\n/g, "\n").trim();
  const existingBreaks = (text.match(/\n\n/g) ?? []).length;
  if (existingBreaks >= 3) return text;

  let out = "";
  let bracket = 0;
  let paren = 0;
  let inDouble = false;
  let inSingle = false;
  let inKQuote = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (ch === "[") bracket++;
    else if (ch === "]") bracket = Math.max(0, bracket - 1);
    else if (ch === "(" || ch === "（") paren++;
    else if (ch === ")" || ch === "）") paren = Math.max(0, paren - 1);
    else if (ch === '"' || ch === "“" || ch === "”") inDouble = !inDouble;
    else if (ch === "'" || ch === "‘" || ch === "’") inSingle = !inSingle;
    else if (ch === "「" || ch === "『") inKQuote = true;
    else if (ch === "」" || ch === "』") inKQuote = false;

    out += ch;

    const isTerminator = ch === "." || ch === "!" || ch === "?";
    if (
      !isTerminator ||
      bracket > 0 ||
      paren > 0 ||
      inDouble ||
      inSingle ||
      inKQuote
    ) {
      continue;
    }

    let j = i + 1;
    while (j < text.length && (text[j] === " " || text[j] === "\t" || text[j] === "\n")) {
      j++;
    }
    if (j >= text.length) continue;
    const next = text[j];
    const ok = isHangul(next) || isAsciiUpper(next) || next === "[";
    if (!ok) continue;

    out += "\n\n";
    i = j - 1;
  }

  return out;
}

async function main() {
  const { data, error } = await supabase
    .from("contents")
    .select("id, ai_review")
    .not("ai_review", "is", null);
  if (error) {
    console.error("fetch failed:", error.message);
    process.exit(1);
  }

  const rows = (data ?? []) as Array<{ id: string; ai_review: string | null }>;
  console.log(`fetched: ${rows.length} rows with ai_review`);

  let updated = 0;
  let skipped = 0;
  let failed = 0;
  let processed = 0;

  for (const r of rows) {
    processed++;
    const original = r.ai_review ?? "";
    const next = normalize(original);
    if (next === original) {
      skipped++;
    } else {
      const { error: upErr } = await supabase
        .from("contents")
        .update({ ai_review: next })
        .eq("id", r.id);
      if (upErr) {
        failed++;
        console.error(`update failed id=${r.id}: ${upErr.message}`);
      } else {
        updated++;
      }
    }
    if (processed % PROGRESS_EVERY === 0) {
      console.log(
        `progress: ${processed}/${rows.length} updated=${updated} skipped=${skipped} failed=${failed}`,
      );
    }
  }

  console.log(
    `done: total=${rows.length} updated=${updated} skipped=${skipped} failed=${failed}`,
  );
  if (failed > 0) process.exitCode = 2;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
