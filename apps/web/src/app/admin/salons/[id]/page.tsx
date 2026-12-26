import { formatDate, formatINR } from "@app/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, Input, PageHeader, Select } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { extendTrial, setSalonPlan, setSalonSuspended, setSubscriptionStatus } from "../../actions";

export const metadata = { title: "Salon" };

const STATUSES = ["trialing", "active", "past_due", "cancelled", "expired"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function SalonDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePlatformAdmin("salons");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = createServiceClient();
  const { data: b } = await db.from("businesses").select("*").eq("id", id).maybeSingle();
  if (!b) notFound();

  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [staff, bookings, done, owner, reviews] = await Promise.all([
    db.from("staff").select("id", { count: "exact", head: true }).eq("business_id", id),
    db.from("appointments").select("id", { count: "exact", head: true }).eq("business_id", id).gte("starts_at", since),
    db.from("appointments").select("price, paid").eq("business_id", id).eq("status", "completed").gte("starts_at", since).limit(5000),
    db.from("profiles").select("full_name, email, phone").eq("id", b.owner_id).maybeSingle(),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("business_id", id),
  ]);
  const takings = ((done.data ?? []) as { price: number; paid: boolean }[]).filter((a) => a.paid).reduce((s, a) => s + Number(a.price), 0);
  const fmt = (d: string) => formatDate(d, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/salons" className="text-sm text-neutral-500 hover:underline">← All salons</Link>
      <PageHeader title={b.name} description={`${b.area ? `${b.area}, ` : ""}${b.city} · /s/${b.slug}`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge tone={b.subscription_status === "active" ? "green" : "brand"}>{b.subscription_status}</Badge>
        {b.is_suspended && <Badge tone="red">Suspended</Badge>}
        {!b.is_published && <Badge>Unpublished by owner</Badge>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Team", staff.count ?? 0], ["Bookings (30d)", bookings.count ?? 0], ["Takings (30d)", formatINR(takings)], ["Reviews", reviews.count ?? 0]].map(([l, v]) => (
          <Card key={String(l)} className="p-4"><p className="text-xs text-neutral-500">{l}</p><p className="mt-1 text-xl font-bold">{v}</p></Card>
        ))}
      </div>

      <Card className="mt-4 space-y-1 p-4 text-sm">
        <p><span className="text-neutral-500">Owner:</span> {owner.data?.full_name ?? "—"} · {owner.data?.email ?? "—"} · {owner.data?.phone ?? "—"}</p>
        <p><span className="text-neutral-500">Joined:</span> {fmt(b.created_at)}</p>
        <p><span className="text-neutral-500">Plan:</span> {b.plan} · {b.billing_period}{b.is_founding ? " · launch offer" : ""}</p>
        <p><span className="text-neutral-500">Trial ends:</span> {fmt(b.trial_ends_at)}</p>
        <p><span className="text-neutral-500">Plan renews:</span> {b.current_period_end ? fmt(b.current_period_end) : "—"}</p>
      </Card>

      <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-neutral-500">Actions</h2>
      <div className="space-y-3">
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm">{b.is_suspended ? "This salon is suspended: hidden from the marketplace and not bookable online." : "Suspend to hide this salon from the marketplace and stop online bookings. The owner cannot undo it."}</p>
          <form action={setSalonSuspended}>
            <input type="hidden" name="business_id" value={b.id} />
            <input type="hidden" name="suspended" value={String(!b.is_suspended)} />
            <Button variant={b.is_suspended ? "outline" : "danger"} size="sm">{b.is_suspended ? "Lift suspension" : "Suspend salon"}</Button>
          </form>
        </Card>
        <Card className="p-4">
          <form action={extendTrial} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="business_id" value={b.id} />
            <span className="text-sm">Extend free trial by</span>
            <Input name="days" type="number" min={1} max={90} defaultValue={7} className="w-20" aria-label="Days" />
            <span className="text-sm">days</span>
            <Button variant="outline" size="sm">Extend</Button>
          </form>
        </Card>
        <Card className="p-4">
          <form action={setSubscriptionStatus} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="business_id" value={b.id} />
            <span className="text-sm">Set subscription status</span>
            <Select name="status" defaultValue={b.subscription_status} className="w-auto">
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Button variant="outline" size="sm">Save</Button>
          </form>
          <p className="mt-2 text-xs text-neutral-500">Overrides what Razorpay reported. A later payment webhook can change it again.</p>
        </Card>
        <Card className="p-4">
          <form action={setSalonPlan} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="business_id" value={b.id} />
            <span className="text-sm">Set plan</span>
            <Select name="plan" defaultValue={`${b.plan}_${b.billing_period}`} className="w-auto">
              <option value="starter_monthly">Starter, monthly</option>
              <option value="starter_yearly">Starter, yearly</option>
              <option value="pro_monthly">Pro, monthly</option>
              <option value="pro_yearly">Pro, yearly</option>
            </Select>
            <Button variant="outline" size="sm">Save</Button>
          </form>
          <p className="mt-2 text-xs text-neutral-500">Changes what the salon can use, not what Razorpay charges. Change the subscription there too.</p>
        </Card>
      </div>
    </div>
  );
}
