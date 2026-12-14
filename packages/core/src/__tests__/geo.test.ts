import { describe, expect, it } from "vitest";
import { distanceKm, formatDistance, parseCoordinates } from "../geo";

describe("geo", () => {
  it("computes realistic distances", () => {
    const delhi = { lat: 28.6139, lng: 77.209 };
    const mumbai = { lat: 19.076, lng: 72.8777 };
    expect(distanceKm(delhi, mumbai)).toBeGreaterThan(1100);
    expect(distanceKm(delhi, mumbai)).toBeLessThan(1200);
    expect(distanceKm(delhi, delhi)).toBe(0);
  });
  it("parses pasted coordinates and rejects bad input", () => {
    expect(parseCoordinates("28.6139, 77.2090")).toEqual({ lat: 28.6139, lng: 77.209 });
    expect(parseCoordinates("28.6139 77.2090")).toEqual({ lat: 28.6139, lng: 77.209 });
    expect(parseCoordinates("91, 10")).toBeNull();
    expect(parseCoordinates("hello")).toBeNull();
    expect(parseCoordinates("")).toBeNull();
  });
  it("formats distances", () => {
    expect(formatDistance(0.4)).toBe("Under 1 km");
    expect(formatDistance(2.43)).toBe("2.4 km");
    expect(formatDistance(14.6)).toBe("15 km");
  });
});
