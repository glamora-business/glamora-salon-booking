import { describe, expect, it } from "vitest";
import { mapClientRows, normalizePhone, parseCsv } from "../clients-import";

describe("parseCsv", () => {
  it("reads plain rows and ignores blank lines", () => {
    expect(parseCsv("a,b\n1,2\n\n3,4\n")).toEqual([["a", "b"], ["1", "2"], ["3", "4"]]);
  });
  it("handles quotes, commas inside quotes and escaped quotes", () => {
    expect(parseCsv('n,note\n"Roy, A","said ""hi"""\n')).toEqual([["n", "note"], ["Roy, A", 'said "hi"']]);
  });
  it("handles CRLF, a BOM and newlines inside quotes", () => {
    expect(parseCsv('\uFEFFa,b\r\n"x\ny",z\r\n')).toEqual([["a", "b"], ["x\ny", "z"]]);
  });
  it("detects semicolon files", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("normalizePhone", () => {
  it("accepts common Indian formats", () => {
    expect(normalizePhone("98765 43210")).toBe("9876543210");
    expect(normalizePhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizePhone("09876543210")).toBe("9876543210");
    expect(normalizePhone("919876543210")).toBe("9876543210");
  });
  it("rejects bad numbers", () => {
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("5876543210")).toBeNull();
    expect(normalizePhone("+44 7911 123456")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("mapClientRows", () => {
  const csv = (s: string) => parseCsv(s);
  it("maps common header names", () => {
    const r = mapClientRows(csv("Customer Name,Mobile Number,E-mail,Remarks\nPriya,98765 43210,P@X.com,vip"));
    expect(r.valid).toEqual([{ full_name: "Priya", phone: "9876543210", email: "p@x.com", notes: "vip" }]);
    expect(r.skipped).toEqual([]);
  });
  it("needs a header row with a name column", () => {
    expect(mapClientRows(csv("a,b\n1,2")).error).toMatch(/Name/);
    expect(mapClientRows(csv("Name")).error).toMatch(/header row/);
  });
  it("skips invalid rows with reasons and keeps the line number", () => {
    const r = mapClientRows(csv("Name,Mobile,Email\nX,98765 43210,\nBela,123,\n,98765 43211,\nCara,,not-an-email\nDan,,\nEve,98765 43212,eve@x.com"));
    expect(r.valid.map((c) => c.full_name)).toEqual(["Eve"]);
    expect(r.skipped).toEqual([
      { line: 2, reason: "Name is missing" },
      { line: 3, reason: "Mobile number is not a valid 10-digit number" },
      { line: 4, reason: "Name is missing" },
      { line: 5, reason: "Email is not valid" },
      { line: 6, reason: "Needs a mobile number or an email" },
    ]);
  });
  it("skips duplicates inside the file and against existing clients", () => {
    const r = mapClientRows(csv("Name,Mobile,Email\nAnu,98765 43210,\nAnu Again,+91 9876543210,\nBina,,b@x.com\nBina 2,,B@X.com\nCid,98000 00001,"), { phones: ["9800000001"], emails: [] });
    expect(r.valid.map((c) => c.full_name)).toEqual(["Anu", "Bina"]);
    expect(r.skipped.map((s) => s.reason)).toEqual(["Mobile number already exists", "Email already exists", "Mobile number already exists"]);
  });
  it("refuses very large files", () => {
    const rows = [["Name", "Mobile"], ...Array.from({ length: 2001 }, (_, i) => [`C${i}`, "9876543210"])];
    expect(mapClientRows(rows).error).toMatch(/at most 2000/);
  });
});
