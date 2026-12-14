import { searchSalons } from "@app/db";
import type { Metadata } from "next";
import Link from "next/link";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { SearchFilterBar } from "@/components/search-filters";
import { Container, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { applyFilters } from "@/lib/search-filters";
import { getFavouriteState } from "@/lib/favourites";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type SearchParams = Promise<{ q?: string; city?: string; sort?: string; rating?: string; price?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { q = "", city = "" } = await searchParams;
  const title = q || city ? `${q || "Salons"}${city ? ` in ${city}` : ""}` : "Find a salon";
  // Filtered result pages should not compete with the dedicated city and service pages.
  return { title, robots: q || city ? { index: false, follow: true } : undefined };
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", city = "", sort, rating, price } = await searchParams;
  const t = await getT();
  const favourites = await getFavouriteState();
  const all = isSupabaseConfigured() ? await searchSalons(await createClient(), { query: q, city, limit: 60 }) : [];
  const salons = applyFilters(all, { sort, rating, price });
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
        <SearchFilterBar q={q} city={city} values={{ sort, rating, price }} />
        <div className="mt-6">
          {salons.length ? (
            <div className={salonGrid}>
              {salons.map((s) => (
                <SalonCard key={s.id} salon={s} favourites={favourites} />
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
