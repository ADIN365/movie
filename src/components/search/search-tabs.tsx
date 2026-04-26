"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { ContentCard } from "@/components/ui/content-card";
import type { SearchContent, SearchPerson } from "@/lib/queries/search";
import { cn } from "@/lib/utils";

type Tab = "contents" | "people";

export function SearchTabs({
  contents,
  people,
}: {
  contents: SearchContent[];
  people: SearchPerson[];
}) {
  const initial: Tab = contents.length === 0 && people.length > 0 ? "people" : "contents";
  const [tab, setTab] = useState<Tab>(initial);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 border-b border-[var(--border)]">
        <TabButton
          active={tab === "contents"}
          onClick={() => setTab("contents")}
          label="작품"
          count={contents.length}
        />
        <TabButton
          active={tab === "people"}
          onClick={() => setTab("people")}
          label="인물"
          count={people.length}
        />
      </div>

      {tab === "contents" ? (
        contents.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {contents.map((c) => (
              <ContentCard
                key={c.id}
                id={c.id}
                slug={c.slug}
                type={c.type}
                titleKo={c.title_ko ?? "—"}
                year={c.year}
                posterUrl={c.poster_url}
                rating={c.rating}
                voteCount={c.vote_count}
              />
            ))}
          </div>
        ) : (
          <Empty label="작품" />
        )
      ) : null}

      {tab === "people" ? (
        people.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-5 lg:grid-cols-6">
            {people.map((p) => (
              <PersonCard key={p.id} person={p} />
            ))}
          </div>
        ) : (
          <Empty label="인물" />
        )
      ) : null}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative px-3 py-2 text-sm font-medium",
        active
          ? "text-[var(--foreground)]"
          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
      )}
    >
      {label}
      <span className="ml-1 tabular-nums text-xs text-[var(--muted-foreground)]">
        {count}
      </span>
      {active ? (
        <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--foreground)]" />
      ) : null}
    </button>
  );
}

function PersonCard({ person }: { person: SearchPerson }) {
  const name = person.name_ko ?? person.name_en ?? "—";
  const href = person.slug ? `/person/${person.slug}` : "#";
  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-2 rounded-xl border border-[var(--border)] bg-white p-3 transition-colors hover:border-[var(--foreground)]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-full bg-[var(--surface)]">
        {person.profile_url ? (
          <Image
            src={person.profile_url}
            alt={name}
            fill
            sizes="120px"
            className="object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--muted-foreground)]">
            no image
          </div>
        )}
      </div>
      <div className="text-center">
        <p className="line-clamp-1 text-sm font-semibold">{name}</p>
        {person.name_en && person.name_en !== name ? (
          <p className="line-clamp-1 text-[11px] text-[var(--muted-foreground)]">
            {person.name_en}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <p className="rounded-xl border border-dashed border-[var(--border)] bg-white px-6 py-10 text-center text-sm text-[var(--muted-foreground)]">
      {label} 결과가 없습니다.
    </p>
  );
}
