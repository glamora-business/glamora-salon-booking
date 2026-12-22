import { describe, expect, it } from "vitest";
import { birthdayMessage, upcomingBirthdays } from "../birthdays";

const c = (id: string, birthday: string | null, extra: object = {}) => ({ id, full_name: `Client ${id}`, phone: null, birthday, ...extra });

describe("upcomingBirthdays", () => {
  it("lists birthdays today through six days ahead, soonest first", () => {
    const rows = upcomingBirthdays([c("a", "1990-12-27"), c("b", "1985-12-22"), c("c", "2000-12-29"), c("d", "1999-12-30")], "2026-12-22");
    expect(rows.map((r) => [r.client.id, r.daysAway])).toEqual([["b", 0], ["a", 5]]);
  });
  it("wraps around the end of the year", () => {
    const rows = upcomingBirthdays([c("a", "1990-01-02")], "2026-12-30");
    expect(rows[0].date).toBe("2027-01-02");
    expect(rows[0].daysAway).toBe(3);
  });
  it("celebrates 29 February on 28 February in a non-leap year", () => {
    expect(upcomingBirthdays([c("a", "1992-02-29")], "2027-02-26")[0].date).toBe("2027-02-28");
  });
  it("keeps 29 February in a leap year", () => {
    expect(upcomingBirthdays([c("a", "1992-02-29")], "2028-02-27")[0].date).toBe("2028-02-29");
  });
  it("skips opt-outs, missing and malformed birthdays", () => {
    expect(upcomingBirthdays([c("a", "1990-12-23", { marketing_opt_out: true }), c("b", null), c("c", "garbage")], "2026-12-22")).toEqual([]);
  });
});

describe("birthdayMessage", () => {
  it("uses the first name and the salon", () => {
    expect(birthdayMessage("Asha Rao", "Glow")).toContain("Happy birthday Asha");
  });
});
