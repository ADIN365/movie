import "server-only";

import { z } from "zod";

import { getEnv } from "@/lib/env";
import { generateContentReview } from "@/lib/gemini";
import { matchKmdbToTmdb } from "@/lib/kmdb";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  Content,
  ContentType,
  ProviderType,
} from "@/lib/supabase/types";
import {
  backdropUrl,
  discoverKoreanMovies,
  discoverKoreanTV,
  getMovieDetail,
  getPersonDetail,
  getTVDetail,
  posterUrl,
  profileUrl,
} from "@/lib/tmdb";
import type {
  TmdbCreditsSchema,
  TmdbDiscoverMovieSchema,
  TmdbDiscoverTVSchema,
  TmdbMovieDetail,
  TmdbTVDetail,
  TmdbVideosSchema,
  TmdbWatchProvidersSchema,
} from "@/lib/tmdb.types";
import { ensureUniqueSlug, toSlug } from "@/lib/slug";
import { searchOfficialTrailer } from "@/lib/youtube";

type AdminClient = ReturnType<typeof createAdminClient>;
type TmdbCredits = z.infer<typeof TmdbCreditsSchema>;
type TmdbVideos = z.infer<typeof TmdbVideosSchema>;
type TmdbWatchProviders = z.infer<typeof TmdbWatchProvidersSchema>;
type TmdbDiscoverMovieItem = z.infer<
  typeof TmdbDiscoverMovieSchema
>["results"][number];
type TmdbDiscoverTVItem = z.infer<typeof TmdbDiscoverTVSchema>["results"][number];

// =========================================================================
// sync_logs wrapper
// =========================================================================
interface SyncLogResult<T> {
  ok: boolean;
  data: T | null;
  itemsProcessed: number;
  error?: string;
}

interface SyncLogContext {
  itemsProcessed: number;
}

