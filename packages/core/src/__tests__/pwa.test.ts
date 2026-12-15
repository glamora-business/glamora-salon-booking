import { describe, expect, it } from "vitest";
import { installPromptDue, isIosSafari } from "../pwa";

const DAY = 24 * 60 * 60 * 1000;

describe("installPromptDue", () => {
  it("shows when never dismissed", () => expect(installPromptDue(null, 1_000_000)).toBe(true));
  it("stays quiet for 30 days after a dismissal", () => {
    const now = 100 * DAY;
    expect(installPromptDue(now - 5 * DAY, now)).toBe(false);
    expect(installPromptDue(now - 31 * DAY, now)).toBe(true);
  });
  it("ignores garbage values", () => expect(installPromptDue(Number.NaN, 5)).toBe(true));
});

describe("isIosSafari", () => {
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
  it("detects iPhone Safari", () => expect(isIosSafari(safari)).toBe(true));
  it("rejects Chrome on iOS", () => expect(isIosSafari(`${safari} CriOS/120`)).toBe(false));
  it("rejects Android Chrome", () => expect(isIosSafari("Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36")).toBe(false));
  it("detects iPadOS in desktop mode", () => {
    expect(isIosSafari("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15", 5)).toBe(true);
  });
});
