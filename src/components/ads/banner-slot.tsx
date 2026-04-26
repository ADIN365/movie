import { cn } from "@/lib/utils";

type Slot =
  | "header"
  | "list-top"
  | "list-inline"
  | "detail-top"
  | "detail-inline"
  | "detail-bottom"
  | "footer";

const SIZES: Record<Slot, string> = {
  header: "h-[60px] sm:h-[90px]",
  "list-top": "h-[100px] sm:h-[120px]",
  "list-inline": "h-[250px]",
  "detail-top": "h-[100px] sm:h-[120px]",
  "detail-inline": "h-[250px]",
  "detail-bottom": "h-[250px]",
  footer: "h-[100px] sm:h-[120px]",
};

type BannerSlotProps = {
  slot: Slot;
  className?: string;
};

export function BannerSlot({ slot, className }: BannerSlotProps) {
  return (
    <div
      data-ad-slot={slot}
      aria-hidden="true"
      className={cn(
        "mx-auto flex w-full max-w-[1280px] items-center justify-center rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]",
        SIZES[slot],
        className,
      )}
    >
      ad · {slot}
    </div>
  );
}
