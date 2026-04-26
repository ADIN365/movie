"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BannerSlot } from "@/components/ads/banner-slot";
import { ContentCard } from "@/components/ui/content-card";
import type {
  FilterOptions,
  ListItem,
  ListResult,
  Sort,
} from "@/lib/queries/list";
import type { ContentType } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

type Props = {
  type: ContentType;
  title: string;
  description: string;
  basePath: string;
  initial: ListResult;
  options: FilterOptions;
};

const SORT_LABELS: Record<Sort, string> = {
  popularity: "인기순",
  latest: "최신순",
  rating: "평점순",
};

export function ListPage({
  type,
  title,
  description,
  basePath,
  initial,
  options,
}: Props) {
  const router = useRouter();
  const search = useSearchParams();

  const genre = num(search.get("genre"));
  const year = num(search.get("year"));
  const ott = search.get("ott");
  const sortParam = (search.get("sort") as Sort | null) ?? null;
  const sort: Sort =
    sortParam && ["popularity", "latest", "rating"].includes(sortParam)
      ? sortParam
      : "popularity";

  const filterKey = useMemo(
    () => JSON.stringify({ genre, year, ott, sort }),
    [genre, year, ott, sort],
  );

  const [items, setItems] = useState<ListItem[]>(initial.items);
  const [total, setTotal] = useState(initial.total);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const initialKeyRef = useRef<string>(
    JSON.stringify({
      genre: initial.items.length ? genre : genre,
      year,
      ott,
      sort,
    }),
  );

  useEffect(() => {
    if (filterKey === initialKeyRef.current) return;
    let cancelled = false;
    setLoading(true);
    fetchList(type, { genre, year, ott, sort }, 1)
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setPage(res.page);
        setHasMore(res.hasMore);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filterKey, type, genre, year, ott, sort]);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!sentinelRef.current) return;
    const node = sentinelRef.current;
    const obs = new IntersectionObserver(
      async (entries) => {
        const e = entries[0];
        if (!e.isIntersecting || loading || !hasMore) return;
        setLoading(true);
        try {
          const next = page + 1;
          const res = await fetchList(type, { genre, year, ott, sort }, next);
          setItems((prev) => [...prev, ...res.items]);
          setPage(res.page);
          setHasMore(res.hasMore);
          setTotal(res.total);
        } finally {
          setLoading(false);
        }
      },
      { rootMargin: "400px" },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [type, page, hasMore, loading, genre, year, ott, sort]);

  const updateParam = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(search.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === "") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [search, router, basePath],
  );

  const hasFilters = !!(genre || year || ott || sortParam);
  const reset = () => router.replace(basePath, { scroll: false });

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="text-sm text-[var(--muted-foreground)]">{description}</p>
      </header>

      <BannerSlot slot="list-top" />

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted-foreground)]">
          총 <span className="font-semibold text-[var(--foreground)]">{total.toLocaleString()}</span>개 작품
        </p>
        <button
          type="button"
          onClick={() => setFilterOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--foreground)] sm:hidden"
          aria-expanded={filterOpen}
        >
          필터
          {hasFilters ? (
            <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#f5c518]" />
          ) : null}
        </button>
      </div>

      <div
        className={cn(
          "flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-white p-3",
          !filterOpen && "hidden sm:flex",
        )}
      >
        <Select
          label="장르"
          value={genre ? `${genre}` : ""}
          options={options.genres.map((g) => ({ value: `${g.value}`, label: g.label }))}
          onChange={(v) => updateParam({ genre: v || null })}
        />
        <Select
          label="연도"
          value={year ? `${year}` : ""}
          options={options.years.map((y) => ({ value: `${y.value}`, label: y.label }))}
          onChange={(v) => updateParam({ year: v || null })}
        />
        <Select
          label="OTT"
          value={ott ?? ""}
          options={options.providers.map((p) => ({ value: p.value, label: p.label }))}
          onChange={(v) => updateParam({ ott: v || null })}
        />
        <div className="ml-auto flex items-center gap-2">
          <Select
            label="정렬"
            value={sort}
            options={(Object.keys(SORT_LABELS) as Sort[]).map((s) => ({
              value: s,
              label: SORT_LABELS[s],
            }))}
            onChange={(v) => updateParam({ sort: v === "popularity" ? null : v })}
            allowEmpty={false}
          />
          {hasFilters ? (
            <button
              type="button"
              onClick={reset}
              className="rounded-md px-2 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              초기화
            </button>
          ) : null}
        </div>
      </div>

      {items.length === 0 && !loading ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-white px-6 py-16 text-center">
          <p className="text-sm font-medium text-[var(--foreground)]">조건에 맞는 작품이 없어요</p>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            필터를 조정해보세요.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((c, i) => (
            <ContentCard
              key={c.id}
              id={c.id}
              slug={c.slug}
              type={c.type}
              titleKo={c.title_ko}
              year={c.year}
              posterUrl={c.poster_url}
              rating={c.rating}
              voteCount={c.vote_count}
              priority={i < 12}
            />
          ))}
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={`sk-${i}`} />)
            : null}
        </div>
      )}

      {hasMore ? <div ref={sentinelRef} className="h-10" /> : null}
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
  allowEmpty = true,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  allowEmpty?: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 text-xs">
      <span className="text-[var(--muted-foreground)]">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 rounded-md border border-[var(--border)] bg-white px-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--foreground)]"
      >
        {allowEmpty ? <option value="">전체</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
      <div className="aspect-[2/3] w-full animate-pulse bg-[var(--surface)]" />
      <div className="p-3">
        <div className="h-3.5 w-3/4 animate-pulse rounded bg-[var(--surface)]" />
        <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-[var(--surface)]" />
      </div>
    </div>
  );
}

function num(v: string | null): number | null {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && Number.isInteger(n) ? n : null;
}

async function fetchList(
  type: ContentType,
  filters: { genre: number | null; year: number | null; ott: string | null; sort: Sort },
  page: number,
): Promise<ListResult> {
  const sp = new URLSearchParams();
  sp.set("type", type);
  sp.set("page", `${page}`);
  if (filters.genre) sp.set("genre", `${filters.genre}`);
  if (filters.year) sp.set("year", `${filters.year}`);
  if (filters.ott) sp.set("ott", filters.ott);
  if (filters.sort && filters.sort !== "popularity") sp.set("sort", filters.sort);
  const res = await fetch(`/api/contents?${sp.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
  return (await res.json()) as ListResult;
}
