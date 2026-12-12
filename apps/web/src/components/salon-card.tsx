import { formatINR, type SalonSearchResult } from "@app/core";
import Link from "next/link";

/** Two compact cards per row on phones, up to five on wide desktops. */
export const salonGrid =
  "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";

export function SalonCover({ name, url, className = "" }: { name: string; url: string | null; className?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div className={`grid h-full w-full place-items-center bg-gradient-to-br from-brand-200 via-pink-100 to-amber-100 ${className}`}>
      <span className="text-4xl font-black text-brand-700/40">{name.slice(0, 2).toUpperCase()}</span>
    </div>
  );
}

export function SalonCard({ salon }: { salon: SalonSearchResult }) {
  return (
    <Link href={`/s/${salon.slug}`} className="group block">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100 sm:rounded-2xl">
        <div className="relative h-full w-full">
          <SalonCover name={salon.name} url={salon.cover_url} className="transition-transform duration-300 group-hover:scale-105" />
          {salon.is_sponsored && (
            <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-neutral-700 shadow-sm">Sponsored</span>
          )}
        </div>
      </div>
      <div className="mt-2 min-w-0 sm:mt-3">
        <h3 className="line-clamp-1 text-sm font-semibold leading-tight sm:text-base">{salon.name}</h3>
        <p className="mt-1 flex items-center gap-1 text-xs sm:text-sm">
          {salon.rating ? (
            <>
              <span className="font-semibold">{Number(salon.rating).toFixed(1)}</span>
              <span className="text-amber-500">★</span>
              <span className="text-neutral-500">({salon.review_count})</span>
            </>
          ) : (
            <span className="text-neutral-500">New</span>
          )}
        </p>
        <p className="truncate text-xs text-neutral-500 sm:text-sm">
          {[salon.area, salon.city].filter(Boolean).join(", ")}
        </p>
        <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
          {salon.category}
          {salon.min_price != null && <> · from {formatINR(salon.min_price)}</>}
        </p>
      </div>
    </Link>
  );
}
