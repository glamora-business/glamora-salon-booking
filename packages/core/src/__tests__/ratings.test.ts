import { describe, expect, it } from "vitest";
import { ratingStats } from "../ratings";

describe("ratingStats", () => {
  it("returns empty stats for no reviews", () => {
    expect(ratingStats([])).toEqual({ count: 0, average: null, counts: [0, 0, 0, 0, 0] });
  });
  it("counts and averages ratings", () => {
    const s = ratingStats([5, 5, 4, 1]);
    expect(s.counts).toEqual([1, 0, 0, 1, 2]);
    expect(s.count).toBe(4);
    expect(s.average).toBe(3.8);
  });
  it("ignores invalid values", () => {
    expect(ratingStats([0, 6, NaN, 3]).count).toBe(1);
  });
});
