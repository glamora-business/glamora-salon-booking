import { describe, expect, it } from "vitest";
import { filterStates, INDIA_STATES, paginate, salonCountsByState, STATE_GRID, stateBySlug, stateOfCity } from "../states";

describe("INDIA_STATES", () => {
  it("has 28 states and 8 union territories", () => {
    expect(INDIA_STATES.filter((x) => x.kind === "state")).toHaveLength(28);
    expect(INDIA_STATES.filter((x) => x.kind === "ut")).toHaveLength(8);
  });
  it("has unique codes, slugs and map tiles inside the grid", () => {
    expect(new Set(INDIA_STATES.map((x) => x.code)).size).toBe(36);
    expect(new Set(INDIA_STATES.map((x) => x.slug)).size).toBe(36);
    expect(new Set(INDIA_STATES.map((x) => x.tile.join(","))).size).toBe(36);
    for (const x of INDIA_STATES) {
      expect(x.tile[0]).toBeGreaterThanOrEqual(0);
      expect(x.tile[0]).toBeLessThan(STATE_GRID.cols);
      expect(x.tile[1]).toBeGreaterThanOrEqual(0);
      expect(x.tile[1]).toBeLessThan(STATE_GRID.rows);
    }
  });
  it("gives every state at least one city and no city to two states", () => {
    const seen = new Map<string, string>();
    for (const x of INDIA_STATES) {
      expect(x.cities.length).toBeGreaterThan(0);
      for (const c of x.cities) {
        expect(seen.get(c.toLowerCase())).toBeUndefined();
        seen.set(c.toLowerCase(), x.code);
      }
    }
  });
  it("builds readable slugs", () => {
    expect(stateBySlug("jammu-and-kashmir")?.code).toBe("JK");
    expect(stateBySlug("dadra-and-nagar-haveli-and-daman-and-diu")?.code).toBe("DN");
    expect(stateBySlug("nope")).toBeNull();
  });
});

describe("stateOfCity", () => {
  it("matches official names ignoring case and spacing", () => {
    expect(stateOfCity("  MUMBAI ")?.code).toBe("MH");
    expect(stateOfCity("navi  mumbai")?.code).toBe("MH");
  });
  it("matches common spellings", () => {
    expect(stateOfCity("Bangalore")?.code).toBe("KA");
    expect(stateOfCity("Gurgaon")?.code).toBe("HR");
    expect(stateOfCity("Calcutta")?.code).toBe("WB");
  });
  it("is null for unknown or empty cities", () => {
    expect(stateOfCity("Atlantis")).toBeNull();
    expect(stateOfCity("")).toBeNull();
    expect(stateOfCity(null)).toBeNull();
  });
});

describe("salonCountsByState", () => {
  it("counts by state and ignores unknown cities", () => {
    expect(salonCountsByState(["Pune", "Mumbai", "Bangalore", "Atlantis", null])).toEqual({ MH: 2, KA: 1 });
  });
});

describe("filterStates", () => {
  it("filters by name and by code", () => {
    expect(filterStates("pradesh").map((x) => x.code).sort()).toEqual(["AP", "AR", "HP", "MP", "UP"]);
    expect(filterStates("dl").map((x) => x.name)).toEqual(["Delhi"]);
    expect(filterStates("  ")).toHaveLength(36);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 36 }, (_, i) => i);
  it("returns a page and the page count", () => {
    expect(paginate(items, 1, 10)).toMatchObject({ page: 1, pages: 4 });
    expect(paginate(items, 4, 10).items).toHaveLength(6);
  });
  it("clamps out-of-range and invalid pages", () => {
    expect(paginate(items, 99, 10).page).toBe(4);
    expect(paginate(items, 0, 10).page).toBe(1);
    expect(paginate(items, Number.NaN, 10).page).toBe(1);
  });
  it("handles an empty list", () => {
    expect(paginate([], 1, 10)).toEqual({ items: [], page: 1, pages: 1 });
  });
});
