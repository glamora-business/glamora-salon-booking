import { describe, expect, it } from "vitest";
import { dueBack, dueBackMessage } from "../due-back";

const today = "2026-12-22";
const clients = [
  { id: "a", full_name: "Asha Rao", phone: "9876543210" },
  { id: "b", full_name: "Bela Shah", phone: null },
  { id: "c", full_name: "Charu Jain", phone: "9876500000", marketing_opt_out: true },
  { id: "d", full_name: "Disha Roy", phone: "9876511111" },
  { id: "e", full_name: "Esha Nair", phone: null },
];
const done = (client_id: string, date: string) => ({ client_id, starts_at: `${date}T06:00:00Z`, status: "completed" });

describe("dueBack", () => {
  it("lists clients absent for at least the chosen days, longest first", () => {
    const rows = dueBack(clients, [done("a", "2026-10-01"), done("b", "2026-09-01"), done("d", "2026-12-10")], today, 60);
    expect(rows.map((r) => r.client.id)).toEqual(["b", "a"]);
    expect(rows[0].daysAgo).toBe(112);
  });
  it("includes a client exactly on the cutoff day", () => {
    expect(dueBack(clients, [done("a", "2026-10-23")], today, 60)).toHaveLength(1);
    expect(dueBack(clients, [done("a", "2026-10-24")], today, 60)).toHaveLength(0);
  });
  it("uses the most recent completed visit", () => {
    expect(dueBack(clients, [done("a", "2026-01-01"), done("a", "2026-12-01")], today, 60)).toHaveLength(0);
  });
  it("skips clients with an upcoming booking, opt-outs and clients with no completed visit", () => {
    const future = { client_id: "a", starts_at: "2027-01-05T06:00:00Z", status: "booked" };
    const rows = dueBack(clients, [done("a", "2026-01-01"), future, done("c", "2026-01-01")], today, 60);
    expect(rows).toEqual([]);
  });
  it("ignores cancelled and no-show visits", () => {
    const rows = dueBack(clients, [{ client_id: "a", starts_at: "2026-01-01T06:00:00Z", status: "no_show" }], today, 30);
    expect(rows).toEqual([]);
  });
});

describe("dueBackMessage", () => {
  it("greets by first name and names the salon", () => {
    expect(dueBackMessage("Asha Rao", "Glow Studio")).toContain("Hi Asha");
    expect(dueBackMessage("Asha Rao", "Glow Studio")).toContain("Glow Studio");
  });
  it("copes with an empty name", () => {
    expect(dueBackMessage("  ", "Glow")).toContain("Hi there");
  });
});
