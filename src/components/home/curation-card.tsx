import Image from "next/image";
import Link from "next/link";

import type { HomeCollection } from "@/lib/queries/home";

type Props = {
  collection?: HomeCollection;
  fallback?: { title: string; description: string; href: string };
};

export function CurationCard({ collection, fallback }: Props) {
  const href = collection?.slug
    ? `/collections/${collection.slug}`
    : fallback?.href ?? "#";
  const title = collection?.title ?? fallback?.title ?? "큐레이션";
  const description =
    collection?.description ?? fallback?.description ?? "큐레이션 컬렉션 준비 중";

  return (
    <Link
      href={href}
      className="group relative flex h-32 flex-col justify-end overflow-hidden rounded-xl border border-[var(--border)] bg-white p-4 transition-colors hover:border-[var(--foreground)] sm:h-40"
    >
      {collection?.cover_url ? (
        <>
          <Image
            src={collection.cover_url}
            alt={title}
            fill
            sizes="(max-width:640px) 50vw, 320px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </>
      ) : (
        <div className="absolute inset-0 bg-[var(--surface)]" />
      )}
      <div className="relative z-10">
        <h3
          className={
            collection?.cover_url
              ? "text-base font-bold text-white sm:text-lg"
              : "text-base font-bold text-[var(--foreground)] sm:text-lg"
          }
        >
          {title}
        </h3>
        <p
          className={
            collection?.cover_url
              ? "mt-1 line-clamp-2 text-xs text-white/80"
              : "mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]"
          }
        >
          {description}
        </p>
      </div>
    </Link>
  );
}
