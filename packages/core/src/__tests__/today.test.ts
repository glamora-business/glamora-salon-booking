import { describe, expect, it } from "vitest";
import { attentionItems, summarizeToday } from "../today";

const NOW = new Date("2026-12-21T10:00:00Z");
const a = (id: string, status: string, start: string, end: string, paid = false) => ({ id, status, starts_at: start, ends_at: end, price: 500, paid });

describe("summarizeToday", () => {
  const list = [
    a("1", "completed", "2026-12-21T05:00:00Z", "2026-12-21T06:00:00Z", true),
    a("2", "completed", "2026-12-21T06:00:00Z", "2026-12-21T07:00:00Z", false),
    a("3", "booked", "2026-12-21T12:00:00Z", "2026-12-21T13:00:00Z"),
    a("4", "confirmed", "2026-12-21T10:30:00Z", "2026-12-21T11:00:00Z"),
    a("5", "cancelled", "2026-12-21T11:00:00Z", "2026-12-21T12:00:00Z"),
    a("6", "no_show", "2026-12-21T04:00:00Z", "2026-12-21T05:00:00Z"),
  ];
  it("counts the day without cancelled or no-show visits", () => {
    const s = summarizeToday(list, NOW);
    expect(s).toMatchObject({ total: 4, completed: 2, remaining: 2, cancelled: 2, unpaid: 1 });
  });
  it("lists upcoming visits soonest first", () => {
    expect(summarizeToday(list, NOW).upcoming.map((x) => x.id)).toEqual(["4", "3"]);
  });
  it("keeps a visit that is running now as upcoming", () => {
    const running = [a("r", "confirmed", "2026-12-21T09:30:00Z", "2026-12-21T10:30:00Z")];
    expect(summarizeToday(running, NOW).remaining).toBe(1);
  });
  it("drops a booked visit that already ended", () => {
    const past = [a("p", "booked", "2026-12-21T07:00:00Z", "2026-12-21T08:00:00Z")];
    expect(summarizeToday(past, NOW).remaining).toBe(0);
  });
  it("handles an empty day", () => {
    expect(summarizeToday([], NOW)).toEqual({ total: 0, completed: 0, remaining: 0, cancelled: 0, unpaid: 0, upcoming: [] });
  });
});

describe("attentionItems", () => {
  const none = { role: "owner" as const, lowStock: 0, outOfStock: 0, yesterdayUnclosed: false, unpaidCompleted: 0, unrepliedReviews: 0 };
  it("is empty when all is well", () => expect(attentionItems(none)).toEqual([]));
  it("lists what needs doing", () => {
    const keys = attentionItems({ ...none, lowStock: 2, outOfStock: 1, yesterdayUnclosed: true, unpaidCompleted: 3, unrepliedReviews: 4 }).map((i) => i.key);
    expect(keys).toEqual(["unpaid", "cash", "out", "low", "reviews"]);
  });
  it("only asks the owner to reply to reviews", () => {
    expect(attentionItems({ ...none, role: "manager", unrepliedReviews: 2 })).toEqual([]);
  });
  it("uses singular and plural wording", () => {
    expect(attentionItems({ ...none, lowStock: 1 })[0].label).toBe("1 product is running low");
    expect(attentionItems({ ...none, lowStock: 2 })[0].label).toBe("2 products are running low");
  });
});
