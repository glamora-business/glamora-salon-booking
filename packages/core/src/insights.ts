import { addDays, istDateString, startOfWeek } from "./time";

export interface InsightRow {
  starts_at: string;
  status: string;
  price: number | string;
  paid?: boolean | null;
}

export interface WeekPoint {
  /** Monday of the week, as an IST date string. */
  start: string;
  revenue: number;
  visits: number;
}

/** Sales and completed visits for the last `weeks` weeks (oldest first, current week last). Weeks start on Monday. */
export function weeklyTrend(rows: InsightRow[], today: string, weeks = 8): WeekPoint[] {
  const firstStart = addDays(startOfWeek(today), -7 * (weeks - 1));
  const points: WeekPoint[] = Array.from({ length: weeks }, (_, i) => ({ start: addDays(firstStart, i * 7), revenue: 0, visits: 0 }));
  for (const r of rows) {
    if (r.status !== "completed") continue;
    const idx = Math.floor(daysBetween(firstStart, startOfWeek(istDateString(r.starts_at))) / 7);
    if (idx < 0 || idx >= weeks) continue;
    points[idx].visits += 1;
    if (r.paid) points[idx].revenue += Number(r.price);
  }
  return points;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** The last full Monday-to-Sunday week before `today` (IST dates). `to` is exclusive: the following Monday. */
export function previousWeek(today: string): { from: string; to: string } {
  const to = startOfWeek(today);
  return { from: addDays(to, -7), to };
}

export interface WeekSummary {
  completed: number;
  cancelled: number;
  noShows: number;
  revenue: number;
  topService: string | null;
}

export function summarizeWeek(rows: { status: string; price: number | string; paid?: boolean | null; serviceName?: string | null }[]): WeekSummary {
  const services = new Map<string, number>();
  let completed = 0;
  let cancelled = 0;
  let noShows = 0;
  let revenue = 0;
  for (const r of rows) {
    if (r.status === "cancelled") cancelled += 1;
    else if (r.status === "no_show") noShows += 1;
    else if (r.status === "completed") {
      completed += 1;
      if (r.paid) revenue += Number(r.price);
      if (r.serviceName) services.set(r.serviceName, (services.get(r.serviceName) ?? 0) + 1);
    }
  }
  const top = [...services.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return { completed, cancelled, noShows, revenue, topService: top ? top[0] : null };
}
