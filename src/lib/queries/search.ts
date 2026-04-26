import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentType } from "@/lib/supabase/types";

export type SearchContent = {
  id: string;
  slug: string;
  type: ContentType;
  title_ko: string | null;
  year: number | null;
  poster_url: string | null;
  rating: number | null;
  vote_count: number | null;
};

export type SearchPerson = {
  id: string;
  slug: string | null;
  name_ko: string | null;
  name_en: string | null;
  profile_url: string | null;
};

export type SearchResult = {
  query: string;
  contents: SearchContent[];
  people: SearchPerson[];
};

const LIMIT = 36;

function escapeIlike(s: string): string {
  return s.replace(/[%_\\]/g, (c) => `\\${c}`);
}

export async function searchAll(query: string): Promise<SearchResult> {
  const q = query.trim();
  if (q.length === 0) return { query: q, contents: [], people: [] };

  const supabase = createAdminClient();
  const pattern = `%${escapeIlike(q)}%`;

  const [contentRes, peopleRes] = await Promise.all([
    supabase
      .from("contents")
      .select(
        "id, slug, type, title_ko, year, poster_url, rating, vote_count, popularity",
      )
      .or(`title_ko.ilike.${pattern},title_en.ilike.${pattern},original_title.ilike.${pattern}`)
      .order("popularity", { ascending: false, nullsFirst: false })
      .limit(LIMIT),
    supabase
      .from("people")
      .select("id, slug, name_ko, name_en, profile_url")
      .or(`name_ko.ilike.${pattern},name_en.ilike.${pattern}`)
      .limit(LIMIT),
  ]);

  return {
    query: q,
    contents: (contentRes.data ?? []) as SearchContent[],
    people: (peopleRes.data ?? []) as SearchPerson[],
  };
}
