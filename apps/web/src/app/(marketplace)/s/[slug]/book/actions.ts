"use server";

import { formatINR } from "@app/core";
import { bookAppointment, bookAppointments, getAvailableSlots, getAvailableSlotsMulti, quoteCoupon } from "@app/db";
import { getUser } from "@/lib/auth";
import { groupsFor } from "@/lib/booking-groups";
import { sendBookingEmails } from "@/lib/booking-emails";
import type { PaymentSession } from "@/lib/payment-types";
import { createOrder, isPaymentsConfigured, verifyPaymentSignature } from "@/lib/razorpay";
import { processPendingRefunds } from "@/lib/refunds";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getT } from "@/i18n/server";

/** `serviceId` may be one id or a list; with several, only times where one professional can do them all in a row are returned. */
export async function fetchSlots(businessId: string, serviceId: string | string[], date: string, staffId: string | null) {
  const supabase = await createClient();
  // Free the slots of checkouts that were abandoned, so they show up as available again.
  await supabase.rpc("release_expired_holds");
  const ids = Array.isArray(serviceId) ? serviceId : [serviceId];
  if (ids.length > 1) return getAvailableSlotsMulti(supabase, { businessId, serviceIds: ids, date, staffId });
  return getAvailableSlots(supabase, { businessId, serviceId: ids[0], date, staffId });
}

export type PromoQuote = { ok: true; code: string | null; discount: number } | { ok: false; error: string };

/** Previews a promo code (or the auto-applied offer when `code` is empty). The real discount is recomputed when booking. */
export async function previewPromo(businessId: string, serviceId: string, code: string): Promise<PromoQuote> {
  const t = await getT();
  const user = await getUser();
  if (!user) return { ok: false, error: t("err.promoLogin") };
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
  /** Two or more services booked as one visit. `serviceId` is the first of them. */
  serviceIds?: string[];
  /** Spend the customer's Glamora credit on this booking. */
  useCredit?: boolean;
  /** Pay with one session of this package instead (single service only). */
  packagePurchaseId?: string | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const t = await getT();
  const user = await getUser();
  if (!user) return { ok: false, error: t("err.loginBook") };
  const supabase = await createClient();
  try {
    const id =
      input.serviceIds && input.serviceIds.length > 1
        ? await bookAppointments(supabase, { businessId: input.businessId, serviceIds: input.serviceIds, startsAt: input.startsAt, staffId: input.staffId, notes: input.notes })
        : await bookAppointment(supabase, input);
    await applyPrepaid(supabase, id, input);
    await sendBookingEmails(id).catch((e) => console.error("booking email failed", e));
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Booking failed" };
  }
}

type BookInput = Parameters<typeof confirmBooking>[0];

/**
 * Pays for a fresh booking with a package session or wallet credit. The database re-checks everything
 * (owner, service, balance, expiry), so a failure here just means the booking is paid the normal way.
 */
