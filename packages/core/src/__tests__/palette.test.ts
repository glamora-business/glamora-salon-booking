import { describe, expect, it } from "vitest";
import { matchPaletteItems } from "../palette";

const items = [
  { href: "/business/today", label: "Today" },
  { href: "/business/staff-pay", label: "Staff pay" },
  { href: "/business/team", label: "Team" },
  { href: "/business/closures", label: "Closed days" },
];

describe("matchPaletteItems", () => {
  it("keeps everything for an empty query", () => {
    expect(matchPaletteItems(items, "  ")).toHaveLength(4);
  });
  it("ranks starts-with before word-start before contains", () => {
    expect(matchPaletteItems(items, "t").map((i) => i.label)).toEqual(["Today", "Team", "Staff pay"]);
    expect(matchPaletteItems(items, "pa").map((i) => i.label)).toEqual(["Staff pay"]);
  });
  it("is case-insensitive and drops non-matches", () => {
    expect(matchPaletteItems(items, "CLOSED").map((i) => i.label)).toEqual(["Closed days"]);
    expect(matchPaletteItems(items, "zzz")).toEqual([]);
  });
});
