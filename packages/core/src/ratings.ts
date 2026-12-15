export interface RatingStats {
  count: number;
  /** Average rounded to one decimal, or null when there are no reviews. */
  average: number | null;
  /** counts[0] is the number of 1-star reviews, counts[4] the number of 5-star reviews. */
  counts: [number, number, number, number, number];
}

/** Summarises 1-5 star ratings. Values outside 1-5 are ignored. */
export function ratingStats(ratings: number[]): RatingStats {
  const counts: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  let total = 0;
  let count = 0;
  for (const r of ratings) {
    const n = Math.round(r);
    if (!Number.isFinite(r) || n < 1 || n > 5) continue;
    counts[n - 1] += 1;
    total += n;
    count += 1;
  }
  return { count, average: count ? Math.round((total / count) * 10) / 10 : null, counts };
}
