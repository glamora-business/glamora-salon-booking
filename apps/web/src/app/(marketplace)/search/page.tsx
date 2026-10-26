import { searchSalons } from "@app/db";
import { SalonCard } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { EmptyState } from "@/components/ui";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata = { title: "Find a salon" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; city?: string }> }) {
  const { q = "", city = "" } = await searchParams;
  const salons = isSupabaseConfigured() ? await searchSalons(await createClient(), { query: q, city, limit: 60 }) : [];
  const heading = [q || "Salons", city && `in ${city}`].filter(Boolean).join(" ");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <SearchBar query={q} city={city} compact />
      <h1 className="mt-8 text-2xl font-bold tracking-tight">{heading}</h1>
      <p className="mt-1 text-sm text-neutral-500">{salons.length} venues</p>
      <div className="mt-6">
        {salons.length ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {salons.map((s) => (
              <SalonCard key={s.id} salon={s} />
            ))}
          </div>
        ) : (
          <EmptyState title="No venues found" description="Try a different service or a nearby city." />
        )}
      </div>
    </div>
  );
}
