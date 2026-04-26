import Link from "next/link";

import type { ContentType } from "@/lib/supabase/types";

const TYPE_BASE: Record<ContentType, { href: string; label: string }> = {
  movie: { href: "/movies", label: "영화" },
  drama: { href: "/dramas", label: "드라마" },
  variety: { href: "/variety", label: "예능" },
  anime: { href: "/anime", label: "애니" },
};

export function DetailBreadcrumb({
  type,
  titleKo,
}: {
  type: ContentType;
  titleKo: string;
}) {
  const cat = TYPE_BASE[type];
  return (
    <nav aria-label="경로" className="text-xs text-[var(--muted-foreground)]">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link href="/" className="hover:text-[var(--foreground)]">홈</Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link href={cat.href} className="hover:text-[var(--foreground)]">
            {cat.label}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li className="line-clamp-1 max-w-[60vw] text-[var(--foreground)]">
          {titleKo}
        </li>
      </ol>
    </nav>
  );
}
