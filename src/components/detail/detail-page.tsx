import Image from "next/image";

import { BannerSlot } from "@/components/ads/banner-slot";
import { DetailBreadcrumb } from "@/components/detail/breadcrumb";
import { CreditsRail } from "@/components/detail/credits-rail";
import { ProvidersRow } from "@/components/detail/providers-row";
import { YoutubeLite } from "@/components/detail/youtube-lite";
import { ContentCard } from "@/components/ui/content-card";
import { GenreBadge } from "@/components/ui/genre-badge";
import { RatingStar } from "@/components/ui/rating-star";
import type { DetailData } from "@/lib/queries/detail";
import {
  buildBreadcrumbLD,
  buildContentLD,
  JsonLd,
} from "@/lib/seo/json-ld";

export function DetailPage({ data }: { data: DetailData }) {
  const { content: c, providers, trailer, directors, cast, related } = data;
  const titleKo = c.title_ko ?? "제목 없음";

  return (
    <>
      <JsonLd data={buildContentLD(data)} />
      <JsonLd data={buildBreadcrumbLD(data)} />

      <Hero data={data} titleKo={titleKo} />

      <div className="mx-auto w-full max-w-[1280px] space-y-10 px-4 py-8 sm:px-6">
        <DetailBreadcrumb type={c.type} titleKo={titleKo} />

        <section className="space-y-3">
          <h2 className="text-base font-bold tracking-tight sm:text-lg">
            지금 볼 수 있는 곳
          </h2>
          <ProvidersRow providers={providers} />
        </section>

        {c.ai_review ? (
          <section className="space-y-3">
            <h2 className="text-base font-bold tracking-tight sm:text-lg">작품 해설</h2>
            <article className="mx-auto max-w-[720px] rounded-xl border border-[var(--border)] bg-white px-5 py-6 sm:px-8 sm:py-8">
              <ReviewProse text={c.ai_review} />
            </article>
          </section>
        ) : null}

        <BannerSlot slot="detail-inline" />

        {directors.length > 0 ? (
          <CreditsRail title="감독·연출" credits={directors} />
        ) : null}
        {cast.length > 0 ? <CreditsRail title="출연" credits={cast} /> : null}

        {trailer ? (
          <section className="space-y-3">
            <h2 className="text-base font-bold tracking-tight sm:text-lg">공식 예고편</h2>
            <YoutubeLite youtubeId={trailer.youtube_id} title={trailer.title} />
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-base font-bold tracking-tight sm:text-lg">관련 작품</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
              {related.slice(0, 12).map((r) => (
                <ContentCard
                  key={r.id}
                  id={r.id}
                  slug={r.slug}
                  type={r.type}
                  titleKo={r.title_ko}
                  year={r.year}
                  posterUrl={r.poster_url}
                  rating={r.rating}
                  voteCount={r.vote_count}
                />
              ))}
            </div>
          </section>
        ) : null}

        <BannerSlot slot="detail-bottom" />
      </div>
    </>
  );
}

function Hero({ data, titleKo }: { data: DetailData; titleKo: string }) {
  const { content: c, genres } = data;
  return (
    <header className="relative w-full overflow-hidden bg-black">
      <div className="absolute inset-0">
        {c.backdrop_url ? (
          <Image
            src={c.backdrop_url}
            alt=""
            fill
            sizes="100vw"
            className="object-cover opacity-60"
            priority
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/30" />
      </div>

      <div className="relative mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
          <div className="relative w-32 flex-shrink-0 self-center sm:w-44 sm:self-end">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[var(--surface)] shadow-xl">
              {c.poster_url ? (
                <Image
                  src={c.poster_url}
                  alt={titleKo}
                  fill
                  sizes="180px"
                  className="object-cover"
                  priority
                />
              ) : null}
            </div>
          </div>

          <div className="flex-1 text-white">
            <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
              {titleKo}
              {c.year ? (
                <span className="ml-2 text-lg font-medium text-white/70 sm:text-2xl">
                  ({c.year})
                </span>
              ) : null}
            </h1>
            {c.title_en || c.original_title ? (
              <p className="mt-1 text-sm text-white/70 sm:text-base">
                {c.title_en ?? c.original_title}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/80">
              {c.rating != null ? (
                <RatingStar
                  value={c.rating}
                  voteCount={c.vote_count}
                  size="md"
                  className="[&>span]:text-white"
                />
              ) : null}
              {c.runtime ? (
                <span className="tabular-nums">{c.runtime}분</span>
              ) : null}
              {c.release_date ? <span>{c.release_date}</span> : null}
            </div>

            {genres.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {genres.map((g) => (
                  <GenreBadge
                    key={g.id}
                    name={g.name_ko ?? `#${g.id}`}
                    className="border-white/30 bg-white/10 text-white hover:border-white"
                  />
                ))}
              </div>
            ) : null}

            {c.overview ? (
              <p className="mt-4 line-clamp-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                {c.overview}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

function ReviewProse({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n{2,}|(?<=\.)\s+(?=[가-힣A-Z\[])/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  return (
    <div
      className="text-[var(--foreground)]"
      style={{ fontSize: 17, lineHeight: 1.85 }}
    >
      {paragraphs.map((p, i) => (
        <p key={i} className={i > 0 ? "mt-5" : undefined}>
          {p}
        </p>
      ))}
    </div>
  );
}
