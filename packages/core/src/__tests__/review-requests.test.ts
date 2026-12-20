import { describe, expect, it } from "vitest";
import { reviewRequestDecision, reviewRequestWindow, type ReviewRequestCandidate } from "../review-requests";

const NOW = new Date("2026-12-21T12:00:00Z");
const base: ReviewRequestCandidate = { status: "completed", ends_at: "2026-12-21T06:00:00Z", customer_id: "u1", review_requested_at: null, business: { review_requests: true }, hasReview: false, email: "a@b.com" };

describe("reviewRequestDecision", () => {
  it("sends 2 to 48 hours after the visit", () => expect(reviewRequestDecision(base, NOW)).toBe("send"));
  it("waits during the first 2 hours", () => expect(reviewRequestDecision({ ...base, ends_at: "2026-12-21T11:00:00Z" }, NOW)).toBe("wait"));
  it("gives up after 48 hours", () => expect(reviewRequestDecision({ ...base, ends_at: "2026-12-19T11:00:00Z" }, NOW)).toBe("skip"));
  it("skips when already asked, reviewed, switched off or without an email", () => {
    expect(reviewRequestDecision({ ...base, review_requested_at: "2026-12-21T09:00:00Z" }, NOW)).toBe("skip");
    expect(reviewRequestDecision({ ...base, hasReview: true }, NOW)).toBe("skip");
    expect(reviewRequestDecision({ ...base, business: { review_requests: false } }, NOW)).toBe("skip");
    expect(reviewRequestDecision({ ...base, email: null }, NOW)).toBe("skip");
  });
  it("skips walk-ins without an account, demo data and visits that did not happen", () => {
    expect(reviewRequestDecision({ ...base, customer_id: null }, NOW)).toBe("skip");
    expect(reviewRequestDecision({ ...base, is_demo: true }, NOW)).toBe("skip");
    expect(reviewRequestDecision({ ...base, status: "no_show" }, NOW)).toBe("skip");
  });
  it("treats a missing setting as on", () => expect(reviewRequestDecision({ ...base, business: {} }, NOW)).toBe("send"));
});

describe("reviewRequestWindow", () => {
  it("spans 48 hours ago to 2 hours ago", () => {
    expect(reviewRequestWindow(NOW)).toEqual({ from: "2026-12-19T12:00:00.000Z", to: "2026-12-21T10:00:00.000Z" });
  });
});
