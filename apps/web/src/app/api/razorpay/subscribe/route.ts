import { PLANS } from "@app/core";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentBusiness, getUser } from "@/lib/auth";
import { isFoundingOfferOpen } from "@/lib/founding";
import { createSubscription, getSubscription, isPlanKey, isRazorpayConfigured, planOption, razorpayPlanId } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

// Creates (or reuses) a Razorpay subscription for the owner's business and returns what Checkout needs.
export async function POST(request: NextRequest) {
  const user = await getUser();
  const business = await getCurrentBusiness();
  if (!user || !business) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!isRazorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet (add Razorpay keys)." }, { status: 503 });

  const key = ((await request.json().catch(() => null)) as { option?: unknown } | null)?.option;
  if (!isPlanKey(key) || !razorpayPlanId(key)) return NextResponse.json({ error: "Choose a plan." }, { status: 400 });
  const option = planOption(key);
  if (option.founding && (business.is_founding || !(await isFoundingOfferOpen()))) {
    return NextResponse.json({ error: "The launch offer is no longer available." }, { status: 400 });
  }

  // Starter allows fewer staff, so the team has to fit before the salon can buy it.
  const db = createServiceClient();
  if (option.plan === "starter") {
    const { count } = await db.from("staff").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("is_active", true);
    if ((count ?? 0) > PLANS.starter.staffLimit) {
      return NextResponse.json(
        { error: `Starter allows ${PLANS.starter.staffLimit} active staff and you have ${count}. Deactivate some in Team, or choose Pro.` },
        { status: 400 },
      );
    }
  }

  try {
    let subscriptionId = business.razorpay_subscription_id;
    if (subscriptionId) {
      const existing = await getSubscription(subscriptionId);
      if (existing.status === "active") return NextResponse.json({ error: "Your subscription is already active." }, { status: 400 });
      // Reuse an unpaid subscription only if it is for the same plan.
      if (!["created", "authenticated"].includes(existing.status) || existing.plan_id !== razorpayPlanId(key)) subscriptionId = null;
    }
    if (!subscriptionId) {
      const sub = await createSubscription(business.id, key);
      subscriptionId = sub.id;
      await db.from("businesses").update({ razorpay_subscription_id: sub.id }).eq("id", business.id);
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
