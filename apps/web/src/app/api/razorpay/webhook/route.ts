import { NextResponse, type NextRequest } from "next/server";
import { sendBookingEmails } from "@/lib/booking-emails";
import { sendGiftCardEmails } from "@/lib/gift-card-emails";
import { processPendingRefunds } from "@/lib/refunds";
import { planColumns, toOurStatus, verifyWebhookSignature, type RazorpaySubscription } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

// Razorpay → Settings → Webhooks: https://YOUR-DOMAIN/api/razorpay/webhook
// Events (bookings): payment.captured, order.paid
// Events (subscriptions): subscription.activated, subscription.charged, subscription.pending, subscription.halted,
//         subscription.cancelled, subscription.completed, subscription.resumed
export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(raw) as {
    event: string;
    payload: {
      subscription?: { entity: RazorpaySubscription };
      payment?: { entity: { id: string; order_id: string | null; amount: number } };
    };
  };
  const sub = event.payload.subscription?.entity;
  const db = createServiceClient();

  // One-off booking payments. Backup for when the customer closes the tab before Checkout returns.
  const pay = event.payload.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && pay?.order_id) {
    const res = await db.rpc("mark_payment_paid", { p_order_id: pay.order_id, p_payment_id: pay.id, p_amount: pay.amount / 100 });
    if (!res.error && res.data === "unknown") {
      // Not a booking: it may be a featured-listing purchase.
      const featured = await db.rpc("activate_featured_listing", { p_order_id: pay.order_id, p_payment_id: pay.id, p_amount: pay.amount / 100 });
      if (featured.error) return NextResponse.json({ error: "Could not record payment" }, { status: 500 });
      if (featured.data !== "unknown") return NextResponse.json({ ok: true, result: featured.data });
      // Or a gift card, package or membership purchase.
      const purchase = await db.rpc("fulfill_purchase", { p_order_id: pay.order_id, p_payment_id: pay.id, p_amount: pay.amount / 100 });
      if (purchase.error) return NextResponse.json({ error: "Could not record payment" }, { status: 500 });
      if (purchase.data === "fulfilled") {
        const { data: order } = await db.from("purchase_orders").select("id, kind").eq("razorpay_order_id", pay.order_id).maybeSingle();
        if (order?.kind === "gift_card") await sendGiftCardEmails(order.id);
      }
      return NextResponse.json({ ok: true, result: purchase.data });
    }
    if (res.error) return NextResponse.json({ error: "Could not record payment" }, { status: 500 });
    const { data: appt } = await db.from("appointments").select("id").eq("razorpay_order_id", pay.order_id).maybeSingle();
    if (appt && res.data === "paid") await sendBookingEmails(appt.id).catch((e) => console.error("booking email failed", e));
    if (appt && res.data === "late_refund") await processPendingRefunds(appt.id).catch(() => undefined);
    return NextResponse.json({ ok: true, result: res.data });
  }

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
          // The plan changes only once money has moved, never on a cancellation or failure.
          ...(status === "active" ? planColumns(sub.plan_id) : {}),
          current_period_end: sub.current_end ? new Date(sub.current_end * 1000).toISOString() : null,
        })
        .eq("id", business.id);
    }
  }
  return NextResponse.json({ ok: true });
}
