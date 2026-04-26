import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Collection, ContentType } from "@/lib/supabase/types";

export type CollectionItem = {
  id: string;
  slug: string;
  type: ContentType;
  title_ko: string | null;
  year: number | null;
  poster_url: string | null;
  rating: number | null;
  vote_count: number | null;
};

export type CollectionDetail = {
  collection: Collection;
  items: CollectionItem[];
};

export async function getAllCollections(): Promise<Collection[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("collections")
    .select("*")
    .order("updated_at", { ascending: false });
  return (data ?? []) as Collection[];
}

export async function getCollectionBySlug(
  slug: string,
): Promise<CollectionDetail | null> {
  const supabase = createAdminClient();
  const { data: collection } = await supabase
    .from("collections")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!collection) return null;

  const { data: itemRows } = await supabase
    .from("collection_items")
    .select(
      "order, contents(id, slug, type, title_ko, year, poster_url, rating, vote_count)",
    )
    .eq("collection_id", collection.id)
    .order("order", { ascending: true, nullsFirst: false })
    .limit(200);

  const items: CollectionItem[] = (
    (itemRows ?? []) as unknown as Array<{
      contents: CollectionItem | null;
    }>
  )
    .map((r) => r.contents)
    .filter((c): c is CollectionItem => !!c);

  return { collection: collection as Collection, items };
}
