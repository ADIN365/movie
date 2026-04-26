import { cn } from "@/lib/utils";

type RatingStarProps = {
  value?: number | null;
  voteCount?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

export function RatingStar({ value, voteCount, size = "md", className }: RatingStarProps) {
  if (value == null) return null;

  const sizes = {
    sm: { star: 12, text: "text-xs", gap: "gap-1" },
    md: { star: 14, text: "text-sm", gap: "gap-1.5" },
    lg: { star: 18, text: "text-base", gap: "gap-2" },
  } as const;
  const s = sizes[size];

  return (
    <span className={cn("inline-flex items-center", s.gap, s.text, className)}>
      <svg
        width={s.star}
        height={s.star}
        viewBox="0 0 24 24"
        fill="#f5c518"
        aria-hidden="true"
      >
        <path d="M12 2.5l2.92 6.49 7.08.62-5.36 4.7 1.62 6.94L12 17.77l-6.26 3.48 1.62-6.94L2 9.61l7.08-.62L12 2.5z" />
      </svg>
      <span className="font-semibold tabular-nums text-[var(--foreground)]">
        {value.toFixed(1)}
      </span>
      {voteCount != null ? (
        <span className="tabular-nums text-[var(--muted-foreground)]">
          ({voteCount.toLocaleString()})
        </span>
      ) : null}
    </span>
  );
}
