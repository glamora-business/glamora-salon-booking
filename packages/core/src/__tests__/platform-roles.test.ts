import { describe, expect, it } from "vitest";
import { canSeeAdminSection, isPlatformRole } from "../platform-roles";

describe("canSeeAdminSection", () => {
  it("lets a super admin see everything", () => {
    for (const s of ["", "salons", "users", "support", "revenue", "reviews", "audit"]) expect(canSeeAdminSection("super_admin", s)).toBe(true);
  });
  it("limits support to users, support and reviews", () => {
    for (const s of ["users", "support", "reviews"]) expect(canSeeAdminSection("support", s)).toBe(true);
    for (const s of ["", "salons", "revenue", "audit"]) expect(canSeeAdminSection("support", s)).toBe(false);
  });
  it("denies a missing role", () => {
    expect(canSeeAdminSection(null, "users")).toBe(false);
    expect(canSeeAdminSection(undefined, "")).toBe(false);
  });
});

describe("isPlatformRole", () => {
  it("accepts only known roles", () => {
    expect(isPlatformRole("super_admin")).toBe(true);
    expect(isPlatformRole("support")).toBe(true);
    expect(isPlatformRole("owner")).toBe(false);
    expect(isPlatformRole(null)).toBe(false);
  });
});
