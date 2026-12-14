import { searchSalons } from "@app/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { Container, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { absoluteUrl, citySlug, cityFromSlug, serviceFromSlug, serviceLandings } from "@/lib/seo";
import { getFavouriteState } from "@/lib/favourites";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Props = { params: Promise<{ city: string; service: string }> };

export function generateStaticParams() {
  return site.cities.flatMap((c) => serviceLandings.map((s) => ({ city: citySlug(c), service: s.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: cs, service: ss } = await params;
  const city = cityFromSlug(cs);
  const service = serviceFromSlug(ss);
  if (!city || !service) return { title: "Page not found" };
  return {
    title: `${service.label} in ${city}: prices, reviews and online booking`,
    description: `Find the best places for ${service.blurb} in ${city}. Compare prices and reviews, check live availability and book online with ${site.name}.`,
    alternates: { canonical: `/salons/${cs}/${ss}` },
  };
}

export default async function CityServicePage({ params }: Props) {
  const { city: cs, service: ss } = await params;
  const city = cityFromSlug(cs);
  const service = serviceFromSlug(ss);
  if (!city || !service) notFound();
  const salons = isSupabaseConfigured()
    ? await searchSalons(await createClient(), { city, query: service.query, limit: 60 }).catch(() => [])
    : [];
  const favourites = await getFavouriteState();

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: `Salons in ${city}`, item: absoluteUrl(`/salons/${cs}`) },
            { "@type": "ListItem", position: 3, name: `${service.label} in ${city}`, item: absoluteUrl(`/salons/${cs}/${ss}`) },
          ],
        }}
      />
      <div className="text-sm text-neutral-500">
        <Link href={`/salons/${cs}`} className="hover:text-neutral-900">
          Salons in {city}
        </Link>{" "}
        · {service.label}
      </div>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
        {service.label} in {city}
      </h1>
      <p className="mt-2 max-w-2xl text-neutral-600">
        Top-rated places for {service.blurb} in {city}. Prices and availability are shown on each profile, and you can book online in a few taps.
      </p>

      <div className="mt-8">
        {salons.length ? (
          <div className={salonGrid}>
            {salons.map((s) => (
              <SalonCard key={s.id} salon={s} favourites={favourites} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No ${service.label.toLowerCase()} venues in ${city} yet`}
            description="Browse all salons in this city instead."
            action={
              <Link href={`/salons/${cs}`} className="font-semibold text-brand-700">
                See all salons in {city}
              </Link>
            }
          />
        )}
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-semibold">More services in {city}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {serviceLandings
            .filter((s) => s.slug !== ss)
            .map((s) => (
              <Link key={s.slug} href={`/salons/${cs}/${s.slug}`} className="rounded-full border border-neutral-200 px-4 py-2 text-sm hover:bg-neutral-50">
                {s.label} in {city}
              </Link>
            ))}
        </div>
      </section>
    </Container>
  );
}
