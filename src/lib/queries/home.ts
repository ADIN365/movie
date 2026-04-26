import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentType } from "@/lib/supabase/types";

export type HomeCard = {
  id: string;
  slug: string;
  type: ContentType;
  title_ko: string;
  year: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  rating: number | null;
  vote_count: number | null;
};

export type HomeCollection = {
  id: string;
  slug: string | null;
  title: string | null;
  description: string | null;
  cover_url: string | null;
};

const CARD_FIELDS =
  "id, slug, type, title_ko, year, poster_url, backdrop_url, rating, vote_count";

export async function getHero(): Promise<HomeCard[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("contents")
    .select(CARD_FIELDS)
    .not("backdrop_url", "is", null)
    .order("popularity", { ascending: false })
    .limit(5);
  return (data ?? []) as HomeCard[];
}

export async function getTopPopular(limit = 12): Promise<HomeCard[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("contents")
    .select(CARD_FIELDS)
    .order("popularity", { ascending: false })
    .limit(limit);
  return (data ?? []) as HomeCard[];
}

export async function getOnOtt(limit = 12): Promise<HomeCard[]> {
  const supabase = createAdminClient();
  const { data: ids } = await supabase
    .from("watch_providers")
    .select("content_id")
    .limit(200);
  const uniq = Array.from(new Set((ids ?? []).map((r) => r.content_id)));
  if (uniq.length === 0) return [];
  const { data } = await supabase
    .from("contents")
    .select(CARD_FIELDS)
    .in("id", uniq)
    .order("popularity", { ascending: false })
    .limit(limit);
  return (data ?? []) as HomeCard[];
}

export async function getLatestMovies(limit = 6): Promise<HomeCard[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("contents")
    .select(CARD_FIELDS)
    .eq("type", "movie")
    .not("release_date", "is", null)
    .order("release_date", { ascending: false })
    .limit(limit);
  return (data ?? []) as HomeCard[];
}

export async function getPopularByType(
  type: ContentType,
  limit = 6,
): Promise<HomeCard[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("contents")
    .select(CARD_FIELDS)
    .eq("type", type)
    .order("popularity", { ascending: false })
    .limit(limit);
  return (data ?? []) as HomeCard[];
}

export async function getCurations(limit = 4): Promise<HomeCollection[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("collections")
    .select("id, slug, title, description, cover_url")
    .order("updated_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as HomeCollection[];
}
