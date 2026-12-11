"use server";

import { formatDateTime, formatINR } from "@app/core";
import { bookAppointment, getAvailableSlots, quoteCoupon } from "@app/db";
import { getUser } from "@/lib/auth";
import { site } from "@/config/site";
import { esc, sendEmail } from "@/lib/email";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function fetchSlots(businessId: string, serviceId: string, date: string, staffId: string | null) {
  const supabase = await createClient();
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

async function sendBookingEmails(appointmentId: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const admin = createServiceClient();
  const { data: a } = await admin
    .from("appointments")
    .select("starts_at, price, client:clients(full_name, email), service:services(name), staff:staff(name), business:businesses(name, email, address, area, city, phone)")
    .eq("id", appointmentId)
    .single();
  if (!a) return;
  const appt = a as unknown as {
    starts_at: string;
    price: number;
    client: { full_name: string; email: string | null };
    service: { name: string };
    staff: { name: string };
    business: { name: string; email: string | null; address: string | null; area: string | null; city: string; phone: string | null };
  };
  const when = formatDateTime(appt.starts_at);
  const where = esc([appt.business.address, appt.business.area, appt.business.city].filter(Boolean).join(", "));
  const service = esc(appt.service.name);
  const staffName = esc(appt.staff.name);
  if (appt.client.email) {
    await sendEmail({
      to: appt.client.email,
      subject: `Booking confirmed at ${appt.business.name}`,
      html: `<p>Hi ${esc(appt.client.full_name)},</p>
        <p>Your appointment is confirmed.</p>
        <p><strong>${service}</strong> with ${staffName}<br/>${when}<br/>${where}<br/>${formatINR(appt.price)} · pay at venue</p>
        <p>Need to change plans? Manage your booking from <a href="${site.url}/account">My bookings</a>${appt.business.phone ? ` or call ${esc(appt.business.phone)}` : ""}.</p>`,
    });
  }
  if (appt.business.email) {
    await sendEmail({
      to: appt.business.email,
      subject: `New online booking: ${appt.service.name}, ${when}`,
      html: `<p><strong>${esc(appt.client.full_name)}</strong> booked <strong>${service}</strong> with ${staffName} on ${when}.</p>
        <p><a href="${site.url}/business/calendar">Open your calendar</a></p>`,
    });
  }
}
