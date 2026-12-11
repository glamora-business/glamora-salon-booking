import { searchSalons } from "@app/db";
import { CalendarCheck, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { Carousel } from "@/components/carousel";
import { SalonCard } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { ButtonLink, Container } from "@/components/ui";
import { site } from "@/config/site";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const categories = [
  { label: "Haircut", emoji: "💇" },
  { label: "Barbershop", emoji: "💈" },
  { label: "Facial", emoji: "🧖" },
  { label: "Nail", emoji: "💅" },
  { label: "Massage", emoji: "💆" },
  { label: "Waxing", emoji: "✨" },
  { label: "Bridal", emoji: "👰" },
  { label: "Hair colour", emoji: "🎨" },
];

export default async function HomePage() {
  const salons = isSupabaseConfigured() ? await searchSalons(await createClient(), { limit: 8 }).catch(() => []) : [];

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-100 via-pink-50 to-fuchsia-100">
        {/* Fresha: left-aligned 40px hero until xl, then centred and large. */}
        <Container className="flex flex-col items-start pb-12 pt-10 text-left sm:pb-16 sm:pt-16 xl:items-center xl:pb-20 xl:pt-24 xl:text-center">
          <h1 className="max-w-xl text-[2.5rem] font-bold leading-[1.1] tracking-tight xl:max-w-4xl xl:text-6xl">
            Book local beauty and wellness services
          </h1>
          <p className="mt-4 max-w-xl text-base text-neutral-700 xl:max-w-2xl xl:text-lg">
            Discover top-rated salons, barbers, spas and makeup artists near you. Book instantly, 24/7.
          </p>
          <div className="mt-8 w-full max-w-xl xl:mt-10 xl:max-w-4xl">
            <SearchBar />
          </div>
          <div className="no-scrollbar scroll-snap-x -mx-4 mt-6 flex scroll-px-4 gap-2 self-stretch overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0 xl:mt-8 xl:justify-center">
            {categories.map((c) => (
              <Link
                key={c.label}
                href={`/search?q=${encodeURIComponent(c.label)}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium hover:border-neutral-400"
              >
                <span>{c.emoji}</span> {c.label}
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <Container size="wide" className="py-10 sm:py-12">
        {salons.length ? (
          <Carousel
            title="Recommended"
            action={
              <Link href="/search" className="rounded-full px-2 py-2 text-sm font-semibold text-brand-700">
                See all
              </Link>
            }
          >
            {salons.map((s) => (
              <div key={s.id} className="w-60 shrink-0 xl:w-[17.5rem]">
                <SalonCard salon={s} />
              </div>
            ))}
          </Carousel>
        ) : (
          <>
            <h2 className="mb-4 text-[1.375rem] font-bold tracking-tight xl:text-[1.75rem]">Recommended</h2>
            <p className="text-neutral-500">Salons will appear here once businesses join.</p>
          </>
        )}
      </Container>

      <Container size="wide" className="py-10 sm:py-12">
        <h2 className="mb-4 text-[1.375rem] font-bold tracking-tight sm:mb-5 xl:text-[1.75rem]">Browse by city</h2>
        <div className="flex flex-wrap gap-2">
          {site.cities.map((c) => (
            <Link key={c} href={`/search?city=${c}`} className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium hover:bg-neutral-200">
              Salons in {c}
            </Link>
          ))}
        </div>
      </Container>

      <Container size="wide" className="grid gap-4 py-10 sm:gap-6 sm:py-12 md:grid-cols-3">
        {[
          { icon: Sparkles, title: "Discover the best", text: "Real reviews and photos from salons in your neighbourhood." },
          { icon: CalendarCheck, title: "Book in seconds", text: "See live availability and book 24/7 — no phone calls." },
          { icon: Star, title: "Pay at the salon", text: "No booking fees. Get reminders so you never miss a visit." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl bg-neutral-50 p-6">
            <Icon className="h-6 w-6 text-brand-600" />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-neutral-600">{text}</p>
          </div>
        ))}
      </Container>

      <Container size="wide" className="py-10 sm:py-12">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-neutral-950 p-6 text-white sm:p-10 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-200 dark:text-white/80">{site.name} for business</p>
            <h2 className="mt-2 max-w-lg text-2xl font-bold sm:text-3xl">Run your salon, spa or barbershop with ease</h2>
            <p className="mt-2 max-w-lg text-neutral-300 dark:text-white/80">
              Online bookings, calendar, client records and reminders — {site.plan.trialDays}-day free trial.
            </p>
          </div>
          <ButtonLink href="/for-business" variant="outline" size="lg" className="w-full shrink-0 sm:w-auto">
            Find out more
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