async function withSyncLog<T>(
  jobName: string,
  fn: (ctx: SyncLogContext) => Promise<T>,
): Promise<SyncLogResult<T>> {
  const supabase = createAdminClient();
  const startedAt = new Date().toISOString();
  const ctx: SyncLogContext = { itemsProcessed: 0 };

  const { data: log, error: logErr } = await supabase
    .from("sync_logs")
    .insert({
      job_name: jobName,
      status: "running",
      started_at: startedAt,
      items_processed: 0,
    })
    .select("id")
    .single();

  if (logErr || !log) {
    console.error(`[sync] failed to insert sync_log for ${jobName}:`, logErr);
  }

  try {
    const data = await fn(ctx);
    if (log) {
      await supabase
        .from("sync_logs")
        .update({
          status: "success",
          items_processed: ctx.itemsProcessed,
          finished_at: new Date().toISOString(),
        })
        .eq("id", log.id);
    }
    return { ok: true, data, itemsProcessed: ctx.itemsProcessed };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[sync] ${jobName} failed:`, err);
    if (log) {
      await supabase
        .from("sync_logs")
        .update({
          status: "error",
          error: message.slice(0, 1000),
          items_processed: ctx.itemsProcessed,
          finished_at: new Date().toISOString(),
        })
        .eq("id", log.id);
    }
    return {
      ok: false,
      data: null,
      itemsProcessed: ctx.itemsProcessed,
      error: message,
    };
  }
}

// =========================================================================
// Slug helpers
// =========================================================================
function buildContentSlug(
  titleKo: string | null | undefined,
  year: number | null,
): string {
  return toSlug(titleKo ?? "", year);
}

// =========================================================================
// Genre upsert
// =========================================================================
const TMDB_GENRE_LIST_URL = "https://api.themoviedb.org/3/genre";

async function upsertGenresFromDetail(
  supabase: AdminClient,
  genres: { id: number; name: string }[],
) {
  if (genres.length === 0) return;
  const rows = genres.map((g) => ({
    id: g.id,
    name_ko: g.name,
    name_en: null,
  }));
  const { error } = await supabase.from("genres").upsert(rows, {
    onConflict: "id",
    ignoreDuplicates: true,
  });
  if (error) console.error("[sync] genre upsert failed:", error.message);
}

// =========================================================================
// Watch provider filter
// =========================================================================
const ALLOWED_KR_PROVIDER_PATTERNS: RegExp[] = [
  /^netflix/i,
  /^tving/i,
  /^wavve/i,
  /^coupang play/i,
  /^disney/i,
  /^watcha/i,
  /^apple tv/i,
  /^(amazon )?prime video/i,
];

function isAllowedKrProvider(name: string): boolean {
  return ALLOWED_KR_PROVIDER_PATTERNS.some((re) => re.test(name));
}

// =========================================================================
// Common upsert: a single TMDB detail → contents row
// =========================================================================
function detailToMovieRow(
  detail: TmdbMovieDetail,
  slug: string,
): {
  type: ContentType;
  tmdb_id: number;
  slug: string;
  title_ko: string | null;
  title_en: string | null;
  original_title: string | null;
  overview: string | null;
  release_date: string | null;
  year: number | null;
  runtime: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  rating: number | null;
  vote_count: number | null;
  popularity: number | null;
  status: string | null;
} {
  const year = detail.release_date
    ? Number(detail.release_date.slice(0, 4))
    : null;
  return {
    type: "movie",
    tmdb_id: detail.id,
    slug,
    title_ko: detail.title ?? null,
    title_en: detail.original_language === "en" ? detail.original_title ?? null : null,
    original_title: detail.original_title ?? null,
    overview: detail.overview ?? null,
    release_date: detail.release_date || null,
    year,
    runtime: detail.runtime ?? null,
    poster_url: posterUrl(detail.poster_path),
    backdrop_url: backdropUrl(detail.backdrop_path),
    rating: detail.vote_average ?? null,
    vote_count: detail.vote_count ?? null,
    popularity: detail.popularity ?? null,
    status: detail.status ?? null,
  };
}

function detailToTVRow(
  detail: TmdbTVDetail,
  type: ContentType,
  slug: string,
) {
  const year = detail.first_air_date
    ? Number(detail.first_air_date.slice(0, 4))
    : null;
  const runtime = detail.episode_run_time?.[0] ?? null;
  return {
    type,
    tmdb_id: detail.id,
    slug,
    title_ko: detail.name ?? null,
    title_en: detail.original_language === "en" ? detail.original_name ?? null : null,
    original_title: detail.original_name ?? null,
    overview: detail.overview ?? null,
    release_date: detail.first_air_date || null,
    year,
    runtime,
    poster_url: posterUrl(detail.poster_path),
    backdrop_url: backdropUrl(detail.backdrop_path),
    rating: detail.vote_average ?? null,
    vote_count: detail.vote_count ?? null,
    popularity: detail.popularity ?? null,
    status: detail.status ?? null,
  };
}

async function upsertContentByTmdbId(
  supabase: AdminClient,
  row: ReturnType<typeof detailToMovieRow> | ReturnType<typeof detailToTVRow>,
): Promise<Content | null> {
  // tmdb_id is unique → prefer onConflict: "tmdb_id".
  // Slug uniqueness is enforced by ensuring the slug is unique BEFORE upsert.
  const { data, error } = await supabase
    .from("contents")
    .upsert(row, { onConflict: "tmdb_id" })
    .select("*")
    .single();
  if (error) {
    console.error("[sync] content upsert failed:", error.message);
    return null;
  }
  return data as Content;
}

async function syncContentGenres(
  supabase: AdminClient,
  contentId: string,
  detailGenres: { id: number; name: string }[],
) {
  await supabase.from("content_genres").delete().eq("content_id", contentId);
  if (detailGenres.length === 0) return;
  await upsertGenresFromDetail(supabase, detailGenres);
  const rows = detailGenres.map((g) => ({
    content_id: contentId,
    genre_id: g.id,
  }));
  const { error } = await supabase.from("content_genres").insert(rows);
  if (error) console.error("[sync] content_genres insert failed:", error.message);
}

// =========================================================================
// 1. syncContents
// =========================================================================
export async function syncContents(
  type: ContentType,
  pages = 5,
): Promise<SyncLogResult<{ contentIds: string[] }>> {
  return withSyncLog(`syncContents:${type}`, async (ctx) => {
    const supabase = createAdminClient();
    const contentIds: string[] = [];

    type Lite = TmdbDiscoverMovieItem | TmdbDiscoverTVItem;
    const items: Lite[] = [];

    for (let p = 1; p <= pages; p++) {
      try {
        if (type === "movie") {
          const r = await discoverKoreanMovies(p);
          items.push(...r.results);
        } else {
          const r = await discoverKoreanTV(p, type);
          items.push(...r.results);
        }
      } catch (err) {
        console.error(`[sync] discover page ${p} failed:`, err);
      }
    }

    // De-duplicate by id; some TMDB pages overlap.
    const uniqueIds = Array.from(new Set(items.map((i) => i.id)));

    for (const tmdbId of uniqueIds) {
      try {
        if (type === "movie") {
          const detail = await getMovieDetail(tmdbId);
          await processMovie(supabase, detail);
        } else {
          const detail = await getTVDetail(tmdbId);
          await processTV(supabase, detail, type);
        }
        ctx.itemsProcessed += 1;
      } catch (err) {
        console.error(`[sync] failed item ${type}/${tmdbId}:`, err);
      }
    }

    return { contentIds };
  });
}

async function processMovie(supabase: AdminClient, detail: TmdbMovieDetail) {
  const year = detail.release_date
    ? Number(detail.release_date.slice(0, 4))
    : null;

  const baseSlug = buildContentSlug(detail.title ?? detail.original_title, year);
  // Re-use existing slug for the same tmdb_id (avoid bumping suffix on each run).
  const { data: existing } = await supabase
    .from("contents")
    .select("id, slug")
    .eq("tmdb_id", detail.id)
    .maybeSingle();
  const slug =
    existing?.slug ??
    (await ensureUniqueSlug(supabase, baseSlug, "contents", existing?.id));

  const row = detailToMovieRow(detail, slug);
  const content = await upsertContentByTmdbId(supabase, row);
  if (!content) return;

  // KMDB enrichment for movies
  try {
    const match = await matchKmdbToTmdb(detail);
    if (match) {
      await supabase
        .from("contents")
        .update({
          kmdb_id: match.kmdb.kmdbId,
          // Prefer KMDB Korean title only if TMDB had nothing
          title_ko: content.title_ko ?? match.kmdb.titleKo,
        })
        .eq("id", content.id);
    }
  } catch (err) {
    console.error(`[sync] KMDB match failed for tmdb=${detail.id}:`, err);
  }

  await syncContentGenres(supabase, content.id, detail.genres);
  if (detail.credits) await syncCredits(content.id, detail.credits);
  if (detail["watch/providers"])
    await syncWatchProviders(content.id, detail["watch/providers"]);
  if (detail.videos) await syncTrailers(content, detail.videos);
}

async function processTV(
  supabase: AdminClient,
  detail: TmdbTVDetail,
  type: ContentType,
) {
  const year = detail.first_air_date
    ? Number(detail.first_air_date.slice(0, 4))
    : null;
  const baseSlug = buildContentSlug(detail.name ?? detail.original_name, year);
  const { data: existing } = await supabase
    .from("contents")
    .select("id, slug")
    .eq("tmdb_id", detail.id)
    .maybeSingle();
  const slug =
    existing?.slug ??
    (await ensureUniqueSlug(supabase, baseSlug, "contents", existing?.id));

  const row = detailToTVRow(detail, type, slug);
  const content = await upsertContentByTmdbId(supabase, row);
  if (!content) return;

  await syncContentGenres(supabase, content.id, detail.genres);
  if (detail.credits) await syncCredits(content.id, detail.credits);
  if (detail["watch/providers"])
    await syncWatchProviders(content.id, detail["watch/providers"]);
  if (detail.videos) await syncTrailers(content, detail.videos);
}

// =========================================================================
// 2. syncCredits
// =========================================================================
const CREW_JOBS_OF_INTEREST = new Set([
  "Director",
  "Writer",
  "Screenplay",
  "Story",
]);

export async function syncCredits(
  contentId: string,
  credits: TmdbCredits,
): Promise<SyncLogResult<{ count: number }>> {
  return withSyncLog("syncCredits", async (ctx) => {
    const supabase = createAdminClient();

    const cast = (credits.cast ?? [])
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .slice(0, 10)
      .map((c) => ({
        tmdb_id: c.id,
        name: c.name,
        profile_path: c.profile_path ?? null,
        role: "Cast" as const,
        character: c.character ?? null,
        order: c.order ?? null,
      }));

    const crew = (credits.crew ?? [])
      .filter((c) => c.job && CREW_JOBS_OF_INTEREST.has(c.job))
      .map((c) => ({
        tmdb_id: c.id,
        name: c.name,
        profile_path: c.profile_path ?? null,
        role: c.job ?? "Crew",
        character: null as string | null,
        order: null as number | null,
      }));

    const allPeopleTmdbIds = Array.from(
      new Set([...cast, ...crew].map((p) => p.tmdb_id)),
    );

    // Look up which people already exist
    const { data: existingPeople } = await supabase
      .from("people")
      .select("id, tmdb_id")
      .in("tmdb_id", allPeopleTmdbIds.length ? allPeopleTmdbIds : [-1]);
    const peopleByTmdb = new Map<number, string>();
    for (const p of existingPeople ?? []) {
      if (p.tmdb_id) peopleByTmdb.set(p.tmdb_id, p.id);
    }

    // For new people, fetch detail and insert
    for (const entry of [...cast, ...crew]) {
      if (peopleByTmdb.has(entry.tmdb_id)) continue;

      let nameKo: string | null = entry.name ?? null;
      let nameEn: string | null = null;
      let bio: string | null = null;
      let birthday: string | null = null;
      let placeOfBirth: string | null = null;
      let profile: string | null = profileUrl(entry.profile_path);

      try {
        const person = await getPersonDetail(entry.tmdb_id);
        nameKo = person.name ?? nameKo;
        nameEn = person.also_known_as[0] ?? null;
        bio = person.biography ?? null;
        birthday = person.birthday ?? null;
        placeOfBirth = person.place_of_birth ?? null;
        profile = profileUrl(person.profile_path) ?? profile;
      } catch (err) {
        console.error(
          `[sync] getPersonDetail(${entry.tmdb_id}) failed:`,
          err,
        );
      }

      const baseSlug = toSlug(nameKo ?? entry.name);
      const slug = await ensureUniqueSlug(
        supabase,
        baseSlug || `person-${entry.tmdb_id}`,
        "people",
      );

      const { data: inserted, error } = await supabase
        .from("people")
        .upsert(
          {
            tmdb_id: entry.tmdb_id,
            slug,
            name_ko: nameKo,
            name_en: nameEn,
            profile_url: profile,
            biography: bio,
            birthday,
            place_of_birth: placeOfBirth,
          },
          { onConflict: "tmdb_id" },
        )
        .select("id, tmdb_id")
        .single();
      if (error || !inserted) {
        console.error(`[sync] person upsert failed for tmdb=${entry.tmdb_id}:`, error);
        continue;
      }
      peopleByTmdb.set(entry.tmdb_id, inserted.id);
    }

    // Replace existing credits for this content
    await supabase.from("credits").delete().eq("content_id", contentId);

    const rows = [...cast, ...crew]
      .map((entry) => {
        const personId = peopleByTmdb.get(entry.tmdb_id);
        if (!personId) return null;
        return {
          content_id: contentId,
          person_id: personId,
          role: entry.role,
          character: entry.character,
          order: entry.order,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (rows.length > 0) {
      const { error } = await supabase
        .from("credits")
        .upsert(rows, { onConflict: "content_id,person_id,role,character" });
      if (error) console.error("[sync] credits insert failed:", error.message);
    }

    ctx.itemsProcessed = rows.length;
    return { count: rows.length };
  });
}

// =========================================================================
// 3. syncGenres
// =========================================================================
export async function syncGenres(): Promise<SyncLogResult<{ count: number }>> {
  return withSyncLog("syncGenres", async (ctx) => {
    const supabase = createAdminClient();
    const movieGenres = await fetchTmdbGenreListWithEn("movie");
    const tvGenres = await fetchTmdbGenreListWithEn("tv");

    const merged = new Map<number, { id: number; name_ko: string; name_en: string | null }>();
    for (const g of [...movieGenres, ...tvGenres]) {
      merged.set(g.id, g);
    }
    const rows = Array.from(merged.values());
    if (rows.length === 0) return { count: 0 };

    const { error } = await supabase
      .from("genres")
      .upsert(rows, { onConflict: "id" });
    if (error) throw error;

    ctx.itemsProcessed = rows.length;
    return { count: rows.length };
  });
}

async function fetchTmdbGenreListWithEn(kind: "movie" | "tv") {
  const env = getEnv();
  const headers = { Authorization: `Bearer ${env.TMDB_READ_TOKEN}` };
  const url = new URL(`${TMDB_GENRE_LIST_URL}/${kind}/list`);

  url.searchParams.set("language", "ko-KR");
  const koRes = await fetch(url.toString(), { headers });
  const ko = await koRes.json();

  url.searchParams.set("language", "en-US");
  const enRes = await fetch(url.toString(), { headers });
  const en = await enRes.json();

  const enById = new Map<number, string>();
  for (const g of (en?.genres ?? []) as { id: number; name: string }[]) {
    enById.set(g.id, g.name);
  }
  return ((ko?.genres ?? []) as { id: number; name: string }[]).map((g) => ({
    id: g.id,
    name_ko: g.name,
    name_en: enById.get(g.id) ?? null,
  }));
}

// =========================================================================
// 4. syncWatchProviders
// =========================================================================
export async function syncWatchProviders(
  contentId: string,
  watchProviders: TmdbWatchProviders,
): Promise<SyncLogResult<{ count: number }>> {
  return withSyncLog("syncWatchProviders", async (ctx) => {
    const supabase = createAdminClient();
    const kr = watchProviders.results?.["KR"];
    if (!kr) {
      // Wipe stale providers if KR no longer covered
      await supabase.from("watch_providers").delete().eq("content_id", contentId);
      return { count: 0 };
    }

    const buckets: { type: ProviderType; list: typeof kr.flatrate }[] = [
      { type: "flatrate", list: kr.flatrate },
      { type: "rent", list: kr.rent },
      { type: "buy", list: kr.buy },
      { type: "free", list: kr.free },
    ];

    const rows: {
      content_id: string;
      provider_name: string;
      provider_logo: string | null;
      link: string | null;
      provider_type: ProviderType;
      region: string;
    }[] = [];

    for (const bucket of buckets) {
      for (const p of bucket.list ?? []) {
        if (!isAllowedKrProvider(p.provider_name)) continue;
        rows.push({
          content_id: contentId,
          provider_name: p.provider_name,
          provider_logo: p.logo_path
            ? `https://image.tmdb.org/t/p/original${p.logo_path}`
            : null,
          link: kr.link ?? null,
          provider_type: bucket.type,
          region: "KR",
        });
      }
    }

    await supabase.from("watch_providers").delete().eq("content_id", contentId);
    if (rows.length === 0) return { count: 0 };

    const { error } = await supabase.from("watch_providers").insert(rows);
    if (error) console.error("[sync] watch_providers insert failed:", error.message);

    ctx.itemsProcessed = rows.length;
    return { count: rows.length };
  });
}

