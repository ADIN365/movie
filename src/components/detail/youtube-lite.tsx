"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  youtubeId: string;
  title?: string | null;
};

export function YoutubeLite({ youtubeId, title }: Props) {
  const [active, setActive] = useState(false);
  const label = title ?? "공식 예고편";

  if (active) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={label}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="eager"
          className="absolute inset-0 h-full w-full"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setActive(true)}
      aria-label={`${label} 재생`}
      className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black"
    >
      <Image
        src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
        alt={label}
        fill
        sizes="(max-width:1280px) 100vw, 1280px"
        className="object-cover opacity-90 transition-opacity group-hover:opacity-100"
        loading="lazy"
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-14 w-20 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg transition group-hover:scale-105">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7L8 5z" />
          </svg>
        </span>
      </div>
    </button>
  );
}
