/** Stock levels and signed stock changes. */
export const STOCK_REASONS = ["purchase", "used", "damaged", "adjustment"] as const;
export type StockReason = (typeof STOCK_REASONS)[number];
export type StockLevel = "out" | "low" | "ok";

const cents = (v: number | string | null | undefined) => Math.round(Number(v ?? 0) * 100);

/** "out" at zero, "low" at or below the alert level (when one is set), otherwise "ok". */
export function stockLevel(quantity: number | string, lowAt: number | string): StockLevel {
  const q = cents(quantity);
  const low = cents(lowAt);
  if (q <= 0) return "out";
  return low > 0 && q <= low ? "low" : "ok";
}

/**
 * The signed change to send to the database. Purchases add, used and damaged remove, and a count correction
 * takes the new total and returns the difference from the current quantity.
 */
export function stockChange(reason: StockReason, amount: number, current: number): number {
  const a = Math.round(amount * 100);
  const c = Math.round(current * 100);
  if (reason === "purchase") return a / 100;
  if (reason === "adjustment") return (a - c) / 100;
  return -a / 100;
}

export function isStockReason(v: unknown): v is StockReason {
  return typeof v === "string" && (STOCK_REASONS as readonly string[]).includes(v);
}
