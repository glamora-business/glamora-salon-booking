import { INDIA_STATES, stateBySlug } from "@app/core";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { SalonCard, salonGrid } from "@/components/salon-card";
import { ButtonLink, Container, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { getFavouriteState } from "@/lib/favourites";
import { absoluteUrl, citySlug, loadStateSalons } from "@/lib/seo";

type Props = { params: Promise<{ state: string }> };

export function generateStaticParams() {
  return INDIA_STATES.map((s) => ({ state: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const st = stateBySlug((await params).state);
  if (!st) return { title: "State not found" };
  const t = await getT();
  const salons = await loadStateSalons(st.code);
  return {
    title: t("states.page.title", { state: st.name }),
    description: t("states.page.meta", { state: st.name, name: site.name }),
    alternates: { canonical: `/states/${st.slug}` },
    // A state without salons yet is thin content; keep it out of search results until there are some.
    robots: salons.length ? undefined : { index: false, follow: true },
  };
}

export default async function StatePage({ params }: Props) {
  const st = stateBySlug((await params).state);
  if (!st) notFound();
  const [t, favourites, salons] = await Promise.all([getT(), getFavouriteState(), loadStateSalons(st.code)]);

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: t("states.title"), item: absoluteUrl("/#states") },
            { "@type": "ListItem", position: 3, name: st.name, item: absoluteUrl(`/states/${st.slug}`) },
          ],
        }}
      />
      <Link href="/#states" className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {t("states.all")}
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t("states.page.title", { state: st.name })}</h1>
      <p className="mt-2 max-w-2xl text-neutral-600">{t("states.page.intro", { state: st.name })}</p>

      <nav aria-label={t("states.citiesIn", { state: st.name })} className="mt-6 flex flex-wrap gap-2">
        {st.cities.map((c) => (
          <Link
            key={c}
            href={(site.cities as readonly string[]).includes(c) ? `/salons/${citySlug(c)}` : `/search?city=${encodeURIComponent(c)}`}
            className="rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-700 transition hover:border-brand-300 hover:text-brand-700"
          >
            {c}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {salons.length === 0 ? (
          <EmptyState
            title={t("states.empty.title", { state: st.name })}
            description={t("states.empty.text")}
            action={<ButtonLink href="/for-business">{t("states.empty.cta")}</ButtonLink>}
          />
        ) : (
          <div className={salonGrid}>
            {salons.map((s, i) => (
              <SalonCard key={s.id} salon={s} favourites={favourites} priority={i < 4} />
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
