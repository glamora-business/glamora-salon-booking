import { searchSalons } from "@app/db";
import { CalendarCheck, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { SalonCard } from "@/components/salon-card";
import { SearchBar } from "@/components/search-bar";
import { ButtonLink } from "@/components/ui";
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
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-pink-50/50 to-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-20 pt-16 text-center sm:pt-24">
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            Book local beauty and wellness services
          </h1>
          <p className="mt-4 max-w-xl text-lg text-neutral-600">
            Discover top-rated salons, barbers, spas and makeup artists near you. Book instantly, 24/7.
          </p>
          <div className="mt-10 w-full max-w-3xl">
            <SearchBar />
          </div>
          <div className="no-scrollbar mt-8 flex max-w-full gap-2 overflow-x-auto pb-2">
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
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Recommended</h2>
          <Link href="/search" className="text-sm font-semibold text-brand-700">
            See all
          </Link>
        </div>
        {salons.length ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {salons.map((s) => (
              <SalonCard key={s.id} salon={s} />
            ))}
          </div>
        ) : (
          <p className="text-neutral-500">Salons will appear here once businesses join.</p>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">Browse by city</h2>
        <div className="flex flex-wrap gap-2">
          {site.cities.map((c) => (
            <Link key={c} href={`/search?city=${c}`} className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium hover:bg-neutral-200">
              Salons in {c}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:grid-cols-3">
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
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-neutral-950 p-10 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-200">{site.name} for business</p>
            <h2 className="mt-2 max-w-lg text-3xl font-bold">Run your salon, spa or barbershop with ease</h2>
            <p className="mt-2 max-w-lg text-neutral-300">
              Online bookings, calendar, client records and reminders — {site.plan.trialDays}-day free trial.
            </p>
          </div>
          <ButtonLink href="/for-business" variant="outline" size="lg">
            Find out more
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
