import { describe, expect, it } from "vitest";
import { auditDetails, auditTitle } from "../audit";

describe("auditTitle", () => {
  it("names added and deleted records", () => {
    expect(auditTitle({ action: "insert", table_name: "services", changes: { name: "Facial" } })).toBe('Service "Facial" added');
    expect(auditTitle({ action: "delete", table_name: "clients", changes: { full_name: "Priya" } })).toBe('Client "Priya" deleted');
  });
  it("does not name updates", () => {
    expect(auditTitle({ action: "update", table_name: "appointments", changes: {} })).toBe("Appointment changed");
  });
  it("falls back to the table name", () => {
    expect(auditTitle({ action: "insert", table_name: "mystery", changes: null })).toBe("mystery added");
  });
});

describe("auditDetails", () => {
  it("lists changed fields and hides technical ones", () => {
    const d = auditDetails({ action: "update", table_name: "services", changes: { price: { from: 500, to: 600 }, business_id: { from: "a", to: "b" } } });
    expect(d).toEqual(["Price: 500 to 600"]);
  });
  it("formats empty and boolean values", () => {
    const d = auditDetails({ action: "update", table_name: "services", changes: { notes: { from: null, to: "x" }, is_active: { from: true, to: false } } });
    expect(d).toEqual(["Notes: empty to x", "Active: yes to no"]);
  });
  it("shortens long values", () => {
    const long = "a".repeat(60);
    expect(auditDetails({ action: "update", table_name: "x", changes: { notes: { from: "", to: long } } })[0]).toBe(`Notes: empty to ${"a".repeat(37)}...`);
  });
  it("has no details for inserts", () => {
    expect(auditDetails({ action: "insert", table_name: "services", changes: { name: "x" } })).toEqual([]);
  });
});
