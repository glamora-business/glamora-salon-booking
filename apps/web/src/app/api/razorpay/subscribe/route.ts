import { NextResponse } from "next/server";
import { getCurrentBusiness, getUser } from "@/lib/auth";
import { createSubscription, getSubscription, isRazorpayConfigured } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

// Creates (or reuses) a Razorpay subscription for the owner's business and returns what Checkout needs.
export async function POST() {
  const user = await getUser();
  const business = await getCurrentBusiness();
  if (!user || !business) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!isRazorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet (add Razorpay keys)." }, { status: 503 });

  try {
    let subscriptionId = business.razorpay_subscription_id;
    if (subscriptionId) {
      const existing = await getSubscription(subscriptionId);
      if (existing.status === "active") return NextResponse.json({ error: "Your subscription is already active." }, { status: 400 });
      if (!["created", "authenticated"].includes(existing.status)) subscriptionId = null;
    }
    if (!subscriptionId) {
      const sub = await createSubscription(business.id);
      subscriptionId = sub.id;
      await createServiceClient().from("businesses").update({ razorpay_subscription_id: sub.id }).eq("id", business.id);
    }
    return NextResponse.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      subscriptionId,
      prefill: { email: business.email ?? user.email, contact: business.phone ?? "" },
      businessName: business.name,
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
