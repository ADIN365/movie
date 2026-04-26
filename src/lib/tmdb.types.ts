import { z } from "zod";

export const TmdbGenreSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const TmdbProductionCountrySchema = z.object({
  iso_3166_1: z.string(),
  name: z.string(),
});

export const TmdbSpokenLanguageSchema = z.object({
  iso_639_1: z.string(),
  name: z.string(),
  english_name: z.string().optional(),
});

export const TmdbCastSchema = z.object({
  id: z.number(),
  name: z.string(),
  original_name: z.string().nullable().optional(),
  character: z.string().nullable().optional(),
  profile_path: z.string().nullable().optional(),
  order: z.number().optional(),
  cast_id: z.number().optional(),
  credit_id: z.string().optional(),
});

export const TmdbCrewSchema = z.object({
  id: z.number(),
  name: z.string(),
  job: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  profile_path: z.string().nullable().optional(),
  credit_id: z.string().optional(),
});

export const TmdbCreditsSchema = z.object({
  cast: z.array(TmdbCastSchema).default([]),
  crew: z.array(TmdbCrewSchema).default([]),
});

export const TmdbVideoSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  site: z.string(),
  type: z.string(),
  official: z.boolean().optional(),
  published_at: z.string().nullable().optional(),
  iso_639_1: z.string().optional(),
  iso_3166_1: z.string().optional(),
});

export const TmdbVideosSchema = z.object({
  results: z.array(TmdbVideoSchema).default([]),
});

export const TmdbWatchProviderInfoSchema = z.object({
  provider_id: z.number(),
  provider_name: z.string(),
  logo_path: z.string().nullable().optional(),
  display_priority: z.number().optional(),
});

export const TmdbWatchProvidersRegionSchema = z.object({
  link: z.string().optional(),
  flatrate: z.array(TmdbWatchProviderInfoSchema).optional(),
  rent: z.array(TmdbWatchProviderInfoSchema).optional(),
  buy: z.array(TmdbWatchProviderInfoSchema).optional(),
  free: z.array(TmdbWatchProviderInfoSchema).optional(),
  ads: z.array(TmdbWatchProviderInfoSchema).optional(),
});

export const TmdbWatchProvidersSchema = z.object({
  results: z.record(z.string(), TmdbWatchProvidersRegionSchema).default({}),
});

export const TmdbImageSchema = z.object({
  file_path: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
  iso_639_1: z.string().nullable().optional(),
  vote_average: z.number().optional(),
  vote_count: z.number().optional(),
});

export const TmdbImagesSchema = z.object({
  backdrops: z.array(TmdbImageSchema).default([]),
  posters: z.array(TmdbImageSchema).default([]),
  logos: z.array(TmdbImageSchema).default([]).optional(),
});

const TmdbMovieListItem = z.object({
  id: z.number(),
  title: z.string().nullable().optional(),
  original_title: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  release_date: z.string().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  vote_count: z.number().nullable().optional(),
  popularity: z.number().nullable().optional(),
  genre_ids: z.array(z.number()).optional(),
  original_language: z.string().optional(),
  origin_country: z.array(z.string()).optional(),
  adult: z.boolean().optional(),
  video: z.boolean().optional(),
});

const TmdbTVListItem = z.object({
  id: z.number(),
  name: z.string().nullable().optional(),
  original_name: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  first_air_date: z.string().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  vote_count: z.number().nullable().optional(),
  popularity: z.number().nullable().optional(),
  genre_ids: z.array(z.number()).optional(),
  original_language: z.string().optional(),
  origin_country: z.array(z.string()).optional(),
});

export const TmdbDiscoverMovieSchema = z.object({
  page: z.number(),
  results: z.array(TmdbMovieListItem).default([]),
  total_pages: z.number().optional(),
  total_results: z.number().optional(),
});

export const TmdbDiscoverTVSchema = z.object({
  page: z.number(),
  results: z.array(TmdbTVListItem).default([]),
  total_pages: z.number().optional(),
  total_results: z.number().optional(),
});

export const TmdbMovieDetailSchema = z.object({
  id: z.number(),
  imdb_id: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  original_title: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
  release_date: z.string().nullable().optional(),
  runtime: z.number().nullable().optional(),
  status: z.string().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  vote_count: z.number().nullable().optional(),
  popularity: z.number().nullable().optional(),
  genres: z.array(TmdbGenreSchema).default([]),
  production_countries: z.array(TmdbProductionCountrySchema).default([]),
  spoken_languages: z.array(TmdbSpokenLanguageSchema).default([]),
  original_language: z.string().optional(),
  origin_country: z.array(z.string()).optional(),
  adult: z.boolean().optional(),
  budget: z.number().optional(),
  revenue: z.number().optional(),
  homepage: z.string().nullable().optional(),
  credits: TmdbCreditsSchema.optional(),
  videos: TmdbVideosSchema.optional(),
  "watch/providers": TmdbWatchProvidersSchema.optional(),
  images: TmdbImagesSchema.optional(),
});

