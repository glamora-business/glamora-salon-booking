import { describe, expect, it } from "vitest";
import { formatINR } from "../money";

describe("formatINR", () => {
  it("formats whole rupees with the rupee sign", () => {
    expect(formatINR(549)).toBe("₹549");
  });

  it("uses Indian digit grouping (lakhs / crores)", () => {
    expect(formatINR(1500)).toBe("₹1,500");
    expect(formatINR(123456)).toBe("₹1,23,456");
    expect(formatINR(1234567)).toBe("₹12,34,567");
  });

  it("accepts numeric strings, as Postgres numeric columns come back as strings", () => {
    expect(formatINR("1500")).toBe("₹1,500");
  });

  it("treats null, undefined and empty values as zero", () => {
    expect(formatINR(null)).toBe("₹0");
    expect(formatINR(undefined)).toBe("₹0");
    expect(formatINR(0)).toBe("₹0");
  });

  it("drops paise (maximumFractionDigits is 0)", () => {
    expect(formatINR(499.4)).toBe("₹499");
  });
});
