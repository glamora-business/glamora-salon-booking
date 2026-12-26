import { reviewRequestDecision, reviewRequestWindow } from "@app/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { site } from "@/config/site";
import { groupsFor, isLaterInGroup } from "@/lib/booking-groups";
import { esc, sendEmail } from "@/lib/email";

type Row = {
  id: string;
  starts_at: string;
  status: string;
  ends_at: string;
  customer_id: string | null;
  review_requested_at: string | null;
  is_demo: boolean;
  client: { full_name: string; email: string | null } | null;
  service: { name: string } | null;
  business: { name: string; review_requests: boolean | null } | null;
};

/**
 * Emails customers once, 2 to 48 hours after a completed visit, asking for a review. Called by the daily reminders job.
 * Every visit it looks at is marked as handled, so nobody is asked twice and visits that cannot be asked are not rechecked.
 */
export async function sendReviewRequests(db: SupabaseClient): Promise<{ checked: number; sent: number }> {
  const { from, to } = reviewRequestWindow();
  const { data, error } = await db
    .from("appointments")
    .select("id, starts_at, status, ends_at, customer_id, review_requested_at, is_demo, client:clients(full_name, email), service:services(name), business:businesses(name, review_requests)")
    .eq("status", "completed")
    .is("review_requested_at", null)
    .not("customer_id", "is", null)
    .gte("ends_at", from)
    .lte("ends_at", to)
    .limit(300);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return { checked: 0, sent: 0 };

  const { data: reviews } = await db.from("reviews").select("appointment_id").in("appointment_id", rows.map((r) => r.id));
  const reviewed = new Set((reviews ?? []).map((r) => r.appointment_id as string));

  const groups = await groupsFor(db, rows.map((r) => r.id));
  let sent = 0;
  for (const r of rows) {
    // One request per visit: later services of a multi-service visit are marked as handled without emailing again.
    const groupId = groups.get(r.id);
    if (groupId && (await isLaterInGroup(db, groupId, r.starts_at))) {
      await db.from("appointments").update({ review_requested_at: new Date().toISOString() }).eq("id", r.id);
      continue;
    }
    const decision = reviewRequestDecision({
      status: r.status,
      ends_at: r.ends_at,
      customer_id: r.customer_id,
      review_requested_at: r.review_requested_at,
      is_demo: r.is_demo,
      business: r.business,
      hasReview: reviewed.has(r.id),
      email: r.client?.email ?? null,
    });
    if (decision === "wait") continue;
    if (decision === "send" && r.client?.email && r.business) {
      try {
        await sendEmail({
          to: r.client.email,
          subject: `How was your visit to ${r.business.name}?`,
          html: `<p>Hi ${esc(r.client.full_name)},</p>
            <p>Thanks for visiting <strong>${esc(r.business.name)}</strong>${r.service ? ` for ${esc(r.service.name)}` : ""}. A short review helps other people choose, and helps the salon.</p>
            <p><a href="${site.url}/account">Rate your visit</a> (it takes under a minute).</p>`,
        });
        sent++;
      } catch (e) {
        // Leave it unmarked so tomorrow's run can try again while the visit is still inside the window.
        console.error("review request failed", r.id, (e as Error).message);
        continue;
      }
    }
    await db.from("appointments").update({ review_requested_at: new Date().toISOString() }).eq("id", r.id);
  }
  return { checked: rows.length, sent };
}
