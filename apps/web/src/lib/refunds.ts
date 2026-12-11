import { refundPayment, isPaymentsConfigured } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Refunds every online payment that is waiting for one (cancelled paid bookings, late payments).
 * Safe to call repeatedly: a refund is only marked done after Razorpay accepts it, and the
 * appointment id is passed as a note so a retry can be traced in the Razorpay dashboard.
 */
export async function processPendingRefunds(onlyAppointmentId?: string) {
  if (!isPaymentsConfigured()) return { refunded: 0, failed: 0 };
  const db = createServiceClient();
  let q = db
    .from("appointments")
    .select("id, razorpay_payment_id, amount_paid_online")
    .eq("payment_status", "refund_pending")
    .not("razorpay_payment_id", "is", null)
    .limit(50);
  if (onlyAppointmentId) q = q.eq("id", onlyAppointmentId);
  const { data } = await q;
  let refunded = 0;
  let failed = 0;
  for (const a of data ?? []) {
    try {
      const r = await refundPayment(a.razorpay_payment_id!, Number(a.amount_paid_online), { appointment_id: a.id });
      await db.rpc("mark_refund_done", { p_appointment_id: a.id, p_refund_id: r.id });
      refunded++;
    } catch (e) {
      failed++;
      console.error("refund failed", a.id, e);
    }
  }
  return { refunded, failed };
}
