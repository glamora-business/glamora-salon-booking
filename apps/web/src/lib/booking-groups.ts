import type { SupabaseClient } from "@supabase/supabase-js";

// Group lookups never throw: before the multi-service migration is applied the column does not exist, and that must not
// break confirmations, reminders or review requests for ordinary single-service bookings.

/** Maps appointment id to booking group id for the appointments that belong to a multi-service visit. */
export async function groupsFor(db: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!ids.length) return out;
  const { data, error } = await db.from("appointments").select("id, booking_group_id").in("id", ids).not("booking_group_id", "is", null);
  if (error) return out;
  for (const r of (data ?? []) as { id: string; booking_group_id: string }[]) out.set(r.id, r.booking_group_id);
  return out;
}

/** True when an earlier appointment of the same visit exists, so a message for the visit was (or will be) sent for that one. */
export async function isLaterInGroup(db: SupabaseClient, groupId: string, startsAt: string): Promise<boolean> {
  const { data, error } = await db.from("appointments").select("starts_at").eq("booking_group_id", groupId).order("starts_at").limit(1);
  if (error) return false;
  return Boolean(data?.[0] && new Date(data[0].starts_at).getTime() < new Date(startsAt).getTime());
}
