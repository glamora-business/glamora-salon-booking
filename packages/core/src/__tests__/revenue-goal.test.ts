import { describe, expect, it } from "vitest";
import { goalProgress, parseGoalInput } from "../revenue-goal";

describe("goalProgress", () => {
  it("returns null without a goal", () => {
    expect(goalProgress(1000, 0, 5, 30)).toBeNull();
    expect(goalProgress(1000, NaN, 5, 30)).toBeNull();
  });
  it("projects linearly and labels the pace", () => {
    const p = goalProgress(30000, 100000, 10, 30)!;
    expect(p.projected).toBe(90000);
    expect(p.status).toBe("behind");
    expect(p.percent).toBe(30);
    expect(p.remaining).toBe(70000);
    expect(goalProgress(40000, 100000, 10, 30)!.status).toBe("on_track");
  });
  it("caps at 100 and reports reached", () => {
    const p = goalProgress(150000, 100000, 12, 30)!;
    expect(p.percent).toBe(100);
    expect(p.status).toBe("reached");
    expect(p.remaining).toBe(0);
  });
  it("clamps odd days and negative money", () => {
    expect(goalProgress(-5, 1000, 0, 30)!.collected).toBe(0);
    expect(goalProgress(100, 1000, 99, 30)!.projected).toBe(100);
  });
});

describe("parseGoalInput", () => {
  it("parses rupee amounts", () => {
    expect(parseGoalInput("₹1,50,000")).toBe(150000);
    expect(parseGoalInput("75000.4")).toBe(75000);
    expect(parseGoalInput("")).toBe(0);
  });
  it("rejects junk and huge numbers", () => {
    expect(parseGoalInput("abc")).toBeNull();
    expect(parseGoalInput("-5")).toBeNull();
    expect(parseGoalInput("999999999999")).toBeNull();
  });
});
