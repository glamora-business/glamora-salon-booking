import { formatINR, type SalonSearchResult } from "@app/core";
import Link from "next/link";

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
      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100">
        <SalonCover name={salon.name} url={salon.cover_url} className="transition-transform duration-300 group-hover:scale-105" />
      </div>
      <div className="mt-3">
        <h3 className="font-semibold leading-tight">{salon.name}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm">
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
        <p className="text-sm text-neutral-500">
          {[salon.area, salon.city].filter(Boolean).join(", ")}
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          {salon.category}
          {salon.min_price != null && <> · from {formatINR(salon.min_price)}</>}
        </p>
      </div>
    </Link>
  );
}
