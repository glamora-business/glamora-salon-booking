"use server";

import { formatINR } from "@app/core";
import { featuredPlans } from "@/config/featured";
import { requireBusiness } from "@/lib/auth";
import type { PaymentSession } from "@/lib/payment-types";
import { createOrder, isPaymentsConfigured, verifyPaymentSignature } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/** Creates a pending listing and a Razorpay order for the chosen plan. The amount comes from `featuredPlans`, not the client. */
export async function startFeaturedPurchase(days: number): Promise<{ ok: true; payment: PaymentSession } | { ok: false; error: string }> {
  const { business } = await requireBusiness();
  if (!isPaymentsConfigured()) return { ok: false, error: "Online payments are not available right now." };
  const plan = featuredPlans.find((p) => p.days === days);
  if (!plan) return { ok: false, error: "Choose a plan." };
  if (!business.is_published) return { ok: false, error: "Publish your salon first. Only live salons can be featured." };

  const db = createServiceClient();
  const { data: listing, error } = await db
    .from("featured_listings")
    .insert({ business_id: business.id, plan_days: plan.days, amount: plan.price })
    .select("id")
    .single();
  if (error || !listing) return { ok: false, error: "Could not start the purchase. Please try again." };
  try {
    const order = await createOrder({ amountInr: plan.price, receipt: listing.id, notes: { kind: "featured", listing_id: listing.id } });
    await db.from("featured_listings").update({ razorpay_order_id: order.id }).eq("id", listing.id);
    return {
      ok: true,
      payment: {
        appointmentId: listing.id,
        orderId: order.id,
        amountPaise: plan.price * 100,
        keyId: process.env.RAZORPAY_KEY_ID!,
        businessName: "Glamora",
        description: `Featured listing for ${business.name}: ${plan.label} (${formatINR(plan.price)})`,
        prefill: { email: business.email ?? undefined, contact: business.phone ?? undefined },
      },
    };
  } catch (e) {
    await db.from("featured_listings").update({ status: "failed" }).eq("id", listing.id);
    console.error("featured order failed", e);
    return { ok: false, error: "We could not start the payment. Please try again." };
  }
}

/** Called after Checkout reports success. The signature is verified here; the browser result alone is never trusted. */
export async function verifyFeaturedPayment(input: { orderId: string; paymentId: string; signature: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const { business } = await requireBusiness();
  if (!verifyPaymentSignature(input.orderId, input.paymentId, input.signature)) return { ok: false, error: "We could not verify this payment." };
  const db = createServiceClient();
  const { data: listing } = await db.from("featured_listings").select("business_id, amount").eq("razorpay_order_id", input.orderId).maybeSingle();
  if (!listing || listing.business_id !== business.id) return { ok: false, error: "Listing not found." };
  const res = await db.rpc("activate_featured_listing", { p_order_id: input.orderId, p_payment_id: input.paymentId, p_amount: listing.amount });
  if (res.error || !["activated", "already"].includes(res.data as string)) return { ok: false, error: "We could not confirm this payment. Please contact support." };
  revalidatePath("/business/promote");
  revalidatePath("/search");
  revalidatePath("/");
  return { ok: true };
}
