import { birthdayLookup, istDateString } from "@app/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { site } from "@/config/site";
import { esc, sendEmail } from "@/lib/email";
import { unsubscribeToken } from "@/lib/unsubscribe";

type WinBackRow = { client_id: string; full_name: string; email: string; business_id: string; business_name: string; slug: string; offer: string | null };

function footer(clientId: string, salon: string): string | null {
  const token = unsubscribeToken(clientId);
  if (!token) return null;
  return `<p style="color:#888;font-size:12px;margin-top:24px">You get this because you have visited ${esc(salon)}. <a href="${site.url}/unsubscribe?t=${encodeURIComponent(token)}">Stop these messages</a>.</p>`;
}

function offerBlock(offer: string | null): string {
  return offer ? `<p style="background:#f7ecfa;border-radius:10px;padding:12px 14px"><strong>${esc(offer)}</strong></p>` : "";
}

/**
 * Emails clients who have not visited for a while, once per lapse. Called by the daily reminders job.
 * Skipped entirely when no signing secret is configured, so a message never goes out without a working unsubscribe link.
 */
export async function sendWinBackMessages(db: SupabaseClient): Promise<{ checked: number; sent: number }> {
  const { data, error } = await db.rpc("win_back_candidates", { p_limit: 200 });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as WinBackRow[];
  let sent = 0;
  for (const r of rows) {
    const foot = footer(r.client_id, r.business_name);
    if (!foot) continue;
    try {
      await sendEmail({
        to: r.email,
        subject: `We miss you at ${r.business_name}`,
        html: `<p>Hi ${esc(r.full_name)},</p>
          <p>It has been a while since your last visit to <strong>${esc(r.business_name)}</strong>. Ready for your next appointment?</p>
          ${offerBlock(r.offer)}
          <p><a href="${site.url}/s/${esc(r.slug)}/book">Book online</a> in under a minute.</p>${foot}`,
      });
      await db.from("clients").update({ win_back_sent_at: new Date().toISOString() }).eq("id", r.client_id);
      sent++;
    } catch (e) {
      console.error("win-back message failed", r.client_id, (e as Error).message);
    }
  }
  return { checked: rows.length, sent };
}

/** Emails clients on their birthday, once per year. Called by the daily reminders job. */
export async function sendBirthdayMessages(db: SupabaseClient): Promise<{ checked: number; sent: number }> {
  const { month, day, year, feb29 } = birthdayLookup(istDateString());
  const { data, error } = await db.rpc("birthday_candidates", { p_month: month, p_day: day, p_year: year, p_feb29: feb29, p_limit: 200 });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as WinBackRow[];
  let sent = 0;
  for (const r of rows) {
    const foot = footer(r.client_id, r.business_name);
    if (!foot) continue;
    try {
      await sendEmail({
        to: r.email,
        subject: `Happy birthday from ${r.business_name}!`,
        html: `<p>Happy birthday, ${esc(r.full_name)}!</p>
          <p>Everyone at <strong>${esc(r.business_name)}</strong> wishes you a lovely day.</p>
          ${offerBlock(r.offer)}
          <p><a href="${site.url}/s/${esc(r.slug)}/book">Treat yourself: book online</a>.</p>${foot}`,
      });
      await db.from("clients").update({ birthday_sent_year: year }).eq("id", r.client_id);
      sent++;
    } catch (e) {
      console.error("birthday message failed", r.client_id, (e as Error).message);
    }
  }
  return { checked: rows.length, sent };
}
