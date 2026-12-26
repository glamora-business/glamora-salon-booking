export const MAX_SERVICES_PER_BOOKING = 5;

type Bookable = { id: string; name: string; price: number | string; duration_min: number };

/** Adds the service when it is not selected, removes it when it is, and never goes over the limit. Order is kept. */
export function toggleService(ids: readonly string[], id: string, max: number = MAX_SERVICES_PER_BOOKING): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  return ids.length >= max ? [...ids] : [...ids, id];
}

/** Reads `?service=a,b` into a clean list: no blanks, no repeats, at most the limit. */
export function parseServiceIds(value: string | null | undefined, max: number = MAX_SERVICES_PER_BOOKING): string[] {
  const out: string[] = [];
  for (const part of String(value ?? "").split(",")) {
    const id = part.trim();
    if (id && !out.includes(id)) out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

/** One line for the booking summary: names joined, durations and prices added up. */
export function combineServices<T extends Bookable>(services: readonly T[]): { name: string; price: number; duration_min: number; count: number } {
  return {
    name: services.map((s) => s.name).join(" + "),
    price: services.reduce((sum, s) => sum + Number(s.price), 0),
    duration_min: services.reduce((sum, s) => sum + s.duration_min, 0),
    count: services.length,
  };
}
