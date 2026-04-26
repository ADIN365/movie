import Image from "next/image";

import type { DetailProvider } from "@/lib/queries/detail";
import type { ProviderType } from "@/lib/supabase/types";

const TYPE_LABEL: Record<NonNullable<ProviderType>, string> = {
  flatrate: "구독",
  free: "무료",
  rent: "대여",
  buy: "구매",
};

const TYPE_ORDER: NonNullable<ProviderType>[] = ["flatrate", "free", "rent", "buy"];

export function ProvidersRow({ providers }: { providers: DetailProvider[] }) {
  if (providers.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-white p-4">
        <p className="text-sm text-[var(--muted-foreground)]">
          현재 OTT 시청 정보가 없습니다.
        </p>
      </div>
    );
  }

  const groups = TYPE_ORDER.map((t) => ({
    type: t,
    items: providers.filter((p) => p.provider_type === t),
  })).filter((g) => g.items.length > 0);

  const ungrouped = providers.filter((p) => p.provider_type == null);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-white p-4 space-y-4">
      {groups.map((g) => (
        <div key={g.type} className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--foreground)]">
            {TYPE_LABEL[g.type]}
          </span>
          {g.items.map((p) => (
            <ProviderChip key={p.id} p={p} />
          ))}
        </div>
      ))}
      {ungrouped.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {ungrouped.map((p) => (
            <ProviderChip key={p.id} p={p} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ProviderChip({ p }: { p: DetailProvider }) {
  const inner = (
    <>
      {p.provider_logo ? (
        <Image
          src={p.provider_logo}
          alt={p.provider_name}
          width={20}
          height={20}
          className="h-5 w-5 rounded"
          loading="lazy"
        />
      ) : null}
      <span>{p.provider_name}</span>
    </>
  );
  const cls =
    "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--foreground)]";
  return p.link ? (
    <a
      href={p.link}
      target="_blank"
      rel="nofollow noopener noreferrer"
      className={cls}
    >
      {inner}
    </a>
  ) : (
    <span className={cls}>{inner}</span>
  );
}
