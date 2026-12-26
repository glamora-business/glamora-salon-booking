import { describe, expect, it } from "vitest";
import { birthdayLookup, cleanOffer, clampWinBackDays, isValidBirthday } from "../win-back";

describe("clampWinBackDays", () => {
  it("keeps allowed windows and falls back otherwise", () => {
    expect(clampWinBackDays("45")).toBe(45);
    expect(clampWinBackDays(90)).toBe(90);
    expect(clampWinBackDays("7")).toBe(60);
    expect(clampWinBackDays(undefined)).toBe(60);
  });
});

describe("cleanOffer", () => {
  it("trims, joins lines and limits length", () => {
    expect(cleanOffer("  10% off\n your next   visit ")).toBe("10% off your next visit");
    expect(cleanOffer("x".repeat(500))).toHaveLength(140);
  });
  it("turns empty text into null", () => {
    expect(cleanOffer("   ")).toBeNull();
    expect(cleanOffer(null)).toBeNull();
  });
});

describe("birthdayLookup", () => {
  it("also matches 29 February on 28 February in a non-leap year", () => {
    expect(birthdayLookup("2027-02-28")).toEqual({ month: 2, day: 28, year: 2027, feb29: true });
  });
  it("does not in a leap year or on other days", () => {
    expect(birthdayLookup("2028-02-28").feb29).toBe(false);
    expect(birthdayLookup("2027-03-01").feb29).toBe(false);
  });
});

describe("isValidBirthday", () => {
  const today = "2026-12-21";
  it("accepts real past dates", () => {
    expect(isValidBirthday("1995-06-15", today)).toBe(true);
    expect(isValidBirthday("2000-02-29", today)).toBe(true);
  });
  it("rejects impossible, future and very old dates", () => {
    expect(isValidBirthday("2001-02-29", today)).toBe(false);
    expect(isValidBirthday("2027-01-01", today)).toBe(false);
    expect(isValidBirthday("1900-01-01", today)).toBe(false);
    expect(isValidBirthday("15/06/1995", today)).toBe(false);
  });
});
