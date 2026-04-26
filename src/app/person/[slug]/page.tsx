import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { BannerSlot } from "@/components/ads/banner-slot";
import { ContentCard } from "@/components/ui/content-card";
import { getPersonBySlug, type PersonCredit } from "@/lib/queries/person";
import { JsonLd } from "@/lib/seo/json-ld";

export const revalidate = 86400;

type Params = Promise<{ slug: string }>;

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug: raw } = await params;
  const data = await getPersonBySlug(decodeSlug(raw));
  if (!data) return { title: "찾을 수 없는 인물" };
  const name = data.person.name_ko ?? data.person.name_en ?? "인물";
  const title = `${name} 출연작·필모그래피 | kdb`;
  const description =
    data.person.ai_bio?.slice(0, 150) ??
    `${name}의 출연작, 감독작, 프로필 정보를 한 곳에서.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      images: data.person.profile_url ? [{ url: data.person.profile_url }] : undefined,
    },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { slug: raw } = await params;
  const data = await getPersonBySlug(decodeSlug(raw));
  if (!data) notFound();

  const { person, directorWorks, actingWorks } = data;
  const name = person.name_ko ?? person.name_en ?? "—";

  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
  };
  if (person.name_en && person.name_en !== name) ld.alternateName = person.name_en;
  if (person.birthday) ld.birthDate = person.birthday;
  if (person.place_of_birth) ld.birthPlace = person.place_of_birth;
  if (person.profile_url) ld.image = person.profile_url;

  return (
    <>
      <JsonLd data={ld} />

      <div className="mx-auto w-full max-w-[1280px] space-y-10 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
          <div className="relative w-32 flex-shrink-0 self-center sm:w-44 sm:self-end">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              {person.profile_url ? (
                <Image
                  src={person.profile_url}
                  alt={name}
                  fill
                  sizes="180px"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[var(--muted-foreground)]">
                  no image
                </div>
              )}
            </div>
          </div>

          <div className="flex-1">
            <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
              {name}
            </h1>
            {person.name_en && person.name_en !== name ? (
              <p className="mt-1 text-sm text-[var(--muted-foreground)] sm:text-base">
                {person.name_en}
              </p>
            ) : null}

            <dl className="mt-3 space-y-1 text-sm text-[var(--foreground)]">
              {person.birthday ? (
                <div className="flex gap-2">
                  <dt className="w-16 text-[var(--muted-foreground)]">생년월일</dt>
                  <dd className="tabular-nums">{person.birthday}</dd>
                </div>
              ) : null}
              {person.place_of_birth ? (
                <div className="flex gap-2">
                  <dt className="w-16 text-[var(--muted-foreground)]">출생지</dt>
                  <dd>{person.place_of_birth}</dd>
                </div>
              ) : null}
            </dl>

            {person.ai_bio ? (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--foreground)] sm:text-base">
                {person.ai_bio}
              </p>
            ) : null}
          </div>
        </header>

        <BannerSlot slot="detail-inline" />

        {directorWorks.length > 0 ? (
          <FilmographySection title="감독·연출작" credits={directorWorks} />
        ) : null}

        {actingWorks.length > 0 ? (
          <FilmographySection title="출연작" credits={actingWorks} />
        ) : null}

        {directorWorks.length === 0 && actingWorks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] bg-white px-6 py-12 text-center text-sm text-[var(--muted-foreground)]">
            등록된 작품이 없습니다.
          </p>
        ) : null}
      </div>
    </>
  );
}

function FilmographySection({
  title,
  credits,
}: {
  title: string;
  credits: PersonCredit[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold tracking-tight sm:text-lg">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {credits.map((c) => (
          <ContentCard
            key={c.id}
            id={c.content.id}
            slug={c.content.slug}
            type={c.content.type}
            titleKo={c.content.title_ko ?? "—"}
            year={c.content.year}
            posterUrl={c.content.poster_url}
            rating={c.content.rating}
            voteCount={c.content.vote_count}
          />
        ))}
      </div>
    </section>
  );
}
