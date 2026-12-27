/** Keeps only salons that can actually be booked: search results carry a starting price only when a service exists. */
export function salonsWithServices<T extends { min_price: number | null }>(salons: T[]): T[] {
  return salons.filter((s) => s.min_price != null);
}
