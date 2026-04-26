import "server-only";

import { z } from "zod";

import { getEnv } from "@/lib/env";
import {
  TmdbDiscoverMovieSchema,
  TmdbDiscoverTVSchema,
  TmdbMovieDetailSchema,
  TmdbPersonDetailSchema,
  TmdbSearchMultiSchema,
  TmdbTVDetailSchema,
  type TmdbDiscoverMovie,
  type TmdbDiscoverTV,
  type TmdbImageSize,
  type TmdbMovieDetail,
  type TmdbMovieSortBy,
  type TmdbPersonDetail,
  type TmdbSearchMulti,
  type TmdbTVDetail,
  type TmdbTVKind,
  type TmdbTVSortBy,
} from "@/lib/tmdb.types";

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

const DEFAULT_LANGUAGE = "ko-KR";
const DEFAULT_REGION = "KR";

const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 500;

type QueryValue = string | number | boolean | undefined | null;

interface TmdbFetchOptions {
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  revalidate?: number | false;
  tags?: string[];
}

class TmdbError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "TmdbError";
  }
}

function buildUrl(path: string, query: Record<string, QueryValue> = {}) {
  const url = new URL(path.replace(/^\//, ""), `${BASE_URL}/`);
  url.searchParams.set("language", DEFAULT_LANGUAGE);
  url.searchParams.set("region", DEFAULT_REGION);
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null) continue;
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tmdbFetch<T>(
  path: string,
  schema: z.ZodSchema<T>,
  opts: TmdbFetchOptions = {},
): Promise<T> {
  const env = getEnv();
  const url = buildUrl(path, opts.query);

  const next: { revalidate?: number | false; tags?: string[] } = {};
  if (opts.revalidate !== undefined) next.revalidate = opts.revalidate;
  if (opts.tags) next.tags = opts.tags;

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${env.TMDB_READ_TOKEN}`,
          Accept: "application/json",
        },
        signal: opts.signal,
        ...(Object.keys(next).length ? { next } : {}),
      });

      if (res.status === 429) {
        if (attempt === MAX_RETRIES) {
          throw new TmdbError("TMDB rate limited (429)", 429);
        }
        const retryAfter = Number(res.headers.get("retry-after")) || 0;
        const backoff =
          retryAfter > 0
            ? retryAfter * 1000
            : BASE_BACKOFF_MS * 2 ** attempt + Math.floor(Math.random() * 200);
        await sleep(backoff);
        continue;
      }

      if (!res.ok) {
        let body: unknown;
        try {
          body = await res.json();
        } catch {
          body = await res.text().catch(() => "");
        }
        throw new TmdbError(
          `TMDB ${res.status} ${res.statusText} for ${path}`,
          res.status,
          body,
        );
      }

      const json = await res.json();
      return schema.parse(json);
    } catch (err) {
      lastError = err;
      if (err instanceof TmdbError && err.status && err.status !== 429) throw err;
      if (err instanceof z.ZodError) throw err;
      if (attempt === MAX_RETRIES) break;
      await sleep(
        BASE_BACKOFF_MS * 2 ** attempt + Math.floor(Math.random() * 200),
      );
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new TmdbError("TMDB fetch failed");
}

// =========================================================================
// Discover
// =========================================================================
export function discoverKoreanMovies(
  page = 1,
  sortBy: TmdbMovieSortBy = "popularity.desc",
): Promise<TmdbDiscoverMovie> {
  return tmdbFetch("/discover/movie", TmdbDiscoverMovieSchema, {
    query: {
      page,
      sort_by: sortBy,
      with_origin_country: "KR",
      include_adult: false,
    },
  });
}

export function discoverKoreanTV(
  page = 1,
  type: TmdbTVKind,
  sortBy: TmdbTVSortBy = "popularity.desc",
): Promise<TmdbDiscoverTV> {
  const query: Record<string, QueryValue> = {
    page,
    sort_by: sortBy,
    include_adult: false,
  };

  switch (type) {
    case "drama":
      query.with_origin_country = "KR";
      query.without_genres = 10764; // exclude reality/variety
      break;
    case "variety":
      query.with_origin_country = "KR";
      query.with_genres = 10764; // reality/variety
      break;
    case "anime":
      // animation, KR or JP origin
      query.with_origin_country = "KR|JP";
      query.with_genres = 16;
      break;
  }

  return tmdbFetch("/discover/tv", TmdbDiscoverTVSchema, { query });
}

// =========================================================================
// Detail
// =========================================================================
export function getMovieDetail(tmdbId: number): Promise<TmdbMovieDetail> {
  return tmdbFetch(`/movie/${tmdbId}`, TmdbMovieDetailSchema, {
    query: { append_to_response: "credits,videos,watch/providers,images" },
  });
}

export function getTVDetail(tmdbId: number): Promise<TmdbTVDetail> {
  return tmdbFetch(`/tv/${tmdbId}`, TmdbTVDetailSchema, {
    query: { append_to_response: "credits,videos,watch/providers,images" },
  });
}

export function getPersonDetail(tmdbId: number): Promise<TmdbPersonDetail> {
  return tmdbFetch(`/person/${tmdbId}`, TmdbPersonDetailSchema, {
    query: { append_to_response: "combined_credits" },
  });
}

// =========================================================================
// Search
// =========================================================================
export function searchMulti(query: string, page = 1): Promise<TmdbSearchMulti> {
  return tmdbFetch("/search/multi", TmdbSearchMultiSchema, {
    query: { query, page, include_adult: false },
  });
}

// =========================================================================
// Image helpers
// =========================================================================
function imageUrl(path: string | null | undefined, size: TmdbImageSize) {
  if (!path) return null;
  return `${IMAGE_BASE}/${size}${path.startsWith("/") ? path : `/${path}`}`;
}

export function posterUrl(
  path: string | null | undefined,
  size: TmdbImageSize = "w500",
) {
  return imageUrl(path, size);
}

export function backdropUrl(
  path: string | null | undefined,
  size: TmdbImageSize = "w1280",
) {
  return imageUrl(path, size);
}

export function profileUrl(
  path: string | null | undefined,
  size: TmdbImageSize = "w300",
) {
  return imageUrl(path, size);
}

export { TmdbError };
