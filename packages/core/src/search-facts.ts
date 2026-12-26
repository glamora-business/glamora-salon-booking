import type { SalonSearchResult } from "./types";

/** Who a salon serves. A salon for everyone matches every audience filter. */
export const AUDIENCES = ["everyone", "women", "men"] as const;
export type Audience = (typeof AUDIENCES)[number];

export interface SalonFacts {
  audience: Audience;
  open_now: boolean;
}

/** Only the audiences a visitor can filter by; anything else (including "everyone") means no filter. */
export function parseAudienceFilter(value: unknown): "women" | "men" | null {
  return value === "women" || value === "men" ? value : null;
}

/** Owner-supplied value from a form; anything unknown falls back to everyone. */
export function normalizeAudience(value: unknown): Audience {
  return (AUDIENCES as readonly unknown[]).includes(value) ? (value as Audience) : "everyone";
}

/**
 * Keeps salons that are open now and/or serve the audience. Salons with no facts (for example before the
 * migration is applied) are kept when no fact filter is active and dropped when one is, so a filter never lies.
 */
export function applyFactFilters(
  salons: SalonSearchResult[],
  facts: ReadonlyMap<string, SalonFacts>,
  { open, audience }: { open?: boolean; audience?: "women" | "men" | null },
): SalonSearchResult[] {
  if (!open && !audience) return salons;
  return salons.filter((s) => {
    const f = facts.get(s.id);
    if (!f) return false;
    if (open && !f.open_now) return false;
    if (audience && f.audience !== "everyone" && f.audience !== audience) return false;
    return true;
  });
}
