import { describe, expect, it } from "vitest";
import { toCsv } from "../csv";

describe("toCsv", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(toCsv(["a", "b"], [['x,"y"', "line1\nline2"]])).toBe('\uFEFFa,b\r\n"x,""y""","line1\nline2"\r\n');
  });
  it("neutralises spreadsheet formulas but keeps plain numbers", () => {
    const out = toCsv(["v"], [["=HYPERLINK(\"x\")"], ["+91 98765"], ["-5"], [-12.5], [null]]);
    expect(out).toContain("'=HYPERLINK");
    expect(out).toContain("'+91 98765");
    expect(out).toContain("\r\n-5\r\n");
    expect(out).toContain("\r\n-12.5\r\n");
  });
});
