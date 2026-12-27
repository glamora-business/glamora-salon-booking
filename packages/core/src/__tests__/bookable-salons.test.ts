import { describe, expect, it } from "vitest";
import { salonsWithServices } from "../bookable-salons";

describe("salonsWithServices", () => {
  it("drops salons without a starting price and keeps zero-priced ones", () => {
    const list = [
      { id: "a", min_price: 499 },
      { id: "b", min_price: null },
      { id: "c", min_price: 0 },
    ];
    expect(salonsWithServices(list).map((s) => s.id)).toEqual(["a", "c"]);
  });
  it("handles an empty list", () => {
    expect(salonsWithServices([])).toEqual([]);
  });
});
