import { searchSalons } from "@app/db";
import type { Metadata } from "next";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { SearchFilterBar } from "@/components/search-filters";
import { Container, EmptyState } from "@/components/ui";
import { applyFilters } from "@/lib/search-filters";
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
  const all = isSupabaseConfigured() ? await searchSalons(await createClient(), { query: q, city, limit: 60 }) : [];
  const salons = applyFilters(all, { sort, rating, price });
  const heading = [q || "Salons", city && `in ${city}`].filter(Boolean).join(" ");

  return (
    <Container size="wide" className="py-6 sm:py-8">
      <SearchBar query={q} city={city} compact />
      <h1 className="mt-6 text-xl font-bold tracking-tight sm:mt-8 sm:text-2xl">{heading}</h1>
      <p className="mt-1 text-sm text-neutral-500" aria-live="polite">
        {salons.length} {salons.length === 1 ? "venue" : "venues"}
      </p>
      <SearchFilterBar q={q} city={city} values={{ sort, rating, price }} />
      <div className="mt-6">
        {salons.length ? (
          <div className={salonGrid}>
            {salons.map((s) => (
              <SalonCard key={s.id} salon={s} />
            ))}
          </div>
        ) : (
          <EmptyState title="No venues found" description="Try a different service or a nearby city." />
        )}
      </div>
    </Container>
  );
}
