import { formatDate, formatINR } from "@app/core";
import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { PackagesManager, type PackageRow, type SoldRow } from "./packages-manager";

export const metadata = { title: "Packages" };

type SoldQuery = {
  id: string;
  name: string;
  kind: string;
  sessions_total: number;
  sessions_used: number;
  price_paid: number;
  expires_at: string;
  buyer: { full_name: string | null } | null;
};

export default async function PackagesPage() {
  const { business, supabase } = await requireBusiness("manage");
  const [{ data: services }, { data: packages }] = await Promise.all([
    supabase.from("services").select("id, name").eq("business_id", business.id).eq("is_active", true).order("name"),
    supabase
      .from("packages")
      .select("id, kind, name, price, service_id, sessions, discount_percent, validity_days, is_active")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false }),
  ]);
  // Who bought what. Customer profiles are private, so this reads with the service client after the access check above.
  const { data: sold } = await createServiceClient()
    .from("package_purchases")
    .select("id, name, kind, sessions_total, sessions_used, price_paid, expires_at, buyer:profiles!package_purchases_user_id_fkey(full_name)")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const soldRows: SoldRow[] = ((sold ?? []) as unknown as SoldQuery[]).map((r) => ({
    id: r.id,
    name: r.name,
    buyer: r.buyer?.full_name ?? "Customer",
    detail: r.kind === "sessions" ? `${r.sessions_used}/${r.sessions_total} sessions used` : "Membership",
    paid: formatINR(Number(r.price_paid)),
    until: formatDate(r.expires_at, { day: "numeric", month: "short", year: "numeric" }),
  }));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Packages & memberships"
        description="Sell a bundle of sessions (for example 5 facials) or a membership with a percentage off everything. Customers pay online and use them when they book."
      />
      <PackagesManager services={(services ?? []) as { id: string; name: string }[]} packages={(packages ?? []) as PackageRow[]} sold={soldRows} />
    </div>
  );
}
