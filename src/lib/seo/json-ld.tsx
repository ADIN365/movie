import type { DetailCredit, DetailData } from "@/lib/queries/detail";

const SITE_URL = "https://kdb.kr";

const TYPE_BASE: Record<DetailData["content"]["type"], string> = {
  movie: "/movies",
  drama: "/dramas",
  variety: "/variety",
  anime: "/anime",
};

const TYPE_LABEL: Record<DetailData["content"]["type"], string> = {
  movie: "영화",
  drama: "드라마",
  variety: "예능",
  anime: "애니메이션",
};

function isoDuration(minutes: number | null | undefined): string | undefined {
  if (!minutes || !Number.isFinite(minutes)) return undefined;
  const m = Math.floor(minutes);
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `PT${h ? `${h}H` : ""}${r ? `${r}M` : ""}` || `PT${m}M`;
}

function personLD(c: DetailCredit) {
  const name = c.person.name_ko ?? c.person.name_en ?? undefined;
  if (!name) return null;
  const obj: Record<string, unknown> = { "@type": "Person", name };
  if (c.person.slug) obj.url = `${SITE_URL}/person/${c.person.slug}`;
  if (c.character) obj.characterName = c.character;
  return obj;
}

export function buildContentLD(data: DetailData) {
  const c = data.content;
  const isSeries = c.type !== "movie";
  const description = (c.ai_review ?? c.overview ?? "").slice(0, 200);

  const directors = data.directors.map(personLD).filter(Boolean);
  const actors = data.cast.slice(0, 10).map(personLD).filter(Boolean);
  const genreNames = data.genres
    .map((g) => g.name_ko)
    .filter((n): n is string => !!n);

  const obj: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isSeries ? "TVSeries" : "Movie",
    name: c.title_ko ?? c.title_en ?? c.original_title ?? "",
    url: `${SITE_URL}${TYPE_BASE[c.type]}/${c.slug}`,
    inLanguage: "ko",
  };

  if (c.title_en) obj.alternateName = c.title_en;
  else if (c.original_title) obj.alternateName = c.original_title;
  if (description) obj.description = description;
  if (c.poster_url) obj.image = c.poster_url;
  if (c.release_date) obj.datePublished = c.release_date;
  const dur = isoDuration(c.runtime);
  if (dur) obj.duration = dur;
  if (genreNames.length > 0) obj.genre = genreNames;

  if (c.rating != null && c.vote_count != null && c.vote_count > 0) {
    obj.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: c.rating,
      ratingCount: c.vote_count,
      bestRating: 10,
      worstRating: 0,
    };
  }

  if (directors.length > 0) obj.director = directors;
  if (actors.length > 0) obj.actor = actors;

  return obj;
}

export function buildBreadcrumbLD(data: DetailData) {
  const c = data.content;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: TYPE_LABEL[c.type],
        item: `${SITE_URL}${TYPE_BASE[c.type]}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: c.title_ko ?? c.title_en ?? c.original_title ?? "",
        item: `${SITE_URL}${TYPE_BASE[c.type]}/${c.slug}`,
      },
    ],
  };
}

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
