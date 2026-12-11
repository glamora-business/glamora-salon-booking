import type { SalonSearchResult } from "@app/core";

export const SORTS = [
  { value: "", label: "Recommended" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
] as const;

export const RATINGS = [
  { value: "", label: "Any rating" },
  { value: "4.5", label: "4.5 and up" },
  { value: "4", label: "4 and up" },
  { value: "3", label: "3 and up" },
];

export const PRICES = [
  { value: "", label: "Any price" },
  { value: "500", label: "Up to ₹500" },
  { value: "1000", label: "Up to ₹1,000" },
  { value: "2500", label: "Up to ₹2,500" },
];

export type SearchFilters = { sort?: string; rating?: string; price?: string };

/** Filters and sorts already-fetched results. All inputs come from the URL, so every combination is shareable. */
export function applyFilters(salons: SalonSearchResult[], { sort, rating, price }: SearchFilters) {
  const minRating = Number(rating);
  const maxPrice = Number(price);
  let out = salons;
  if (minRating > 0) out = out.filter((s) => (s.rating ?? 0) >= minRating);
  // `min_price` is the cheapest service, so "up to" keeps salons that have something at or below the limit.
  if (maxPrice > 0) out = out.filter((s) => s.min_price != null && s.min_price <= maxPrice);

  if (sort === "rating") out = [...out].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.review_count - a.review_count);
  else if (sort === "price_asc") out = [...out].sort((a, b) => (a.min_price ?? Number.POSITIVE_INFINITY) - (b.min_price ?? Number.POSITIVE_INFINITY));
  else if (sort === "price_desc") out = [...out].sort((a, b) => (b.min_price ?? -1) - (a.min_price ?? -1));
  return out;
}
