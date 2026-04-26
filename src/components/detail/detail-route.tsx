import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DetailPage } from "@/components/detail/detail-page";
import { getContentBySlug } from "@/lib/queries/detail";
import type { ContentType } from "@/lib/supabase/types";

const TYPE_LABEL: Record<ContentType, string> = {
  movie: "영화",
  drama: "드라마",
  variety: "예능",
  anime: "애니메이션",
};

const OG_TYPE: Record<ContentType, "video.movie" | "video.tv_show"> = {
  movie: "video.movie",
  drama: "video.tv_show",
  variety: "video.tv_show",
  anime: "video.tv_show",
};

type Params = Promise<{ slug: string }>;

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function buildDetailMetadata(
  type: ContentType,
  params: Params,
): Promise<Metadata> {
  const { slug: raw } = await params;
  const slug = decodeSlug(raw);
  const data = await getContentBySlug(slug, type);
  if (!data) return { title: "찾을 수 없는 작품" };

  const { content: c } = data;
  const title = `${c.title_ko}${c.year ? ` (${c.year})` : ""} - 출연진, 줄거리, 평점 | kdb`;
  const description = (c.ai_review ?? c.overview ?? `${TYPE_LABEL[type]} 정보`).slice(0, 150);
  const image = c.backdrop_url ?? c.poster_url ?? undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: OG_TYPE[type],
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export async function DetailRoute({
  type,
  params,
}: {
  type: ContentType;
  params: Params;
}) {
  const { slug: raw } = await params;
  const slug = decodeSlug(raw);
  const data = await getContentBySlug(slug, type);
  if (!data) notFound();
  return <DetailPage data={data} />;
}
