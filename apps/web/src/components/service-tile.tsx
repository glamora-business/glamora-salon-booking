import Image from "next/image";
import Link from "next/link";

/** Image card for a popular service. Links to the existing search with the service as the query. */
export function ServiceTile({ query, label, image, alt }: { query: string; label: string; image: string; alt: string }) {
  return (
    <Link
      href={`/search?q=${encodeURIComponent(query)}`}
      className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100 shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-lg"
    >
      <Image
        src={image}
        alt={alt}
        fill
        sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#38283b]/80 via-[#38283b]/10 to-transparent" aria-hidden />
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between p-3.5 text-white sm:p-4">
        <span className="text-base font-semibold sm:text-lg">{label}</span>
        <span
          aria-hidden
          className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-transform group-hover:translate-x-0.5"
        >
          →
        </span>
      </span>
    </Link>
  );
}