// =========================================================================
// 5. syncTrailers
// =========================================================================
const MAX_TRAILERS_PER_CONTENT = 3;

export async function syncTrailers(
  content: Content,
  videos: TmdbVideos,
): Promise<SyncLogResult<{ count: number }>> {
  return withSyncLog("syncTrailers", async (ctx) => {
    const supabase = createAdminClient();

    const tmdbTrailers = (videos.results ?? [])
      .filter((v) => v.site === "YouTube" && v.type === "Trailer")
      .sort((a, b) => Number(b.official ?? false) - Number(a.official ?? false))
      .slice(0, MAX_TRAILERS_PER_CONTENT)
      .map((v) => ({
        content_id: content.id,
        youtube_id: v.key,
        title: v.name,
        official: v.official ?? false,
        published_at: v.published_at ?? null,
      }));

    let rows = tmdbTrailers;

    if (rows.length === 0) {
      // YouTube fallback
      try {
        const yt = await searchOfficialTrailer(
          content.title_ko ?? content.original_title ?? "",
          content.year,
          content.type,
        );
        rows = yt.slice(0, MAX_TRAILERS_PER_CONTENT).map((t) => ({
          content_id: content.id,
          youtube_id: t.videoId,
          title: t.title,
          official: t.official,
          published_at: t.publishedAt,
        }));
      } catch (err) {
        console.error(`[sync] YouTube fallback failed for ${content.id}:`, err);
      }
    }

    await supabase.from("trailers").delete().eq("content_id", content.id);
    if (rows.length === 0) return { count: 0 };

    const { error } = await supabase.from("trailers").insert(rows);
    if (error) console.error("[sync] trailers insert failed:", error.message);

    ctx.itemsProcessed = rows.length;
    return { count: rows.length };
  });
}

