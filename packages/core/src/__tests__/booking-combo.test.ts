import { describe, expect, it } from "vitest";
import { combineServices, MAX_SERVICES_PER_BOOKING, parseServiceIds, toggleService } from "../booking-combo";

describe("toggleService", () => {
  it("adds in order and removes when chosen again", () => {
    expect(toggleService([], "a")).toEqual(["a"]);
    expect(toggleService(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleService(["a", "b"], "a")).toEqual(["b"]);
  });
  it("stops at the limit", () => {
    const full = Array.from({ length: MAX_SERVICES_PER_BOOKING }, (_, i) => `s${i}`);
    expect(toggleService(full, "extra")).toEqual(full);
  });
});

describe("parseServiceIds", () => {
  it("cleans a comma list", () => {
    expect(parseServiceIds(" a, b ,,a,c")).toEqual(["a", "b", "c"]);
    expect(parseServiceIds(undefined)).toEqual([]);
  });
  it("respects the limit", () => {
    expect(parseServiceIds("1,2,3,4,5,6,7")).toHaveLength(MAX_SERVICES_PER_BOOKING);
  });
});

describe("combineServices", () => {
  it("adds prices and durations and joins names", () => {
    const r = combineServices([
      { id: "1", name: "Haircut", price: 399, duration_min: 45 },
      { id: "2", name: "Beard trim", price: "199.50", duration_min: 20 },
    ]);
    expect(r).toEqual({ name: "Haircut + Beard trim", price: 598.5, duration_min: 65, count: 2 });
  });
  it("is empty for no services", () => {
    expect(combineServices([])).toEqual({ name: "", price: 0, duration_min: 0, count: 0 });
  });
});
