import type { SalonSearchResult } from "@app/core";

// `label` is a translation key (see i18n/messages) so the filter bar follows the selected language.
export const SORTS = [
  { value: "", label: "filter.sort.recommended" },
  { value: "nearest", label: "filter.sort.nearest" },
  { value: "rating", label: "filter.sort.rating" },
  { value: "price_asc", label: "filter.sort.priceAsc" },
  { value: "price_desc", label: "filter.sort.priceDesc" },
] as const;

export const RATINGS = [
  { value: "", label: "filter.rating.any" },
  { value: "4.5", label: "filter.rating.45" },
  { value: "4", label: "filter.rating.4" },
  { value: "3", label: "filter.rating.3" },
];

export const PRICES = [
  { value: "", label: "filter.price.any" },
  { value: "500", label: "filter.price.500" },
  { value: "1000", label: "filter.price.1000" },
  { value: "2500", label: "filter.price.2500" },
];

export const AUDIENCE_FILTERS = [
  { value: "", label: "filter.for.any" },
  { value: "women", label: "filter.for.women" },
  { value: "men", label: "filter.for.men" },
];

export type SearchFilters = { sort?: string; rating?: string; price?: string; open?: string; for?: string };

/** Filters and sorts already-fetched results. All inputs come from the URL, so every combination is shareable. */
export function applyFilters(salons: SalonSearchResult[], { sort, rating, price }: Pick<SearchFilters, "sort" | "rating" | "price">) {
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
