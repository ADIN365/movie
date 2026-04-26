import type { Metadata } from "next";

import { BannerSlot } from "@/components/ads/banner-slot";
import { SearchTabs } from "@/components/search/search-tabs";
import { ContentCard } from "@/components/ui/content-card";
import { getTopPopular } from "@/lib/queries/home";
import { searchAll } from "@/lib/queries/search";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pickQ(sp: Record<string, string | string[] | undefined>): string {
  const v = sp.q;
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v[0] ?? "";
  return "";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const q = pickQ(sp);
  const title = q ? `${q} 검색 결과 | kdb` : "검색 | kdb";
  return {
    title,
    description: q
      ? `kdb에서 "${q}" 작품·인물 검색 결과를 확인하세요.`
      : "kdb 작품·인물 검색.",
    robots: { index: false, follow: true },
    alternates: { canonical: "/search" },
  };
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = pickQ(sp);
  const result = q ? await searchAll(q) : { query: "", contents: [], people: [] };
  const empty =
    q.length > 0 && result.contents.length === 0 && result.people.length === 0;
  const fallback = empty ? await getTopPopular(6) : [];

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {q ? `"${q}" 검색 결과` : "검색"}
        </h1>
        {q ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            작품 {result.contents.length}건 · 인물 {result.people.length}건
          </p>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            상단 검색창에서 작품 제목이나 인물 이름으로 검색해보세요.
          </p>
        )}
      </header>

      <BannerSlot slot="list-top" />

      {q.length === 0 ? null : empty ? (
        <section className="space-y-4">
          <p className="rounded-xl border border-dashed border-[var(--border)] bg-white px-6 py-12 text-center text-sm text-[var(--muted-foreground)]">
            검색 결과가 없습니다.
          </p>
          {fallback.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-base font-bold tracking-tight sm:text-lg">
                지금 인기 작품
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-6">
                {fallback.map((c) => (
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
                  />
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <SearchTabs contents={result.contents} people={result.people} />
      )}
    </div>
  );
}
