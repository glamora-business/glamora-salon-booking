import { salonCountsByState, stateByCode, salonsWithServices } from "@app/core";
import { searchSalons } from "@app/db";
import { cache } from "react";
import { site } from "@/config/site";
import { createClient, isSupabaseConfigured } from "./supabase/server";

/** City pages use lowercase slugs, e.g. "Bengaluru" <-> "bengaluru". */
export const citySlug = (city: string) => city.toLowerCase().replace(/\s+/g, "-");
export const cityFromSlug = (slug: string) => site.cities.find((c) => citySlug(c) === slug) ?? null;

/** Service landing pages: URL slug, display name and the search term sent to the database. */
export const serviceLandings = [
  { slug: "haircut", label: "Haircut", labelHi: "हेयरकट", query: "Haircut", blurb: "cuts, styling and blow-dries", blurbHi: "कटिंग, स्टाइलिंग और ब्लो-ड्राई", tip: "makeup-haircut" },
  { slug: "facial", label: "Facial", labelHi: "फ़ेशियल", query: "Facial", blurb: "facials and skin treatments", blurbHi: "फ़ेशियल और स्किन ट्रीटमेंट", tip: "oily-skin" },
  { slug: "bridal-makeup", label: "Bridal makeup", labelHi: "ब्राइडल मेकअप", query: "Bridal", blurb: "bridal and party makeup", blurbHi: "ब्राइडल और पार्टी मेकअप", tip: "bridal" },
  { slug: "manicure", label: "Manicure", labelHi: "मैनीक्योर", query: "Nail", blurb: "manicures, pedicures and nail art", blurbHi: "मैनीक्योर, पेडीक्योर और नेल आर्ट", tip: "hand-foot" },
  { slug: "massage", label: "Massage", labelHi: "मसाज", query: "Massage", blurb: "massage and spa therapies", blurbHi: "मसाज और स्पा थेरेपी", tip: null },
  { slug: "beard-trim", label: "Beard trim", labelHi: "बियर्ड ट्रिम", query: "Beard", blurb: "beard trims and grooming", blurbHi: "दाढ़ी की ट्रिमिंग और ग्रूमिंग", tip: "makeup-haircut" },
  { slug: "waxing", label: "Waxing", labelHi: "वैक्सिंग", query: "Waxing", blurb: "waxing and hair removal", blurbHi: "वैक्सिंग और अनचाहे बाल हटाना", tip: "waxing" },
  { slug: "hair-colour", label: "Hair colour", labelHi: "हेयर कलर", query: "colour", blurb: "hair colour and highlights", blurbHi: "हेयर कलर और हाइलाइट्स", tip: "hair-colour" },
] as const;

export const serviceFromSlug = (slug: string) => serviceLandings.find((s) => s.slug === slug) ?? null;

export const absoluteUrl = (path: string) => new URL(path, site.url).toString();

/** Salons for a city (and optionally a service). Cached per request so metadata and the page share one query. */
export const loadLandingSalons = cache(async (city: string, query?: string) => {
  if (!isSupabaseConfigured()) return [];
  return searchSalons(await createClient(), { city, query, limit: 60 }).then(salonsWithServices).catch(() => []);
});

/** Salon counts per state code for the home page map. Uses the cities of the salons that are live. Empty when the database is unreachable. */
export const loadStateCounts = cache(async (): Promise<Record<string, number>> => {
  if (!isSupabaseConfigured()) return {};
  try {
    const { data } = await (await createClient()).from("businesses").select("city").eq("is_published", true).limit(5000);
    return salonCountsByState((data ?? []).map((r) => (r as { city: string | null }).city));
  } catch {
    return {};
  }
});

/** Live salons in a state: one search per known city of the state, merged without duplicates, best rated first. */
export const loadStateSalons = cache(async (code: string) => {
  const st = stateByCode(code);
  if (!st || !isSupabaseConfigured()) return [];
  const db = await createClient();
  const lists = await Promise.all(st.cities.map((city) => searchSalons(db, { city, limit: 30 }).then(salonsWithServices).catch(() => [])));
  const seen = new Set<string>();
  const merged = lists.flat().filter((s) => (seen.has(s.slug) ? false : (seen.add(s.slug), true)));
  return merged.sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
});
