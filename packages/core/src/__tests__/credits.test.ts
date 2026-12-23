import { describe, expect, it } from "vitest";
import {
  applyCredit,
  daysLeft,
  eligiblePackages,
  formatGiftCode,
  isGiftCardAmount,
  normalizeGiftCode,
  packageState,
  sessionsLeft,
  type PackageLike,
} from "../credits";
import { giftCardSchema, packageSchema } from "../schemas";

describe("gift card codes", () => {
  it("accepts any case, spaces and dashes", () => {
    expect(normalizeGiftCode("abcd-efgh-jkmn-pqr2")).toBe("ABCDEFGHJKMNPQR2");
    expect(normalizeGiftCode(" ABCD EFGH JKMN PQR2 ")).toBe("ABCDEFGHJKMNPQR2");
  });
  it("rejects wrong length and look-alike characters", () => {
    expect(normalizeGiftCode("ABCD")).toBeNull();
    expect(normalizeGiftCode("ABCDEFGHJKMNPQR0")).toBeNull(); // zero
    expect(normalizeGiftCode("ABCDEFGHJKMNPQRI")).toBeNull(); // letter I
    expect(normalizeGiftCode("")).toBeNull();
    expect(normalizeGiftCode(null)).toBeNull();
  });
  it("formats in groups of four", () => expect(formatGiftCode("ABCDEFGHJKMNPQR2")).toBe("ABCD-EFGH-JKMN-PQR2"));
  it("only sells the listed amounts", () => {
    expect(isGiftCardAmount(1000)).toBe(true);
    expect(isGiftCardAmount("2000")).toBe(true);
    expect(isGiftCardAmount(750)).toBe(false);
  });
});

describe("applyCredit", () => {
  it("never uses more than the balance or the total", () => {
    expect(applyCredit({ total: 800, dueOnline: 0, balance: 300 })).toEqual({ credit: 300, dueOnline: 0 });
    expect(applyCredit({ total: 800, dueOnline: 0, balance: 5000 })).toEqual({ credit: 800, dueOnline: 0 });
  });
  it("uses nothing without balance", () => {
    expect(applyCredit({ total: 800, dueOnline: 240, balance: 0 })).toEqual({ credit: 0, dueOnline: 240 });
  });
  it("reduces the online amount and can clear it", () => {
    expect(applyCredit({ total: 1000, dueOnline: 300, balance: 100 })).toEqual({ credit: 100, dueOnline: 200 });
    expect(applyCredit({ total: 1000, dueOnline: 300, balance: 400 })).toEqual({ credit: 400, dueOnline: 0 });
  });
  it("never leaves an online payment under 1 rupee", () => {
    const r = applyCredit({ total: 1000, dueOnline: 300, balance: 299.5 });
    expect(r.dueOnline).toBe(1);
    expect(r.credit).toBe(299);
  });
});

const pkg = (over: Partial<PackageLike> = {}): PackageLike => ({
  kind: "sessions",
  service_id: "svc-1",
  sessions_total: 5,
  sessions_used: 2,
  expires_at: "2027-06-30T00:00:00Z",
  ...over,
});

describe("packages", () => {
  it("counts sessions left", () => {
    expect(sessionsLeft(pkg())).toBe(3);
    expect(sessionsLeft(pkg({ sessions_used: 9 }))).toBe(0);
  });
  it("reports the state", () => {
    const now = new Date("2027-01-01T00:00:00Z");
    expect(packageState(pkg(), now)).toBe("active");
    expect(packageState(pkg({ sessions_used: 5 }), now)).toBe("used_up");
    expect(packageState(pkg({ expires_at: "2026-12-31T00:00:00Z" }), now)).toBe("expired");
    expect(packageState(pkg({ kind: "membership", sessions_total: 0, sessions_used: 0 }), now)).toBe("active");
  });
  it("offers only packages for that service, with sessions left, valid on the day", () => {
    const list = [pkg(), pkg({ service_id: "svc-2" }), pkg({ sessions_used: 5 }), pkg({ expires_at: "2027-01-01T00:00:00Z" }), pkg({ kind: "membership" })];
    expect(eligiblePackages(list, "svc-1", "2027-03-01T10:00:00Z")).toHaveLength(1);
  });
  it("counts days left", () => {
    expect(daysLeft("2027-01-11T00:00:00Z", new Date("2027-01-01T00:00:00Z"))).toBe(10);
    expect(daysLeft("2026-01-01T00:00:00Z", new Date("2027-01-01T00:00:00Z"))).toBe(0);
  });
});

describe("package and gift card forms", () => {
  const svc = "11111111-1111-4111-8111-111111111111";
  it("accepts a sessions package", () => {
    const r = packageSchema.safeParse({ kind: "sessions", name: "5 facials", price: "5999", validity_days: "180", service_id: svc, sessions: "5" });
    expect(r.success).toBe(true);
  });
  it("accepts a membership and rejects out of range values", () => {
    expect(packageSchema.safeParse({ kind: "membership", name: "Gold", price: 999, validity_days: 90, discount_percent: 10 }).success).toBe(true);
    expect(packageSchema.safeParse({ kind: "membership", name: "Gold", price: 999, validity_days: 90, discount_percent: 80 }).success).toBe(false);
    expect(packageSchema.safeParse({ kind: "sessions", name: "x", price: 0, validity_days: 5, service_id: svc, sessions: 1 }).success).toBe(false);
  });
  it("validates a gift card order", () => {
    expect(giftCardSchema.safeParse({ amount: "1000", recipient_name: "Riya", recipient_email: "riya@example.com", message: "Enjoy" }).success).toBe(true);
    expect(giftCardSchema.safeParse({ amount: "750", recipient_name: "Riya", recipient_email: "riya@example.com" }).success).toBe(false);
    expect(giftCardSchema.safeParse({ amount: "500", recipient_name: "Riya", recipient_email: "nope" }).success).toBe(false);
  });
});
