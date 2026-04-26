import "server-only";

import { z } from "zod";

import { getEnv } from "@/lib/env";
import type { ContentType } from "@/lib/supabase/types";

const SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos";

const MIN_DURATION_SEC = 30;
const MAX_DURATION_SEC = 5 * 60;
const MAX_RESULTS = 5;

// =========================================================================
// Official channel keyword tables (case-insensitive substring match)
// =========================================================================
const MOVIE_OFFICIAL_KEYWORDS = [
  "워너브러더스",
  "Warner Bros",
  "CJ ENM",
  "CJ 엔터테인먼트",
  "롯데엔터테인먼트",
  "Lotte Entertainment",
  "NEW",
  "쇼박스",
  "Showbox",
  "Megabox",
  "메가박스",
  "CGV",
  "Walt Disney Studios Korea",
  "월트디즈니",
  "Sony Pictures Korea",
];

const DRAMA_OFFICIAL_KEYWORDS = [
  "KBS",
  "MBC",
  "SBS",
  "tvN",
  "tvN D ENT",
  "JTBC",
  "Netflix Korea",
  "Studio Dragon",
  "ENA",
  "Channel A",
  "TVING",
  "wavve",
  "Coupang Play",
];

const ANIME_OFFICIAL_KEYWORDS = [
  "Aniplex",
  "TOEI",
  "KADOKAWA",
  "Crunchyroll",
  "Bandai Namco",
  "MAPPA",
  "ufotable",
  "Studio Ghibli",
];

const VARIETY_OFFICIAL_KEYWORDS = [
  ...DRAMA_OFFICIAL_KEYWORDS,
  "tvN SHOW",
  "코미디TV",
  "X tvN",
];

function officialKeywordsFor(type: ContentType): string[] {
  switch (type) {
    case "movie":
      return MOVIE_OFFICIAL_KEYWORDS;
    case "drama":
      return DRAMA_OFFICIAL_KEYWORDS;
    case "variety":
      return VARIETY_OFFICIAL_KEYWORDS;
    case "anime":
      return ANIME_OFFICIAL_KEYWORDS;
  }
}

function buildQuery(titleKo: string, year: number | null, type: ContentType): string {
  const yearPart = year ? ` ${year}` : "";
  switch (type) {
    case "movie":
      return `${titleKo}${yearPart} 공식 예고편`;
    case "drama":
      return `${titleKo}${yearPart} 공식 예고편 드라마`;
    case "variety":
      return `${titleKo}${yearPart} 예고편`;
    case "anime":
      return `${titleKo}${yearPart} official trailer`;
  }
}

// =========================================================================
// Schemas
// =========================================================================
const SearchItemSchema = z.object({
  id: z.object({ videoId: z.string() }),
  snippet: z.object({
    title: z.string(),
    description: z.string().nullish(),
    channelId: z.string(),
    channelTitle: z.string(),
    publishedAt: z.string(),
  }),
});

const SearchResponseSchema = z.object({
  items: z.array(SearchItemSchema).default([]),
});

const VideoItemSchema = z.object({
  id: z.string(),
  contentDetails: z.object({
    duration: z.string(), // ISO 8601, e.g. PT1M30S
  }),
  status: z
    .object({
      embeddable: z.boolean().optional(),
      privacyStatus: z.string().optional(),
    })
    .optional(),
});

const VideosResponseSchema = z.object({
  items: z.array(VideoItemSchema).default([]),
});

// =========================================================================
// Public types
// =========================================================================
export interface YoutubeTrailer {
  videoId: string;
  title: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string; // ISO timestamp
  durationSec: number;
  official: boolean;
  /** Index of the matched official keyword (lower = stronger match), or -1. */
  officialPriority: number;
}

class YoutubeError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "YoutubeError";
  }
}

// =========================================================================
// Helpers
// =========================================================================
function parseIsoDuration(d: string): number {
  // Supports PT#H#M#S subset (sufficient for video durations).
  const m = d.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return Number.NaN;
  const [, h, mn, s] = m;
  return (Number(h) || 0) * 3600 + (Number(mn) || 0) * 60 + (Number(s) || 0);
}

