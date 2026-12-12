import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";

const tints = ["bg-lavender", "bg-ivory", "bg-brand-50", "bg-[#f3e8df]"];

/** City shortcut that opens the existing search filtered by city. */
export function CityCard({ city, label, cta, index }: { city: string; label: string; cta: string; index: number }) {
  return (
    <Link
      href={`/search?city=${encodeURIComponent(city)}`}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl p-4 ring-1 ring-black/5 transition-shadow hover:shadow-md sm:p-5 ${tints[index % tints.length]}`}
    >
      <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-brand-700 shadow-sm">
        <MapPin className="h-4 w-4" aria-hidden />
      </span>
      <span className="mt-8 block">
        <span className="block font-heading text-lg font-bold text-neutral-950 sm:text-xl">{city}</span>
        <span className="mt-0.5 flex items-center gap-1 text-sm font-medium text-neutral-600 group-hover:text-brand-700">
          {cta}
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </span>
      </span>
      <span className="sr-only">{label}</span>
    </Link>
  );
}