// =========================================================================
// 6. queueAiReviews
// =========================================================================
const AI_REVIEW_BATCH = 100;
const AI_REVIEW_GAP_MS = 4000;

export async function queueAiReviews(
  limit = AI_REVIEW_BATCH,
): Promise<SyncLogResult<{ generated: number; skipped: number }>> {
  return withSyncLog("queueAiReviews", async (ctx) => {
    const supabase = createAdminClient();

    const { data: targets, error } = await supabase
      .from("contents")
      .select("*")
      .is("ai_review", null)
      .order("popularity", { ascending: false, nullsFirst: false })
      .order("vote_count", { ascending: false, nullsFirst: false })
      .limit(limit);
    if (error) throw error;

    let generated = 0;
    let skipped = 0;

    for (const content of (targets ?? []) as Content[]) {
      try {
        // Gather directors + main cast + genres for prompt
        const { data: creditRows } = await supabase
          .from("credits")
          .select("role, order, people:person_id(name_ko, name_en)")
          .eq("content_id", content.id);

        const directors: string[] = [];
        const mainCast: string[] = [];
        for (const c of (creditRows ?? []) as Array<{
          role: string | null;
          order: number | null;
          people: { name_ko: string | null; name_en: string | null } | null;
        }>) {
          const name = c.people?.name_ko ?? c.people?.name_en;
          if (!name) continue;
          if (c.role === "Director") directors.push(name);
          else if (c.role === "Cast") mainCast.push(name);
        }

        const { data: genreRows } = await supabase
          .from("content_genres")
          .select("genres:genre_id(name_ko, name_en)")
          .eq("content_id", content.id);
        const genres: string[] = [];
        for (const g of (genreRows ?? []) as Array<{
          genres: { name_ko: string | null; name_en: string | null } | null;
        }>) {
          const n = g.genres?.name_ko ?? g.genres?.name_en;
          if (n) genres.push(n);
        }

        const review = await generateContentReview({
          id: content.id,
          titleKo: content.title_ko ?? content.original_title ?? "",
          year: content.year,
          type: content.type,
          directors,
          mainCast: mainCast.slice(0, 5),
          genres,
          overview: content.overview ?? "",
          runtime: content.runtime,
        });

        if (!review) {
          skipped += 1;
          await supabase.from("sync_logs").insert({
            job_name: "queueAiReviews:item",
            status: "skipped",
            error: `failed to generate for content_id=${content.id}`,
            started_at: new Date().toISOString(),
            finished_at: new Date().toISOString(),
            items_processed: 0,
          });
          continue;
        }

        const { error: updateErr } = await supabase
          .from("contents")
          .update({
            ai_review: review,
            ai_review_generated_at: new Date().toISOString(),
          })
          .eq("id", content.id);
        if (updateErr) {
          console.error(
            `[sync] ai_review update failed for ${content.id}:`,
            updateErr.message,
          );
          skipped += 1;
        } else {
          generated += 1;
          ctx.itemsProcessed += 1;
        }
      } catch (err) {
        skipped += 1;
        console.error(`[sync] AI review failed for ${content.id}:`, err);
        await supabase.from("sync_logs").insert({
          job_name: "queueAiReviews:item",
          status: "error",
          error:
            (err instanceof Error ? err.message : String(err)).slice(0, 500),
          started_at: new Date().toISOString(),
          finished_at: new Date().toISOString(),
          items_processed: 0,
        });
      }

      // gemini.ts already throttles, but extra safety gap.
      await new Promise((r) => setTimeout(r, AI_REVIEW_GAP_MS));
    }

    return { generated, skipped };
  });
}

