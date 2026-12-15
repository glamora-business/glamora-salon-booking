import { describe, expect, it } from "vitest";
import { loyaltyProgress, normalizeReferralCode, referralLink } from "../rewards";

describe("loyaltyProgress", () => {
  it("starts at zero", () => expect(loyaltyProgress(0)).toEqual({ completed: 0, inCycle: 0, remaining: 5 }));
  it("counts within the cycle", () => expect(loyaltyProgress(3)).toEqual({ completed: 3, inCycle: 3, remaining: 2 }));
  it("restarts after each reward", () => expect(loyaltyProgress(10)).toEqual({ completed: 10, inCycle: 0, remaining: 5 }));
  it("never goes negative", () => expect(loyaltyProgress(-2).completed).toBe(0));
});

describe("referral helpers", () => {
  it("builds the sign-up link", () => {
    expect(referralLink("https://glamora.example/", "GL1A2B3C")).toBe("https://glamora.example/signup?ref=GL1A2B3C");
  });
  it("normalises valid codes and rejects the rest", () => {
    expect(normalizeReferralCode(" gl1a2b3c ")).toBe("GL1A2B3C");
    expect(normalizeReferralCode("bad code!")).toBeNull();
    expect(normalizeReferralCode("")).toBeNull();
    expect(normalizeReferralCode(null)).toBeNull();
  });
});
