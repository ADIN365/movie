import "server-only";

import { compareTwoStrings } from "string-similarity";

import { getEnv } from "@/lib/env";
import {
  KmdbResultSchema,
  type KmdbMovie,
  type KmdbRawDoc,
} from "@/lib/kmdb.types";
import type { TmdbMovieDetail } from "@/lib/tmdb.types";

const ENDPOINT =
  "http://api.koreafilm.or.kr/openapi-data2/wisenut/search_api/search_json2.jsp";

type QueryValue = string | number | undefined | null;

class KmdbError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "KmdbError";
  }
}

// =========================================================================
// String helpers
// =========================================================================
const PIPE_SPLIT = /\s*\|\s*/;

/** Split KMDB pipe-separated multi-value fields, drop empties. */
function splitPipes(s: string | undefined | null): string[] {
  if (!s) return [];
  return s
    .split(PIPE_SPLIT)
    .map((v) => v.trim())
    .filter(Boolean);
}

/** KMDB titles often look like "기생충 ! 寄生蟲" or contain HTML entities. */
function cleanTitle(s: string | undefined | null): string {
  if (!s) return "";
  return s
    .replace(/!HS|!HE/g, "") // KMDB highlight markers
    .replace(/\s*!\s*/g, " ") // chinese-equivalent separator
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function parseYear(prodYear: string, repRlsDate: string): number | null {
  if (prodYear && /^\d{4}$/.test(prodYear)) return Number(prodYear);
  if (repRlsDate && /^\d{4}/.test(repRlsDate)) return Number(repRlsDate.slice(0, 4));
  return null;
}

function parseReleaseDate(repRlsDate: string): string | null {
  if (!repRlsDate) return null;
  if (/^\d{8}$/.test(repRlsDate)) {
    return `${repRlsDate.slice(0, 4)}-${repRlsDate.slice(4, 6)}-${repRlsDate.slice(6, 8)}`;
  }
  return null;
}

function parseRuntime(runtime: string): number | null {
  const n = parseInt(runtime, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** posters field is pipe-separated URL list. */
function parsePosters(posters: string): string[] {
  return splitPipes(posters);
}

// =========================================================================
// Fetch + JSONP-tolerant JSON parsing
// =========================================================================
function buildUrl(query: Record<string, QueryValue>) {
  const env = getEnv();
  const url = new URL(ENDPOINT);
  url.searchParams.set("collection", "kmdb_new2");
  url.searchParams.set("ServiceKey", env.KMDB_API_KEY);
  url.searchParams.set("detail", "Y");
  url.searchParams.set("listCount", "20");
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}

/** KMDB sometimes wraps the body in `callback(...)` or prepends a BOM. */
function parseKmdbBody(text: string): unknown {
  let s = text.replace(/^﻿/, "").trim();
  const cb = s.match(/^[A-Za-z_$][\w$]*\s*\(([\s\S]*)\)\s*;?\s*$/);
  if (cb) s = cb[1];
  return JSON.parse(s);
}

async function kmdbFetch(query: Record<string, QueryValue>) {
  const url = buildUrl(query);
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new KmdbError(`KMDB ${res.status} ${res.statusText}`, res.status, body);
  }
  const text = await res.text();
  let raw: unknown;
  try {
    raw = parseKmdbBody(text);
  } catch (err) {
    throw new KmdbError(
      `KMDB JSON parse failed: ${(err as Error).message}`,
      res.status,
      text.slice(0, 200),
    );
  }
  const parsed = KmdbResultSchema.safeParse(raw);
  if (!parsed.success) {
    throw new KmdbError(
      `KMDB schema validation failed: ${parsed.error.message}`,
      res.status,
    );
  }
  return parsed.data.Result.flatMap((b) => b.Result);
}

// =========================================================================
// Normalization
// =========================================================================
export function normalizeKmdbDoc(doc: KmdbRawDoc): KmdbMovie {
  const directors =
    doc.directors?.director?.map((d) => ({
      name: cleanTitle(d.directorNm),
      nameEn: d.directorEnNm,
      id: d.directorId,
    })) ?? [];
  const actors =
    doc.actors?.actor?.map((a) => ({
      name: cleanTitle(a.actorNm),
      nameEn: a.actorEnNm,
      id: a.actorId,
    })) ?? [];
  const plot =
    doc.plots?.plot?.find((p) => p.plotLang?.includes("한국어"))?.plotText ??
    doc.plots?.plot?.[0]?.plotText ??
    "";

  return {
    kmdbId: doc.DOCID,
    movieId: doc.movieId,
    movieSeq: doc.movieSeq,
    titleKo: cleanTitle(doc.title),
    titleEn: cleanTitle(doc.titleEng),
    titleOriginal: cleanTitle(doc.titleOrg),
    year: parseYear(doc.prodYear, doc.repRlsDate),
    releaseDate: parseReleaseDate(doc.repRlsDate),
    directors,
    actors,
    plot: cleanTitle(plot),
    genre: splitPipes(doc.genre),
    runtime: parseRuntime(doc.runtime),
    rating: doc.rating,
    posters: parsePosters(doc.posters),
    nation: doc.nation,
    keywords: splitPipes(doc.keywords),
  };
}

// =========================================================================
// Public API
// =========================================================================
export async function searchByTitle(
  titleKo: string,
  releaseYear?: number,
): Promise<KmdbMovie[]> {
  const query: Record<string, QueryValue> = { title: titleKo };
  if (releaseYear) {
    query.releaseDts = `${releaseYear}0101`;
    query.releaseDte = `${releaseYear}1231`;
  }
  const docs = await kmdbFetch(query);
  return docs.map(normalizeKmdbDoc);
}

export async function searchByTitleAndDirector(
  title: string,
  director: string,
): Promise<KmdbMovie[]> {
  const docs = await kmdbFetch({ title, director });
  return docs.map(normalizeKmdbDoc);
}

export async function getDetail(
  movieId: string,
  movieSeq?: string,
): Promise<KmdbMovie | null> {
  const docs = await kmdbFetch({ movieId, movieSeq });
  return docs[0] ? normalizeKmdbDoc(docs[0]) : null;
}

// =========================================================================
// TMDB ↔ KMDB matching
// =========================================================================
export interface KmdbMatch {
  kmdb: KmdbMovie;
  score: number;
  breakdown: { title: number; year: number; director: number };
}

const TITLE_WEIGHT = 0.6;
const YEAR_WEIGHT = 0.3;
const DIRECTOR_WEIGHT = 0.1;
const SCORE_THRESHOLD = 0.7;

function bestTitleSimilarity(
  candidate: KmdbMovie,
  ...targets: (string | undefined | null)[]
): number {
  const cand = [candidate.titleKo, candidate.titleEn, candidate.titleOriginal]
    .filter(Boolean);
  let best = 0;
  for (const c of cand) {
    for (const t of targets) {
      if (!t) continue;
      const sim = compareTwoStrings(c.toLowerCase(), t.toLowerCase());
      if (sim > best) best = sim;
    }
  }
  return best;
}

function yearScore(
  candYear: number | null,
  targetYear: number | null,
): number {
  if (!candYear || !targetYear) return 0;
  const diff = Math.abs(candYear - targetYear);
  if (diff === 0) return 1;
  if (diff === 1) return 0.5;
  return 0;
}

function directorScore(
  candidate: KmdbMovie,
  targetDirectors: string[],
): number {
  if (candidate.directors.length === 0 || targetDirectors.length === 0) return 0;
  let best = 0;
  for (const d of candidate.directors) {
    const names = [d.name, d.nameEn].filter(Boolean).map((s) => s.toLowerCase());
    for (const t of targetDirectors) {
      const tl = t.toLowerCase();
      for (const n of names) {
        const sim = compareTwoStrings(n, tl);
        if (sim > best) best = sim;
      }
    }
  }
  return best;
}

export async function matchKmdbToTmdb(
  tmdbMovie: TmdbMovieDetail,
): Promise<KmdbMatch | null> {
  const titleKo = tmdbMovie.title ?? undefined;
  const titleOrig = tmdbMovie.original_title ?? undefined;
  const year = tmdbMovie.release_date
    ? Number(tmdbMovie.release_date.slice(0, 4))
    : null;
  const directors =
    tmdbMovie.credits?.crew
      ?.filter((c) => c.job === "Director")
      .map((c) => c.name) ?? [];

  const candidates = await searchByTitle(titleKo ?? titleOrig ?? "", year ?? undefined);
  if (candidates.length === 0) return null;

  let best: KmdbMatch | null = null;
  for (const cand of candidates) {
    const t = bestTitleSimilarity(cand, titleKo, titleOrig);
    const y = yearScore(cand.year, year);
    const d = directorScore(cand, directors);
    const score = t * TITLE_WEIGHT + y * YEAR_WEIGHT + d * DIRECTOR_WEIGHT;
    if (!best || score > best.score) {
      best = { kmdb: cand, score, breakdown: { title: t, year: y, director: d } };
    }
  }

  if (!best || best.score < SCORE_THRESHOLD) return null;
  return best;
}

export { KmdbError };
