import { hasAccess, stockLevel } from "@app/core";
import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { InventoryManager, type Item, type Movement } from "./inventory-manager";

export const metadata = { title: "Inventory" };

export default async function InventoryPage() {
  const { business, supabase, role } = await requireBusiness("operate", "inventory");
  const [items, moves] = await Promise.all([
    supabase.from("inventory_items").select("id, name, unit, quantity, low_stock_at, is_active").eq("business_id", business.id).order("is_active", { ascending: false }).order("name"),
    supabase.from("stock_movements").select("id, item_id, change, quantity_after, reason, note, created_at").eq("business_id", business.id).order("created_at", { ascending: false }).limit(30),
  ]);
  const list = (items.data ?? []) as Item[];
  const attention = list.filter((i) => i.is_active && stockLevel(i.quantity, i.low_stock_at) !== "ok").length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Inventory" description="Track products, record what you buy and use, and get an alert when stock runs low." />
      <InventoryManager items={list} movements={(moves.data ?? []) as Movement[]} attention={attention} canManage={hasAccess(role, "manage")} />
    </div>
  );
}
