import { formatDateTime, istDateString, weekdayOf } from "@app/core";
import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/config/site";
import { esc, sendEmail } from "@/lib/email";
import { sendBirthdayMessages, sendWinBackMessages } from "@/lib/client-messages";
import { groupsFor, isLaterInGroup } from "@/lib/booking-groups";
import { sendReviewRequests } from "@/lib/review-requests";
import { sendWeeklySummaries } from "@/lib/weekly-summary";
import { sendWhatsAppForAppointment } from "@/lib/whatsapp-notify";
import { createServiceClient } from "@/lib/supabase/server";

// Vercel Cron (see vercel.json) calls this daily at 9am IST and emails clients
// whose appointment starts in the next ~36 hours. Each appointment is reminded once.
// It also asks customers for a review after a completed visit, sends opt-in win-back and birthday emails, and on Mondays emails salon owners their weekly summary.
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = createServiceClient();
  const now = Date.now();
  const { data, error } = await db
    .from("appointments")
    .select("id, starts_at, client:clients(full_name, email), service:services(name), business:businesses(name, slug, phone, address, area, city)")
    .in("status", ["booked", "confirmed"])
    .is("reminder_sent_at", null)
    .gte("starts_at", new Date(now + 2 * 3600_000).toISOString())
    .lt("starts_at", new Date(now + 36 * 3600_000).toISOString())
    .limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const groups = await groupsFor(db, (data ?? []).map((r) => (r as { id: string }).id));
  let sent = 0;
  for (const row of data ?? []) {
    const a = row as unknown as {
      id: string;
      starts_at: string;
      client: { full_name: string; email: string | null } | null;
      service: { name: string } | null;
      business: { name: string; slug: string; phone: string | null; address: string | null; area: string | null; city: string } | null;
    };
    // One reminder per visit: later services of the same visit are marked as reminded without sending again.
    const groupId = groups.get(a.id);
    if (groupId && (await isLaterInGroup(db, groupId, a.starts_at))) {
      await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
      continue;
    }
    if (a.client?.email && a.business) {
      try {
        await sendEmail({
          to: a.client.email,
          subject: `Reminder: ${a.service?.name} at ${a.business.name}`,
          html: `<p>Hi ${esc(a.client.full_name)}, see you soon!</p>
            <p><strong>${esc(a.service?.name)}</strong><br/>${formatDateTime(a.starts_at)}<br/>${esc([a.business.address, a.business.area, a.business.city].filter(Boolean).join(", "))}</p>
            <p>Can’t make it? <a href="${site.url}/account">Manage your booking</a>${a.business.phone ? ` or call ${esc(a.business.phone)}` : ""}.</p>`,
        });
        sent++;
      } catch (e) {
        console.error("reminder failed", a.id, e);
        continue;
      }
    }
    await sendWhatsAppForAppointment(a.id, "reminder");
    await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
  }
  // Vercel's free plan allows two cron jobs, so the review requests and the Monday owner summary ride on this daily run.
  const reviews = await sendReviewRequests(db).catch((e) => {
    console.error("review requests failed", e);
    return { error: (e as Error).message };
  });
  const winBack = await sendWinBackMessages(db).catch((e) => {
    console.error("win-back messages failed", e);
    return { error: (e as Error).message };
  });
  const birthdays = await sendBirthdayMessages(db).catch((e) => {
    console.error("birthday messages failed", e);
    return { error: (e as Error).message };
  });
  let weekly: { checked: number; sent: number } | { error: string } | undefined;
  if (weekdayOf(istDateString()) === 1) {
    weekly = await sendWeeklySummaries(db).catch((e) => {
      console.error("weekly summaries failed", e);
      return { error: (e as Error).message };
    });
  }
  return NextResponse.json({ checked: data?.length ?? 0, sent, reviews, winBack, birthdays, weekly });
}
