import { describe, expect, it } from "vitest";
import { bottomBarSections, canSeeSection, hasAccess, isTeamRole, sectionLevel } from "../roles";

describe("hasAccess", () => {
  it("lets the owner do everything", () => {
    for (const level of ["owner", "manage", "operate", "team"] as const) expect(hasAccess("owner", level)).toBe(true);
  });
  it("keeps owner-only areas away from the team", () => {
    for (const role of ["manager", "receptionist", "stylist"] as const) expect(hasAccess(role, "owner")).toBe(false);
  });
  it("gives managers manage and operate access", () => {
    expect(hasAccess("manager", "manage")).toBe(true);
    expect(hasAccess("manager", "operate")).toBe(true);
  });
  it("limits receptionists to the front desk", () => {
    expect(hasAccess("receptionist", "operate")).toBe(true);
    expect(hasAccess("receptionist", "manage")).toBe(false);
  });
  it("limits stylists to their own calendar", () => {
    expect(hasAccess("stylist", "team")).toBe(true);
    expect(hasAccess("stylist", "operate")).toBe(false);
  });
  it("denies a missing role", () => {
    expect(hasAccess(null, "team")).toBe(false);
    expect(hasAccess(undefined, "team")).toBe(false);
  });
});

describe("sections", () => {
  it("defaults unknown sections to owner only", () => {
    expect(sectionLevel("billing")).toBe("owner");
    expect(canSeeSection("manager", "payments")).toBe(false);
  });
  it("shows each role only its sections", () => {
    expect(canSeeSection("stylist", "calendar")).toBe(true);
    expect(canSeeSection("stylist", "today")).toBe(false);
    expect(canSeeSection("receptionist", "today")).toBe(true);
    expect(canSeeSection("stylist", "clients")).toBe(false);
    expect(canSeeSection("receptionist", "clients")).toBe(true);
    expect(canSeeSection("receptionist", "reports")).toBe(false);
    expect(canSeeSection("manager", "reports")).toBe(true);
    expect(canSeeSection("manager", "activity")).toBe(true);
    expect(canSeeSection("receptionist", "cash")).toBe(true);
    expect(canSeeSection("stylist", "cash")).toBe(false);
    expect(canSeeSection("receptionist", "inventory")).toBe(true);
    expect(canSeeSection("stylist", "inventory")).toBe(false);
    expect(canSeeSection("receptionist", "staff-pay")).toBe(false);
    expect(canSeeSection("manager", "staff-pay")).toBe(true);
  });
});

describe("isTeamRole", () => {
  it("accepts team roles and rejects owner or junk", () => {
    expect(isTeamRole("stylist")).toBe(true);
    expect(isTeamRole("owner")).toBe(false);
    expect(isTeamRole("admin")).toBe(false);
    expect(isTeamRole(undefined)).toBe(false);
  });
});

describe("bottomBarSections", () => {
  it("pins the daily sections for the front desk and owners", () => {
    expect(bottomBarSections("owner")).toEqual(["today", "calendar", "clients", "cash"]);
    expect(bottomBarSections("manager")).toEqual(["today", "calendar", "clients", "cash"]);
    expect(bottomBarSections("receptionist")).toEqual(["today", "calendar", "clients", "cash"]);
  });
  it("gives a stylist only the calendar", () => expect(bottomBarSections("stylist")).toEqual(["calendar"]));
  it("gives nobody nothing", () => expect(bottomBarSections(null)).toEqual([]));
  it("honours the limit", () => expect(bottomBarSections("owner", 2)).toEqual(["today", "calendar"]));
});
