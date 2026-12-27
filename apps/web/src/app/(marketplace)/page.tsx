import { fillGuideText, GUIDE_TOPICS, type GuideTopic, PLANS, salonsWithServices } from "@app/core";
import { searchSalons } from "@app/db";
import { CalendarCheck, Check, ChevronDown, Eye, ShieldCheck, Sparkles, Star, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Carousel } from "@/components/carousel";
import { HomeJumpBar } from "@/components/home-jump-bar";
import { HomeFeatureCards } from "@/components/home-feature-cards";
import { HomeHowItWorks } from "@/components/home-how-it-works";
import { NextBookingCard } from "@/components/next-booking-card";
import { Reveal } from "@/components/reveal";
import { HomeProductTour } from "@/components/home-product-tour";
import { SalonCard } from "@/components/salon-card";
import { StateDirectory } from "@/components/state-directory";
import { SearchBar } from "@/components/search-bar";
import { ServiceTile } from "@/components/service-tile";
import { ButtonLink, Container, SectionHeading } from "@/components/ui";
import { site } from "@/config/site";
import { JsonLd } from "@/components/json-ld";
import { getLocale, getT } from "@/i18n/server";
import { getFavouriteState } from "@/lib/favourites";
import { citySlug, loadStateCounts } from "@/lib/seo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

// `label` is the search term (kept in English so it matches service names); `image` lives in public/images/services.
const services = [
  { label: "Haircut", image: "haircut" },
  { label: "Barbershop", image: "barbershop" },
  { label: "Facial", image: "facial" },
  { label: "Nail", image: "nail" },
  { label: "Massage", image: "massage" },
  { label: "Waxing", image: "waxing" },
  { label: "Bridal", image: "bridal" },
  { label: "Hair colour", image: "hair-colour" },
];

const TIP_IDS = ["oily-skin", "dry-skin", "hair-fall", "frizzy-hair", "bridal", "sun-tan"];
const FAQ_IDS = ["how-to-book", "multi-service", "cancel", "reschedule", "payment", "receipt", "waitlist", "reminders", "rewards", "reviews", "password", "list-salon"];
const byId = (ids: string[]) => ids.map((id) => GUIDE_TOPICS.find((x) => x.id === id)).filter((x): x is GuideTopic => !!x);

