import Image from "next/image";
import Link from "next/link";

import { RatingStar } from "@/components/ui/rating-star";
import { cn } from "@/lib/utils";

type ContentType = "movie" | "drama" | "variety" | "anime";

const TYPE_BASE: Record<ContentType, string> = {
  movie: "/movies",
  drama: "/dramas",
  variety: "/variety",
  anime: "/anime",
};

type ContentCardProps = {
  id: string;
  slug: string;
  type: ContentType;
  titleKo: string;
  year?: number | null;
  posterUrl?: string | null;
  rating?: number | null;
  voteCount?: number | null;
  className?: string;
  priority?: boolean;
};

export function ContentCard({
  slug,
  type,
  titleKo,
  year,
  posterUrl,
  rating,
  voteCount,
  className,
  priority,
}: ContentCardProps) {
  const href = `${TYPE_BASE[type]}/${slug}`;
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-white transition-colors hover:border-[var(--foreground)]",
        className,
      )}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--surface)]">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={titleKo}
            fill
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 220px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            priority={priority}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[var(--muted-foreground)]">
            이미지 없음
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--foreground)]">
          {titleKo}
        </h3>
        <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
          {year ? <span className="tabular-nums">{year}</span> : null}
        </div>
        {rating != null ? (
          <div className="mt-auto pt-1">
            <RatingStar value={rating} voteCount={voteCount} size="sm" />
          </div>
        ) : null}
      </div>
    </Link>
  );
}
