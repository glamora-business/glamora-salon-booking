import type { LedgerKind, PackageLike } from "@app/core";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface LedgerRow {
  id: string;
  amount: number;
  balance_after: number;
  kind: LedgerKind;
  created_at: string;
}

export interface PackagePurchaseRow extends PackageLike {
  id: string;
  business_id: string;
  name: string;
  discount_percent: number | null;
  business: { name: string; slug: string } | null;
}

export interface BoughtGiftCard {
  id: string;
  code: string;
  amount: number;
  status: "active" | "redeemed" | "void";
  expires_at: string;
  recipient_name: string | null;
  recipient_email: string | null;
  created_at: string;
}

// Every reader tolerates the tables not existing yet (migration not applied): it just shows an empty wallet.

export async function getBalance(db: SupabaseClient, userId: string): Promise<number> {
  const { data } = await db.from("credit_wallets").select("balance").eq("user_id", userId).maybeSingle();
  return Number((data as { balance: number } | null)?.balance ?? 0);
}

export async function getLedger(db: SupabaseClient, userId: string, limit = 30): Promise<LedgerRow[]> {
  const { data } = await db
    .from("credit_ledger")
    .select("id, amount, balance_after, kind, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as LedgerRow[]).map((r) => ({ ...r, amount: Number(r.amount), balance_after: Number(r.balance_after) }));
}

export async function getPackagePurchases(db: SupabaseClient, userId: string, businessId?: string): Promise<PackagePurchaseRow[]> {
  let q = db
    .from("package_purchases")
    .select("id, business_id, kind, name, service_id, sessions_total, sessions_used, discount_percent, expires_at, business:businesses(name, slug)")
    .eq("user_id", userId)
    .order("expires_at", { ascending: true });
  if (businessId) q = q.eq("business_id", businessId);
  const { data } = await q;
  return (data ?? []) as unknown as PackagePurchaseRow[];
}

export async function getBoughtGiftCards(db: SupabaseClient, userId: string): Promise<BoughtGiftCard[]> {
  const { data } = await db
    .from("gift_cards")
    .select("id, code, amount, status, expires_at, recipient_name, recipient_email, created_at")
    .eq("buyer_id", userId)
    .order("created_at", { ascending: false });
  return ((data ?? []) as BoughtGiftCard[]).map((g) => ({ ...g, amount: Number(g.amount) }));
}
