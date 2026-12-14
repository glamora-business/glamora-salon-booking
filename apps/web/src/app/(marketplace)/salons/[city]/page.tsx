import { searchSalons } from "@app/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { Container, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { absoluteUrl, citySlug, cityFromSlug, serviceLandings } from "@/lib/seo";
import { getFavouriteState } from "@/lib/favourites";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Props = { params: Promise<{ city: string }> };

export function generateStaticParams() {
  return site.cities.map((c) => ({ city: citySlug(c) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = cityFromSlug((await params).city);
  if (!city) return { title: "City not found" };
  return {
    title: `Best salons, spas and barbers in ${city}`,
    description: `Compare top-rated salons, spas, barbers and makeup artists in ${city}. See real reviews, prices and live availability, and book online 24/7 on ${site.name}.`,
    alternates: { canonical: `/salons/${citySlug(city)}` },
  };
}

export default async function CityPage({ params }: Props) {
  const city = cityFromSlug((await params).city);
  if (!city) notFound();
  const salons = isSupabaseConfigured() ? await searchSalons(await createClient(), { city, limit: 60 }).catch(() => []) : [];
  const favourites = await getFavouriteState();

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: `Salons in ${city}`, item: absoluteUrl(`/salons/${citySlug(city)}`) },
          ],
        }}
      />
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Best salons, spas and barbers in {city}</h1>
      <p className="mt-2 max-w-2xl text-neutral-600">
        Book haircuts, facials, bridal makeup, massages and more at top-rated venues across {city}. Every listing shows real prices, reviews
        and live availability, so you can book in seconds, any time of day.
      </p>

      <nav aria-label={`Popular services in ${city}`} className="mt-6 flex flex-wrap gap-2">
        {serviceLandings.map((s) => (
          <Link key={s.slug} href={`/salons/${citySlug(city)}/${s.slug}`} className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium hover:bg-neutral-200">
            {s.label} in {city}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {salons.length ? (
          <div className={salonGrid}>
            {salons.map((s) => (
              <SalonCard key={s.id} salon={s} favourites={favourites} />
            ))}
          </div>
        ) : (
          <EmptyState title={`No venues in ${city} yet`} description="We are adding new salons every week. Try a nearby city." />
        )}
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-semibold">Other cities</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {site.cities
            .filter((c) => c !== city)
            .map((c) => (
              <Link key={c} href={`/salons/${citySlug(c)}`} className="rounded-full border border-neutral-200 px-4 py-2 text-sm hover:bg-neutral-50">
                Salons in {c}
              </Link>
            ))}
        </div>
      </section>
    </Container>
  );
}
