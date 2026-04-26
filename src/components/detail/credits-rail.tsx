import Image from "next/image";
import Link from "next/link";

import type { DetailCredit } from "@/lib/queries/detail";

type Props = {
  title: string;
  credits: DetailCredit[];
};

export function CreditsRail({ title, credits }: Props) {
  if (credits.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold tracking-tight sm:text-lg">{title}</h2>
      <div
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        role="list"
      >
        {credits.map((c) => (
          <CreditCard key={c.id} credit={c} />
        ))}
      </div>
    </section>
  );
}

function CreditCard({ credit }: { credit: DetailCredit }) {
  const { person, character } = credit;
  const name = person.name_ko ?? person.name_en ?? "—";
  const sub = character ?? person.name_en ?? null;
  const href = person.slug ? `/person/${person.slug}` : null;

  const inner = (
    <>
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[var(--surface)]">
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
      <div className="mt-2">
        <p className="line-clamp-2 text-xs font-semibold text-[var(--foreground)]">
          {name}
        </p>
        {sub && sub !== name ? (
          <p className="line-clamp-1 text-[11px] text-[var(--muted-foreground)]">
            {sub}
          </p>
        ) : null}
      </div>
    </>
  );

  const cls =
    "block w-[110px] flex-shrink-0 snap-start sm:w-[130px]";
  return href ? (
    <Link href={href} role="listitem" className={`${cls} group`}>
      {inner}
    </Link>
  ) : (
    <div role="listitem" className={cls}>
      {inner}
    </div>
  );
}
