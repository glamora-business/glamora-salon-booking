import { FOUNDING_OFFER, type BillingPeriod, type PlanId } from "@app/core";
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.razorpay.com/v1";

/** What an owner can buy. "founding" is the launch offer: Pro, monthly, at a lower price for a year. */
export type PlanOption = { plan: PlanId; period: BillingPeriod; founding: boolean };

// RAZORPAY_PLAN_ID is the original ₹999 monthly plan, so existing subscriptions keep mapping to Pro.
const PLAN_OPTIONS = {
  starter_monthly: { env: "RAZORPAY_PLAN_ID_STARTER_MONTHLY", plan: "starter", period: "monthly", founding: false },
  starter_yearly: { env: "RAZORPAY_PLAN_ID_STARTER_YEARLY", plan: "starter", period: "yearly", founding: false },
  pro_monthly: { env: "RAZORPAY_PLAN_ID", plan: "pro", period: "monthly", founding: false },
  pro_yearly: { env: "RAZORPAY_PLAN_ID_PRO_YEARLY", plan: "pro", period: "yearly", founding: false },
  founding: { env: "RAZORPAY_PLAN_ID_FOUNDING", plan: "pro", period: "monthly", founding: true },
} as const satisfies Record<string, PlanOption & { env: string }>;

export type PlanKey = keyof typeof PLAN_OPTIONS;

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === "string" && Object.hasOwn(PLAN_OPTIONS, value);
}

export function planOption(key: PlanKey) {
  return PLAN_OPTIONS[key];
}

export function razorpayPlanId(key: PlanKey): string | undefined {
  return process.env[PLAN_OPTIONS[key].env] || undefined;
}

/** Which of our plans a Razorpay plan id stands for, or null for one we do not know. */
export function optionForPlanId(planId: string | undefined): PlanOption | null {
  const key = (Object.keys(PLAN_OPTIONS) as PlanKey[]).find((k) => planId && razorpayPlanId(k) === planId);
  if (!key) return null;
  const { plan, period, founding } = PLAN_OPTIONS[key];
  return { plan, period, founding };
}

/** The business columns to set for a paid subscription. A founding salon stays marked as one. */
export function planColumns(planId: string | undefined) {
  const o = optionForPlanId(planId);
  if (!o) return {};
  return { plan: o.plan, billing_period: o.period, ...(o.founding ? { is_founding: true } : {}) };
}

export function isRazorpayConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && (Object.keys(PLAN_OPTIONS) as PlanKey[]).some((k) => razorpayPlanId(k)),
  );
}

async function rzp<T>(path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.description ?? `Razorpay error ${res.status}`);
  return json as T;
}

export interface RazorpaySubscription {
  id: string;
  plan_id?: string;
  status: "created" | "authenticated" | "active" | "pending" | "halted" | "cancelled" | "completed" | "expired";
  current_end: number | null;
  short_url?: string;
  notes?: Record<string, string>;
}

export function createSubscription(businessId: string, key: PlanKey) {
  const { period, founding } = PLAN_OPTIONS[key];
  // Up to 10 years of charges; the customer can cancel any time. The founding price ends after its offer months.
  const totalCount = founding ? FOUNDING_OFFER.months : period === "yearly" ? 10 : 120;
  return rzp<RazorpaySubscription>("/subscriptions", {
    plan_id: razorpayPlanId(key),
    total_count: totalCount,
    customer_notify: 1,
    notes: { business_id: businessId },
  });
}

export function getSubscription(id: string) {
  return rzp<RazorpaySubscription>(`/subscriptions/${id}`);
}

export function cancelSubscription(id: string) {
  return rzp<RazorpaySubscription>(`/subscriptions/${id}/cancel`, { cancel_at_cycle_end: 1 });
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Signature Razorpay Checkout returns after the first subscription payment. */
export function verifyCheckoutSignature(paymentId: string, subscriptionId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${paymentId}|${subscriptionId}`).digest("hex");
  return safeEqual(expected, signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

/** Map Razorpay subscription status to ours. */
export function toOurStatus(s: RazorpaySubscription["status"]) {
  switch (s) {
    case "active":
      return "active" as const;
    case "pending":
    case "halted":
      return "past_due" as const;
    case "cancelled":
    case "completed":
    case "expired":
      return "cancelled" as const;
    default:
      return null; // created / authenticated: payment not complete yet
  }
}

// ---------------------------------------------------------------- one-off payments (booking deposits)

/** Orders, checkout verification and refunds only need the API keys (no subscription plan). */
export function isPaymentsConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export function createOrder(params: { amountInr: number; receipt: string; notes?: Record<string, string> }) {
  return rzp<RazorpayOrder>("/orders", {
    amount: Math.round(params.amountInr * 100),
    currency: "INR",
    receipt: params.receipt.slice(0, 40),
    notes: params.notes,
  });
}

/** Signature Razorpay Checkout returns after a successful one-off payment. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

export function refundPayment(paymentId: string, amountInr: number, notes?: Record<string, string>) {
  return rzp<{ id: string; status: string }>(`/payments/${paymentId}/refund`, { amount: Math.round(amountInr * 100), notes });
}
