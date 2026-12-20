/** Numbers and to-do items for the dashboard's "Today" page. */
import type { BusinessRole } from "./roles";

type Num = number | string | null | undefined;
export type TodayAppointment = { id: string; starts_at: string; ends_at: string; status: string; price: Num; paid: boolean };

export type TodaySummary = {
  total: number;
  completed: number;
  /** Booked or confirmed visits that have not ended yet. */
  remaining: number;
  cancelled: number;
  /** Completed visits not yet marked as paid. */
  unpaid: number;
  /** Booked or confirmed visits still to come, soonest first (a visit running now counts). */
  upcoming: TodayAppointment[];
};

export function summarizeToday<T extends TodayAppointment>(appointments: T[], now: Date = new Date()): Omit<TodaySummary, "upcoming"> & { upcoming: T[] } {
  let completed = 0;
  let cancelled = 0;
  let unpaid = 0;
  const upcoming: T[] = [];
  let total = 0;
  for (const a of appointments) {
    if (a.status === "cancelled" || a.status === "no_show") {
      cancelled++;
      continue;
    }
    total++;
    if (a.status === "completed") {
      completed++;
      if (!a.paid) unpaid++;
    } else if (new Date(a.ends_at) > now) {
      upcoming.push(a);
    }
  }
  upcoming.sort((x, y) => new Date(x.starts_at).getTime() - new Date(y.starts_at).getTime());
  return { total, completed, remaining: upcoming.length, cancelled, unpaid, upcoming };
}

export type AttentionItem = { key: string; label: string; href: string; tone: "red" | "amber" | "brand" };

export function attentionItems(input: {
  role: BusinessRole;
  lowStock: number;
  outOfStock: number;
  /** Yesterday had paid sales but the day was never closed. */
  yesterdayUnclosed: boolean;
  unpaidCompleted: number;
  unrepliedReviews: number;
}): AttentionItem[] {
  const items: AttentionItem[] = [];
  if (input.unpaidCompleted > 0) {
    items.push({ key: "unpaid", label: `${input.unpaidCompleted} completed visit${input.unpaidCompleted === 1 ? "" : "s"} not marked as paid`, href: "/business/calendar", tone: "amber" });
  }
  if (input.yesterdayUnclosed) {
    items.push({ key: "cash", label: "Yesterday's cash is not closed yet", href: "/business/cash", tone: "amber" });
  }
  if (input.outOfStock > 0) {
    items.push({ key: "out", label: `${input.outOfStock} product${input.outOfStock === 1 ? " is" : "s are"} out of stock`, href: "/business/inventory", tone: "red" });
  }
  if (input.lowStock > 0) {
    items.push({ key: "low", label: `${input.lowStock} product${input.lowStock === 1 ? " is" : "s are"} running low`, href: "/business/inventory", tone: "amber" });
  }
  if (input.role === "owner" && input.unrepliedReviews > 0) {
    items.push({ key: "reviews", label: `${input.unrepliedReviews} review${input.unrepliedReviews === 1 ? "" : "s"} waiting for your reply`, href: "/business/reviews", tone: "brand" });
  }
  return items;
}
