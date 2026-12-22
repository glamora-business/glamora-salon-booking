import { addDays, istDateString } from "./time";

export interface DueBackVisit {
  client_id: string | null;
  starts_at: string;
  status: string;
}

export interface DueBackClient {
  id: string;
  full_name: string;
  phone: string | null;
  marketing_opt_out?: boolean | null;
}

export interface DueBackRow {
  client: DueBackClient;
  /** IST date of the last completed visit. */
  lastVisit: string;
  daysAgo: number;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * Clients whose last completed visit is at least `days` days ago and who have nothing booked ahead, longest absence first.
 * Clients who opted out of marketing, and clients who never completed a visit, are left out.
 * `visits` holds completed and upcoming appointments; other statuses are ignored.
 */
export function dueBack(clients: DueBackClient[], visits: DueBackVisit[], today: string, days: number): DueBackRow[] {
  const cutoff = addDays(today, -days);
  const last = new Map<string, string>();
  const hasUpcoming = new Set<string>();
  const now = Date.now();
  for (const v of visits) {
    if (!v.client_id) continue;
    if (v.status === "completed") {
      const d = istDateString(v.starts_at);
      if (!last.get(v.client_id) || d > last.get(v.client_id)!) last.set(v.client_id, d);
    } else if ((v.status === "booked" || v.status === "confirmed") && new Date(v.starts_at).getTime() >= now) {
      hasUpcoming.add(v.client_id);
    }
  }
  const rows: DueBackRow[] = [];
  for (const c of clients) {
    if (c.marketing_opt_out) continue;
    const lastVisit = last.get(c.id);
    if (!lastVisit || lastVisit > cutoff || hasUpcoming.has(c.id)) continue;
    rows.push({ client: c, lastVisit, daysAgo: daysBetween(lastVisit, today) });
  }
  return rows.sort((a, b) => b.daysAgo - a.daysAgo || a.client.full_name.localeCompare(b.client.full_name));
}

/** The first line of a personal message from the salon, used as the prefilled WhatsApp text. */
export function dueBackMessage(clientName: string, salonName: string): string {
  const first = clientName.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, it has been a while since your last visit to ${salonName}. We would love to see you again. Would you like to book your next appointment?`;
}
