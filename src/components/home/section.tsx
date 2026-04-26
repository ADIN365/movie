import Link from "next/link";

type SectionProps = {
  title: string;
  moreHref?: string;
  children: React.ReactNode;
};

export function HomeSection({ title, moreHref, children }: SectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">{title}</h2>
        {moreHref ? (
          <Link
            href={moreHref}
            className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            더보기 →
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {children}
    </div>
  );
}
