import Image from "next/image";
import Link from "next/link";

/** Photo tile for a popular service with the name underneath. Links to the existing search with the service as the query. */
export function ServiceTile({ query, label, image, alt }: { query: string; label: string; image: string; alt: string }) {
  return (
    <Link href={`/search?q=${encodeURIComponent(query)}`} className="group block text-center">
      <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100 shadow-sm ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg group-hover:ring-brand-300">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="(min-width: 1280px) 12vw, (min-width: 640px) 22vw, 46vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </span>
      <span className="mt-3 block text-sm font-semibold text-neutral-900 transition-colors group-hover:text-brand-700 sm:text-base">{label}</span>
    </Link>
  );
}
