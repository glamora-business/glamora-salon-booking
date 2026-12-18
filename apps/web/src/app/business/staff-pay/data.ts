import { commissionSummary, istDateString, istToDate, type PayRow } from "@app/core";
import type { SupabaseClient } from "@supabase/supabase-js";

export function parseMonth(raw: string | undefined | null): string {
  const current = istDateString().slice(0, 7);
  return raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) && raw <= current ? raw : current;
}
export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Commission for every team member for one IST month. Runs as the signed-in user, so row level security applies. */
export async function loadStaffPay(supabase: SupabaseClient, businessId: string, month: string): Promise<PayRow[]> {
  const from = istToDate(`${month}-01`, "00:00").toISOString();
  const to = istToDate(`${shiftMonth(month, 1)}-01`, "00:00").toISOString();
  const [staff, appts, adv] = await Promise.all([
    supabase.from("staff").select("id, name, commission_percent, is_active").eq("business_id", businessId).order("sort_order"),
    supabase.from("appointments").select("staff_id, status, price").eq("business_id", businessId).eq("status", "completed").gte("starts_at", from).lt("starts_at", to).limit(10000),
    supabase.from("expenses").select("staff_id, amount").eq("business_id", businessId).eq("category", "advance").gte("spent_on", `${month}-01`).lt("spent_on", `${shiftMonth(month, 1)}-01`),
  ]);
  const rows = commissionSummary(staff.data ?? [], appts.data ?? [], adv.data ?? []);
  const active = new Map((staff.data ?? []).map((s) => [s.id as string, s.is_active as boolean]));
  // Hide former team members unless they have activity this month.
  return rows.filter((r) => active.get(r.staffId) || r.services > 0 || r.advances > 0);
}
