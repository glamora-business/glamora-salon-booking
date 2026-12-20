import { describe, expect, it } from "vitest";
import { canSeeSection } from "../roles";
import { INSTAGRAM_BIO_LIMIT, instagramBio, whatsappInvite } from "../share-kit";

describe("instagramBio", () => {
  it("names the salon, its kind and city, and asks people to book", () => {
    const bio = instagramBio({ name: "Glow Studio", category: "Hair salon", city: "Jaipur" });
    expect(bio).toContain("Glow Studio | Hair salon in Jaipur");
    expect(bio).toContain("Book online");
  });

  it("works without a category or city", () => {
    expect(instagramBio({ name: "Glow Studio" })).toBe("Glow Studio\nBook online 24/7 👇");
  });

  it("stays within Instagram's limit for long names", () => {
    const bio = instagramBio({ name: "The Very Long Named Beauty and Wellness Studio ".repeat(5), category: "Unisex salon and spa", city: "Bengaluru" });
    expect(bio.length).toBeLessThanOrEqual(INSTAGRAM_BIO_LIMIT);
    expect(bio.endsWith("Book online 24/7 👇")).toBe(true);
  });
});

describe("whatsappInvite", () => {
  it("includes the booking link", () => {
    expect(whatsappInvite({ name: "Glow", url: "https://x.test/s/glow" })).toContain("https://x.test/s/glow");
  });
});

describe("share section", () => {
  it("is for owners and managers only", () => {
    expect(canSeeSection("owner", "share")).toBe(true);
    expect(canSeeSection("manager", "share")).toBe(true);
    expect(canSeeSection("receptionist", "share")).toBe(false);
    expect(canSeeSection("stylist", "share")).toBe(false);
  });
});
