import { addDays, formatDay, formatINR, hasFeature, isSubscriptionUsable, istDateString, istToDate, previousWeek, summarizeWeek, type Business } from "@app/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { site } from "@/config/site";
import { esc, sendEmail } from "@/lib/email";

type Row = { status: string; price: number; paid: boolean; service: { name: string } | null };

/**
 * Emails each salon owner a summary of last week (Monday to Sunday). Safe to call more than once a day:
 * a salon is only emailed once per week, tracked in `weekly_summary_sent_for`. Owners can opt out in Settings.
 */
export async function sendWeeklySummaries(db: SupabaseClient, now: Date = new Date()) {
  const today = istDateString(now);
  const week = previousWeek(today);
  const { data: businesses, error } = await db
    .from("businesses")
    .select("id, name, slug, email, owner_id, subscription_status, plan, trial_ends_at, weekly_summary_sent_for")
    .eq("weekly_summary", true)
    .eq("is_published", true)
    .or(`weekly_summary_sent_for.is.null,weekly_summary_sent_for.lt.${week.from}`)
    .limit(500);
  if (error) throw new Error(error.message);

  let sent = 0;
  for (const b of (businesses ?? []) as Pick<Business, "id" | "name" | "slug" | "email" | "owner_id" | "subscription_status" | "plan" | "trial_ends_at">[]) {
    if (!isSubscriptionUsable(b, now) || !hasFeature(b, "weekly-summary")) continue;
    try {
      const fromIso = istToDate(week.from, "00:00").toISOString();
      const toIso = istToDate(week.to, "00:00").toISOString();
      const [appts, clients, owner] = await Promise.all([
        db.from("appointments").select("status, price, paid, service:services(name)").eq("business_id", b.id).gte("starts_at", fromIso).lt("starts_at", toIso).limit(5000),
        db.from("clients").select("id", { count: "exact", head: true }).eq("business_id", b.id).gte("created_at", fromIso).lt("created_at", toIso),
        db.from("profiles").select("email, full_name").eq("id", b.owner_id).maybeSingle(),
      ]);
      const to = b.email || owner.data?.email;
      if (!to) continue;
      const rows = (appts.data ?? []) as unknown as Row[];
      const s = summarizeWeek(rows.map((r) => ({ status: r.status, price: r.price, paid: r.paid, serviceName: r.service?.name })));
      const label = `${formatDay(week.from, { day: "numeric", month: "short" })} – ${formatDay(addDays(week.to, -1), { day: "numeric", month: "short" })}`;
      const first = (owner.data?.full_name ?? "").split(" ")[0];

      // Nothing happened and no new clients: a "0 / 0 / 0" email is noise, so skip it but still mark the week done.
      if (s.completed + s.cancelled + s.noShows === 0 && (clients.count ?? 0) === 0) {
        await db.from("businesses").update({ weekly_summary_sent_for: week.from }).eq("id", b.id);
        continue;
      }

      await sendEmail({
        to,
        subject: `${b.name}: your week in numbers (${label})`,
        html: `<p>Hi${first ? ` ${esc(first)}` : ""}, here is how <strong>${esc(b.name)}</strong> did last week (${esc(label)}).</p>
          <table style="border-collapse:collapse;font-size:15px">
            <tr><td style="padding:4px 16px 4px 0;color:#666">Sales collected</td><td><strong>${esc(formatINR(s.revenue))}</strong></td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666">Completed visits</td><td><strong>${s.completed}</strong></td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666">New clients</td><td><strong>${clients.count ?? 0}</strong></td></tr>
            <tr><td style="padding:4px 16px 4px 0;color:#666">Cancelled / no-shows</td><td><strong>${s.cancelled} / ${s.noShows}</strong></td></tr>
            ${s.topService ? `<tr><td style="padding:4px 16px 4px 0;color:#666">Top service</td><td><strong>${esc(s.topService)}</strong></td></tr>` : ""}
          </table>
          <p><a href="${site.url}/business/reports">See the full report</a></p>
          <p style="color:#888;font-size:12px">Don't want this email? Turn it off in <a href="${site.url}/business/settings">Settings</a>.</p>`,
      });
      await db.from("businesses").update({ weekly_summary_sent_for: week.from }).eq("id", b.id);
      sent++;
    } catch (e) {
      console.error("weekly summary failed", b.id, e);
    }
  }
  return { checked: businesses?.length ?? 0, sent };
}
