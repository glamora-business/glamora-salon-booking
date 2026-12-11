import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.razorpay.com/v1";

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_PLAN_ID);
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
  status: "created" | "authenticated" | "active" | "pending" | "halted" | "cancelled" | "completed" | "expired";
  current_end: number | null;
  short_url?: string;
  notes?: Record<string, string>;
}

export function createSubscription(businessId: string) {
  return rzp<RazorpaySubscription>("/subscriptions", {
    plan_id: process.env.RAZORPAY_PLAN_ID,
    total_count: 120, // up to 10 years of monthly charges; customer can cancel any time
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
