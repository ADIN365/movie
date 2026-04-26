import Link from "next/link";

import { ContentCard } from "@/components/ui/content-card";
import { getTopPopular } from "@/lib/queries/home";

export const revalidate = 3600;

export default async function NotFound() {
  const top = await getTopPopular(6);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-16 sm:px-6">
      <div className="text-center">
        <p className="text-sm font-semibold tracking-wider text-[#f5c518]">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          페이지를 찾을 수 없습니다
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          요청하신 페이지가 삭제되었거나 주소가 변경되었을 수 있습니다.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-white"
          >
            홈으로 돌아가기
          </Link>
          <Link
            href="/movies"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--foreground)]"
          >
            인기 영화 보기
          </Link>
        </div>
      </div>

      {top.length > 0 ? (
        <section className="mt-12 space-y-3">
          <h2 className="text-base font-bold tracking-tight sm:text-lg">
            지금 인기 작품
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-6">
            {top.map((c) => (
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
        </section>
      ) : null}
    </div>
  );
}
