import type { RatingStats } from "@app/core";
import { Star } from "lucide-react";

/** Average, star count and one bar per star level (5 down to 1). */
export function RatingBreakdown({ stats, label }: { stats: RatingStats; label: (n: number) => string }) {
  if (!stats.count || stats.average == null) return null;
  return (
    <div className="mb-5 grid items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:grid-cols-[160px_1fr] sm:gap-8 sm:p-5">
      <div className="text-center sm:text-left">
        <p className="font-heading text-4xl font-bold leading-none">{stats.average.toFixed(1)}</p>
        <div className="mt-2 flex justify-center gap-0.5 text-amber-500 sm:justify-start" aria-hidden>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className={`h-4 w-4 ${n <= Math.round(stats.average!) ? "fill-current" : "text-neutral-300"}`} />
          ))}
        </div>
        <p className="mt-1 text-sm text-neutral-500">{label(stats.count)}</p>
      </div>
      <ul className="space-y-1.5" aria-label="Rating distribution">
        {[5, 4, 3, 2, 1].map((star) => {
          const n = stats.counts[star - 1];
          const pct = Math.round((n / stats.count) * 100);
          return (
            <li key={star} className="flex items-center gap-3 text-sm">
              <span className="w-8 shrink-0 tabular-nums text-neutral-600">{star}★</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100" role="img" aria-label={`${star} stars: ${n} (${pct}%)`}>
                <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-8 shrink-0 text-right tabular-nums text-neutral-500">{n}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
