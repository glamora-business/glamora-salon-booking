import { site } from "@/config/site";

/** Escape user-provided text before putting it in email HTML. */
export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Sends transactional email through Resend. Logs instead when RESEND_API_KEY is not set (local dev). */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const key = process.env.RESEND_API_KEY;
  const wrapped = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:520px">
    <p style="font-size:20px;font-weight:800">${site.name}</p>${html}
    <p style="color:#888;font-size:12px;margin-top:32px">Sent by ${site.name} · ${site.url}</p></div>`;

  if (!key) {
    console.info(`[email:dev] to=${to} subject="${subject}"`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? `${site.name} <onboarding@resend.dev>`, to, subject, html: wrapped }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}
