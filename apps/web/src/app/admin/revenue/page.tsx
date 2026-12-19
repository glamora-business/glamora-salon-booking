import { formatDate, formatINR } from "@app/core";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { endFeaturedListing } from "../actions";

export const metadata = { title: "Revenue" };

const fmt = (d: string | null) => (d ? formatDate(d, { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function RevenuePage() {
  await requirePlatformAdmin("revenue");
  const db = createServiceClient();
  const [listings, events, subs] = await Promise.all([
    db.from("featured_listings").select("id, plan_days, amount, status, starts_at, ends_at, razorpay_payment_id, created_at, business:businesses(name)").order("created_at", { ascending: false }).limit(50),
    db.from("billing_events").select("id, event, created_at, business:businesses(name)").order("created_at", { ascending: false }).limit(50),
    db.from("businesses").select("subscription_status"),
  ]);
  const l = (listings.data ?? []) as unknown as { id: string; plan_days: number; amount: number; status: string; starts_at: string | null; ends_at: string | null; razorpay_payment_id: string | null; created_at: string; business: { name: string } | null }[];
  const e = (events.data ?? []) as unknown as { id: string; event: string; created_at: string; business: { name: string } | null }[];
  const counts: Record<string, number> = {};
  for (const s of (subs.data ?? []) as { subscription_status: string }[]) counts[s.subscription_status] = (counts[s.subscription_status] ?? 0) + 1;
  const paid = l.filter((x) => x.razorpay_payment_id);
  const total = paid.reduce((s, x) => s + Number(x.amount), 0);
  const now = Date.now();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Revenue" description="Subscriptions and sponsored placements." />
      <div className="mb-6 flex flex-wrap gap-2">
        {["active", "trialing", "past_due", "cancelled", "expired"].map((s) => <Badge key={s} tone={s === "active" ? "green" : "neutral"}>{s.replace("_", " ")}: {counts[s] ?? 0}</Badge>)}
      </div>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">Featured listings · {formatINR(total)} paid (latest 50)</h2>
      {l.length === 0 ? <EmptyState title="No featured listings yet" /> : (
        <Card className="mb-8 divide-y divide-neutral-100">
          {l.map((x) => {
            const live = x.status === "active" && x.ends_at && new Date(x.ends_at).getTime() > now;
            return (
              <div key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{x.business?.name ?? "Deleted salon"}</p>
                  <p className="text-xs text-neutral-500">{x.plan_days} days · {formatINR(x.amount)} · {x.starts_at ? `${fmt(x.starts_at)} to ${fmt(x.ends_at)}` : `bought ${fmt(x.created_at)}`}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={live ? "green" : x.status === "pending" ? "amber" : "neutral"}>{live ? "Live" : x.status}</Badge>
                  {live && (
                    <form action={endFeaturedListing}>
                      <input type="hidden" name="id" value={x.id} />
                      <Button size="sm" variant="outline">End now</Button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">Recent payment events</h2>
      {e.length === 0 ? <EmptyState title="No payment events yet" /> : (
        <Card className="divide-y divide-neutral-100">
          {e.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className="min-w-0 truncate">{x.business?.name ?? "Unknown salon"} · <span className="text-neutral-500">{x.event}</span></span>
              <span className="shrink-0 text-xs text-neutral-500">{fmt(x.created_at)}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
