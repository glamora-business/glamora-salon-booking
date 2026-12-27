import { formatClock, formatDate, formatDuration, formatINR, istDateString, WEEKDAYS, whatsappChatUrl } from "@app/core";
import { getSalonBySlug } from "@app/db";
import { CalendarOff, MapPin, MessageCircle, Phone, ShieldCheck, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Gallery } from "@/components/gallery";
import { JsonLd } from "@/components/json-ld";
import { SalonCover } from "@/components/salon-card";
import { RatingBreakdown } from "@/components/rating-breakdown";
import { ButtonLink, Card, Stars } from "@/components/ui";
import { FavouriteButton } from "@/components/favourite-button";
import { getT } from "@/i18n/server";
import { getFavouriteState } from "@/lib/favourites";
import { absoluteUrl, citySlug } from "@/lib/seo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { MobileBookBar } from "./mobile-book-bar";
import { PackageBuyButton } from "./package-buy-button";
import { SectionTabs } from "./section-tabs";

type Props = { params: Promise<{ slug: string }> };

// Cached per request so generateMetadata and the page share one database round trip.
const load = cache(async (slug: string) => {
  if (!isSupabaseConfigured()) return null;
  return getSalonBySlug(await createClient(), slug);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const salon = await load((await params).slug);
  if (!salon) return { title: "Salon not found" };
  const b = salon.business;
  return {
    title: `${b.name} — ${b.category} in ${b.area ? `${b.area}, ` : ""}${b.city}`,
    description: b.description ?? undefined,
    alternates: { canonical: `/s/${b.slug}` },
    openGraph: { type: "website", title: b.name, description: b.description ?? undefined },
    twitter: { card: "summary_large_image", title: b.name, description: b.description ?? undefined },
  };
}

export default async function SalonPage({ params }: Props) {
  const { slug } = await params;
  const salon = await load(slug);
  if (!salon) notFound();
  const { business: b, services, categories, staff, hours, reviews, rating, photos, reviewStats } = salon;
  const hasCoords = b.latitude != null && b.longitude != null;
  const lat = Number(b.latitude);
  const lng = Number(b.longitude);
  const supabase = await createClient();
  // Independent lookups run together instead of one after another.
  const [t, favourites, { data: closureRows }, { data: packageRows }] = await Promise.all([
    getT(),
    getFavouriteState(),
    // Upcoming closed days. Ignored when the table does not exist yet (migration not applied).
    supabase.from("business_closures").select("starts_on, ends_on, reason").eq("business_id", b.id).gte("ends_on", istDateString()).order("starts_on").limit(3),
    // Active packages and memberships. Empty when the table does not exist yet (migration not applied).
    supabase
      .from("packages")
      .select("id, kind, name, description, price, service_id, sessions, discount_percent, validity_days")
      .eq("business_id", b.id)
      .eq("is_active", true)
      .order("price"),
  ]);
  const whatsapp = whatsappChatUrl(b.phone, t("salon.whatsappMessage", { name: b.name }));
  const packages = (packageRows ?? []) as {
    id: string;
    kind: "sessions" | "membership";
    name: string;
    description: string | null;
    price: number;
    service_id: string | null;
    sessions: number | null;
    discount_percent: number | null;
    validity_days: number;
  }[];
  const closures = (closureRows ?? []) as { starts_on: string; ends_on: string; reason: string | null }[];
  const closedLabel = (c: { starts_on: string; ends_on: string }) => {
    const d = (x: string) => formatDate(`${x}T00:00:00+05:30`, { day: "numeric", month: "short" });
    return c.starts_on === c.ends_on ? d(c.starts_on) : `${d(c.starts_on)} – ${d(c.ends_on)}`;
  };
  // Exact coordinates when the salon saved them, otherwise a search by name and address.
  const directionsUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.name, b.address, b.area, b.city].filter(Boolean).join(", "))}`;

  // Opening hours = earliest start / latest end across the team, per weekday.
  const opening = WEEKDAYS.map((day, i) => {
    const rows = hours.filter((h) => h.weekday === i);
    if (!rows.length) return { day, text: t("salon.closed"), closed: true };
    const start = rows.map((r) => r.start_time).sort()[0];
    const end = rows.map((r) => r.end_time).sort().at(-1)!;
    return { day, text: `${formatClock(start)} – ${formatClock(end)}`, closed: false };
  });

  const grouped = [
    ...categories.map((c) => ({ name: c.name, items: services.filter((s) => s.category_id === c.id && s.online_booking) })),
    { name: t("salon.other"), items: services.filter((s) => !s.category_id && s.online_booking) },
  ].filter((g) => g.items.length);
  const bookable = grouped.flatMap((g) => g.items);
  const fromPrice = bookable.length ? Math.min(...bookable.map((s) => s.price)) : null;
  const tabs = [
    { id: "services", label: t("salon.services") },
    ...(photos.length ? [{ id: "photos", label: t("salon.photos") }] : []),
    ...(staff.length ? [{ id: "team", label: t("salon.team") }] : []),
    { id: "reviews", label: t("salon.reviews") },
    { id: "about", label: t("salon.about") },
  ];

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: b.name,
    description: b.description ?? undefined,
    url: absoluteUrl(`/s/${b.slug}`),
    image: photos.length ? photos.slice(0, 6).map((p) => p.url) : (b.cover_url ?? undefined),
    telephone: b.phone ?? undefined,
    ...(hasCoords ? { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lng } } : {}),
    priceRange: fromPrice != null ? `From ${formatINR(fromPrice)}` : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: b.address ?? undefined,
      addressLocality: b.area ? `${b.area}, ${b.city}` : b.city,
      postalCode: b.pincode ?? undefined,
      addressCountry: "IN",
    },
    // Only publish a rating when real reviews exist; fake or empty ratings violate search guidelines.
    ...(rating && reviewStats.count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(rating.toFixed(1)), reviewCount: reviewStats.count, bestRating: 5, worstRating: 1 } } : {}),
  };
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: b.city, item: absoluteUrl(`/salons/${citySlug(b.city)}`) },
      { "@type": "ListItem", position: 3, name: b.name, item: absoluteUrl(`/s/${b.slug}`) },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 sm:px-6 sm:pt-6 lg:px-8 lg:pb-6">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbs} />
      {/* Phones: full-bleed photo first, then the name (Fresha's order). */}
      <div className="flex flex-col">
      <div className="mb-3 hidden truncate text-sm text-neutral-500 sm:mb-4 sm:block">
        <Link href="/" className="hover:text-brand-700">{t("nav.home")}</Link> · <Link href={`/salons/${citySlug(b.city)}`} className="hover:text-brand-700">{b.city}</Link> · {b.name}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3 sm:mt-0">
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">{b.name}</h1>
        <FavouriteButton businessId={b.id} saved={favourites.ids.has(b.id)} signedIn={favourites.signedIn} variant="pill" className="shrink-0" />
      </div>
      {closures.length > 0 && (
        <div role="status" className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          <CalendarOff className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>{t("salon.closedNotice")}</strong> {closures.map((c) => `${closedLabel(c)}${c.reason ? ` (${c.reason})` : ""}`).join(", ")}
          </p>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {rating ? (
          <span className="flex items-center gap-1">
            <strong>{rating.toFixed(1)}</strong> <Stars rating={rating} /> <span className="text-neutral-500">({reviewStats.count})</span>
          </span>
        ) : (
          <span className="text-neutral-500">{t("salon.new")}</span>
        )}
        <span className="text-neutral-300">•</span>
        <span className="text-neutral-600">{b.category}</span>
        <span className="text-neutral-300">•</span>
        <span className="text-neutral-600">{[b.address, b.area, b.city].filter(Boolean).join(", ")}</span>
      </div>

      <div className="order-first -mx-4 aspect-[7/5] overflow-hidden bg-neutral-100 sm:order-none sm:mx-0 sm:mt-6 sm:aspect-[2/1] sm:rounded-3xl sm:shadow-lg sm:ring-1 sm:ring-black/5 lg:aspect-[21/9]">
        <SalonCover name={b.name} url={b.cover_url} category={b.category} priority sizes="(min-width: 1024px) 70vw, 100vw" />
      </div>
      </div>

      <SectionTabs sections={tabs} />

      <div className="mt-6 grid gap-10 sm:mt-10 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-10 sm:space-y-12">
          <section id="services" className="scroll-mt-36">
            <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t("salon.services")}</h2>
            {grouped.length === 0 && <p className="text-neutral-500">{t("salon.noServices")}</p>}
            {grouped.length > 1 && (
              <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
                {grouped.map((g, i) => (
                  <a key={g.name} href={`#cat-${i}`} className="shrink-0 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium transition-colors hover:border-brand-300 hover:text-brand-700">
                    {g.name}
                  </a>
                ))}
              </div>
            )}
            <div className="space-y-8">
              {grouped.map((g, i) => (
                <div key={g.name} id={`cat-${i}`} className="scroll-mt-36">
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">{g.name}</h3>
                  <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                    {g.items.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-neutral-50 sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{s.name}</p>
                          <p className="text-sm text-neutral-500">{formatDuration(s.duration_min)}</p>
                          {s.description && <p className="mt-1 line-clamp-2 text-sm text-neutral-500 sm:line-clamp-none">{s.description}</p>}
                          <p className="mt-1 text-sm font-semibold">{formatINR(s.price)}</p>
                        </div>
                        <ButtonLink href={`/s/${b.slug}/book?service=${s.id}`} variant="outline" size="sm" className="shrink-0">
                          {t("salon.book")}
                        </ButtonLink>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {packages.length > 0 && (
            <section id="packages" className="scroll-mt-36">
              <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t("pkg.title")}</h2>
              <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                {packages.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 p-4 sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-sm text-neutral-600">
                        {p.kind === "sessions"
                          ? t("pkg.sessions", { n: p.sessions ?? 0, service: services.find((s) => s.id === p.service_id)?.name ?? "" })
                          : t("pkg.membership", { percent: p.discount_percent ?? 0, days: p.validity_days })}
                      </p>
                      <p className="text-xs text-neutral-500">{t("pkg.valid", { days: p.validity_days })}</p>
                      {p.description && <p className="mt-1 text-sm text-neutral-500">{p.description}</p>}
                    </div>
                    <PackageBuyButton packageId={p.id} price={Number(p.price)} loggedIn={favourites.signedIn} loginHref={`/login?next=/s/${b.slug}`} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {photos.length > 0 && (
            <section id="photos" className="scroll-mt-36">
              <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t("salon.photos")}</h2>
              <Gallery photos={photos} name={b.name} />
            </section>
          )}

          {staff.length > 0 && (
            <section id="team" className="scroll-mt-36">
              <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t("salon.team")}</h2>
              <div className="no-scrollbar scroll-snap-x -mx-4 flex scroll-px-4 gap-4 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:gap-6 sm:px-0">
                {staff.map((m) => (
                  <div key={m.id} className="w-24 shrink-0 text-center">
                    <div className="mx-auto grid h-20 w-20 place-items-center rounded-full text-2xl font-bold text-white" style={{ background: m.color }}>
                      {m.name[0]}
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold">{m.name}</p>
                    {m.title && <p className="text-xs text-neutral-500">{m.title}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section id="reviews" className="scroll-mt-36">
            <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t("salon.reviews")}</h2>
            {reviews.length === 0 ? (
              <p className="text-neutral-500">{t("salon.noReviews")}</p>
            ) : (
              <>
              <RatingBreakdown stats={reviewStats} label={(n) => t("salon.reviewCount", { n })} />
              <div className="grid gap-4 sm:grid-cols-2">
                {reviews.map((r) => (
                  <Card key={r.id} className="p-4">
                    <Stars rating={r.rating} />
                    {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                    {r.photos && r.photos.length > 0 && <Gallery compact photos={r.photos.map((url, i) => ({ id: `${r.id}-${i}`, url }))} name={b.name} />}
                    {r.owner_reply && (
                      <div className="mt-3 rounded-xl bg-neutral-50 p-3 text-sm">
                        <p className="text-xs font-semibold text-neutral-600">{t("salon.ownerReply", { name: b.name })}</p>
                        <p className="mt-1 whitespace-pre-line text-neutral-700">{r.owner_reply}</p>
                      </div>
                    )}
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 font-medium text-green-700">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {t("salon.verifiedVisit")}
                      </span>
                      {formatDate(r.created_at, { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </Card>
                ))}
              </div>
              </>
            )}
          </section>

          <section id="about" className="scroll-mt-36">
            <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t("salon.about")}</h2>
            {b.description ? (
              <p className="whitespace-pre-line text-neutral-700">{b.description}</p>
            ) : (
              <p className="text-neutral-500">{[b.address, b.area, b.city].filter(Boolean).join(", ")}</p>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-40 lg:self-start">
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-bold">{b.name}</h2>
            {rating && (
              <p className="mt-1 text-sm">
                <strong>{rating.toFixed(1)}</strong> <Stars rating={rating} /> ({reviewStats.count})
              </p>
            )}
            {/* Wrapper carries `hidden`: the button's own inline-flex would override it. */}
            <div className="mt-5 hidden lg:block">
              {bookable.length ? (
                <ButtonLink href={`/s/${b.slug}/book`} size="lg" className="w-full">
                  {t("salon.bookNow")}
                </ButtonLink>
              ) : (
                <p className="rounded-xl bg-neutral-100 px-4 py-3 text-center text-sm font-medium text-neutral-600">{t("salon.noServices")}</p>
              )}
            </div>
            {hasCoords && (
              <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200">
                <iframe
                  title={t("salon.mapTitle", { name: b.name })}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-44 w-full"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.005}%2C${lat - 0.003}%2C${lng + 0.005}%2C${lat + 0.003}&layer=mapnik&marker=${lat}%2C${lng}`}
                />
              </div>
            )}
            <div className="mt-6 space-y-3 text-sm">
              <p className="flex gap-2 break-words">
                <MapPin className="h-4 w-4 shrink-0 text-neutral-400" />
                {[b.address, b.area, b.city, b.pincode].filter(Boolean).join(", ")}
              </p>
              {b.phone && (
                <p className="flex gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-neutral-400" />
                  <a href={`tel:${b.phone}`}>{b.phone}</a>
                </p>
              )}
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-medium text-emerald-800 transition hover:bg-emerald-100">
                  <MessageCircle className="h-4 w-4" aria-hidden />
                  {t("salon.whatsapp")}
                </a>
              )}
              {b.google_review_url && (
                <a href={b.google_review_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 font-medium text-amber-900 transition hover:bg-amber-100">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden />
                  {t("salon.googleReview")}
                </a>
              )}
            </div>
            <div className="mt-6 border-t border-neutral-200 pt-4">
              <p className="mb-2 text-sm font-semibold">{t("salon.hours")}</p>
              <dl className="space-y-1 text-sm">
                {opening.map((o) => (
                  <div key={o.day} className="flex justify-between">
                    <dt className="text-neutral-600">{o.day}</dt>
                    <dd className={o.closed ? "text-neutral-400" : ""}>{o.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <a
              className="mt-4 block text-sm font-semibold text-brand-700"
              target="_blank"
              rel="noreferrer"
              href={directionsUrl}
            >
              {t("salon.directions")} →
            </a>
          </Card>
        </aside>
      </div>

      {/* Phones and tablets: keep "Book now" in reach, with Share and Directions beside it. */}
      <MobileBookBar
        name={b.name}
        bookHref={bookable.length ? `/s/${b.slug}/book` : null}
        shareUrl={absoluteUrl(`/s/${b.slug}`)}
        directionsUrl={directionsUrl}
        summary={bookable.length ? t("salon.servicesAvailable", { n: bookable.length }) : t("salon.noServices")}
        priceFrom={fromPrice != null ? t("salon.from", { price: formatINR(fromPrice) }) : null}
      />
    </div>
  );
}
