import { istDateString } from "./time";

const IST_OFFSET_MS = 330 * 60_000;

export interface BusyRow {
  starts_at: string;
  status: string;
  price?: number | string;
  client_id?: string | null;
}

/** Bookings per weekday (0 = Monday ... 6 = Sunday) and hour (0 to 23), in Indian time. Cancelled bookings are ignored. */
export function busyHours(rows: BusyRow[]): number[][] {
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const r of rows) {
    if (r.status === "cancelled") continue;
    const ist = new Date(new Date(r.starts_at).getTime() + IST_OFFSET_MS);
    grid[(ist.getUTCDay() + 6) % 7][ist.getUTCHours()] += 1;
  }
  return grid;
}

export interface HourCell {
  day: number;
  hour: number;
  count: number;
}

/** The fullest and the emptiest hours inside opening times. Only hours with bookings anywhere in the week count as open. */
export function busiestAndQuietest(grid: number[][], n = 3): { busiest: HourCell[]; quietest: HourCell[] } {
  const hasBookings = (h: number) => grid.some((d) => d[h] > 0);
  const cells: HourCell[] = [];
  grid.forEach((d, day) => d.forEach((count, hour) => hasBookings(hour) && cells.push({ day, hour, count })));
  const busiest = [...cells].sort((a, b) => b.count - a.count || a.day - b.day || a.hour - b.hour).filter((c) => c.count > 0).slice(0, n);
  const quietest = [...cells].sort((a, b) => a.count - b.count || a.day - b.day || a.hour - b.hour).slice(0, n);
  return { busiest, quietest };
}

export interface ClientMix {
  newClients: number;
  returningClients: number;
  /** Share of clients seen in the period who had visited before, 0 to 100. */
  repeatRate: number;
}

/**
 * New clients had their first completed visit inside the period; returning clients visited inside it and also before.
 * `history` is every completed visit of the salon (any date), `period` the visits inside the chosen range.
 */
export function clientMix(period: BusyRow[], history: BusyRow[], from: string): ClientMix {
  const first = new Map<string, string>();
  for (const r of history) {
    if (r.status !== "completed" || !r.client_id) continue;
    const d = istDateString(r.starts_at);
    const cur = first.get(r.client_id);
    if (!cur || d < cur) first.set(r.client_id, d);
  }
  const seen = new Set<string>();
  for (const r of period) if (r.status === "completed" && r.client_id) seen.add(r.client_id);
  let newClients = 0;
  let returningClients = 0;
  for (const id of seen) {
    const f = first.get(id);
    if (!f || f >= from) newClients++;
    else returningClients++;
  }
  const total = newClients + returningClients;
  return { newClients, returningClients, repeatRate: total ? Math.round((returningClients / total) * 100) : 0 };
}

export interface Rates {
  total: number;
  noShowRate: number;
  cancelRate: number;
  averageTicket: number;
}

/** No-show and cancellation rates over all bookings in the period, and the average price of completed visits. */
export function bookingRates(rows: BusyRow[]): Rates {
  const total = rows.length;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const done = rows.filter((r) => r.status === "completed");
  const sum = done.reduce((s, r) => s + Number(r.price ?? 0), 0);
  return {
    total,
    noShowRate: pct(rows.filter((r) => r.status === "no_show").length),
    cancelRate: pct(rows.filter((r) => r.status === "cancelled").length),
    averageTicket: done.length ? Math.round(sum / done.length) : 0,
  };
}

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const dayName = (day: number) => DAY_NAMES[day] ?? "";

/** "6 pm" style label for an hour of the day. */
export function hourLabel(h: number): string {
  const suffix = h >= 12 ? "pm" : "am";
  return `${h % 12 === 0 ? 12 : h % 12} ${suffix}`;
}

/** Plain-language suggestions from the numbers. Empty when there is too little data to say anything useful. */
export function insightTips(input: { rates: Rates; mix: ClientMix; quietest: HourCell[]; busiest: HourCell[] }): string[] {
  const tips: string[] = [];
  const { rates, mix, quietest, busiest } = input;
  if (rates.total < 10) return tips;
  if (rates.noShowRate >= 8) tips.push(`${rates.noShowRate}% of bookings are no-shows. Reminders are on by default; asking for a deposit under Payments protects the slot.`);
  if (rates.cancelRate >= 15) tips.push(`${rates.cancelRate}% of bookings are cancelled. Turn on the waitlist so cancelled slots are refilled.`);
  const q = quietest[0];
  if (q) tips.push(`${dayName(q.day)} at ${hourLabel(q.hour)} is your quietest hour. A small offer for that time can fill it.`);
  const b = busiest[0];
  if (b && b.count >= 5) tips.push(`${dayName(b.day)} at ${hourLabel(b.hour)} is your busiest hour. Make sure enough of the team is on shift then.`);
  if (mix.newClients + mix.returningClients >= 10 && mix.repeatRate < 30) tips.push(`Only ${mix.repeatRate}% of clients came back. Win-back messages in Settings bring lapsed clients back.`);
  return tips;
}
