"use server";

import { sendEmail, esc } from "@/lib/email";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { site } from "@/config/site";

export type ContactState = { error?: "name" | "contact" | "message" | "consent" | "generic"; ok?: boolean } | undefined;

const ROLES = ["customer", "owner", "other"] as const;

export async function sendContactMessage(_: ContactState, form: FormData): Promise<ContactState> {
  // Hidden field that real people never fill in; bots usually do.
  if (String(form.get("website") ?? "")) return { ok: true };

  const name = String(form.get("name") ?? "").trim();
  const raw = String(form.get("contact") ?? "").trim();
  const roleRaw = String(form.get("role") ?? "customer");
  const role = (ROLES as readonly string[]).includes(roleRaw) ? roleRaw : "customer";
  const message = String(form.get("message") ?? "").trim();

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw) && raw.length <= 120;
  const phone = raw.replace(/[\s\-()]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  const isPhone = /^[6-9]\d{9}$/.test(phone);
  const contact = isEmail ? raw.toLowerCase() : phone;

  if (name.length < 2 || name.length > 80) return { error: "name" };
  if (!isEmail && !isPhone) return { error: "contact" };
  if (message.length < 10 || message.length > 1000) return { error: "message" };
  if (form.get("consent") !== "on") return { error: "consent" };
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return { error: "generic" };

  const db = createServiceClient();
  // Limit repeats from the same contact (3 per day) so the form cannot be used to flood the inbox.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await db.from("contact_messages").select("id", { count: "exact", head: true }).eq("contact", contact).gte("created_at", since);
  if ((count ?? 0) >= 3) return { ok: true };

  const { error } = await db.from("contact_messages").insert({ name, contact, role, message });
  if (error) {
    console.error("contact message failed", error.message);
    return { error: "generic" };
  }

  await sendEmail({
    to: site.supportEmail,
    subject: `Contact message from ${name} (${role})`,
    html: `<p><b>${esc(name)}</b> (${esc(role)}) wrote to Glamora.</p><p>Reply to: <b>${esc(contact)}</b></p><p style="white-space:pre-wrap">${esc(message)}</p>`,
  }).catch((e) => console.error("contact email failed", (e as Error).message));

  return { ok: true };
}
