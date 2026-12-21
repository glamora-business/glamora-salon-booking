import { describe, expect, it } from "vitest";
import { isClientTag, normalizeTags, SAFETY_TAGS } from "../client-tags";

describe("normalizeTags", () => {
  it("keeps known tags once, in a fixed order", () => {
    expect(normalizeTags(["allergy", "vip", "allergy"])).toEqual(["vip", "allergy"]);
  });
  it("drops unknown and non-string values", () => {
    expect(normalizeTags(["hacker", 3, null, "vip"])).toEqual(["vip"]);
  });
  it("returns an empty list for no input", () => {
    expect(normalizeTags([])).toEqual([]);
  });
});

describe("isClientTag", () => {
  it("recognises tags", () => {
    expect(isClientTag("vip")).toBe(true);
    expect(isClientTag("nope")).toBe(false);
  });
  it("treats allergy as a safety tag", () => {
    expect(SAFETY_TAGS).toContain("allergy");
  });
});
