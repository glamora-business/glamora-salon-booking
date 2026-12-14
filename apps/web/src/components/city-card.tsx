import { citySlug } from "@/lib/seo";
import { ArrowUpRight, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const tints = ["bg-lavender", "bg-ivory", "bg-brand-50", "bg-beige/40"];

/** Cities that have a local landmark photo in public/images/cities. Others get a soft tinted card. */
const photos: Record<string, string> = {
  Delhi: "/images/cities/delhi.webp",
  Mumbai: "/images/cities/mumbai.webp",
  Kolkata: "/images/cities/kolkata.webp",
  Jaipur: "/images/cities/jaipur.webp",
  Bengaluru: "/images/cities/bengaluru.webp",
  Hyderabad: "/images/cities/hyderabad.webp",
  Pune: "/images/cities/pune.webp",
  Chennai: "/images/cities/chennai.webp",
};

/** City shortcut that opens the existing search filtered by city. */
export function CityCard({ city, label, cta, index }: { city: string; label: string; cta: string; index: number }) {
  const photo = photos[city];
  return (
    <Link
      href={`/salons/${citySlug(city)}`}
      className={`group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl p-4 ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:aspect-[4/4.4] sm:p-5 ${photo ? "bg-neutral-900" : tints[index % tints.length]}`}
    >
      {photo ? (
        <>
          <Image src={photo} alt="" fill sizes="(min-width: 1024px) 22vw, 46vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-t from-[#38283b]/85 via-[#38283b]/15 to-transparent" aria-hidden />
        </>
      ) : (
        <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white text-brand-700 shadow-sm">
          <MapPin className="h-4 w-4" aria-hidden />
        </span>
      )}
      <span className="relative block">
        <span className={`block font-heading text-lg font-bold sm:text-xl ${photo ? "text-white" : "text-neutral-950"}`}>{city}</span>
        <span className={`mt-0.5 flex items-center gap-1 text-sm font-medium ${photo ? "text-white/85" : "text-neutral-600 group-hover:text-brand-700"}`}>
          {cta}
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </span>
      </span>
      <span className="sr-only">{label}</span>
    </Link>
  );
}
