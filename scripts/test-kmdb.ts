// Quick KMDB API key sanity check.
// Run via:  NODE_OPTIONS='--conditions=react-server' pnpm exec tsx scripts/test-kmdb.ts

import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import { searchByTitle } from "@/lib/kmdb";

const ENDPOINT =
  "http://api.koreafilm.or.kr/openapi-data2/wisenut/search_api/search_json2.jsp";

async function rawCheck(title: string) {
  const key = process.env.KMDB_API_KEY!;
  const url = new URL(ENDPOINT);
  url.searchParams.set("collection", "kmdb_new2");
  url.searchParams.set("ServiceKey", key);
  url.searchParams.set("detail", "Y");
  url.searchParams.set("listCount", "5");
  url.searchParams.set("title", title);
  console.log(`[raw] GET ${url.toString().replace(key, "***")}`);
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const text = await res.text();
  console.log(`[raw] status=${res.status}`);
  console.log(`[raw] body (first 800 chars):`);
  console.log(text.slice(0, 800));
  console.log("---");
}

async function main() {
  const title = process.argv[2] ?? "기생충";

  await rawCheck(title);

  console.log(`[normalized] searchByTitle(${JSON.stringify(title)})`);
  const results = await searchByTitle(title);
  console.log(`[normalized] hits: ${results.length}`);
  for (const m of results.slice(0, 5)) {
    const directors = m.directors.map((d) => d.name).filter(Boolean).join(", ") || "?";
    console.log(
      `  - ${m.titleKo ?? "?"} (${m.year ?? "?"}) | director: ${directors} | kmdbId: ${m.kmdbId}`,
    );
  }
}

main().catch((err) => {
  console.error("[test-kmdb] FAILED:", err);
  process.exit(1);
});
