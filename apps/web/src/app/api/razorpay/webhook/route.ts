import { NextResponse, type NextRequest } from "next/server";
import { toOurStatus, verifyWebhookSignature, type RazorpaySubscription } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

// Razorpay → Settings → Webhooks: https://YOUR-DOMAIN/api/razorpay/webhook
// Events: subscription.activated, subscription.charged, subscription.pending, subscription.halted,
//         subscription.cancelled, subscription.completed, subscription.resumed
export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(raw) as { event: string; payload: { subscription?: { entity: RazorpaySubscription } } };
  const sub = event.payload.subscription?.entity;
  const db = createServiceClient();

  if (sub) {
    const { data: business } = await db
      .from("businesses")
      .select("id")
      .or(`razorpay_subscription_id.eq.${sub.id}${sub.notes?.business_id ? `,id.eq.${sub.notes.business_id}` : ""}`)
      .maybeSingle();

    await db.from("billing_events").insert({ business_id: business?.id ?? null, event: event.event, payload: event });

    const status = toOurStatus(sub.status);
    if (business && status) {
      await db
        .from("businesses")
        .update({
          subscription_status: status,
          razorpay_subscription_id: sub.id,
          current_period_end: sub.current_end ? new Date(sub.current_end * 1000).toISOString() : null,
        })
        .eq("id", business.id);
    }
  }
  return NextResponse.json({ ok: true });
}
