import { createHmac, timingSafeEqual } from "node:crypto";

// WhatsApp Business Cloud API (Meta). Business-initiated messages must use pre-approved templates.
const GRAPH = "https://graph.facebook.com/v21.0";

export function isWhatsAppConfigured() {
  return Boolean(
    process.env.WHATSAPP_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TEMPLATE_CONFIRMATION &&
      process.env.WHATSAPP_TEMPLATE_REMINDER,
  );
}

/** Indian numbers only for now: returns digits like 919876543210, or null when it is not a valid mobile number. */
export function toWhatsAppNumber(raw: string | null | undefined) {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `91${d}` : null;
}

export async function sendWhatsAppTemplate(params: { to: string; template: string; body: string[] }) {
  const res = await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: params.to,
      type: "template",
      template: {
        name: params.template,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "en" },
        components: [{ type: "body", parameters: params.body.map((text) => ({ type: "text", text })) }],
      },
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
  if (!res.ok || !json.messages?.[0]) throw new Error(json.error?.message ?? `WhatsApp API ${res.status}`);
  return json.messages[0].id;
}

/** Meta signs webhook bodies with the app secret: X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(body). */
export function verifyWhatsAppSignature(rawBody: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}