async function applyPrepaid(supabase: Awaited<ReturnType<typeof createClient>>, appointmentId: string, input: BookInput) {
  try {
    if (input.packagePurchaseId) {
      const r = await supabase.rpc("redeem_package_session", { p_appointment_id: appointmentId, p_purchase_id: input.packagePurchaseId });
      if (!r.error) return;
      console.error("package redeem failed", r.error.message);
    }
    if (input.useCredit) {
      const r = await supabase.rpc("use_credit_on_booking", { p_appointment_id: appointmentId });
      if (r.error) console.error("credit use failed", r.error.message);
    }
  } catch (e) {
    console.error("prepaid apply failed", e);
  }
}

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

  // A visit with several services is paid with one order; name every service on the receipt.
  let description = a.service.name;
  const group = (await groupsFor(db, [appointmentId])).get(appointmentId);
  if (group) {
    const { data: rows } = await db.from("appointments").select("service:services(name)").eq("booking_group_id", group).order("starts_at");
    const names = (rows ?? []).map((r) => (r as unknown as { service: { name: string } }).service.name);
    if (names.length > 1) description = names.length > 2 ? `${names[0]} + ${names.length - 1} more` : names.join(" + ");
  }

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
    description: `${description} (${formatINR(amountDue)} due now)`,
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
  const t = await getT();
  const user = await getUser();
  if (!user) return { ok: false, error: t("err.loginBook") };
  if (!isPaymentsConfigured()) return { ok: false, error: t("err.payUnavailable") };
  const supabase = await createClient();
  const several = input.serviceIds && input.serviceIds.length > 1;
  // Promo codes only apply to a single service, so a visit with several services is booked without one.
  const res = several
    ? await supabase.rpc("start_paid_bookings", {
        p_business_id: input.businessId,
        p_service_ids: input.serviceIds,
        p_starts_at: input.startsAt,
        p_staff_id: input.staffId || null,
        p_notes: input.notes || null,
      })
    : await supabase.rpc("start_paid_booking", {
        p_business_id: input.businessId,
        p_service_id: input.serviceId,
        p_starts_at: input.startsAt,
        p_staff_id: input.staffId || null,
        p_notes: input.notes || null,
        p_coupon_code: input.couponCode || null,
      });
  if (res.error) return { ok: false, error: res.error.message };
  const row = (res.data as { appointment_id: string; amount_due: number }[])[0];
  let due = Number(row.amount_due);
  if (input.packagePurchaseId || input.useCredit) {
    await applyPrepaid(supabase, row.appointment_id, input);
    // Package or credit may have lowered (or removed) what is left to pay online.
    const { data: left } = await supabase.from("appointments").select("amount_due_online").eq("id", row.appointment_id).maybeSingle();
    if (left) due = Number(left.amount_due_online);
  }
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
    return { ok: false, error: t("err.payStart") };
  }
}

/** Re-opens Checkout for a booking that is still waiting for payment (from the account page). */
export async function resumePayment(appointmentId: string): Promise<{ ok: true; payment: PaymentSession } | { ok: false; error: string }> {
  const t = await getT();
  const user = await getUser();
  if (!user) return { ok: false, error: t("err.login") };
  if (!isPaymentsConfigured()) return { ok: false, error: t("err.payUnavailable") };
  const supabase = await createClient();
  await supabase.rpc("release_expired_holds");
  const { data } = await supabase
    .from("appointments")
    .select("id, status, payment_status, amount_due_online, payment_expires_at")
    .eq("id", appointmentId)
    .maybeSingle();
  if (!data || data.payment_status !== "pending" || data.status === "cancelled") {
    return { ok: false, error: t("err.notWaiting") };
  }
  try {
    // Only the first appointment of a multi-service visit carries the amount; the others point to it.
    let leadId = appointmentId;
    let due = Number(data.amount_due_online);
    if (due <= 0) {
      const group = (await groupsFor(createServiceClient(), [appointmentId])).get(appointmentId);
      const { data: lead } = group
        ? await createServiceClient().from("appointments").select("id, amount_due_online").eq("booking_group_id", group).gt("amount_due_online", 0).maybeSingle()
        : { data: null };
      if (!lead) return { ok: false, error: t("err.notWaiting") };
      leadId = lead.id;
      due = Number(lead.amount_due_online);
    }
    return { ok: true, payment: await sessionFor(leadId, due, user.id) };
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
  const t = await getT();
  const user = await getUser();
  if (!user) return { ok: false, error: t("err.login") };
  if (!verifyPaymentSignature(input.orderId, input.paymentId, input.signature)) {
    return { ok: false, error: t("err.payVerify") };
  }
  const db = createServiceClient();
  const { data: appt } = await db
    .from("appointments")
    .select("id, razorpay_order_id, amount_due_online, client:clients(profile_id)")
    .eq("id", input.appointmentId)
    .single();
  const a = appt as unknown as { razorpay_order_id: string | null; amount_due_online: number; client: { profile_id: string | null } } | null;
  if (!a || a.client.profile_id !== user.id || a.razorpay_order_id !== input.orderId) return { ok: false, error: t("err.bookingNotFound") };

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
    return { ok: false, error: t("err.payExpired") };
  }
  return { ok: false, error: t("err.payConfirm") };
}
