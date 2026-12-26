/** Wallet credit, gift cards and packages. Keep in step with supabase/migrations/20261229000000_credits_packages_gift_cards.sql. */

export const GIFT_CARD_AMOUNTS = [500, 1000, 2000, 5000] as const;
export const GIFT_CARD_MESSAGE_MAX = 300;
/** Gift cards are valid for a year from purchase. */
export const GIFT_CARD_VALID_MONTHS = 12;
/** Codes avoid look-alike characters (no I, O, 0 or 1). */
const GIFT_CODE = /^[A-HJ-NP-Z2-9]{16}$/;

export function isGiftCardAmount(value: unknown): value is (typeof GIFT_CARD_AMOUNTS)[number] {
  return (GIFT_CARD_AMOUNTS as readonly unknown[]).includes(Number(value));
}

/** What a person types or pastes (any case, spaces, dashes) to the canonical 16 characters, or null. */
export function normalizeGiftCode(input: string | null | undefined): string | null {
  const code = (input ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return GIFT_CODE.test(code) ? code : null;
}

/** XXXX-XXXX-XXXX-XXXX, easier to read out and type. */
export function formatGiftCode(code: string): string {
  return code.replace(/(.{4})(?=.)/g, "$1-");
}

export type LedgerKind = "gift_card" | "referral_friend" | "referral_referrer" | "booking" | "booking_refund" | "adjustment";

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * How much wallet credit a booking uses, and what is still to pay online afterwards. Mirrors use_credit_on_booking:
 * credit never exceeds the booking total or the balance, and an online payment is never left under ₹1.
 */
export function applyCredit({ total, dueOnline, balance }: { total: number; dueOnline: number; balance: number }): { credit: number; dueOnline: number } {
  let credit = round2(Math.min(Math.max(total, 0), Math.max(balance, 0)));
  if (credit <= 0) return { credit: 0, dueOnline };
  let due = round2(Math.max(dueOnline - credit, 0));
  if (dueOnline > 0 && due > 0 && due < 1) {
    credit = round2(credit - (1 - due));
    due = 1;
    if (credit <= 0) return { credit: 0, dueOnline };
  }
  return { credit, dueOnline: due };
}

export interface PackageLike {
  kind: "sessions" | "membership";
  service_id: string | null;
  sessions_total: number;
  sessions_used: number;
  expires_at: string;
}

export const sessionsLeft = (p: Pick<PackageLike, "sessions_total" | "sessions_used">) => Math.max(0, p.sessions_total - p.sessions_used);

export type PackageState = "active" | "expired" | "used_up";

export function packageState(p: PackageLike, now: Date = new Date()): PackageState {
  if (new Date(p.expires_at).getTime() <= now.getTime()) return "expired";
  if (p.kind === "sessions" && sessionsLeft(p) === 0) return "used_up";
  return "active";
}

/** Package purchases that can pay for one visit to `serviceId` at `startsAt`. */
export function eligiblePackages<T extends PackageLike>(purchases: T[], serviceId: string, startsAt: string): T[] {
  const at = new Date(startsAt).getTime();
  return purchases.filter(
    (p) => p.kind === "sessions" && p.service_id === serviceId && sessionsLeft(p) > 0 && new Date(p.expires_at).getTime() >= at,
  );
}

/** Validity in whole days for display ("valid for 180 days"). */
export function daysLeft(expiresAt: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / 86_400_000));
}
