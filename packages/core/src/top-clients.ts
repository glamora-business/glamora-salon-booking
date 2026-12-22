import { istDateString } from "./time";

export interface SpendRow {
  client_id: string | null;
  starts_at: string;
  status: string;
  price: number | string;
  paid?: boolean | null;
}

export interface TopClient {
  clientId: string;
  visits: number;
  spent: number;
  /** IST date of the last counted visit. */
  lastVisit: string;
}

/** Clients ranked by spend on completed, paid visits, then by number of visits. Clients with no spend are left out. */
export function topClients(rows: SpendRow[], limit = 10): TopClient[] {
  const by = new Map<string, TopClient>();
  for (const r of rows) {
    if (!r.client_id || r.status !== "completed" || !r.paid) continue;
    const price = Number(r.price);
    if (!(price > 0)) continue;
    const d = istDateString(r.starts_at);
    const cur = by.get(r.client_id) ?? { clientId: r.client_id, visits: 0, spent: 0, lastVisit: d };
    cur.visits += 1;
    cur.spent += price;
    if (d > cur.lastVisit) cur.lastVisit = d;
    by.set(r.client_id, cur);
  }
  return [...by.values()].sort((a, b) => b.spent - a.spent || b.visits - a.visits || a.clientId.localeCompare(b.clientId)).slice(0, limit);
}
