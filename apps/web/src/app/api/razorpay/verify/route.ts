import { NextResponse, type NextRequest } from "next/server";
import { getCurrentBusiness } from "@/lib/auth";
import { getSubscription, planColumns, verifyCheckoutSignature } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

// Called by the browser right after Checkout succeeds, so the account unlocks without waiting for the webhook.
export async function POST(request: NextRequest) {
  const business = await getCurrentBusiness();
  if (!business?.razorpay_subscription_id) return NextResponse.json({ error: "No subscription" }, { status: 400 });

  const body = (await request.json()) as {
    razorpay_payment_id: string;
    razorpay_subscription_id: string;
    razorpay_signature: string;
  };
  if (
    body.razorpay_subscription_id !== business.razorpay_subscription_id ||
    !verifyCheckoutSignature(body.razorpay_payment_id, body.razorpay_subscription_id, body.razorpay_signature)
  ) {
    return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
  }

  const sub = await getSubscription(business.razorpay_subscription_id);
  await createServiceClient()
    .from("businesses")
    .update({
      subscription_status: "active",
      ...planColumns(sub.plan_id),
      current_period_end: sub.current_end ? new Date(sub.current_end * 1000).toISOString() : null,
    })
    .eq("id", business.id);
  return NextResponse.json({ ok: true });
}
