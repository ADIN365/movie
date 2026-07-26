import { z } from "zod";

// =========================================================================
// KMDB raw response schemas
// =========================================================================
// KMDB returns extremely permissive payloads — many fields are pipe-separated
// strings, occasionally missing, occasionally an object. We accept strings
// liberally and let the normalizer clean up.

const Loose = z.string().nullish().transform((v) => v ?? "");

export const KmdbDirectorSchema = z.object({
  directorNm: Loose,
  directorEnNm: Loose,
  directorId: Loose,
});

export const KmdbActorSchema = z.object({
  actorNm: Loose,
  actorEnNm: Loose,
  actorId: Loose,
});

export const KmdbPlotSchema = z.object({
  plotLang: Loose,
  plotText: Loose,
});

export const KmdbPostersSchema = Loose;

export const KmdbStaffSchema = z.object({
  staffNm: Loose,
  staffEnNm: Loose,
  staffRoleNm: Loose,
});

export const KmdbDocSchema = z
  .object({
    DOCID: Loose,
    movieId: Loose,
    movieSeq: Loose,
    title: Loose,
    titleEng: Loose,
    titleOrg: Loose,
    titleEtc: Loose,
    prodYear: Loose,
    repRlsDate: Loose,
    rating: Loose,
    runtime: Loose,
    nation: Loose,
    company: Loose,
    genre: Loose,
    keywords: Loose,
    type: Loose,
    posters: KmdbPostersSchema,
    stlls: Loose.optional(),
    directors: z
      .object({ director: z.array(KmdbDirectorSchema).default([]) })
      .partial()
      .optional(),
    actors: z
      .object({ actor: z.array(KmdbActorSchema).default([]) })
      .partial()
      .optional(),
    staffs: z
      .object({ staff: z.array(KmdbStaffSchema).default([]) })
      .partial()
      .optional(),
    plots: z
      .object({ plot: z.array(KmdbPlotSchema).default([]) })
      .partial()
      .optional(),
  })
  .passthrough();

export const KmdbResultSchema = z.object({
  TotalCount: z.number().optional(),
  Count: z.number().optional(),
  Data: z
    .array(
      z.object({
        CollName: z.string().optional(),
        Result: z.array(KmdbDocSchema).default([]),
        Count: z.number().optional(),
        TotalCount: z.number().optional(),
      }),
    )
    .default([]),
});

export type KmdbRawDoc = z.infer<typeof KmdbDocSchema>;
export type KmdbResultEnvelope = z.infer<typeof KmdbResultSchema>;

// =========================================================================
// Normalized type (what callers should use)
// =========================================================================
export interface KmdbMovie {
  kmdbId: string; // DOCID (e.g. "F12345")
  movieId: string; // movieId
  movieSeq: string;
  titleKo: string;
  titleEn: string;
  titleOriginal: string;
  year: number | null;
  releaseDate: string | null; // YYYY-MM-DD
  directors: { name: string; nameEn: string; id: string }[];
  actors: { name: string; nameEn: string; id: string }[];
  plot: string;
  genre: string[];
  runtime: number | null;
  rating: string;
  posters: string[];
  nation: string;
  keywords: string[];
}
