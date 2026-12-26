import { formatDateTime, hasFeature, type Business } from "@app/core";
import { createServiceClient } from "@/lib/supabase/server";
import { isWhatsAppConfigured, sendWhatsAppTemplate, toWhatsAppNumber } from "@/lib/whatsapp";

type Kind = "confirmation" | "reminder";

/**
 * Sends a booking confirmation or reminder on WhatsApp to customers who opted in.
 * Never throws: a WhatsApp problem must not block a booking or the reminder job, and email is
 * sent separately so the customer is still notified.
 */
export async function sendWhatsAppForAppointment(appointmentId: string, kind: Kind): Promise<"sent" | "skipped" | "failed"> {
  if (!isWhatsAppConfigured()) return "skipped";
  const db = createServiceClient();
  let to: string | null = null;
  try {
    const { data } = await db
      .from("appointments")
      .select("id, starts_at, customer_id, client:clients(full_name, phone), service:services(name), business:businesses(name, subscription_status, plan)")
      .eq("id", appointmentId)
      .single();
    const a = data as unknown as {
      starts_at: string;
      customer_id: string | null;
      client: { full_name: string; phone: string | null } | null;
      service: { name: string } | null;
      business: Pick<Business, "name" | "subscription_status" | "plan"> | null;
    } | null;
    if (!a?.customer_id || !a.client || !a.business) return "skipped";
    if (!hasFeature(a.business, "whatsapp")) return "skipped";

    const { data: profile } = await db.from("profiles").select("whatsapp_opt_in").eq("id", a.customer_id).single();
    to = toWhatsAppNumber(a.client.phone);
    if (!profile?.whatsapp_opt_in || !to) return "skipped";

    // Each message type is sent once per booking, even if the caller runs twice.
    const { data: already } = await db
      .from("message_log")
      .select("id")
      .eq("appointment_id", appointmentId)
      .eq("channel", "whatsapp")
      .eq("kind", kind)
      .in("status", ["sent", "delivered", "read"])
      .limit(1);
    if (already?.length) return "skipped";

    const id = await sendWhatsAppTemplate({
      to,
      template: kind === "confirmation" ? process.env.WHATSAPP_TEMPLATE_CONFIRMATION! : process.env.WHATSAPP_TEMPLATE_REMINDER!,
      body: [a.client.full_name, a.service?.name ?? "your appointment", a.business.name, formatDateTime(a.starts_at)],
    });
    await db.from("message_log").insert({ appointment_id: appointmentId, channel: "whatsapp", kind, to_phone: to, status: "sent", provider_message_id: id });
    return "sent";
  } catch (e) {
    console.error("whatsapp failed", appointmentId, kind, e);
    await db
      .from("message_log")
      .insert({ appointment_id: appointmentId, channel: "whatsapp", kind, to_phone: to ?? "unknown", status: "failed", error: e instanceof Error ? e.message.slice(0, 300) : "error" });
    return "failed";
  }
}