// =========================================================================
// 7. cleanupStale
// =========================================================================
export async function cleanupStale(
  daysOld = 30,
  limit = 200,
): Promise<SyncLogResult<{ refreshed: number }>> {
  return withSyncLog("cleanupStale", async (ctx) => {
    const supabase = createAdminClient();
    const cutoff = new Date(Date.now() - daysOld * 86_400_000).toISOString();

    const { data: stale, error } = await supabase
      .from("contents")
      .select("id, type, tmdb_id")
      .lt("updated_at", cutoff)
      .not("tmdb_id", "is", null)
      .order("popularity", { ascending: false, nullsFirst: false })
      .limit(limit);
    if (error) throw error;

    let refreshed = 0;
    for (const c of (stale ?? []) as Pick<Content, "id" | "type" | "tmdb_id">[]) {
      if (!c.tmdb_id) continue;
      try {
        if (c.type === "movie") {
          const detail = await getMovieDetail(c.tmdb_id);
          await processMovie(supabase, detail);
        } else {
          const detail = await getTVDetail(c.tmdb_id);
          await processTV(supabase, detail, c.type);
        }
        refreshed += 1;
        ctx.itemsProcessed += 1;
      } catch (err) {
        console.error(`[sync] re-sync failed for content ${c.id}:`, err);
      }
    }

    return { refreshed };
  });
}
