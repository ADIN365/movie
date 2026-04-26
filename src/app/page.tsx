import type { Metadata } from "next";

import { BannerSlot } from "@/components/ads/banner-slot";
import { CurationCard } from "@/components/home/curation-card";
import { HeroSlider } from "@/components/home/hero-slider";
import { CardGrid, HomeSection } from "@/components/home/section";
import { ContentCard } from "@/components/ui/content-card";
import {
  getCurations,
  getHero,
  getLatestMovies,
  getOnOtt,
  getPopularByType,
  getTopPopular,
  type HomeCard,
} from "@/lib/queries/home";

export const revalidate = 3600;

const CURATION_FALLBACKS = [
  {
    title: "올해의 한국 영화",
    description: "2026년 한국 극장가를 휩쓴 작품들",
    href: "/collections/best-of-2026-korean-movies",
  },
  {
    title: "넷플릭스 한국 드라마",
    description: "지금 OTT에서 가장 많이 보는 시리즈",
    href: "/collections/netflix-korean-dramas",
  },
  {
    title: "주말 정주행 예능",
    description: "회차당 부담 적은 인기 예능 모음",
    href: "/collections/weekend-variety",
  },
  {
    title: "일본 애니 입문",
    description: "처음 보는 사람도 빠져드는 입문작 4선",
    href: "/collections/anime-starter-pack",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const hero = await getHero();
  const ogImage = hero[0]?.backdrop_url ?? undefined;
  const description =
    "한국에서 볼 수 있는 영화·드라마·예능·애니메이션의 출연진, 평점, OTT 정보, 트레일러를 한 곳에서. 매일 업데이트되는 한국 시청자 맞춤 데이터베이스.";
  return {
    title: "한국 영화·드라마·예능·애니 정보 | kdb",
    description,
    openGraph: {
      title: "한국 영화·드라마·예능·애니 정보 | kdb",
      description,
      type: "website",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: "한국 영화·드라마·예능·애니 정보 | kdb",
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function HomePage() {
  const [hero, top, ott, latestMovies, popDramas, popVariety, popAnime, curations] =
    await Promise.all([
      getHero(),
      getTopPopular(12),
      getOnOtt(12),
      getLatestMovies(6),
      getPopularByType("drama", 6),
      getPopularByType("variety", 6),
      getPopularByType("anime", 6),
      getCurations(4),
    ]);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-10 px-4 py-6 sm:px-6 sm:py-8">
      <HeroSlider items={hero} />

      <HomeSection title="오늘의 추천">
        <CardGrid>
          {top.map((c, i) => (
            <CardItem key={c.id} c={c} priority={i < 6} />
          ))}
        </CardGrid>
      </HomeSection>

      <HomeSection title="지금 OTT에서 볼 수 있는">
        {ott.length > 0 ? (
          <CardGrid>
            {ott.map((c) => (
              <CardItem key={c.id} c={c} />
            ))}
          </CardGrid>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            아직 등록된 OTT 시청 정보가 없습니다.
          </p>
        )}
      </HomeSection>

      <HomeSection title="최신 한국 영화" moreHref="/movies">
        <CardGrid>
          {latestMovies.map((c) => (
            <CardItem key={c.id} c={c} />
          ))}
        </CardGrid>
      </HomeSection>

      <BannerSlot slot="list-inline" />

      <HomeSection title="인기 드라마" moreHref="/dramas">
        <CardGrid>
          {popDramas.map((c) => (
            <CardItem key={c.id} c={c} />
          ))}
        </CardGrid>
      </HomeSection>

      <HomeSection title="인기 예능" moreHref="/variety">
        <CardGrid>
          {popVariety.map((c) => (
            <CardItem key={c.id} c={c} />
          ))}
        </CardGrid>
      </HomeSection>

      <HomeSection title="인기 애니" moreHref="/anime">
        <CardGrid>
          {popAnime.map((c) => (
            <CardItem key={c.id} c={c} />
          ))}
        </CardGrid>
      </HomeSection>

      <HomeSection title="큐레이션">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CurationCard
              key={curations[i]?.id ?? `fallback-${i}`}
              collection={curations[i]}
              fallback={CURATION_FALLBACKS[i]}
            />
          ))}
        </div>
      </HomeSection>
    </div>
  );
}

function CardItem({ c, priority }: { c: HomeCard; priority?: boolean }) {
  return (
    <ContentCard
      id={c.id}
      slug={c.slug}
      type={c.type}
      titleKo={c.title_ko}
      year={c.year}
      posterUrl={c.poster_url}
      rating={c.rating}
      voteCount={c.vote_count}
      priority={priority}
    />
  );
}
