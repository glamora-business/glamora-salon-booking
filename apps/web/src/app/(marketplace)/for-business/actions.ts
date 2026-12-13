"use server";

import { sendEmail, esc } from "@/lib/email";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { site } from "@/config/site";

export type CallbackState = { error?: string; ok?: boolean } | undefined;

export async function requestCallback(_: CallbackState, form: FormData): Promise<CallbackState> {
  // Hidden field that real people never fill in; bots usually do.
  if (String(form.get("website") ?? "")) return { ok: true };

  const name = String(form.get("name") ?? "").trim();
  const salon_name = String(form.get("salon_name") ?? "").trim();
  const city = String(form.get("city") ?? "").trim();
  const phone = String(form.get("phone") ?? "").replace(/[\s\-()]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  const message = String(form.get("message") ?? "").trim();

  if (name.length < 2 || name.length > 80) return { error: "Please enter your name." };
  if (salon_name.length < 2 || salon_name.length > 120) return { error: "Please enter your salon name." };
  if (city.length < 2 || city.length > 60) return { error: "Please enter your city." };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: "Please enter a valid 10-digit mobile number." };
  if (message.length > 500) return { error: "Please keep the message under 500 characters." };
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return { error: `We could not take your request right now. Please WhatsApp or email ${site.supportEmail}.` };

  const db = createServiceClient();
  // Limit repeats from the same number (3 per day) so the form cannot be used to flood the inbox.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await db.from("callback_requests").select("id", { count: "exact", head: true }).eq("phone", phone).gte("created_at", since);
  if ((count ?? 0) >= 3) return { ok: true };

  const { error } = await db.from("callback_requests").insert({ name, salon_name, city, phone, message: message || null });
  if (error) {
    console.error("callback request failed", error.message);
    return { error: `Something went wrong. Please WhatsApp or email ${site.supportEmail}.` };
  }

  await sendEmail({
    to: site.supportEmail,
    subject: `Callback request: ${salon_name} (${city})`,
    html: `<p><b>${esc(name)}</b> from <b>${esc(salon_name)}</b>, ${esc(city)}, wants a call.</p>
      <p>Phone: <b>${esc(phone)}</b></p>${message ? `<p>Message: ${esc(message)}</p>` : ""}`,
  }).catch((e) => console.error("callback email failed", (e as Error).message));

  return { ok: true };
}
