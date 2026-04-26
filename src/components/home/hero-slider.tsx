"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import type { HomeCard } from "@/lib/queries/home";
import { cn } from "@/lib/utils";

const TYPE_BASE: Record<HomeCard["type"], string> = {
  movie: "/movies",
  drama: "/dramas",
  variety: "/variety",
  anime: "/anime",
};

const ROTATE_MS = 5000;

export function HeroSlider({ items }: { items: HomeCard[] }) {
  const [idx, setIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const total = items.length;
  const go = useCallback(
    (dir: 1 | -1) => setIdx((i) => (i + dir + total) % total),
    [total],
  );
  const goTo = useCallback((i: number) => setIdx(((i % total) + total) % total), [total]);

  useEffect(() => {
    if (total <= 1) return;
    timerRef.current = setTimeout(() => setIdx((i) => (i + 1) % total), ROTATE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [idx, total]);

  if (total === 0) return null;
  const cur = items[idx];
  const href = `${TYPE_BASE[cur.type]}/${cur.slug}`;

  return (
    <section
      aria-label="인기 작품"
      className="relative w-full overflow-hidden rounded-xl border border-[var(--border)] bg-black"
    >
      <Link
        href={href}
        className="relative block aspect-[16/9] w-full sm:aspect-[21/9]"
      >
        {cur.backdrop_url ? (
          <Image
            src={cur.backdrop_url}
            alt={cur.title_ko}
            fill
            sizes="(max-width:1280px) 100vw, 1280px"
            className="object-cover"
            priority
          />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 sm:p-8">
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-[#f5c518]">
            {labelOf(cur.type)}
          </p>
          <h2 className="text-xl font-bold text-white sm:text-3xl">
            {cur.title_ko}
            {cur.year ? (
              <span className="ml-2 text-base font-medium text-white/70 sm:text-lg">
                {cur.year}
              </span>
            ) : null}
          </h2>
          {cur.rating != null ? (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-white/90">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#f5c518" aria-hidden="true">
                <path d="M12 2.5l2.92 6.49 7.08.62-5.36 4.7 1.62 6.94L12 17.77l-6.26 3.48 1.62-6.94L2 9.61l7.08-.62L12 2.5z" />
              </svg>
              <span className="font-semibold tabular-nums">{cur.rating.toFixed(1)}</span>
            </p>
          ) : null}
        </div>
      </Link>

      {total > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="이전"
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white backdrop-blur transition hover:bg-black/60 sm:left-4"
          >
            <ArrowIcon dir="left" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="다음"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white backdrop-blur transition hover:bg-black/60 sm:right-4"
          >
            <ArrowIcon dir="right" />
          </button>
          <div className="absolute bottom-3 right-4 hidden gap-1.5 sm:flex">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                aria-label={`${i + 1}번 슬라이드`}
                onClick={() => goTo(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === idx ? "w-6 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80",
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

function ArrowIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dir === "left" ? <path d="m15 18-6-6 6-6" /> : <path d="m9 6 6 6-6 6" />}
    </svg>
  );
}

function labelOf(t: HomeCard["type"]) {
  switch (t) {
    case "movie":
      return "영화";
    case "drama":
      return "드라마";
    case "variety":
      return "예능";
    case "anime":
      return "애니";
  }
}
