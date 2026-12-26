import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { OffersManager, type Coupon } from "./offers-manager";

export const metadata = { title: "Offers" };

export default async function OffersPage() {
  const { business, supabase } = await requireBusiness("owner", "offers");
  const [{ data: coupons }, { data: redemptions }] = await Promise.all([
    supabase.from("coupons").select("*").eq("business_id", business.id).is("owner_user_id", null).order("created_at", { ascending: false }),
    supabase.from("coupon_redemptions").select("coupon_id, discount"),
  ]);
  const usage = new Map<string, { uses: number; given: number }>();
  for (const r of redemptions ?? []) {
    const cur = usage.get(r.coupon_id) ?? { uses: 0, given: 0 };
    usage.set(r.coupon_id, { uses: cur.uses + 1, given: cur.given + Number(r.discount) });
  }
  const rows = ((coupons ?? []) as Coupon[]).map((c) => ({ ...c, ...(usage.get(c.id) ?? { uses: 0, given: 0 }) }));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Offers" description="Promo codes and automatic discounts for your online bookings. Discounts are checked on our servers when a customer books." />
      <OffersManager coupons={rows} />
    </div>
  );
}
