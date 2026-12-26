import { fillGuideText, formatINR, GUIDE_TOPICS, PLANS } from "@app/core";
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
import { absoluteUrl, cityFromSlug, citySlug, loadLandingSalons, serviceFromSlug, serviceLandings } from "@/lib/seo";

type Props = { params: Promise<{ city: string; service: string }> };

export function generateStaticParams() {
  return site.cities.flatMap((c) => serviceLandings.map((s) => ({ city: citySlug(c), service: s.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: cs, service: ss } = await params;
  const city = cityFromSlug(cs);
  const service = serviceFromSlug(ss);
  if (!city || !service) return { title: "Page not found" };
  const [t, locale, salons] = await Promise.all([getT(), getLocale(), loadLandingSalons(city, service.query)]);
  const label = locale === "hi" ? service.labelHi : service.label;
  const blurb = locale === "hi" ? service.blurbHi : service.blurb;
  return {
    title: t("seo.service.title", { service: label, city }),
    description: t("seo.service.meta", { blurb, city, name: site.name }),
    alternates: { canonical: `/salons/${cs}/${ss}` },
    robots: salons.length ? undefined : { index: false, follow: true },
  };
}

export default async function CityServicePage({ params }: Props) {
  const { city: cs, service: ss } = await params;
  const city = cityFromSlug(cs);
  const service = serviceFromSlug(ss);
  if (!city || !service) notFound();
  const [t, locale, favourites, salons] = await Promise.all([getT(), getLocale(), getFavouriteState(), loadLandingSalons(city, service.query)]);
  const label = locale === "hi" ? service.labelHi : service.label;
  const blurb = locale === "hi" ? service.blurbHi : service.blurb;
  const vars = { priceInr: PLANS.starter.monthly, trialDays: site.trialDays, supportEmail: site.supportEmail };

  const prices = salons.map((s) => s.min_price).filter((p): p is number => p != null);
  const fromPrice = prices.length ? Math.min(...prices) : null;
  const tip = service.tip ? GUIDE_TOPICS.find((x) => x.id === service.tip) : null;
  const faqs = [
    {
      q: t("seo.faq.priceQ", { service: label, city }),
      a: fromPrice != null ? t("seo.faq.priceA", { price: formatINR(fromPrice), name: site.name }) : t("seo.faq.priceNone"),
    },
    ...["how-to-book", "cancel", "payment"]
      .map((id) => GUIDE_TOPICS.find((x) => x.id === id))
      .filter((x): x is NonNullable<typeof x> => !!x)
      .map((x) => ({ q: x.q[locale], a: fillGuideText(x.a[locale], vars) })),
  ];

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: t("seo.city.crumb", { city }), item: absoluteUrl(`/salons/${cs}`) },
            { "@type": "ListItem", position: 3, name: t("seo.serviceIn", { service: label, city }), item: absoluteUrl(`/salons/${cs}/${ss}`) },
          ],
        }}
      />
      <SalonItemList salons={salons} urlFor={(slug) => absoluteUrl(`/s/${slug}`)} />
      <div className="text-sm text-neutral-500">
        <Link href={`/salons/${cs}`} className="hover:text-neutral-900">
          {t("seo.city.crumb", { city })}
        </Link>{" "}
        · {label}
      </div>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t("seo.serviceIn", { service: label, city })}</h1>
      <p className="mt-2 max-w-2xl text-neutral-600">{t("seo.service.intro", { blurb, city })}</p>
      {salons.length > 0 && (
        <p className="mt-2 text-sm text-neutral-600">
          {t("seo.service.count", { n: salons.length, city })}
          {fromPrice != null && ` ${t("seo.service.from", { price: formatINR(fromPrice) })}`}
        </p>
      )}

      <div className="mt-8">
        {salons.length ? (
          <div className={salonGrid}>
            {salons.map((s) => (
              <SalonCard key={s.id} salon={s} favourites={favourites} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t("seo.service.emptyTitle", { service: label, city })}
            description={t("seo.service.emptyText")}
            action={
              <Link href={`/salons/${cs}`} className="font-semibold text-brand-700">
                {t("seo.service.seeAll", { city })}
              </Link>
            }
          />
        )}
      </div>

      {tip && (
        <section className="mt-12 max-w-3xl rounded-2xl bg-ivory/60 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{t("seo.service.tipsTitle", { service: label })}</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-700">{tip.a[locale]}</p>
          <p className="mt-3 text-xs text-neutral-500">{t("home.tips.text")}</p>
        </section>
      )}

      <FaqList title={t("seo.service.faq", { service: label, city })} items={faqs} />

      <section className="mt-12">
        <h2 className="text-lg font-semibold">{t("seo.service.more", { city })}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {serviceLandings
            .filter((s) => s.slug !== ss)
            .map((s) => (
              <Link key={s.slug} href={`/salons/${cs}/${s.slug}`} className="rounded-full border border-neutral-200 px-4 py-2 text-sm hover:bg-neutral-50">
                {t("seo.serviceIn", { service: locale === "hi" ? s.labelHi : s.label, city })}
              </Link>
            ))}
        </div>
      </section>
    </Container>
  );
}
