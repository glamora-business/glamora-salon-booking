"use server";

import { formatINR } from "@app/core";
import { bookAppointment, getAvailableSlots, quoteCoupon } from "@app/db";
import { getUser } from "@/lib/auth";
import { sendBookingEmails } from "@/lib/booking-emails";
import type { PaymentSession } from "@/lib/payment-types";
import { createOrder, isPaymentsConfigured, verifyPaymentSignature } from "@/lib/razorpay";
import { processPendingRefunds } from "@/lib/refunds";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function fetchSlots(businessId: string, serviceId: string, date: string, staffId: string | null) {
  const supabase = await createClient();
  // Free the slots of checkouts that were abandoned, so they show up as available again.
  await supabase.rpc("release_expired_holds");
  return getAvailableSlots(supabase, { businessId, serviceId, date, staffId });
}

export type PromoQuote = { ok: true; code: string | null; discount: number } | { ok: false; error: string };

/** Previews a promo code (or the auto-applied offer when `code` is empty). The real discount is recomputed when booking. */
export async function previewPromo(businessId: string, serviceId: string, code: string): Promise<PromoQuote> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Log in to use a promo code." };
  try {
    const q = await quoteCoupon(await createClient(), { businessId, serviceId, code: code.trim() || null });
    if (!q.coupon_id) return code.trim() ? { ok: false, error: q.message ?? "That promo code is not valid." } : { ok: true, code: null, discount: 0 };
    return { ok: true, code: code.trim().toUpperCase() || null, discount: q.discount };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not check that code." };
  }
}

export async function confirmBooking(input: {
  businessId: string;
  serviceId: string;
  staffId: string | null;
  startsAt: string;
  notes: string;
  couponCode?: string | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please log in to book." };
  const supabase = await createClient();
  try {
    const id = await bookAppointment(supabase, input);
    await sendBookingEmails(id).catch((e) => console.error("booking email failed", e));
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Booking failed" };
  }
}

type BookInput = Parameters<typeof confirmBooking>[0];

/** Builds the Checkout payload for a pending booking and remembers the Razorpay order on it. */
async function sessionFor(appointmentId: string, amountDue: number, userId: string): Promise<PaymentSession> {
  const db = createServiceClient();
  const { data: appt } = await db
    .from("appointments")
    .select("id, razorpay_order_id, amount_due_online, client:clients(profile_id, full_name, email, phone), service:services(name), business:businesses(name)")
    .eq("id", appointmentId)
    .single();
  const a = appt as unknown as {
    razorpay_order_id: string | null;
    client: { profile_id: string | null; full_name: string; email: string | null; phone: string | null };
    service: { name: string };
    business: { name: string };
  } | null;
  if (!a || a.client.profile_id !== userId) throw new Error("Booking not found.");

  let orderId = a.razorpay_order_id;
  if (!orderId) {
    const order = await createOrder({ amountInr: amountDue, receipt: appointmentId, notes: { appointment_id: appointmentId } });
    orderId = order.id;
    await db.from("appointments").update({ razorpay_order_id: orderId }).eq("id", appointmentId);
  }
  return {
    appointmentId,
    orderId,
    amountPaise: Math.round(amountDue * 100),
    keyId: process.env.RAZORPAY_KEY_ID!,
    businessName: a.business.name,
    description: `${a.service.name} (${formatINR(amountDue)} due now)`,
    prefill: { name: a.client.full_name, email: a.client.email ?? undefined, contact: a.client.phone ?? undefined },
  };
}

/**
 * Books the slot and, when the salon takes online payments, holds it for 15 minutes and returns a
 * Checkout session. Falls back to a plain booking when nothing is due (for example a 100% promo).
 */
export async function startPaidBooking(
  input: BookInput,
): Promise<{ ok: true; id: string; payment: PaymentSession | null } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please log in to book." };
  if (!isPaymentsConfigured()) return { ok: false, error: "Online payments are not available right now." };
  const supabase = await createClient();
  const res = await supabase.rpc("start_paid_booking", {
    p_business_id: input.businessId,
    p_service_id: input.serviceId,
    p_starts_at: input.startsAt,
    p_staff_id: input.staffId || null,
    p_notes: input.notes || null,
    p_coupon_code: input.couponCode || null,
  });
  if (res.error) return { ok: false, error: res.error.message };
  const row = (res.data as { appointment_id: string; amount_due: number }[])[0];
  const due = Number(row.amount_due);
  if (due <= 0) {
    await sendBookingEmails(row.appointment_id).catch((e) => console.error("booking email failed", e));
    return { ok: true, id: row.appointment_id, payment: null };
  }
  try {
    return { ok: true, id: row.appointment_id, payment: await sessionFor(row.appointment_id, due, user.id) };
  } catch (e) {
    // Could not reach Razorpay: do not leave the slot locked for 15 minutes.
    await createServiceClient().from("appointments").update({ status: "cancelled", payment_status: "failed" }).eq("id", row.appointment_id);
    console.error("order creation failed", e);
    return { ok: false, error: "We could not start the payment. Please try again." };
  }
}

/** Re-opens Checkout for a booking that is still waiting for payment (from the account page). */
export async function resumePayment(appointmentId: string): Promise<{ ok: true; payment: PaymentSession } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please log in." };
  if (!isPaymentsConfigured()) return { ok: false, error: "Online payments are not available right now." };
  const supabase = await createClient();
  await supabase.rpc("release_expired_holds");
  const { data } = await supabase
    .from("appointments")
    .select("id, status, payment_status, amount_due_online, payment_expires_at")
    .eq("id", appointmentId)
    .maybeSingle();
  if (!data || data.payment_status !== "pending" || data.status === "cancelled") {
    return { ok: false, error: "This booking is no longer waiting for payment. The slot may have been released." };
  }
  try {
    return { ok: true, payment: await sessionFor(appointmentId, Number(data.amount_due_online), user.id) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not start the payment." };
  }
}

/** Called after Checkout reports success. The signature is verified here; the browser result alone is never trusted. */
export async function verifyPayment(input: {
  appointmentId: string;
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please log in." };
  if (!verifyPaymentSignature(input.orderId, input.paymentId, input.signature)) {
    return { ok: false, error: "We could not verify this payment. If money was deducted it will be refunded automatically." };
  }
  const db = createServiceClient();
  const { data: appt } = await db
    .from("appointments")
    .select("id, razorpay_order_id, amount_due_online, client:clients(profile_id)")
    .eq("id", input.appointmentId)
    .single();
  const a = appt as unknown as { razorpay_order_id: string | null; amount_due_online: number; client: { profile_id: string | null } } | null;
  if (!a || a.client.profile_id !== user.id || a.razorpay_order_id !== input.orderId) return { ok: false, error: "Booking not found." };

  const res = await db.rpc("mark_payment_paid", {
    p_order_id: input.orderId,
    p_payment_id: input.paymentId,
    p_amount: a.amount_due_online,
  });
  if (res.error) return { ok: false, error: res.error.message };
  if (res.data === "paid") {
    await sendBookingEmails(input.appointmentId).catch((e) => console.error("booking email failed", e));
    return { ok: true };
  }
  if (res.data === "already") return { ok: true };
  if (res.data === "late_refund") {
    await processPendingRefunds(input.appointmentId).catch(() => undefined);
    return { ok: false, error: "The payment window had expired, so the slot was released. Your money is being refunded." };
  }
  return { ok: false, error: "We could not confirm this payment. Please contact the salon." };
}
