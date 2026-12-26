/** Glamora's subscription plans. Keep limits in step with supabase/migrations/20261232000000_plans_rewards_off.sql. */
import type { Business } from "./types";

export type PlanId = "starter" | "pro";
export type BillingPeriod = "monthly" | "yearly";

/** Dashboard features that only Pro includes. */
export type ProFeature = "cash" | "inventory" | "staff-pay" | "reports" | "offers" | "payments" | "whatsapp" | "weekly-summary";

/** Prices are in INR and are what the salon pays. Yearly is ten months' price (two months free). */
export const PLANS = {
  starter: {
    name: "Glamora Starter",
    monthly: 499,
    yearly: 4999,
    staffLimit: 3,
    features: [
      "Up to 3 staff",
      "Unlimited appointments & clients",
      "Online booking page + marketplace listing",
      "Calendar, walk-ins, working hours & time off",
      "Client records, reviews & GST invoices",
      "Email confirmations & reminders",
    ],
  },
  pro: {
    name: "Glamora Pro",
    monthly: 999,
    yearly: 9999,
    staffLimit: 15,
    features: [
      "Up to 15 staff",
      "Everything in Starter",
      "WhatsApp confirmations & reminders (fair use)",
      "Cash close, expenses, inventory & staff pay",
      "Sales reports & weekly summary",
      "Offers and online booking payments",
    ],
  },
} as const;

export const PLAN_IDS: PlanId[] = ["starter", "pro"];

/** Launch offer: Pro at this monthly price for the first salons, for this many monthly charges. */
export const FOUNDING_OFFER = { monthly: 699, months: 12, salons: 50 } as const;

type PlanState = Pick<Business, "subscription_status" | "plan">;

/** A free trial includes everything, so only a paid (or lapsed) subscription is limited by its plan. */
export function effectivePlan(b: PlanState): PlanId {
  if (b.subscription_status === "trialing") return "pro";
  return b.plan === "starter" ? "starter" : "pro";
}

export function hasFeature(b: PlanState, _feature: ProFeature): boolean {
  return effectivePlan(b) === "pro";
}

export function staffLimit(b: PlanState): number {
  return PLANS[effectivePlan(b)].staffLimit;
}

/** What one paying salon adds to monthly recurring revenue. */
export function monthlyRevenue(plan: PlanId, period: BillingPeriod, founding: boolean): number {
  if (period === "yearly") return Math.round(PLANS[plan].yearly / 12);
  return founding ? FOUNDING_OFFER.monthly : PLANS[plan].monthly;
}
