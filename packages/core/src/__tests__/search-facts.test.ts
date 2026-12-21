import { describe, expect, it } from "vitest";
import { applyFactFilters, normalizeAudience, parseAudienceFilter, type SalonFacts } from "../search-facts";
import type { SalonSearchResult } from "../types";

const salon = (id: string): SalonSearchResult => ({ id, name: id, slug: id, category: "Hair salon", area: null, city: "Pune", cover_url: null, rating: null, review_count: 0, min_price: null });
const facts = new Map<string, SalonFacts>([
  ["a", { audience: "everyone", open_now: true }],
  ["b", { audience: "women", open_now: false }],
  ["c", { audience: "men", open_now: true }],
]);
const all = [salon("a"), salon("b"), salon("c"), salon("d")];
const ids = (list: SalonSearchResult[]) => list.map((s) => s.id);

describe("applyFactFilters", () => {
  it("returns everything when no filter is active", () => {
    expect(ids(applyFactFilters(all, facts, {}))).toEqual(["a", "b", "c", "d"]);
  });
  it("keeps only salons open now", () => {
    expect(ids(applyFactFilters(all, facts, { open: true }))).toEqual(["a", "c"]);
  });
  it("matches salons for everyone and the chosen audience", () => {
    expect(ids(applyFactFilters(all, facts, { audience: "women" }))).toEqual(["a", "b"]);
    expect(ids(applyFactFilters(all, facts, { audience: "men" }))).toEqual(["a", "c"]);
  });
  it("combines filters and drops salons with unknown facts", () => {
    expect(ids(applyFactFilters(all, facts, { open: true, audience: "women" }))).toEqual(["a"]);
  });
});

describe("audience parsing", () => {
  it("accepts only women or men as a filter", () => {
    expect(parseAudienceFilter("women")).toBe("women");
    expect(parseAudienceFilter("everyone")).toBeNull();
    expect(parseAudienceFilter("x")).toBeNull();
  });
  it("normalizes owner input", () => {
    expect(normalizeAudience("men")).toBe("men");
    expect(normalizeAudience("nope")).toBe("everyone");
    expect(normalizeAudience(null)).toBe("everyone");
  });
});
