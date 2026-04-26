import type { MetadataRoute } from "next";

import { createAdminClient } from "@/lib/supabase/admin";
import { getEnv } from "@/lib/env";
import type { ContentType } from "@/lib/supabase/types";

const TYPE_BASE: Record<ContentType, string> = {
  movie: "/movies",
  drama: "/dramas",
  variety: "/variety",
  anime: "/anime",
};

function joinUrl(base: string, path: string): string {
  const b = base.endsWith("/") ? base.slice(0, -1) : base;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const env = getEnv();
  const base = env.NEXT_PUBLIC_SITE_URL;
  const supabase = createAdminClient();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: joinUrl(base, "/"), lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: joinUrl(base, "/movies"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: joinUrl(base, "/dramas"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: joinUrl(base, "/variety"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: joinUrl(base, "/anime"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: joinUrl(base, "/collections"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: joinUrl(base, "/privacy"), lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: joinUrl(base, "/terms"), lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: joinUrl(base, "/copyright"), lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const [contentsRes, peopleRes, collectionsRes] = await Promise.all([
    supabase.from("contents").select("slug, type, updated_at"),
    supabase.from("people").select("slug, updated_at").not("slug", "is", null),
    supabase
      .from("collections")
      .select("slug, updated_at")
      .not("slug", "is", null),
  ]);

  for (const r of contentsRes.data ?? []) {
    if (!r.slug) continue;
    entries.push({
      url: joinUrl(base, `${TYPE_BASE[r.type as ContentType]}/${encodeURIComponent(r.slug)}`),
      lastModified: r.updated_at ? new Date(r.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const r of peopleRes.data ?? []) {
    if (!r.slug) continue;
    entries.push({
      url: joinUrl(base, `/person/${encodeURIComponent(r.slug)}`),
      lastModified: r.updated_at ? new Date(r.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.5,
    });
  }

  for (const r of collectionsRes.data ?? []) {
    if (!r.slug) continue;
    entries.push({
      url: joinUrl(base, `/collections/${encodeURIComponent(r.slug)}`),
      lastModified: r.updated_at ? new Date(r.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  return entries;
}
