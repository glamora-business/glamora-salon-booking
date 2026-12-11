import { describe, expect, it } from "vitest";
import {
  addDays,
  formatClock,
  formatDay,
  formatDuration,
  formatTime,
  istDateString,
  istMinutesOfDay,
  istTimeString,
  istToDate,
  startOfWeek,
  weekdayOf,
} from "../time";

// IST is UTC+05:30 with no daylight saving, so every case below has a fixed UTC equivalent.
describe("IST conversions", () => {
  it("istToDate builds the right UTC instant from an IST date and time", () => {
    expect(istToDate("2026-11-18", "10:00").toISOString()).toBe("2026-11-18T04:30:00.000Z");
    // Early-morning IST is still the previous day in UTC.
    expect(istToDate("2026-11-18", "00:15").toISOString()).toBe("2026-11-17T18:45:00.000Z");
  });

  it("istDateString rolls over to the next day at 18:30 UTC", () => {
    expect(istDateString("2026-11-17T18:29:59Z")).toBe("2026-11-17");
    expect(istDateString("2026-11-17T18:30:00Z")).toBe("2026-11-18");
  });

  it("istDateString crosses a year boundary correctly", () => {
    expect(istDateString("2026-12-31T19:00:00Z")).toBe("2027-01-01");
  });

  it("istMinutesOfDay and istTimeString agree with istToDate (round trip)", () => {
    const d = istToDate("2026-11-18", "17:45");
    expect(istMinutesOfDay(d)).toBe(17 * 60 + 45);
    expect(istTimeString(d)).toBe("17:45");
  });

  it("istTimeString pads single digits", () => {
    expect(istTimeString(istToDate("2026-11-18", "09:05"))).toBe("09:05");
    expect(istTimeString(istToDate("2026-11-18", "00:00"))).toBe("00:00");
  });
});

describe("date arithmetic", () => {
  it("addDays handles month, year and leap-year boundaries", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("weekdayOf returns 0 for Sunday", () => {
    expect(weekdayOf("2026-11-22")).toBe(0); // Sunday
    expect(weekdayOf("2026-11-18")).toBe(3); // Wednesday
  });

  it("startOfWeek returns the Monday of that week (weeks start on Monday)", () => {
    expect(startOfWeek("2026-11-16")).toBe("2026-11-16"); // Monday stays
    expect(startOfWeek("2026-11-18")).toBe("2026-11-16"); // Wednesday
    expect(startOfWeek("2026-11-22")).toBe("2026-11-16"); // Sunday belongs to the week that started Monday
  });
});

describe("formatting", () => {
  it("formatTime shows IST regardless of the machine timezone", () => {
    expect(formatTime("2026-11-18T04:30:00Z")).toMatch(/10:00\s?am/i);
  });

  it("formatDay does not drift across timezones", () => {
    expect(formatDay("2026-11-18", { day: "numeric", month: "short" })).toBe("18 Nov");
  });

  it("formatClock converts 24h database times to 12h", () => {
    expect(formatClock("10:00:00")).toBe("10:00 am");
    expect(formatClock("00:30:00")).toBe("12:30 am");
    expect(formatClock("12:00:00")).toBe("12:00 pm");
    expect(formatClock("13:05:00")).toBe("1:05 pm");
  });

  it("formatDuration", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(90)).toBe("1 hr 30 min");
  });
});
