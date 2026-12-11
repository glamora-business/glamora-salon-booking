import { describe, expect, it } from "vitest";
import { businessSchema, clientSchema, emptyToNull, reviewSchema, serviceSchema, slugify, staffSchema } from "../schemas";
import { isSubscriptionUsable } from "../types";

const validBusiness = { name: "Glow Studio", category: "Hair salon", city: "Lucknow" };

describe("businessSchema", () => {
  it("accepts the minimum required fields", () => {
    expect(businessSchema.safeParse(validBusiness).success).toBe(true);
  });

  it("accepts empty strings for optional fields (HTML forms submit them)", () => {
    const r = businessSchema.safeParse({ ...validBusiness, phone: "", email: "", pincode: "", address: "" });
    expect(r.success).toBe(true);
  });

  it("rejects a short name or city", () => {
    expect(businessSchema.safeParse({ ...validBusiness, name: "A" }).success).toBe(false);
    expect(businessSchema.safeParse({ ...validBusiness, city: "L" }).success).toBe(false);
  });

  it("requires a 6-digit pincode when given", () => {
    expect(businessSchema.safeParse({ ...validBusiness, pincode: "226001" }).success).toBe(true);
    expect(businessSchema.safeParse({ ...validBusiness, pincode: "22600" }).success).toBe(false);
    expect(businessSchema.safeParse({ ...validBusiness, pincode: "22600a" }).success).toBe(false);
  });

  it("validates phone numbers", () => {
    expect(businessSchema.safeParse({ ...validBusiness, phone: "+91 98111 22334" }).success).toBe(true);
    expect(businessSchema.safeParse({ ...validBusiness, phone: "call me" }).success).toBe(false);
  });

  it("validates email format", () => {
    expect(businessSchema.safeParse({ ...validBusiness, email: "owner@example.com" }).success).toBe(true);
    expect(businessSchema.safeParse({ ...validBusiness, email: "not-an-email" }).success).toBe(false);
  });
});

describe("serviceSchema", () => {
  it("coerces form strings to numbers and defaults the buffer to 0", () => {
    const r = serviceSchema.parse({ name: "Haircut", duration_min: "45", price: "549" });
    expect(r.duration_min).toBe(45);
    expect(r.price).toBe(549);
    expect(r.buffer_min).toBe(0);
    expect(r.online_booking).toBe(true);
  });

  it("rejects durations outside 5-600 minutes and negative prices", () => {
    expect(serviceSchema.safeParse({ name: "Haircut", duration_min: 2, price: 100 }).success).toBe(false);
    expect(serviceSchema.safeParse({ name: "Haircut", duration_min: 601, price: 100 }).success).toBe(false);
    expect(serviceSchema.safeParse({ name: "Haircut", duration_min: 30, price: -1 }).success).toBe(false);
  });
});

describe("staffSchema", () => {
  it("defaults the calendar colour and rejects invalid hex colours", () => {
    expect(staffSchema.parse({ name: "Ravi" }).color).toBe("#7c3aed");
    expect(staffSchema.safeParse({ name: "Ravi", color: "purple" }).success).toBe(false);
  });
});

describe("clientSchema", () => {
  it("requires a name", () => {
    expect(clientSchema.safeParse({ full_name: "" }).success).toBe(false);
    expect(clientSchema.safeParse({ full_name: "Rahul Verma" }).success).toBe(true);
  });
});

describe("reviewSchema", () => {
  const appointment_id = "3f8c1c2e-6a7b-4e0a-9b1d-2f5a7c9d1e33";

  it("accepts ratings 1 to 5 and coerces strings", () => {
    expect(reviewSchema.parse({ appointment_id, rating: "5" }).rating).toBe(5);
  });

  it("rejects 0, 6 and decimals", () => {
    for (const rating of [0, 6, 4.5]) {
      expect(reviewSchema.safeParse({ appointment_id, rating }).success).toBe(false);
    }
  });

  it("rejects a malformed appointment id", () => {
    expect(reviewSchema.safeParse({ appointment_id: "123", rating: 5 }).success).toBe(false);
  });
});

describe("slugify", () => {
  it("lowercases, strips punctuation and joins words with hyphens", () => {
    expect(slugify("Glow Studio & Spa!")).toBe("glow-studio-spa");
  });

  it("removes accents", () => {
    expect(slugify("  Café  Bleu ")).toBe("cafe-bleu");
  });

  it("trims leading/trailing hyphens and caps the length at 60", () => {
    expect(slugify("--Hello--")).toBe("hello");
    expect(slugify("a".repeat(100))).toHaveLength(60);
  });
});

describe("emptyToNull", () => {
  it("converts empty strings to null but keeps other falsy values", () => {
    expect(emptyToNull({ a: "", b: "x", c: 0, d: false })).toEqual({ a: null, b: "x", c: 0, d: false });
  });
});

describe("isSubscriptionUsable", () => {
  const now = new Date("2026-11-18T10:00:00Z");
  const future = "2026-11-25T10:00:00Z";
  const past = "2026-11-10T10:00:00Z";

  it("is true for active subscriptions", () => {
    expect(isSubscriptionUsable({ subscription_status: "active", trial_ends_at: past }, now)).toBe(true);
  });

  it("is true while the trial is running and false once it has ended", () => {
    expect(isSubscriptionUsable({ subscription_status: "trialing", trial_ends_at: future }, now)).toBe(true);
    expect(isSubscriptionUsable({ subscription_status: "trialing", trial_ends_at: past }, now)).toBe(false);
  });

  it("is false for past_due, cancelled and expired", () => {
    for (const subscription_status of ["past_due", "cancelled", "expired"] as const) {
      expect(isSubscriptionUsable({ subscription_status, trial_ends_at: future }, now)).toBe(false);
    }
  });
});
