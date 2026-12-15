import { describe, expect, it } from "vitest";
import { buildSetupChecklist } from "../setup-checklist";

const empty = { serviceCount: 0, staffCount: 0, hoursCount: 0, photoCount: 0 };

describe("buildSetupChecklist", () => {
  it("starts incomplete", () => {
    const c = buildSetupChecklist(empty);
    expect(c.done).toBe(0);
    expect(c.total).toBe(7);
    expect(c.complete).toBe(false);
  });
  it("needs every profile field", () => {
    const base = { ...empty, description: "x", cover_url: "u", phone: "1" };
    expect(buildSetupChecklist({ ...base, address: " " }).items[0].done).toBe(false);
    expect(buildSetupChecklist({ ...base, address: "Road 1" }).items[0].done).toBe(true);
  });
  it("needs three photos and a pinned location", () => {
    expect(buildSetupChecklist({ ...empty, photoCount: 2 }).items.find((i) => i.id === "photos")!.done).toBe(false);
    expect(buildSetupChecklist({ ...empty, photoCount: 3 }).items.find((i) => i.id === "photos")!.done).toBe(true);
    expect(buildSetupChecklist({ ...empty, latitude: 25.6, longitude: null }).items.find((i) => i.id === "location")!.done).toBe(false);
  });
  it("is complete when everything is done", () => {
    const c = buildSetupChecklist({ description: "d", cover_url: "c", phone: "p", address: "a", latitude: 1, longitude: 2, is_published: true, serviceCount: 1, staffCount: 1, hoursCount: 1, photoCount: 3 });
    expect(c.complete).toBe(true);
    expect(c.done).toBe(7);
  });
});
