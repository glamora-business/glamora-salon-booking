import { applyFactFilters, distanceKm, parseAudienceFilter, parseCoordinates, type SalonFacts, salonsWithServices } from "@app/core";
import { searchSalons } from "@app/db";
import type { Metadata } from "next";
import Link from "next/link";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { NearMeButton } from "@/components/near-me-button";
import { SearchFilterBar } from "@/components/search-filters";
import { Container, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { applyFilters } from "@/lib/search-filters";
import { getFavouriteState } from "@/lib/favourites";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type SearchParams = Promise<{ q?: string; city?: string; sort?: string; rating?: string; price?: string; near?: string; open?: string; for?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { q = "", city = "" } = await searchParams;
  const title = q || city ? `${q || "Salons"}${city ? ` in ${city}` : ""}` : "Find a salon";
  // Filtered result pages should not compete with the dedicated city and service pages.
  return { title, robots: q || city ? { index: false, follow: true } : undefined };
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", city = "", sort, rating, price, near = "", open, for: audienceParam } = await searchParams;
  const t = await getT();
  const favourites = await getFavouriteState();
  const all = isSupabaseConfigured() ? salonsWithServices(await searchSalons(await createClient(), { query: q, city, limit: 60 })) : [];
  const here = parseCoordinates(near);
  // Distances come from salon coordinates and the visitor's position in the URL; nothing is stored.
  const coords = new Map<string, { lat: number; lng: number }>();
  if (here && all.length && isSupabaseConfigured()) {
    const { data } = await (await createClient()).rpc("business_coords", { p_ids: all.map((s) => s.id) });
    for (const r of (data ?? []) as { id: string; latitude: number; longitude: number }[]) coords.set(r.id, { lat: Number(r.latitude), lng: Number(r.longitude) });
  }
  const km = (id: string) => (here && coords.has(id) ? distanceKm(here, coords.get(id)!) : null);
  let salons = applyFilters(all, { sort, rating, price });
  // "Open now" and "for women/men" need data from the database, so it is only fetched when one is chosen.
  const openNow = open === "1";
  const audience = parseAudienceFilter(audienceParam);
  if ((openNow || audience) && salons.length && isSupabaseConfigured()) {
    const { data } = await (await createClient()).rpc("search_facts", { p_ids: salons.map((s) => s.id) });
    const facts = new Map<string, SalonFacts>();
    for (const r of (data ?? []) as { id: string; audience: SalonFacts["audience"]; open_now: boolean }[]) facts.set(r.id, { audience: r.audience, open_now: r.open_now });
    salons = applyFactFilters(salons, facts, { open: openNow, audience });
  }
  if (here && sort === "nearest") {
    // Salons without a saved location go last, in their usual order.
    salons = [...salons].sort((a, b) => (km(a.id) ?? Number.POSITIVE_INFINITY) - (km(b.id) ?? Number.POSITIVE_INFINITY));
  }
  const heading = [q || t("search.salons"), city && t("search.inCity", { city })].filter(Boolean).join(" ");

  return (
    <>
      <section className="border-b border-neutral-200 bg-gradient-to-br from-ivory via-neutral-50 to-lavender">
        <Container size="wide" className="py-6 sm:py-8">
          <SearchBar query={q} city={city} compact />
        </Container>
      </section>
      <Container size="wide" className="py-6 sm:py-8">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">{heading}</h1>
        <p className="mt-1 text-sm text-neutral-600" aria-live="polite">
          {t(salons.length === 1 ? "search.count.one" : "search.count.many", { n: salons.length })}
        </p>
        <NearMeButton active={!!here} />
        <SearchFilterBar q={q} city={city} near={here ? near : undefined} values={{ sort, rating, price, open: openNow ? "1" : undefined, for: audience ?? undefined }} />
        <div className="mt-6">
          {salons.length ? (
            <div className={salonGrid}>
              {salons.map((s, i) => (
                // The first row is on screen at load, so it is fetched first; the rest lazy-load.
                <SalonCard key={s.id} salon={s} favourites={favourites} distanceKm={km(s.id)} priority={i < 4} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={t("search.empty.title")}
              description={t("search.empty.text")}
              action={
                <div className="flex flex-col items-center gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{t("search.empty.try")}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {site.popularServices.slice(0, 4).map((s) => (
                      <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium hover:border-brand-300 hover:text-brand-700">
                        {t(`service.${s}`)}
                      </Link>
                    ))}
                  </div>
                </div>
              }
            />
          )}
        </div>
      </Container>
    </>
  );
}
