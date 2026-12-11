import { searchSalons } from "@app/db";
import type { Metadata } from "next";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { Container, EmptyState } from "@/components/ui";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type SearchParams = Promise<{ q?: string; city?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { q = "", city = "" } = await searchParams;
  const title = q || city ? `${q || "Salons"}${city ? ` in ${city}` : ""}` : "Find a salon";
  // Filtered result pages should not compete with the dedicated city and service pages.
  return { title, robots: q || city ? { index: false, follow: true } : undefined };
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", city = "" } = await searchParams;
  const salons = isSupabaseConfigured() ? await searchSalons(await createClient(), { query: q, city, limit: 60 }) : [];
  const heading = [q || "Salons", city && `in ${city}`].filter(Boolean).join(" ");

  return (
    <Container size="wide" className="py-6 sm:py-8">
      <SearchBar query={q} city={city} compact />
      <h1 className="mt-6 text-xl font-bold tracking-tight sm:mt-8 sm:text-2xl">{heading}</h1>
      <p className="mt-1 text-sm text-neutral-500">{salons.length} venues</p>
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
