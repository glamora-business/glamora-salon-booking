"use server";

import { requireBusiness } from "@/lib/auth";

export type QuickClient = { id: string; full_name: string; phone: string | null };

/** Looks up a few clients by name or phone for the quick-jump palette. Same access as the Clients page. */
export async function searchClientsQuick(query: string): Promise<QuickClient[]> {
  const { business, supabase } = await requireBusiness("operate");
  const term = query.trim().replace(/[%,()]/g, "").slice(0, 40);
  if (term.length < 2) return [];
  const { data } = await supabase
    .from("clients")
    .select("id, full_name, phone")
    .eq("business_id", business.id)
    .or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`)
    .order("full_name")
    .limit(5);
  return (data ?? []) as QuickClient[];
}
