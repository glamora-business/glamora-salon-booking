import { describe, expect, it } from "vitest";
import { topClients } from "../top-clients";

const row = (client_id: string | null, price: number, date: string, extra: Partial<{ status: string; paid: boolean }> = {}) => ({
  client_id,
  price,
  starts_at: `${date}T06:00:00Z`,
  status: extra.status ?? "completed",
  paid: extra.paid ?? true,
});

describe("topClients", () => {
  it("ranks by spend and tracks visits and last visit", () => {
    const top = topClients([row("a", 500, "2026-12-01"), row("a", 700, "2026-12-10"), row("b", 1500, "2026-12-05"), row("c", 300, "2026-12-02")]);
    expect(top.map((t) => t.clientId)).toEqual(["b", "a", "c"]);
    expect(top[1]).toEqual({ clientId: "a", visits: 2, spent: 1200, lastVisit: "2026-12-10" });
  });
  it("breaks ties by visits", () => {
    const top = topClients([row("a", 1000, "2026-12-01"), row("b", 500, "2026-12-01"), row("b", 500, "2026-12-02")]);
    expect(top[0].clientId).toBe("b");
  });
  it("ignores unpaid, not completed, anonymous and zero-price visits", () => {
    expect(topClients([row("a", 500, "2026-12-01", { paid: false }), row("a", 500, "2026-12-01", { status: "no_show" }), row(null, 500, "2026-12-01"), row("a", 0, "2026-12-01")])).toEqual([]);
  });
  it("limits the list", () => {
    const rows = Array.from({ length: 15 }, (_, i) => row(`c${i}`, 100 + i, "2026-12-01"));
    expect(topClients(rows, 10)).toHaveLength(10);
  });
});