function matchOfficialPriority(channelTitle: string, type: ContentType): number {
  const lc = channelTitle.toLowerCase();
  const keywords = officialKeywordsFor(type);
  for (let i = 0; i < keywords.length; i++) {
    if (lc.includes(keywords[i].toLowerCase())) return i;
  }
  return -1;
}

async function fetchJson<T>(
  url: string,
  schema: z.ZodSchema<T>,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = await res.text().catch(() => "");
    }
    throw new YoutubeError(
      `YouTube ${res.status} ${res.statusText}`,
      res.status,
      body,
    );
  }
  const json = await res.json();
  return schema.parse(json);
}

// =========================================================================
// searchOfficialTrailer
// =========================================================================
export interface SearchOfficialTrailerOptions {
  signal?: AbortSignal;
}

/**
 * One-shot trailer lookup. Caller should cache the returned record(s) to a
 * trailers table — YouTube quota is 10k/day and search costs 100 units/call.
 *
 * Returns trailers sorted by (official channel priority, then publishedAt desc).
 */
export async function searchOfficialTrailer(
  titleKo: string,
  year: number | null,
  type: ContentType,
  opts: SearchOfficialTrailerOptions = {},
): Promise<YoutubeTrailer[]> {
  const env = getEnv();

  const searchUrl = new URL(SEARCH_URL);
  searchUrl.searchParams.set("part", "snippet");
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("maxResults", String(MAX_RESULTS));
  searchUrl.searchParams.set("q", buildQuery(titleKo, year, type));
  searchUrl.searchParams.set("videoDuration", "short"); // < 4 min — narrows for trailers, cuts later filtering
  searchUrl.searchParams.set("videoEmbeddable", "true");
  searchUrl.searchParams.set("relevanceLanguage", "ko");
  searchUrl.searchParams.set("safeSearch", "moderate");
  searchUrl.searchParams.set("key", env.YOUTUBE_API_KEY);

  const search = await fetchJson(
    searchUrl.toString(),
    SearchResponseSchema,
    opts.signal,
  );
  if (search.items.length === 0) return [];

  const ids = search.items.map((i) => i.id.videoId);
  const videosUrl = new URL(VIDEOS_URL);
  videosUrl.searchParams.set("part", "contentDetails,status");
  videosUrl.searchParams.set("id", ids.join(","));
  videosUrl.searchParams.set("key", env.YOUTUBE_API_KEY);

  const videos = await fetchJson(
    videosUrl.toString(),
    VideosResponseSchema,
    opts.signal,
  );
  const durationById = new Map<string, number>();
  const embeddableById = new Map<string, boolean>();
  for (const v of videos.items) {
    durationById.set(v.id, parseIsoDuration(v.contentDetails.duration));
    embeddableById.set(v.id, v.status?.embeddable ?? true);
  }

  const trailers: YoutubeTrailer[] = [];
  for (const item of search.items) {
    const id = item.id.videoId;
    const sec = durationById.get(id);
    if (!sec || !Number.isFinite(sec)) continue;
    if (sec < MIN_DURATION_SEC || sec > MAX_DURATION_SEC) continue;
    if (embeddableById.get(id) === false) continue;

    const priority = matchOfficialPriority(item.snippet.channelTitle, type);
    trailers.push({
      videoId: id,
      title: item.snippet.title,
      channelId: item.snippet.channelId,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      durationSec: sec,
      official: priority >= 0,
      officialPriority: priority,
    });
  }

  trailers.sort((a, b) => {
    const ap = a.officialPriority < 0 ? Number.POSITIVE_INFINITY : a.officialPriority;
    const bp = b.officialPriority < 0 ? Number.POSITIVE_INFINITY : b.officialPriority;
    if (ap !== bp) return ap - bp;
    return (
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  });

  return trailers;
}

export { YoutubeError };
