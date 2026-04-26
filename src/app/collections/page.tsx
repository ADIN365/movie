import type { Metadata } from "next";
import Link from "next/link";

import { getAllCollections } from "@/lib/queries/collections";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "큐레이션 | kdb",
  description:
    "kdb 에디터가 묶은 한국 영화·드라마·예능·애니 큐레이션 모음. 주제별로 빠르게 둘러보세요.",
  alternates: { canonical: "/collections" },
};

const FALLBACKS = [
  { href: "/movies", title: "한국 영화", desc: "최신부터 명작까지 영화 모음" },
  { href: "/dramas", title: "한국 드라마", desc: "지금 화제인 드라마" },
  { href: "/variety", title: "예능", desc: "주말 정주행 좋은 예능" },
  { href: "/anime", title: "애니메이션", desc: "OTT에서 보는 애니" },
];

export default async function Page() {
  const items = await getAllCollections();

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">큐레이션</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          주제별로 묶은 작품 모음입니다.
        </p>
      </header>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((c) => (
            <Link
              key={c.id}
              href={c.slug ? `/collections/${c.slug}` : "#"}
              className="rounded-xl border border-[var(--border)] bg-white p-4 transition-colors hover:border-[var(--foreground)]"
            >
              <h2 className="line-clamp-2 text-base font-bold text-[var(--foreground)]">
                {c.title ?? "제목 없음"}
              </h2>
              {c.description ? (
                <p className="mt-1 line-clamp-3 text-sm text-[var(--muted-foreground)]">
                  {c.description}
                </p>
              ) : null}
            </Link>
          ))}
        </div>
      ) : (
        <section className="space-y-4">
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-white px-6 py-10 text-center">
            <h2 className="text-base font-semibold text-[var(--foreground)]">
              큐레이션 준비 중
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              주제별 컬렉션을 곧 채워나갈게요. 그동안 카테고리에서 작품을 둘러보세요.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {FALLBACKS.map((f) => (
              <Link
                key={f.href}
                href={f.href}
                className="rounded-xl border border-[var(--border)] bg-white p-4 transition-colors hover:border-[var(--foreground)]"
              >
                <h3 className="text-base font-bold text-[var(--foreground)]">{f.title}</h3>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">{f.desc}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
