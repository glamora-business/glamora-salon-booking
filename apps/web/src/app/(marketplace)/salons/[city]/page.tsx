import { fillGuideText, GUIDE_TOPICS, PLANS } from "@app/core";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList, SalonItemList } from "@/components/landing-extras";
import { JsonLd } from "@/components/json-ld";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { Container, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { getLocale, getT } from "@/i18n/server";
import { getFavouriteState } from "@/lib/favourites";
import { absoluteUrl, cityFromSlug, citySlug, loadLandingSalons, serviceLandings } from "@/lib/seo";

type Props = { params: Promise<{ city: string }> };

export function generateStaticParams() {
  return site.cities.map((c) => ({ city: citySlug(c) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = cityFromSlug((await params).city);
  if (!city) return { title: "City not found" };
  const t = await getT();
  const salons = await loadLandingSalons(city);
  return {
    title: t("seo.city.title", { city }),
    description: t("seo.city.meta", { city, name: site.name }),
    alternates: { canonical: `/salons/${citySlug(city)}` },
    // A page with no salons yet is thin content; keep it out of search results until there are some.
    robots: salons.length ? undefined : { index: false, follow: true },
  };
}

export default async function CityPage({ params }: Props) {
  const city = cityFromSlug((await params).city);
  if (!city) notFound();
  const [t, locale, favourites, salons] = await Promise.all([getT(), getLocale(), getFavouriteState(), loadLandingSalons(city)]);
  const vars = { priceInr: PLANS.starter.monthly, trialDays: site.trialDays, supportEmail: site.supportEmail };
  const faqs = ["how-to-book", "cancel", "payment"]
    .map((id) => GUIDE_TOPICS.find((x) => x.id === id))
    .filter((x): x is NonNullable<typeof x> => !!x)
    .map((x) => ({ q: x.q[locale], a: fillGuideText(x.a[locale], vars) }));

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: t("seo.city.crumb", { city }), item: absoluteUrl(`/salons/${citySlug(city)}`) },
          ],
        }}
      />
      <SalonItemList salons={salons} urlFor={(slug) => absoluteUrl(`/s/${slug}`)} />
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("seo.city.title", { city })}</h1>
      <p className="mt-2 max-w-2xl text-neutral-600">{t("seo.city.intro", { city })}</p>

      <nav aria-label={t("seo.city.popular", { city })} className="mt-6 flex flex-wrap gap-2">
        {serviceLandings.map((s) => (
          <Link key={s.slug} href={`/salons/${citySlug(city)}/${s.slug}`} className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium hover:bg-neutral-200">
            {t("seo.serviceIn", { service: locale === "hi" ? s.labelHi : s.label, city })}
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
          <EmptyState title={t("seo.city.emptyTitle", { city })} description={t("seo.city.emptyText")} />
        )}
      </div>

      <FaqList title={t("seo.city.faq", { city })} items={faqs} />

      <section className="mt-12">
        <h2 className="text-lg font-semibold">{t("seo.otherCities")}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {site.cities
            .filter((c) => c !== city)
            .map((c) => (
              <Link key={c} href={`/salons/${citySlug(c)}`} className="rounded-full border border-neutral-200 px-4 py-2 text-sm hover:bg-neutral-50">
                {t("home.salonsIn", { city: c })}
              </Link>
            ))}
        </div>
      </section>
    </Container>
  );
}
