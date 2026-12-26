import { describe, expect, it } from "vitest";
import { effectivePlan, hasFeature, monthlyRevenue, staffLimit } from "../plans";

describe("plans", () => {
  it("gives a trial everything, whatever the stored plan says", () => {
    expect(effectivePlan({ subscription_status: "trialing", plan: "starter" })).toBe("pro");
  });
  it("limits a paying Starter salon", () => {
    const b = { subscription_status: "active", plan: "starter" } as const;
    expect(hasFeature(b, "reports")).toBe(false);
    expect(staffLimit(b)).toBe(3);
  });
  it("keeps a paying Pro salon unlocked", () => {
    const b = { subscription_status: "active", plan: "pro" } as const;
    expect(hasFeature(b, "inventory")).toBe(true);
    expect(staffLimit(b)).toBe(15);
  });
  it("counts yearly and founding subscriptions by what they pay per month", () => {
    expect(monthlyRevenue("pro", "monthly", false)).toBe(999);
    expect(monthlyRevenue("pro", "monthly", true)).toBe(699);
    expect(monthlyRevenue("starter", "yearly", false)).toBe(417);
  });
});
