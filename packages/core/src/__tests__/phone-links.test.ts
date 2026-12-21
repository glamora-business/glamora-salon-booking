import { describe, expect, it } from "vitest";
import { whatsappChatUrl, whatsappDigits } from "../phone-links";

describe("whatsappDigits", () => {
  it.each([
    ["9876543210", "919876543210"],
    ["98765 43210", "919876543210"],
    ["09876543210", "919876543210"],
    ["+91 98765-43210", "919876543210"],
    ["919876543210", "919876543210"],
    ["+44 7911 123456", "447911123456"],
  ])("normalises %s", (input, expected) => {
    expect(whatsappDigits(input)).toBe(expected);
  });
  it.each([[""], [null], [undefined], ["12345"], ["+123"], ["abc"]])("rejects %s", (input) => {
    expect(whatsappDigits(input as string | null | undefined)).toBeNull();
  });
});

describe("whatsappChatUrl", () => {
  it("encodes the message", () => {
    expect(whatsappChatUrl("9876543210", "Hi & hello")).toBe("https://wa.me/919876543210?text=Hi%20%26%20hello");
  });
  it("is null for an unusable number", () => {
    expect(whatsappChatUrl("12")).toBeNull();
  });
});
