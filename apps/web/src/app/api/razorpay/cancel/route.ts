import { NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/auth";
import { cancelSubscription } from "@/lib/razorpay";

// Cancels at the end of the current billing cycle; the webhook flips the status when it ends.
export async function POST() {
  const business = await getCurrentBusiness();
  if (!business?.razorpay_subscription_id || business.subscription_status !== "active") {
    return NextResponse.json({ error: "No active subscription" }, { status: 400 });
  }
  try {
    await cancelSubscription(business.razorpay_subscription_id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
