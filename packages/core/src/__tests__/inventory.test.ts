import { describe, expect, it } from "vitest";
import { isStockReason, stockChange, stockLevel } from "../inventory";

describe("stockLevel", () => {
  it("is out at zero", () => expect(stockLevel(0, 5)).toBe("out"));
  it("is low at or below the alert level", () => {
    expect(stockLevel(5, 5)).toBe("low");
    expect(stockLevel(3, 5)).toBe("low");
  });
  it("is ok above the alert level", () => expect(stockLevel(6, 5)).toBe("ok"));
  it("never warns when no alert level is set", () => expect(stockLevel(1, 0)).toBe("ok"));
  it("accepts numeric strings from the database", () => expect(stockLevel("2.50", "3.00")).toBe("low"));
});

describe("stockChange", () => {
  it("adds on purchase", () => expect(stockChange("purchase", 10, 4)).toBe(10));
  it("removes on use and damage", () => {
    expect(stockChange("used", 2, 10)).toBe(-2);
    expect(stockChange("damaged", 1, 10)).toBe(-1);
  });
  it("turns a counted total into a difference", () => {
    expect(stockChange("adjustment", 7, 10)).toBe(-3);
    expect(stockChange("adjustment", 12, 10)).toBe(2);
  });
  it("does not drift on decimals", () => expect(stockChange("adjustment", 0.3, 0.1)).toBe(0.2));
});

describe("isStockReason", () => {
  it("accepts known reasons only", () => {
    expect(isStockReason("used")).toBe(true);
    expect(isStockReason("stolen")).toBe(false);
  });
});
