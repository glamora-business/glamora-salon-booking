import { formatDuration, formatINR } from "@app/core";
import { getSalonBySlug } from "@app/db";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Stars } from "@/components/ui";
import { absoluteUrl } from "@/lib/seo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };

// A salon's own website frames this page, so it must never be indexed as a page of its own.
export const metadata: Metadata = { title: "Book online", robots: { index: false, follow: false } };

export default async function EmbedPage({ params }: Props) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) notFound();
  const salon = await getSalonBySlug(await createClient(), slug);
  if (!salon) notFound();
  const { business: b, services, rating, reviewStats } = salon;
  const shown = services.filter((s) => s.online_booking).slice(0, 5);
  const bookUrl = absoluteUrl(`/s/${b.slug}/book`);

  return (
    <main className="mx-auto max-w-md p-3">
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <p className="text-lg font-bold leading-tight">{b.name}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-neutral-500">
          {rating ? (
            <>
              <strong className="text-neutral-900">{rating.toFixed(1)}</strong> <Stars rating={rating} /> ({reviewStats.count}) ·{" "}
            </>
          ) : null}
          {[b.area, b.city].filter(Boolean).join(", ")}
        </p>
        <ul className="mt-3 divide-y divide-neutral-100">
          {shown.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.name}</span>
                <span className="text-xs text-neutral-500">{formatDuration(s.duration_min)}</span>
              </span>
              <span className="shrink-0 font-semibold">{formatINR(s.price)}</span>
            </li>
          ))}
        </ul>
        <a
          href={bookUrl}
          target="_blank"
          rel="noopener"
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-[0.99]"
        >
          Book now
        </a>
        <p className="mt-2 text-center text-[11px] text-neutral-400">
          Powered by{" "}
          <a href={absoluteUrl("/")} target="_blank" rel="noopener" className="underline">
            Glamora
          </a>
        </p>
      </div>
    </main>
  );
}