export default async function HomePage() {
  // Independent lookups run together instead of one after another.
  const [t, locale, favourites, stateCounts, salons] = await Promise.all([
    getT(),
    getLocale(),
    getFavouriteState(),
    loadStateCounts(),
    isSupabaseConfigured()
      ? createClient().then((db) => searchSalons(db, { limit: 8 })).then(salonsWithServices).catch(() => [])
      : Promise.resolve([] as Awaited<ReturnType<typeof searchSalons>>),
  ]);
  const vars = { priceInr: PLANS.starter.monthly, trialDays: site.trialDays, supportEmail: site.supportEmail };
  const fill = (x: string) => fillGuideText(x, vars);
  const tips = byId(TIP_IDS);
  const faqs = byId(FAQ_IDS);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q[locale],
      acceptedAnswer: { "@type": "Answer", text: fill(f.a[locale]).replace(/\n/g, " ") },
    })),
  };

  const features = [
    { icon: ShieldCheck, img: "/images/why/trusted.webp", title: t("home.feature1.title"), text: t("home.feature1.text") },
    { icon: CalendarCheck, img: "/images/why/booking.webp", title: t("home.feature2.title"), text: t("home.feature2.text") },
    { icon: Sparkles, img: "/images/why/manage.webp", title: t("home.feature3.title"), text: t("home.feature3.text") },
    { icon: Eye, img: "/images/why/clear.webp", title: t("home.feature4.title"), text: t("home.feature4.text") },
  ];

  return (
    <>
      <NextBookingCard />
      {/* Hero */}
      <section className="relative overflow-hidden hero-bg">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-200/50 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full hero-glow blur-3xl" aria-hidden />
        <Container size="wide" className="relative grid items-center gap-10 pb-12 pt-10 sm:pb-16 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pb-20 lg:pt-16 xl:pt-20">
          <div className="min-w-0">
            {/* One sentence per line, with the last one (the brand line) in purple. */}
            <h1 className="max-w-2xl text-[2.25rem] font-extrabold leading-[1.1] tracking-tight text-neutral-950 sm:text-5xl xl:text-6xl">
              {t("home.title")
                .split(/(?<=[.।])\s+/)
                .map((line, i, all) => (
                  <span key={i} className={`block ${i === all.length - 1 ? "text-brand-600" : ""}`}>
                    {line}
                  </span>
                ))}
            </h1>
            <p className="mt-4 max-w-xl text-base text-neutral-600 sm:text-lg">{t("home.subtitle")}</p>
            <div className="mt-7 w-full max-w-2xl sm:mt-8">
              <SearchBar />
            </div>
            <div className="no-scrollbar scroll-snap-x -mx-4 mt-5 flex scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {services.map((c) => (
                <Link
                  key={c.label}
                  href={`/search?q=${encodeURIComponent(c.label)}`}
                  className="shrink-0 rounded-full border border-neutral-200 bg-white/80 px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:border-brand-300 hover:bg-white hover:text-brand-700"
                >
                  {t(`category.${c.label}`)}
                </Link>
              ))}
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-600">
              {[
                { icon: Zap, text: t("home.trust1") },
                { icon: CalendarCheck, text: t("home.trust2") },
                { icon: ShieldCheck, text: t("home.trust3") },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-brand-600" aria-hidden /> {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative aspect-[4/4.6] overflow-hidden rounded-[2rem] shadow-2xl shadow-brand-900/20 ring-1 ring-white/60">
              <Image
                src="/images/home/hero.webp"
                alt={t("home.services.alt", { service: t("category.Haircut") })}
                fill
                priority
                sizes="(min-width: 1280px) 40vw, 45vw"
                className="object-cover object-[50%_30%]"
              />
            </div>
            <div className="absolute -left-6 top-14 hidden items-center gap-3 rounded-2xl bg-white p-3.5 pr-5 shadow-xl ring-1 ring-black/5 lg:flex" aria-hidden>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-amber-100 text-amber-600">
                <Star className="h-5 w-5 fill-current" />
              </span>
              <span className="text-sm font-semibold text-neutral-900">{t("home.feature1.title")}</span>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl bg-white p-3.5 pr-5 shadow-xl ring-1 ring-black/5 lg:flex" aria-hidden>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-700">
                <CalendarCheck className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-neutral-900">{t("home.feature2.title")}</span>
            </div>
            <div className="absolute -right-3 top-6 hidden items-center gap-3 rounded-2xl bg-white p-3.5 pr-5 shadow-xl ring-1 ring-black/5 xl:flex" aria-hidden>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-5 w-5" strokeWidth={3} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-neutral-900">{t("home.phone.booked")}</span>
                <span className="block text-xs text-neutral-500">{t("home.phone.example")}</span>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <HomeJumpBar />

      {/* Popular services */}
      <Container size="wide" id="services" className="scroll-mt-32 py-10 sm:py-12">
        <SectionHeading eyebrow={t("home.services.eyebrow")} title={t("home.services.title")} description={t("home.services.text")} />
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-4 xl:grid-cols-8">
          {services.map((s) => (
            <ServiceTile
              key={s.label}
              query={s.label}
              label={t(`category.${s.label}`)}
              image={`/images/services/${s.image}.webp`}
              alt={t("home.services.alt", { service: t(`category.${s.label}`) })}
            />
          ))}
        </div>
      </Container>

      {/* How it works: tabs next to a phone that plays the flow */}
      <Reveal>
      <section id="how" className="scroll-mt-32 py-10 sm:py-12">
        <Container size="wide">
          <SectionHeading eyebrow={t("home.how.eyebrow")} title={t("home.how.title")} />
          <HomeHowItWorks />
        </Container>
      </section>
      </Reveal>

      {/* Browse by state: a tile map of India and a searchable, paginated list */}
      <Reveal>
        <Container size="wide" id="states" className="scroll-mt-32 py-10 sm:py-12">
          <SectionHeading title={t("states.title")} description={t("states.text")} />
          <div id="cities" className="no-scrollbar scroll-snap-x -mx-4 mb-8 flex scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <span className="flex shrink-0 items-center pr-1 text-sm font-semibold text-neutral-500">{t("states.popular")}</span>
            {site.cities.map((c) => (
              <Link
                key={c}
                href={`/salons/${citySlug(c)}`}
                className="shrink-0 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:border-brand-300 hover:text-brand-700"
              >
                {c}
              </Link>
            ))}
          </div>
          <StateDirectory counts={stateCounts} />
        </Container>
      </Reveal>

      {/* Recommended salons (real data from Supabase) */}
      <Reveal>
      <section id="recommended" className="scroll-mt-32 bg-ivory/60 py-10 sm:py-12">
        <Container size="wide">
          {salons.length ? (
            <Carousel
              title={t("home.recommended")}
              description={t("home.recommended.text")}
              action={
                <Link href="/search" className="rounded-full px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                  {t("home.seeAll")}
                </Link>
              }
            >
              {salons.map((s) => (
                <div key={s.id} className="w-64 shrink-0 xl:w-72">
                  <SalonCard salon={s} favourites={favourites} />
                </div>
              ))}
            </Carousel>
          ) : (
            <>
              <SectionHeading title={t("home.recommended")} />
              <p className="rounded-2xl border border-dashed border-neutral-300 bg-white/60 px-6 py-10 text-center text-neutral-500">{t("home.empty")}</p>
            </>
          )}
        </Container>
      </section>
      </Reveal>

      {/* Product tour: auto-playing phone walkthrough of every feature */}
      <Reveal>
      <section id="tour" className="scroll-mt-32 py-10 sm:py-12">
        <Container size="wide">
          <SectionHeading eyebrow={t("tour.eyebrow")} title={t("tour.title")} description={t("tour.subtitle")} />
          <div className="mt-8">
            <HomeProductTour />
          </div>
        </Container>
      </section>
      </Reveal>

      {/* Feature cards */}
      <Reveal>
      <section className="bg-ivory/60 py-10 sm:py-12">
        <Container size="wide">
          <SectionHeading eyebrow={t("home.fc.eyebrow")} title={t("home.fc.title")} />
          <HomeFeatureCards />
        </Container>
      </section>
      </Reveal>

      {/* Beauty tips */}
      <Reveal>
      <section className="py-10 sm:py-12">
        <Container size="wide">
          <SectionHeading eyebrow={t("home.tips.eyebrow")} title={t("home.tips.title")} description={t("home.tips.text")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tips.map((tip) => (
              <article key={tip.id} className="flex flex-col rounded-2xl bg-white p-6 ring-1 ring-neutral-200/70">
                <h3 className="text-base font-semibold text-neutral-950">{tip.q[locale]}</h3>
                <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-neutral-600">
                  {fill(tip.a[locale]).split("\n").slice(0, 3).join("\n")}
                </p>
                {tip.cta && (
                  <Link href={tip.cta.href} className="mt-4 text-sm font-semibold text-brand-700 hover:underline">
                    {tip.cta.label[locale]} →
                  </Link>
                )}
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-neutral-500">{t("home.tips.more")}</p>
        </Container>
      </section>
      </Reveal>

      {/* Why Glamora */}
      <Reveal>
      <section className="border-y border-neutral-200 bg-white py-10 sm:py-12">
        <Container size="wide">
          <SectionHeading eyebrow={t("home.why.eyebrow")} title={t("home.why.title")} />
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {features.map(({ icon: Icon, img, title, text }) => (
              <div key={title} className="overflow-hidden rounded-2xl bg-neutral-50 ring-1 ring-neutral-200/70">
                <div className="relative aspect-[3/2] w-full">
                  <Image src={img} alt="" fill sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 92vw" className="object-cover" />
                  <span className="absolute bottom-3 left-3 grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-700 shadow-md">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-base font-semibold text-neutral-950">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
      <section id="faq" className="scroll-mt-32 py-10 sm:py-12">
        <Container size="narrow">
        <div>
          <JsonLd data={faqJsonLd} />
          <SectionHeading eyebrow={t("home.faq.eyebrow")} title={t("home.faq.title")} />
          <div className="space-y-1.5">
            {faqs.map((f) => (
              <details key={f.id} className="group rounded-xl bg-white ring-1 ring-neutral-200/70 transition-shadow open:shadow-sm hover:ring-brand-200">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-neutral-950 [&::-webkit-details-marker]:hidden">
                  {f.q[locale]}
                  <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="whitespace-pre-line px-4 pb-4 text-sm leading-relaxed text-neutral-600">{fill(f.a[locale])}</p>
              </details>
            ))}
          </div>
        </div>
        </Container>
      </section>
      </Reveal>

      {/* For businesses */}
      <Container size="wide" className="py-10 sm:py-12">
        <div className="grid overflow-hidden rounded-3xl bg-brand-900 text-white shadow-xl shadow-brand-900/20 lg:grid-cols-2">
          <div className="p-7 sm:p-10 lg:p-12">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-200">{t("home.biz.label", { name: site.name })}</p>
            <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight sm:text-4xl">{t("home.biz.title")}</h2>
            <p className="mt-3 max-w-md text-white/80">{t("home.biz.text", { days: site.trialDays })}</p>
            <ul className="mt-6 space-y-2.5 text-sm text-white/90">
              {(["b1", "b2", "b3", "b4"] as const).map((k) => (
                <li key={k} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden /> {t(`home.biz.${k}`)}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/signup?next=/business/onboarding" size="lg" className="!bg-white !text-brand-900 shadow-none hover:!bg-brand-50">
                {t("home.biz.trial")}
              </ButtonLink>
              <ButtonLink href="/for-business" variant="ghost" size="lg" className="border border-white/30 !text-white hover:!bg-white/10">
                {t("home.biz.cta")}
              </ButtonLink>
            </div>
          </div>
          <div className="relative min-h-56 lg:min-h-full">
            <Image src="/images/home/business.webp" alt="" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-900/40 to-transparent lg:from-brand-900/30" aria-hidden />
          </div>
        </div>
      </Container>
    </>
  );
}
