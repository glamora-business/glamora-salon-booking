import { groupsFor } from "@/lib/booking-groups";
import { formatDateTime, formatINR } from "@app/core";
import { site } from "@/config/site";
import { esc, sendEmail } from "@/lib/email";
import { createServiceClient } from "@/lib/supabase/server";
import { sendWhatsAppForAppointment } from "@/lib/whatsapp-notify";

export async function sendBookingEmails(appointmentId: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  // Opted-in customers also get a WhatsApp message. This never throws and never blocks the emails below.
  await sendWhatsAppForAppointment(appointmentId, "confirmation");
  const admin = createServiceClient();
  const { data: a } = await admin
    .from("appointments")
    .select("starts_at, price, payment_status, amount_paid_online, client:clients(full_name, email), service:services(name), staff:staff(name), business:businesses(name, email, address, area, city, phone)")
    .eq("id", appointmentId)
    .single();
  if (!a) return;
  const appt = a as unknown as {
    starts_at: string;
    price: number;
    payment_status: string;
    amount_paid_online: number;
    client: { full_name: string; email: string | null };
    service: { name: string };
    staff: { name: string };
    business: { name: string; email: string | null; address: string | null; area: string | null; city: string; phone: string | null };
  };
  // A visit with several services is several appointments; the customer gets one email that lists them all.
  let serviceName = appt.service.name;
  let totalPrice = Number(appt.price);
  const groupId = (await groupsFor(admin, [appointmentId])).get(appointmentId);
  if (groupId) {
    const { data: group } = await admin.from("appointments").select("price, service:services(name)").eq("booking_group_id", groupId).order("starts_at");
    const rows = (group ?? []) as unknown as { price: number; service: { name: string } | null }[];
    if (rows.length > 1) {
      serviceName = rows.map((r) => r.service?.name ?? "").filter(Boolean).join(" + ");
      totalPrice = rows.reduce((sum, r) => sum + Number(r.price), 0);
    }
  }
  const when = formatDateTime(appt.starts_at);
  const paidOnline = appt.payment_status === "paid" ? Number(appt.amount_paid_online) : 0;
  const payLine = paidOnline
    ? `${formatINR(totalPrice)} · paid online ${formatINR(paidOnline)}${paidOnline < totalPrice ? `, ${formatINR(totalPrice - paidOnline)} at the venue` : ""}`
    : `${formatINR(totalPrice)} · pay at venue`;
  const where = esc([appt.business.address, appt.business.area, appt.business.city].filter(Boolean).join(", "));
  const service = esc(serviceName);
  const staffName = esc(appt.staff.name);
  if (appt.client.email) {
    await sendEmail({
      to: appt.client.email,
      subject: `Booking confirmed at ${appt.business.name}`,
      html: `<p>Hi ${esc(appt.client.full_name)},</p>
        <p>Your appointment is confirmed.</p>
        <p><strong>${service}</strong> with ${staffName}<br/>${when}<br/>${where}<br/>${payLine}</p>
        <p>Need to change plans? Manage your booking from <a href="${site.url}/account">My bookings</a>${appt.business.phone ? ` or call ${esc(appt.business.phone)}` : ""}.</p>`,
    });
  }
  if (appt.business.email) {
    await sendEmail({
      to: appt.business.email,
      subject: `New online booking: ${serviceName}, ${when}`,
      html: `<p><strong>${esc(appt.client.full_name)}</strong> booked <strong>${service}</strong> with ${staffName} on ${when}.</p>
        <p><a href="${site.url}/business/calendar">Open your calendar</a></p>`,
    });
  }
}
