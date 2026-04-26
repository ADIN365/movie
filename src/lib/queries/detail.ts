import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Content, ContentType, ProviderType } from "@/lib/supabase/types";

export type DetailGenre = { id: number; name_ko: string | null };

export type DetailProvider = {
  id: string;
  provider_name: string;
  provider_logo: string | null;
  link: string | null;
  provider_type: ProviderType | null;
};

export type DetailTrailer = {
  id: string;
  youtube_id: string;
  title: string | null;
  official: boolean | null;
};

export type DetailCredit = {
  id: string;
  role: string | null;
  character: string | null;
  order: number | null;
  person: {
    id: string;
    slug: string | null;
    name_ko: string | null;
    name_en: string | null;
    profile_url: string | null;
  };
};

export type RelatedItem = {
  id: string;
  slug: string;
  type: ContentType;
  title_ko: string;
  year: number | null;
  poster_url: string | null;
  rating: number | null;
  vote_count: number | null;
};

export type DetailData = {
  content: Content;
  genres: DetailGenre[];
  providers: DetailProvider[];
  trailer: DetailTrailer | null;
  directors: DetailCredit[];
  cast: DetailCredit[];
  related: RelatedItem[];
};

const KR_PROVIDER_ORDER = [
  "Netflix",
  "넷플릭스",
  "Tving",
  "TVING",
  "티빙",
  "Wavve",
  "wavve",
  "웨이브",
  "Coupang Play",
  "쿠팡플레이",
  "Disney Plus",
  "Disney+",
  "디즈니플러스",
  "디즈니+",
  "Watcha",
  "왓챠",
  "Apple TV Plus",
  "Apple TV+",
  "애플 TV+",
  "Prime Video",
  "Amazon Prime Video",
];

function providerRank(name: string): number {
  const idx = KR_PROVIDER_ORDER.findIndex(
    (p) => p.toLowerCase() === name.toLowerCase(),
  );
  return idx === -1 ? 999 : idx;
}

export async function getContentBySlug(
  slug: string,
  type: ContentType,
): Promise<DetailData | null> {
  const supabase = createAdminClient();

  const { data: content } = await supabase
    .from("contents")
    .select("*")
    .eq("slug", slug)
    .eq("type", type)
    .maybeSingle();

  if (!content) return null;

  const [
    genresRes,
    providersRes,
    trailerRes,
    creditsRes,
  ] = await Promise.all([
    supabase
      .from("content_genres")
      .select("genre_id, genres(id, name_ko)")
      .eq("content_id", content.id),
    supabase
      .from("watch_providers")
      .select("id, provider_name, provider_logo, link, provider_type")
      .eq("content_id", content.id),
    supabase
      .from("trailers")
      .select("id, youtube_id, title, official, published_at")
      .eq("content_id", content.id)
      .order("official", { ascending: false, nullsFirst: false })
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("credits")
      .select(
        "id, role, character, order, people(id, slug, name_ko, name_en, profile_url)",
      )
      .eq("content_id", content.id)
      .order("order", { ascending: true, nullsFirst: false })
      .limit(60),
  ]);

  const genres: DetailGenre[] = ((genresRes.data ?? []) as unknown as Array<{
    genres: { id: number; name_ko: string | null } | null;
  }>)
    .map((r) => r.genres)
    .filter((g): g is { id: number; name_ko: string | null } => !!g);

  const providers: DetailProvider[] = ((providersRes.data ?? []) as Array<{
    id: string;
    provider_name: string | null;
    provider_logo: string | null;
    link: string | null;
    provider_type: ProviderType | null;
  }>)
    .filter((p): p is DetailProvider & { provider_name: string } =>
      typeof p.provider_name === "string" && p.provider_name.length > 0,
    )
    .sort((a, b) => providerRank(a.provider_name) - providerRank(b.provider_name));

  const trailerRow = trailerRes.data;
  const trailer: DetailTrailer | null =
    trailerRow && trailerRow.youtube_id
      ? {
          id: trailerRow.id,
          youtube_id: trailerRow.youtube_id,
          title: trailerRow.title,
          official: trailerRow.official,
        }
      : null;

  const allCredits: DetailCredit[] = (
    (creditsRes.data ?? []) as unknown as Array<{
      id: string;
      role: string | null;
      character: string | null;
      order: number | null;
      people: DetailCredit["person"] | null;
    }>
  )
    .filter((c) => !!c.people)
    .map((c) => ({
      id: c.id,
      role: c.role,
      character: c.character,
      order: c.order,
      person: c.people!,
    }));

  const directors = allCredits.filter((c) => isDirectorRole(c.role));
  const cast = allCredits.filter((c) => !isDirectorRole(c.role)).slice(0, 24);

  const related = await getRelated(content, genres);

  return { content, genres, providers, trailer, directors, cast, related };
}

function isDirectorRole(role: string | null): boolean {
  if (!role) return false;
  const r = role.toLowerCase();
  return (
    r === "director" ||
    r === "creator" ||
    r === "감독" ||
    r === "연출" ||
    r === "director (kr)" ||
    r === "createdby"
  );
}

async function getRelated(
  content: Content,
  genres: DetailGenre[],
): Promise<RelatedItem[]> {
  const supabase = createAdminClient();
  const SELECT = "id, slug, type, title_ko, year, poster_url, rating, vote_count";

  const genreIds = genres.map((g) => g.id);
  let candidateIds: string[] = [];
  if (genreIds.length > 0) {
    const { data: cg } = await supabase
      .from("content_genres")
      .select("content_id")
      .in("genre_id", genreIds);
    candidateIds = Array.from(new Set((cg ?? []).map((r) => r.content_id)))
      .filter((id) => id !== content.id);
  }

  if (candidateIds.length > 0) {
    const { data } = await supabase
      .from("contents")
      .select(SELECT)
      .in("id", candidateIds.slice(0, 200))
      .eq("type", content.type)
      .order("popularity", { ascending: false, nullsFirst: false })
      .limit(12);
    const list = (data ?? []) as RelatedItem[];
    if (list.length >= 6) return list;
  }

  const { data } = await supabase
    .from("contents")
    .select(SELECT)
    .eq("type", content.type)
    .neq("id", content.id)
    .order("popularity", { ascending: false, nullsFirst: false })
    .limit(12);
  return (data ?? []) as RelatedItem[];
}
