import { formatClock, formatDate, formatDuration, formatINR, WEEKDAYS } from "@app/core";
import { getSalonBySlug } from "@app/db";
import { MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SalonCover } from "@/components/salon-card";
import { ButtonLink, Card, Stars } from "@/components/ui";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  return getSalonBySlug(await createClient(), slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const salon = await load((await params).slug);
  if (!salon) return { title: "Salon not found" };
  const b = salon.business;
  return {
    title: `${b.name} — ${b.category} in ${b.area ? `${b.area}, ` : ""}${b.city}`,
    description: b.description ?? undefined,
    openGraph: { images: b.cover_url ? [b.cover_url] : [] },
  };
}

export default async function SalonPage({ params }: Props) {
  const { slug } = await params;
  const salon = await load(slug);
  if (!salon) notFound();
  const { business: b, services, categories, staff, hours, reviews, rating } = salon;

  // Opening hours = earliest start / latest end across the team, per weekday.
  const opening = WEEKDAYS.map((day, i) => {
    const rows = hours.filter((h) => h.weekday === i);
    if (!rows.length) return { day, text: "Closed" };
    const start = rows.map((r) => r.start_time).sort()[0];
    const end = rows.map((r) => r.end_time).sort().at(-1)!;
    return { day, text: `${formatClock(start)} – ${formatClock(end)}` };
  });

  const grouped = [
    ...categories.map((c) => ({ name: c.name, items: services.filter((s) => s.category_id === c.id && s.online_booking) })),
    { name: "Other", items: services.filter((s) => !s.category_id && s.online_booking) },
  ].filter((g) => g.items.length);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 text-sm text-neutral-500">
        <Link href="/">Home</Link> · <Link href={`/search?city=${b.city}`}>{b.city}</Link> · {b.name}
      </div>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{b.name}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {rating ? (
          <span className="flex items-center gap-1">
            <strong>{rating.toFixed(1)}</strong> <Stars rating={rating} /> <span className="text-neutral-500">({reviews.length})</span>
          </span>
        ) : (
          <span className="text-neutral-500">New on the platform</span>
        )}
        <span className="text-neutral-300">•</span>
        <span className="text-neutral-600">{b.category}</span>
        <span className="text-neutral-300">•</span>
        <span className="text-neutral-600">{[b.address, b.area, b.city].filter(Boolean).join(", ")}</span>
      </div>

      <div className="mt-6 aspect-[21/9] overflow-hidden rounded-3xl bg-neutral-100">
        <SalonCover name={b.name} url={b.cover_url} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-2xl font-bold">Services</h2>
            {grouped.length === 0 && <p className="text-neutral-500">This venue hasn’t added services yet.</p>}
            <div className="space-y-8">
              {grouped.map((g) => (
                <div key={g.name}>
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">{g.name}</h3>
                  <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200">
                    {g.items.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-4 p-4">
                        <div>
                          <p className="font-semibold">{s.name}</p>
                          <p className="text-sm text-neutral-500">{formatDuration(s.duration_min)}</p>
                          {s.description && <p className="mt-1 text-sm text-neutral-500">{s.description}</p>}
                          <p className="mt-1 text-sm font-semibold">{formatINR(s.price)}</p>
                        </div>
                        <ButtonLink href={`/s/${b.slug}/book?service=${s.id}`} variant="outline" size="sm">
                          Book
                        </ButtonLink>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {staff.length > 0 && (
            <section>
              <h2 className="mb-4 text-2xl font-bold">Team</h2>
              <div className="flex flex-wrap gap-6">
                {staff.map((m) => (
                  <div key={m.id} className="w-24 text-center">
                    <div className="mx-auto grid h-20 w-20 place-items-center rounded-full text-2xl font-bold text-white" style={{ background: m.color }}>
                      {m.name[0]}
                    </div>
                    <p className="mt-2 text-sm font-semibold">{m.name}</p>
                    {m.title && <p className="text-xs text-neutral-500">{m.title}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-4 text-2xl font-bold">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-neutral-500">No reviews yet.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {reviews.map((r) => (
                  <Card key={r.id} className="p-4">
                    <Stars rating={r.rating} />
                    {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                    <p className="mt-2 text-xs text-neutral-500">Verified customer · {formatDate(r.created_at, { day: "numeric", month: "short", year: "numeric" })}</p>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {b.description && (
            <section>
              <h2 className="mb-4 text-2xl font-bold">About</h2>
              <p className="whitespace-pre-line text-neutral-700">{b.description}</p>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <h2 className="text-xl font-bold">{b.name}</h2>
            {rating && (
              <p className="mt-1 text-sm">
                <strong>{rating.toFixed(1)}</strong> <Stars rating={rating} /> ({reviews.length})
              </p>
            )}
            <ButtonLink href={`/s/${b.slug}/book`} size="lg" className="mt-5 w-full">
              Book now
            </ButtonLink>
            <div className="mt-6 space-y-3 text-sm">
              <p className="flex gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-neutral-400" />
                {[b.address, b.area, b.city, b.pincode].filter(Boolean).join(", ")}
              </p>
              {b.phone && (
                <p className="flex gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-neutral-400" />
                  <a href={`tel:${b.phone}`}>{b.phone}</a>
                </p>
              )}
            </div>
            <div className="mt-6 border-t border-neutral-200 pt-4">
              <p className="mb-2 text-sm font-semibold">Opening times</p>
              <dl className="space-y-1 text-sm">
                {opening.map((o) => (
                  <div key={o.day} className="flex justify-between">
                    <dt className="text-neutral-600">{o.day}</dt>
                    <dd className={o.text === "Closed" ? "text-neutral-400" : ""}>{o.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <a
              className="mt-4 block text-sm font-semibold text-brand-700"
              target="_blank"
              rel="noreferrer"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.name, b.address, b.area, b.city].filter(Boolean).join(", "))}`}
            >
              Get directions →
            </a>
          </Card>
        </aside>
      </div>
    </div>
  );
}
