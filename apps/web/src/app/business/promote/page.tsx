import { formatINR } from "@app/core";
import { Badge, Card, PageHeader } from "@/components/ui";
import { MAX_SPONSORED_SLOTS, featuredPlans } from "@/config/featured";
import { requireBusiness } from "@/lib/auth";
import { isPaymentsConfigured } from "@/lib/razorpay";
import { PlanPicker } from "./buy-button";

export const metadata = { title: "Promote your salon" };

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function PromotePage() {
  const { business, supabase } = await requireBusiness();
  const { data } = await supabase
    .from("featured_listings")
    .select("id, plan_days, amount, status, starts_at, ends_at")
    .eq("business_id", business.id)
    .eq("status", "active")
    .order("starts_at", { ascending: false });
  const listings = data ?? [];
  const now = Date.now();
  const live = listings.find((l) => new Date(l.starts_at!).getTime() <= now && new Date(l.ends_at!).getTime() > now);
  const available = isPaymentsConfigured();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Promote your salon"
        description={`Show your salon at the top of search and on the home page, clearly labelled Sponsored. Up to ${MAX_SPONSORED_SLOTS} salons are shown at a time and they rotate every hour, so everyone who promotes gets a fair share of visibility.`}
      />
      {live && (
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="font-semibold">Your salon is being promoted</p>
            <p className="text-sm text-neutral-500">Until {fmt(live.ends_at!)}</p>
          </div>
          <Badge tone="green">Sponsored</Badge>
        </Card>
      )}
      {!business.is_published && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Publish your salon first. Only live salons can be promoted.</p>}
      {!available && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Online payments are not switched on for this deployment yet.</p>}
      <PlanPicker plans={featuredPlans} disabled={!available || !business.is_published} />
      <p className="text-sm text-neutral-500">
        A new plan starts when your current one ends. Promotion does not guarantee more bookings, and fees are not refundable once the promotion has started.
      </p>
      {listings.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold">History</h2>
          <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
            {listings.map((l) => (
              <div key={l.id} className="flex justify-between gap-3 p-3 text-sm">
                <span>
                  {fmt(l.starts_at!)} to {fmt(l.ends_at!)} ({l.plan_days} days)
                </span>
                <span className="font-medium">{formatINR(Number(l.amount))}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
