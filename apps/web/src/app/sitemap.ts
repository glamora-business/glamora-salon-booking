import { INDIA_STATES } from "@app/core";
import { searchSalons } from "@app/db";
import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { absoluteUrl, citySlug, serviceLandings } from "@/lib/seo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly"): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  });

  const pages = [
    entry("/", 1, "daily"),
    entry("/search", 0.8, "daily"),
    entry("/for-business", 0.7, "monthly"),
    entry("/pricing", 0.7, "monthly"),
    entry("/demo", 0.6, "monthly"),
    entry("/contact", 0.5, "monthly"),
    ...["terms", "privacy", "refunds"].map((p) => entry(`/legal/${p}`, 0.2, "monthly")),
  ];
  const cityPages = site.cities.flatMap((city) => [
    entry(`/salons/${citySlug(city)}`, 0.8, "daily"),
    ...serviceLandings.map((s) => entry(`/salons/${citySlug(city)}/${s.slug}`, 0.6, "weekly")),
  ]);

  const statePages = INDIA_STATES.map((st) => entry(`/states/${st.slug}`, 0.5, "weekly"));

  let salonPages: MetadataRoute.Sitemap = [];
  if (isSupabaseConfigured()) {
    try {
      const salons = await searchSalons(await createClient(), { limit: 1000 });
      salonPages = salons.map((s) => entry(`/s/${s.slug}`, 0.7, "weekly"));
    } catch {
      // Keep the static part of the sitemap if the database is unreachable.
    }
  }
  return [...pages, ...cityPages, ...statePages, ...salonPages];
}
