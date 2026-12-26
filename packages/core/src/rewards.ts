/** Keep in step with supabase/migrations/20261215000000_rewards.sql. */
/** Off until launch; the database side is switched off in 20261227000000_plans_rewards_off.sql. */
export const REWARDS_ENABLED: boolean = false;
export const REWARD_AMOUNT_INR = 100;
export const REWARD_MIN_SPEND_INR = 300;
export const LOYALTY_EVERY = 5;

export type RewardKind = "referral_friend" | "referral_referrer" | "loyalty";

export interface LoyaltyProgress {
  completed: number;
  /** Completed bookings towards the next reward, 0 to LOYALTY_EVERY - 1. */
  inCycle: number;
  /** Bookings still needed for the next reward. */
  remaining: number;
}

export function loyaltyProgress(completed: number, every: number = LOYALTY_EVERY): LoyaltyProgress {
  const done = Math.max(0, Math.floor(completed));
  const inCycle = done % every;
  return { completed: done, inCycle, remaining: every - inCycle };
}

/** Personal sign-up link carrying the referral code. */
export function referralLink(siteUrl: string, code: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/signup?ref=${encodeURIComponent(code)}`;
}

/** Referral codes are letters and digits only; anything else is rejected before it reaches the database. */
export function normalizeReferralCode(input: string | null | undefined): string | null {
  const code = (input ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{4,20}$/.test(code) ? code : null;
}
