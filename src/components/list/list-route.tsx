import type { Metadata } from "next";

import { ListPage } from "@/components/list/list-page";
import {
  getContentList,
  getFilterOptions,
  type ListFilters,
  type Sort,
} from "@/lib/queries/list";
import type { ContentType } from "@/lib/supabase/types";

export type CategoryConfig = {
  type: ContentType;
  basePath: string;
  title: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
};

type SearchParams = Record<string, string | string[] | undefined>;

function pickStr(v: string | string[] | undefined): string | undefined {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v[0];
  return undefined;
}

function parseFilters(sp: SearchParams): ListFilters {
  const sort = pickStr(sp.sort);
  const validSort: Sort | undefined =
    sort === "latest" || sort === "rating" || sort === "popularity"
      ? sort
      : undefined;
  const genre = Number(pickStr(sp.genre));
  const year = Number(pickStr(sp.year));
  const ott = pickStr(sp.ott);
  return {
    genre: Number.isFinite(genre) && genre > 0 ? genre : null,
    year: Number.isFinite(year) && year > 0 ? year : null,
    ott: ott && ott.length > 0 ? ott : null,
    sort: validSort ?? "popularity",
  };
}

function hasActiveFilters(f: ListFilters): boolean {
  return !!(f.genre || f.year || f.ott || (f.sort && f.sort !== "popularity"));
}

export async function buildCategoryMetadata(
  cfg: CategoryConfig,
  searchParams: Promise<SearchParams>,
): Promise<Metadata> {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const filtered = hasActiveFilters(filters);
  return {
    title: cfg.metaTitle,
    description: cfg.metaDescription,
    alternates: { canonical: cfg.basePath },
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: {
      title: cfg.metaTitle,
      description: cfg.metaDescription,
      type: "website",
    },
  };
}

export async function CategoryPage({
  cfg,
  searchParams,
}: {
  cfg: CategoryConfig;
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const [initial, options] = await Promise.all([
    getContentList(cfg.type, filters, 1),
    getFilterOptions(cfg.type),
  ]);
  return (
    <ListPage
      type={cfg.type}
      title={cfg.title}
      description={cfg.description}
      basePath={cfg.basePath}
      initial={initial}
      options={options}
    />
  );
}