export const TmdbTVDetailSchema = z.object({
  id: z.number(),
  name: z.string().nullable().optional(),
  original_name: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
  first_air_date: z.string().nullable().optional(),
  last_air_date: z.string().nullable().optional(),
  episode_run_time: z.array(z.number()).default([]),
  number_of_episodes: z.number().nullable().optional(),
  number_of_seasons: z.number().nullable().optional(),
  status: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  in_production: z.boolean().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  vote_count: z.number().nullable().optional(),
  popularity: z.number().nullable().optional(),
  genres: z.array(TmdbGenreSchema).default([]),
  production_countries: z.array(TmdbProductionCountrySchema).default([]),
  spoken_languages: z.array(TmdbSpokenLanguageSchema).default([]),
  original_language: z.string().optional(),
  origin_country: z.array(z.string()).optional(),
  homepage: z.string().nullable().optional(),
  credits: TmdbCreditsSchema.optional(),
  videos: TmdbVideosSchema.optional(),
  "watch/providers": TmdbWatchProvidersSchema.optional(),
  images: TmdbImagesSchema.optional(),
});

const TmdbPersonCreditMovie = z.object({
  id: z.number(),
  media_type: z.literal("movie").optional(),
  title: z.string().nullable().optional(),
  original_title: z.string().nullable().optional(),
  character: z.string().nullable().optional(),
  job: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  release_date: z.string().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  popularity: z.number().nullable().optional(),
  credit_id: z.string().optional(),
});

const TmdbPersonCreditTV = z.object({
  id: z.number(),
  media_type: z.literal("tv").optional(),
  name: z.string().nullable().optional(),
  original_name: z.string().nullable().optional(),
  character: z.string().nullable().optional(),
  job: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  first_air_date: z.string().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  popularity: z.number().nullable().optional(),
  episode_count: z.number().optional(),
  credit_id: z.string().optional(),
});

export const TmdbPersonCombinedCreditsSchema = z.object({
  cast: z.array(z.union([TmdbPersonCreditMovie, TmdbPersonCreditTV])).default([]),
  crew: z.array(z.union([TmdbPersonCreditMovie, TmdbPersonCreditTV])).default([]),
});

export const TmdbPersonDetailSchema = z.object({
  id: z.number(),
  name: z.string().nullable().optional(),
  also_known_as: z.array(z.string()).default([]),
  biography: z.string().nullable().optional(),
  birthday: z.string().nullable().optional(),
  deathday: z.string().nullable().optional(),
  gender: z.number().optional(),
  known_for_department: z.string().nullable().optional(),
  place_of_birth: z.string().nullable().optional(),
  popularity: z.number().nullable().optional(),
  profile_path: z.string().nullable().optional(),
  imdb_id: z.string().nullable().optional(),
  homepage: z.string().nullable().optional(),
  combined_credits: TmdbPersonCombinedCreditsSchema.optional(),
});

const TmdbSearchMovieItem = TmdbMovieListItem.extend({
  media_type: z.literal("movie"),
});
const TmdbSearchTVItem = TmdbTVListItem.extend({
  media_type: z.literal("tv"),
});
const TmdbSearchPersonItem = z.object({
  id: z.number(),
  media_type: z.literal("person"),
  name: z.string().nullable().optional(),
  profile_path: z.string().nullable().optional(),
  popularity: z.number().nullable().optional(),
  known_for_department: z.string().nullable().optional(),
});

export const TmdbSearchMultiSchema = z.object({
  page: z.number(),
  results: z
    .array(
      z.union([TmdbSearchMovieItem, TmdbSearchTVItem, TmdbSearchPersonItem]),
    )
    .default([]),
  total_pages: z.number().optional(),
  total_results: z.number().optional(),
});

export type TmdbDiscoverMovie = z.infer<typeof TmdbDiscoverMovieSchema>;
export type TmdbDiscoverTV = z.infer<typeof TmdbDiscoverTVSchema>;
export type TmdbMovieDetail = z.infer<typeof TmdbMovieDetailSchema>;
export type TmdbTVDetail = z.infer<typeof TmdbTVDetailSchema>;
export type TmdbPersonDetail = z.infer<typeof TmdbPersonDetailSchema>;
export type TmdbSearchMulti = z.infer<typeof TmdbSearchMultiSchema>;

export type TmdbTVKind = "drama" | "variety" | "anime";
export type TmdbMovieSortBy =
  | "popularity.desc"
  | "popularity.asc"
  | "release_date.desc"
  | "release_date.asc"
  | "vote_average.desc"
  | "vote_average.asc"
  | "revenue.desc"
  | "revenue.asc"
  | "primary_release_date.desc"
  | "primary_release_date.asc";
export type TmdbTVSortBy =
  | "popularity.desc"
  | "popularity.asc"
  | "first_air_date.desc"
  | "first_air_date.asc"
  | "vote_average.desc"
  | "vote_average.asc";

export type TmdbImageSize =
  | "w92"
  | "w154"
  | "w185"
  | "w300"
  | "w342"
  | "w500"
  | "w780"
  | "w1280"
  | "h632"
  | "original";
