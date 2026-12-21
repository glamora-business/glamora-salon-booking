import { describe, expect, it } from "vitest";
import { bookingRates, busiestAndQuietest, busyHours, clientMix, hourLabel, insightTips } from "../busy-hours";

// 2026-12-21 is a Monday. 04:30 UTC is 10:00 in India.
const mon10 = "2026-12-21T04:30:00Z";

describe("busyHours", () => {
  it("counts bookings by Indian weekday and hour and ignores cancelled ones", () => {
    const grid = busyHours([
      { starts_at: mon10, status: "booked" },
      { starts_at: mon10, status: "completed" },
      { starts_at: mon10, status: "cancelled" },
    ]);
    expect(grid[0][10]).toBe(2);
  });
  it("moves a late UTC time to the next Indian day", () => {
    // 20:00 UTC on Sunday is 01:30 Monday in India.
    const grid = busyHours([{ starts_at: "2026-12-20T20:00:00Z", status: "booked" }]);
    expect(grid[0][1]).toBe(1);
  });
});

describe("busiestAndQuietest", () => {
  it("only treats hours that have bookings somewhere as open", () => {
    const grid = busyHours([
      { starts_at: mon10, status: "booked" },
      { starts_at: mon10, status: "booked" },
      { starts_at: "2026-12-22T04:30:00Z", status: "booked" },
    ]);
    const { busiest, quietest } = busiestAndQuietest(grid, 1);
    expect(busiest[0]).toEqual({ day: 0, hour: 10, count: 2 });
    expect(quietest[0].count).toBe(0);
    expect(quietest[0].hour).toBe(10);
  });
});

describe("clientMix", () => {
  it("separates new from returning clients", () => {
    const history = [
      { starts_at: "2026-10-01T05:00:00Z", status: "completed", client_id: "a" },
      { starts_at: "2026-12-10T05:00:00Z", status: "completed", client_id: "a" },
      { starts_at: "2026-12-11T05:00:00Z", status: "completed", client_id: "b" },
    ];
    const period = history.filter((r) => r.starts_at >= "2026-12-01");
    expect(clientMix(period, history, "2026-12-01")).toEqual({ newClients: 1, returningClients: 1, repeatRate: 50 });
  });
});

describe("bookingRates", () => {
  it("computes rates and the average ticket", () => {
    const r = bookingRates([
      { starts_at: mon10, status: "completed", price: 500 },
      { starts_at: mon10, status: "completed", price: 700 },
      { starts_at: mon10, status: "no_show" },
      { starts_at: mon10, status: "cancelled" },
    ]);
    expect(r).toEqual({ total: 4, noShowRate: 25, cancelRate: 25, averageTicket: 600 });
  });
  it("is zero for no bookings", () => {
    expect(bookingRates([])).toEqual({ total: 0, noShowRate: 0, cancelRate: 0, averageTicket: 0 });
  });
});

describe("insightTips", () => {
  const mix = { newClients: 8, returningClients: 2, repeatRate: 20 };
  it("stays quiet with too little data", () => {
    expect(insightTips({ rates: { total: 5, noShowRate: 50, cancelRate: 0, averageTicket: 0 }, mix, quietest: [], busiest: [] })).toEqual([]);
  });
  it("warns about no-shows and low repeat rate", () => {
    const tips = insightTips({ rates: { total: 40, noShowRate: 12, cancelRate: 3, averageTicket: 500 }, mix, quietest: [{ day: 1, hour: 14, count: 0 }], busiest: [] });
    expect(tips.some((t) => t.includes("no-shows"))).toBe(true);
    expect(tips.some((t) => t.includes("Tuesday at 2 pm"))).toBe(true);
    expect(tips.some((t) => t.includes("20%"))).toBe(true);
  });
});

describe("hourLabel", () => {
  it("formats noon and midnight", () => {
    expect(hourLabel(0)).toBe("12 am");
    expect(hourLabel(12)).toBe("12 pm");
    expect(hourLabel(18)).toBe("6 pm");
  });
});
