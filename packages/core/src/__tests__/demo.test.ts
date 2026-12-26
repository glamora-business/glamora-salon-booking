import { describe, expect, it } from "vitest";
import { buildDemoAppointments, DEMO_CLIENTS, DEMO_SERVICES, DEMO_STAFF } from "../demo";

const list = buildDemoAppointments("2026-12-21");

describe("buildDemoAppointments", () => {
  it("never double-books a staff member", () => {
    for (let s = 0; s < DEMO_STAFF.length; s++) {
      const mine = list.filter((a) => a.staffIndex === s && a.status !== "cancelled" && a.status !== "no_show").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
      for (let i = 1; i < mine.length; i++) expect(mine[i].starts_at >= mine[i - 1].ends_at).toBe(true);
    }
  });
  it("points only at sample staff, services and clients that exist", () => {
    for (const a of list) {
      expect(a.staffIndex).toBeLessThan(DEMO_STAFF.length);
      expect(a.clientIndex).toBeLessThan(DEMO_CLIENTS.length);
      expect(DEMO_SERVICES.some((s) => s.key === a.serviceKey)).toBe(true);
    }
  });
  it("marks only completed visits as paid, with a payment method", () => {
    for (const a of list) {
      expect(a.paid).toBe(a.status === "completed");
      expect(a.payment_method !== null).toBe(a.status === "completed");
    }
  });
  it("keeps every booking inside salon hours (IST)", () => {
    for (const a of list) {
      const h = Number(new Date(a.starts_at).toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }));
      expect(h).toBeGreaterThanOrEqual(10);
      expect(h).toBeLessThan(19);
    }
  });
  it("covers the past, today and the future and never uses online source", () => {
    const days = new Set(list.map((a) => new Date(a.starts_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })));
    expect(days.has("2026-12-21")).toBe(true);
    expect([...days].some((d) => d < "2026-12-21")).toBe(true);
    expect([...days].some((d) => d > "2026-12-21")).toBe(true);
    expect(list.every((a) => a.source !== ("online" as never))).toBe(true);
  });
  it("ends after it starts", () => {
    for (const a of list) expect(a.ends_at > a.starts_at).toBe(true);
  });
});
