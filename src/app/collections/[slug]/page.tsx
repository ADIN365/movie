import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { ContentCard } from "@/components/ui/content-card";
import { getCollectionBySlug } from "@/lib/queries/collections";
import { JsonLd } from "@/lib/seo/json-ld";

export const revalidate = 3600;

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
  const data = await getCollectionBySlug(decodeSlug(raw));
  if (!data) return { title: "찾을 수 없는 큐레이션" };
  const { collection: c } = data;
  const title = `${c.title ?? "큐레이션"} | kdb`;
  const description = c.description ?? c.intro_text ?? `${c.title ?? "큐레이션"} 큐레이션`;
  return {
    title,
    description: description.slice(0, 150),
    openGraph: {
      title,
      description: description.slice(0, 150),
      type: "website",
      images: c.cover_url ? [{ url: c.cover_url }] : undefined,
    },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { slug: raw } = await params;
  const data = await getCollectionBySlug(decodeSlug(raw));
  if (!data) notFound();

  const { collection: c, items } = data;

  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: c.title ?? "큐레이션",
    description: c.description ?? c.intro_text ?? undefined,
    numberOfItems: items.length,
  };

  return (
    <>
      <JsonLd data={ld} />

      <div className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <header className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
          {c.cover_url ? (
            <div className="relative aspect-[16/6] w-full bg-black sm:aspect-[16/5]">
              <Image
                src={c.cover_url}
                alt={c.title ?? ""}
                fill
                sizes="(max-width:1280px) 100vw, 1280px"
                className="object-cover opacity-80"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                  {c.title ?? "큐레이션"}
                </h1>
                {c.description ? (
                  <p className="mt-1 max-w-2xl text-sm text-white/85 sm:text-base">
                    {c.description}
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {c.title ?? "큐레이션"}
              </h1>
              {c.description ? (
                <p className="mt-1 max-w-2xl text-sm text-[var(--muted-foreground)] sm:text-base">
                  {c.description}
                </p>
              ) : null}
            </div>
          )}

          {c.intro_text ? (
            <div className="border-t border-[var(--border)] px-6 py-5 sm:px-8 sm:py-6">
              <p className="max-w-3xl text-sm leading-7 text-[var(--foreground)] sm:text-base">
                {c.intro_text}
              </p>
            </div>
          ) : null}
        </header>

        {items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {items.map((it, i) => (
              <ContentCard
                key={it.id}
                id={it.id}
                slug={it.slug}
                type={it.type}
                titleKo={it.title_ko ?? "—"}
                year={it.year}
                posterUrl={it.poster_url}
                rating={it.rating}
                voteCount={it.vote_count}
                priority={i < 12}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[var(--border)] bg-white px-6 py-12 text-center text-sm text-[var(--muted-foreground)]">
            아직 등록된 작품이 없습니다.
          </p>
        )}
      </div>
    </>
  );
}
