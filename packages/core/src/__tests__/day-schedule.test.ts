import { describe, expect, it } from "vitest";
import { scheduleItems, scheduleText } from "../day-schedule";

const a = (starts_at: string, status = "booked", name = "Asha", service = "Haircut", staff_name: string | null = "Meera") => ({
  starts_at,
  status,
  client: { full_name: name },
  service: { name: service },
  staff_name,
});

describe("scheduleItems", () => {
  it("drops cancelled appointments and sorts by time", () => {
    const rows = scheduleItems([a("2026-12-22T08:30:00Z"), a("2026-12-22T04:30:00Z"), a("2026-12-22T06:00:00Z", "cancelled")]);
    expect(rows.map((r) => r.starts_at)).toEqual(["2026-12-22T04:30:00Z", "2026-12-22T08:30:00Z"]);
  });
});

describe("scheduleText", () => {
  it("lists time, client, service and professional in Indian time", () => {
    const text = scheduleText("Glow", "Tue 22 Dec", [a("2026-12-22T04:30:00Z")]);
    expect(text).toContain("Glow - Tue 22 Dec");
    expect(text).toContain("1 appointment");
    expect(text).toContain("10:00 am  Asha - Haircut - with Meera");
  });
  it("says so when the day is empty", () => {
    expect(scheduleText("Glow", "Tue 22 Dec", [a("2026-12-22T04:30:00Z", "cancelled")])).toContain("No appointments.");
  });
  it("leaves out a missing professional", () => {
    expect(scheduleText("Glow", "d", [a("2026-12-22T04:30:00Z", "booked", "Asha", "Facial", null)])).toContain("10:00 am  Asha - Facial");
  });
});
