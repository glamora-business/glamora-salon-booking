import { describe, expect, it } from "vitest";
import { cleanGoogleReviewUrl } from "../google-review";

describe("cleanGoogleReviewUrl", () => {
  it("accepts https Google links", () => {
    expect(cleanGoogleReviewUrl("https://g.page/r/abc/review")).toBe("https://g.page/r/abc/review");
    expect(cleanGoogleReviewUrl(" https://www.google.com/maps/place/x ")).toBe("https://www.google.com/maps/place/x");
    expect(cleanGoogleReviewUrl("https://maps.app.goo.gl/abc123")).toBe("https://maps.app.goo.gl/abc123");
  });
  it("clears on empty input", () => {
    expect(cleanGoogleReviewUrl("")).toBe("");
    expect(cleanGoogleReviewUrl(null)).toBe("");
  });
  it("rejects other hosts, plain http, lookalikes, credentials and junk", () => {
    expect(cleanGoogleReviewUrl("http://g.page/r/abc")).toBeNull();
    expect(cleanGoogleReviewUrl("https://evil.com/google.com")).toBeNull();
    expect(cleanGoogleReviewUrl("https://notgoogle.com/x")).toBeNull();
    expect(cleanGoogleReviewUrl("https://google.com.evil.com/x")).toBeNull();
    expect(cleanGoogleReviewUrl("https://user:pw@google.com/x")).toBeNull();
    expect(cleanGoogleReviewUrl("javascript:alert(1)")).toBeNull();
    expect(cleanGoogleReviewUrl("not a url")).toBeNull();
  });
});
