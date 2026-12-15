import { describe, expect, it } from "vitest";
import { previousWeek, summarizeWeek, weeklyTrend } from "../insights";

describe("previousWeek", () => {
  it("returns the last full Monday-Sunday week", () => {
    // 2026-12-14 is a Monday
    expect(previousWeek("2026-12-14")).toEqual({ from: "2026-12-07", to: "2026-12-14" });
    expect(previousWeek("2026-12-17")).toEqual({ from: "2026-12-07", to: "2026-12-14" });
    expect(previousWeek("2026-12-20")).toEqual({ from: "2026-12-07", to: "2026-12-14" });
  });
});

describe("weeklyTrend", () => {
  const today = "2026-12-17"; // Thursday, week starts 2026-12-14
  it("returns the requested number of weeks ending with the current one", () => {
    const t = weeklyTrend([], today, 4);
    expect(t.map((p) => p.start)).toEqual(["2026-11-23", "2026-11-30", "2026-12-07", "2026-12-14"]);
  });
  it("buckets completed paid sales and visits by week", () => {
    const rows = [
      { starts_at: "2026-12-15T06:00:00Z", status: "completed", price: 500, paid: true },
      { starts_at: "2026-12-16T06:00:00Z", status: "completed", price: 300, paid: false },
      { starts_at: "2026-12-08T06:00:00Z", status: "completed", price: 200, paid: true },
      { starts_at: "2026-12-08T06:00:00Z", status: "cancelled", price: 900, paid: true },
      { starts_at: "2025-01-01T06:00:00Z", status: "completed", price: 999, paid: true },
    ];
    const t = weeklyTrend(rows, today, 4);
    expect(t[3]).toMatchObject({ revenue: 500, visits: 2 });
    expect(t[2]).toMatchObject({ revenue: 200, visits: 1 });
    expect(t[0]).toMatchObject({ revenue: 0, visits: 0 });
  });
  it("puts Sunday evening IST in the right week", () => {
    // 2026-12-13 (Sunday) 21:00 IST = 15:30 UTC belongs to the week starting 2026-12-07
    const t = weeklyTrend([{ starts_at: "2026-12-13T15:30:00Z", status: "completed", price: 100, paid: true }], today, 2);
    expect(t[0]).toMatchObject({ start: "2026-12-07", visits: 1 });
  });
});

describe("summarizeWeek", () => {
  it("counts outcomes, sales and the top service", () => {
    const s = summarizeWeek([
      { status: "completed", price: 500, paid: true, serviceName: "Haircut" },
      { status: "completed", price: 300, paid: true, serviceName: "Haircut" },
      { status: "completed", price: 800, paid: false, serviceName: "Facial" },
      { status: "cancelled", price: 100 },
      { status: "no_show", price: 100 },
    ]);
    expect(s).toEqual({ completed: 3, cancelled: 1, noShows: 1, revenue: 800, topService: "Haircut" });
  });
  it("handles an empty week", () => {
    expect(summarizeWeek([])).toEqual({ completed: 0, cancelled: 0, noShows: 0, revenue: 0, topService: null });
  });
});
