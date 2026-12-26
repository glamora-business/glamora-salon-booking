import { formatINR, monthlyRevenue, type Business } from "@app/core";
import { Card, PageHeader } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";

export const metadata = { title: "Overview" };

const DAY = 86_400_000;

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
    </Card>
  );
}

export default async function AdminOverview() {
  await requirePlatformAdmin("");
  const db = createServiceClient();
  const now = Date.now();
  const d7 = new Date(now - 7 * DAY).toISOString();
  const d30 = new Date(now - 30 * DAY).toISOString();
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);

  const [salons, paying, trialing, pastDue, new7, new30, users, contactNew, callbackNew, hiddenReviews, bookings30, appts, featured] = await Promise.all([
    count(db.from("businesses").select("id", { count: "exact", head: true })),
    db.from("businesses").select("plan, billing_period, is_founding").eq("subscription_status", "active").limit(20000),
    count(db.from("businesses").select("id", { count: "exact", head: true }).eq("subscription_status", "trialing")),
    count(db.from("businesses").select("id", { count: "exact", head: true }).eq("subscription_status", "past_due")),
    count(db.from("businesses").select("id", { count: "exact", head: true }).gte("created_at", d7)),
    count(db.from("businesses").select("id", { count: "exact", head: true }).gte("created_at", d30)),
    count(db.from("profiles").select("id", { count: "exact", head: true })),
    count(db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new")),
    count(db.from("callback_requests").select("id", { count: "exact", head: true }).eq("status", "new")),
    count(db.from("reviews").select("id", { count: "exact", head: true }).eq("is_hidden", true)),
    count(db.from("appointments").select("id", { count: "exact", head: true }).gte("starts_at", d30)),
    db.from("appointments").select("price, paid, status").gte("starts_at", d30).eq("status", "completed").limit(20000),
    db.from("featured_listings").select("amount").eq("status", "active").not("razorpay_payment_id", "is", null).gte("created_at", d30),
  ]);

  const gmv = ((appts.data ?? []) as { price: number; paid: boolean }[]).filter((a) => a.paid).reduce((s, a) => s + Number(a.price), 0);
  const featuredRevenue = ((featured.data ?? []) as { amount: number }[]).reduce((s, f) => s + Number(f.amount), 0);
  const subs = (paying.data ?? []) as Pick<Business, "plan" | "billing_period" | "is_founding">[];
  const active = subs.length;
  const mrr = formatINR(subs.reduce((s, b) => s + monthlyRevenue(b.plan, b.billing_period, b.is_founding), 0));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Overview" description="How Glamora is doing right now." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Salons" value={salons} hint={`${new7} new this week · ${new30} in 30 days`} />
        <Stat label="Paying" value={active} hint={`${trialing} on trial · ${pastDue} past due`} />
        <Stat label="Monthly recurring" value={mrr} hint="From each paying salon’s plan, before GST" />
        <Stat label="Users" value={users} />
        <Stat label="Bookings (30 days)" value={bookings30} />
        <Stat label="Salon takings (30 days)" value={formatINR(gmv)} hint="Paid, completed visits" />
        <Stat label="Featured revenue (30 days)" value={formatINR(featuredRevenue)} />
        <Stat label="Hidden reviews" value={hiddenReviews} />
      </div>
      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-neutral-500">Needs attention</h2>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="New contact messages" value={contactNew} />
        <Stat label="New callback requests" value={callbackNew} />
      </div>
    </div>
  );
}
