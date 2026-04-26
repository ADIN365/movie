import Link from "next/link";

import { cn } from "@/lib/utils";

type GenreBadgeProps = {
  name: string;
  href?: string;
  className?: string;
};

export function GenreBadge({ name, href, className }: GenreBadgeProps) {
  const cls = cn(
    "inline-flex items-center rounded-full border border-[var(--border)] bg-white px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--foreground)]",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {name}
      </Link>
    );
  }
  return <span className={cls}>{name}</span>;
}
