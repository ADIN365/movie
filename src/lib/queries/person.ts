import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ContentType, Person } from "@/lib/supabase/types";

export type PersonCredit = {
  id: string;
  role: string | null;
  character: string | null;
  content: {
    id: string;
    slug: string;
    type: ContentType;
    title_ko: string | null;
    year: number | null;
    poster_url: string | null;
    rating: number | null;
    vote_count: number | null;
  };
};

export type PersonData = {
  person: Person;
  directorWorks: PersonCredit[];
  actingWorks: PersonCredit[];
};

function isDirectorRole(role: string | null): boolean {
  if (!role) return false;
  const r = role.toLowerCase();
  return (
    r === "director" ||
    r === "creator" ||
    r === "감독" ||
    r === "연출" ||
    r === "createdby"
  );
}

export async function getPersonBySlug(slug: string): Promise<PersonData | null> {
  const supabase = createAdminClient();

  const { data: person } = await supabase
    .from("people")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!person) return null;

  const { data: rows } = await supabase
    .from("credits")
    .select(
      "id, role, character, contents(id, slug, type, title_ko, year, poster_url, rating, vote_count)",
    )
    .eq("person_id", person.id)
    .limit(200);

  const credits: PersonCredit[] = (
    (rows ?? []) as unknown as Array<{
      id: string;
      role: string | null;
      character: string | null;
      contents: PersonCredit["content"] | null;
    }>
  )
    .filter((r) => !!r.contents)
    .map((r) => ({
      id: r.id,
      role: r.role,
      character: r.character,
      content: r.contents!,
    }));

  credits.sort((a, b) => (b.content.year ?? 0) - (a.content.year ?? 0));

  const directorWorks = credits.filter((c) => isDirectorRole(c.role));
  const actingWorks = credits.filter((c) => !isDirectorRole(c.role));

  return { person, directorWorks, actingWorks };
}
