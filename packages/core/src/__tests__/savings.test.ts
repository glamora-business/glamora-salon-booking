import { describe, expect, it } from "vitest";
import { estimateSavings, REMINDER_RECOVERY_RATE } from "../savings";

const base = { noShowsPerMonth: 40, averageTicket: 500, commissionedBookings: 0, commissionPercent: 0, planPrice: 999 };

describe("estimateSavings", () => {
  it("counts the share of no-shows that reminders win back", () => {
    const r = estimateSavings(base);
    expect(r.recoveredFromNoShows).toBe(Math.round(40 * 500 * REMINDER_RECOVERY_RATE));
    expect(r.commissionSaved).toBe(0);
    expect(r.netGain).toBe(r.totalSaved - 999);
  });

  it("adds the commission that no longer goes to another app", () => {
    const r = estimateSavings({ ...base, noShowsPerMonth: 0, commissionedBookings: 100, commissionPercent: 20 });
    expect(r.commissionSaved).toBe(10000);
    expect(r.totalSaved).toBe(10000);
  });

  it("can be negative when the salon has few no-shows", () => {
    expect(estimateSavings({ ...base, noShowsPerMonth: 1, averageTicket: 300 }).netGain).toBeLessThan(0);
  });

  it("ignores negative, huge and non-numeric inputs", () => {
    expect(estimateSavings({ ...base, noShowsPerMonth: -5 }).totalSaved).toBe(0);
    expect(estimateSavings({ ...base, noShowsPerMonth: Number.NaN }).totalSaved).toBe(0);
    expect(estimateSavings({ ...base, noShowsPerMonth: 1e9 }).recoveredFromNoShows).toBe(Math.round(500 * 500 * REMINDER_RECOVERY_RATE));
  });
});
