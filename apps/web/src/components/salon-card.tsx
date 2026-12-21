import { formatDistance, formatINR, type SalonSearchResult } from "@app/core";
import { MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { FavouriteState } from "@/lib/favourites";
import { FavouriteButton } from "./favourite-button";

/** Two compact cards per row on phones, up to five on wide desktops. */
export const salonGrid =
  "stagger-in grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";

/** Stock photo that matches the salon's category. Only used when the salon has not uploaded its own cover. */
export function categoryPhoto(category?: string | null) {
  const c = (category ?? "").toLowerCase();
  if (c.includes("barber")) return "/images/services/barbershop.webp";
  if (c.includes("nail")) return "/images/services/nail.webp";
  if (c.includes("spa") || c.includes("massage")) return "/images/services/massage.webp";
  if (c.includes("bridal")) return "/images/services/bridal.webp";
  if (c.includes("makeup")) return "/images/services/bridal.webp";
  if (c.includes("skin") || c.includes("facial")) return "/images/services/facial.webp";
  if (c.includes("hair")) return "/images/services/haircut.webp";
  return "/images/home/interior.webp";
}

const COVER_SIZES = "(min-width: 1536px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

/** Only Supabase Storage over https is allowed through the image optimiser (see next.config.ts). Anything else stays a plain image. */
function canOptimise(url: string) {
  try {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!base) return false;
    const u = new URL(url);
    const host = new URL(base);
    return u.protocol === "https:" && u.hostname === host.hostname && u.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

/**
 * Cover photo that fills its (sized) parent. Uses next/image so phones download a right-sized, modern-format file.
 * Pass `priority` for images visible without scrolling, which makes them load first (better LCP); the rest lazy-load.
 */
export function SalonCover({
  name,
  url,
  category,
  className = "",
  sizes = COVER_SIZES,
  priority = false,
}: {
  name: string;
  url: string | null;
  category?: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const src = url || categoryPhoto(category);
  const cls = `object-cover ${className}`;
  if (!url || canOptimise(url)) {
    return (
      <span className="relative block h-full w-full">
        <Image src={src} alt={name} fill sizes={sizes} priority={priority} className={cls} />
      </span>
    );
  }
  // Other hosts (for example a local Supabase) are not in the allow-list, so keep a plain lazy image.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} className={`h-full w-full ${cls}`} loading={priority ? "eager" : "lazy"} decoding="async" />;
}

export function SalonCard({ salon, favourites, distanceKm, priority = false }: { salon: SalonSearchResult; favourites?: FavouriteState; distanceKm?: number | null; priority?: boolean }) {
  const place = [salon.area, salon.city].filter(Boolean).join(", ");
  return (
    // The heart is a sibling of the link (a button inside a link is invalid HTML).
    <div className="relative">
    <Link href={`/s/${salon.slug}`} className="group block rounded-2xl focus-visible:outline-offset-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100 ring-1 ring-black/5 transition-shadow group-hover:shadow-lg">
        <SalonCover name={salon.name} url={salon.cover_url} category={salon.category} priority={priority} className="transition-transform duration-500 group-hover:scale-105" />
        {salon.is_sponsored && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 shadow-sm">Sponsored</span>
        )}
        {salon.rating ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-semibold text-neutral-900 shadow-sm">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />
            {Number(salon.rating).toFixed(1)}
            <span className="font-normal text-neutral-500">({salon.review_count})</span>
          </span>
        ) : null}
      </div>
      <div className="mt-3 min-w-0">
        <h3 className="line-clamp-1 text-base font-semibold leading-tight text-neutral-950 group-hover:text-brand-700">{salon.name}</h3>
        {place && (
          <p className="mt-1 flex items-center gap-1 text-sm text-neutral-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden />
            <span className="truncate">{place}</span>
            {distanceKm != null && <span className="shrink-0 font-medium text-brand-700">· {formatDistance(distanceKm)}</span>}
          </p>
        )}
        <p className="mt-1.5 flex items-center justify-between gap-2 text-sm">
          <span className="truncate rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700">{salon.category}</span>
          {salon.min_price != null && <span className="shrink-0 text-neutral-600">from <span className="font-semibold text-neutral-950">{formatINR(salon.min_price)}</span></span>}
          {salon.min_price == null && !salon.rating && <span className="shrink-0 text-xs text-neutral-500">New</span>}
        </p>
      </div>
    </Link>
    {favourites && (
      <FavouriteButton businessId={salon.id} saved={favourites.ids.has(salon.id)} signedIn={favourites.signedIn} className="absolute right-2.5 top-2.5" />
    )}
    </div>
  );
}
