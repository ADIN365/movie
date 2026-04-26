import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentType } from "@/lib/supabase/types";

export type Sort = "popularity" | "latest" | "rating";

export type ListFilters = {
  genre?: number | null;
  year?: number | null;
  ott?: string | null;
  sort?: Sort;
};

export type ListItem = {
  id: string;
  slug: string;
  type: ContentType;
  title_ko: string;
  year: number | null;
  poster_url: string | null;
  rating: number | null;
  vote_count: number | null;
};

export type ListResult = {
  items: ListItem[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
};

export type FilterOption<V> = { value: V; label: string };

export type FilterOptions = {
  genres: FilterOption<number>[];
  years: FilterOption<number>[];
  providers: FilterOption<string>[];
};

export const PAGE_SIZE = 24;
const SELECT =
  "id, slug, type, title_ko, year, poster_url, rating, vote_count";

type OrderableQuery = {
  order: (
    col: string,
    opts: { ascending: boolean; nullsFirst?: boolean },
  ) => OrderableQuery;
};

function applySort(q: unknown, sort: Sort): unknown {
  const oq = q as OrderableQuery;
  switch (sort) {
    case "latest":
      return oq
        .order("release_date", { ascending: false, nullsFirst: false })
        .order("year", { ascending: false, nullsFirst: false });
    case "rating":
      return oq
        .order("rating", { ascending: false, nullsFirst: false })
        .order("vote_count", { ascending: false, nullsFirst: false });
    case "popularity":
    default:
      return oq.order("popularity", { ascending: false, nullsFirst: false });
  }
}

async function resolveJoinIds(
  type: ContentType,
  filters: ListFilters,
): Promise<string[] | null> {
  const supabase = createAdminClient();
  let ids: Set<string> | null = null;

  if (filters.genre) {
    const { data } = await supabase
      .from("content_genres")
      .select("content_id")
      .eq("genre_id", filters.genre);
    const set = new Set((data ?? []).map((r) => r.content_id));
    ids = ids ? new Set([...ids].filter((x) => set.has(x))) : set;
    if (ids.size === 0) return [];
  }

  if (filters.ott) {
    const { data } = await supabase
      .from("watch_providers")
      .select("content_id")
      .eq("provider_name", filters.ott);
    const set = new Set((data ?? []).map((r) => r.content_id));
    ids = ids ? new Set([...ids].filter((x) => set.has(x))) : set;
    if (ids.size === 0) return [];
  }

  void type;
  return ids ? Array.from(ids) : null;
}

export async function getContentList(
  type: ContentType,
  filters: ListFilters,
  page = 1,
): Promise<ListResult> {
  const supabase = createAdminClient();
  const sort: Sort = filters.sort ?? "popularity";
  const offset = (page - 1) * PAGE_SIZE;

  const joinIds = await resolveJoinIds(type, filters);
  if (joinIds && joinIds.length === 0) {
    return { items: [], total: 0, page, pageSize: PAGE_SIZE, hasMore: false };
  }

  let q = supabase
    .from("contents")
    .select(SELECT, { count: "exact" })
    .eq("type", type);

  if (filters.year) q = q.eq("year", filters.year);
  if (joinIds) q = q.in("id", joinIds);

  const sorted = applySort(q, sort) as typeof q;
  const { data, count } = await sorted.range(offset, offset + PAGE_SIZE - 1);

  const items = (data ?? []) as ListItem[];
  const total = count ?? 0;
  return {
    items,
    total,
    page,
    pageSize: PAGE_SIZE,
    hasMore: offset + items.length < total,
  };
}

export async function getFilterOptions(type: ContentType): Promise<FilterOptions> {
  const supabase = createAdminClient();

  const [contentIdsRes, allGenres, allProviders] = await Promise.all([
    supabase.from("contents").select("id, year").eq("type", type),
    supabase.from("genres").select("id, name_ko, name_en").order("name_ko"),
    supabase
      .from("watch_providers")
      .select("provider_name, content_id")
      .not("provider_name", "is", null),
  ]);

  const contentIdSet = new Set(
    (contentIdsRes.data ?? []).map((r) => r.id),
  );
  const yearsSet = new Set<number>();
  for (const r of contentIdsRes.data ?? []) {
    if (r.year != null) yearsSet.add(r.year);
  }

  const { data: cgRows } = await supabase
    .from("content_genres")
    .select("genre_id, content_id");
  const usedGenreIds = new Set<number>();
  for (const r of cgRows ?? []) {
    if (contentIdSet.has(r.content_id)) usedGenreIds.add(r.genre_id);
  }
  const genres: FilterOption<number>[] = (allGenres.data ?? [])
    .filter((g) => usedGenreIds.has(g.id))
    .map((g) => ({ value: g.id, label: g.name_ko ?? g.name_en ?? `#${g.id}` }));

  const providerSet = new Set<string>();
  for (const r of allProviders.data ?? []) {
    if (r.provider_name && contentIdSet.has(r.content_id)) {
      providerSet.add(r.provider_name);
    }
  }
  const providers: FilterOption<string>[] = Array.from(providerSet)
    .sort((a, b) => a.localeCompare(b, "ko"))
    .map((name) => ({ value: name, label: name }));

  const years: FilterOption<number>[] = Array.from(yearsSet)
    .sort((a, b) => b - a)
    .map((y) => ({ value: y, label: `${y}` }));

  return { genres, years, providers };
}
