import { describe, expect, it } from "vitest";
import { buildGuidePrompt, cleanGuideReply, fillGuideText, findGuideTopics, GUIDE_TOPICS } from "../beauty-guide";

const top = (q: string) => findGuideTopics(q).topics[0]?.id;

describe("findGuideTopics", () => {
  it("matches English questions", () => {
    expect(top("oily skin routine")).toBe("oily-skin");
    expect(top("how do I cancel my booking?")).toBe("cancel");
    expect(top("forgot my password")).toBe("password");
    expect(top("pre bridal skin care")).toBe("bridal");
  });
  it("matches Hinglish and Hindi", () => {
    expect(top("mere baal jhad rahe hain")).toBe("hair-fall");
    expect(top("chikni skin ke liye")).toBe("oily-skin");
    expect(top("बाल झड़ते हैं")).toBe("hair-fall");
    expect(top("पासवर्ड भूल गया")).toBe("password");
  });
  it("handles spelling variants and typos", () => {
    expect(top("baal jhar rhe")).toBe("hair-fall");
    expect(top("dandruf")).toBe("dandruff");
    expect(top("cancle booking")).toBe("cancel");
  });
  it("covers more topics and refuses medical questions safely", () => {
    expect(top("hand pain")).toBe("medical");
    expect(top("haath me dard")).toBe("medical");
    expect(top("mere face par jalan ho rahi hai")).toBe("medical");
    expect(top("manicure tips")).toBe("hand-foot");
    expect(top("waxing kaise kare")).toBe("waxing");
    expect(top("hair colour kitne din")).toBe("hair-colour");
  });
  it("returns nothing for gibberish or empty input", () => {
    expect(findGuideTopics("").topics).toEqual([]);
    expect(findGuideTopics("qwxzv").topics).toEqual([]);
  });
  it("ranks the most specific topic first", () => {
    expect(top("reschedule my appointment")).toBe("reschedule");
  });
});

describe("content", () => {
  it("has unique ids and both languages everywhere", () => {
    const ids = GUIDE_TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of GUIDE_TOPICS) {
      expect(t.q.en && t.q.hi && t.a.en && t.a.hi).toBeTruthy();
    }
  });
  it("states the 2-hour cancellation rule the database enforces", () => {
    const c = GUIDE_TOPICS.find((t) => t.id === "cancel")!;
    expect(c.a.en).toContain("2 hours");
  });
  it("fills placeholders", () => {
    expect(fillGuideText("₹{price} {trial} {email}", { priceInr: 999, trialDays: 14, supportEmail: "a@b.c" })).toBe("₹999 14 a@b.c");
  });
});

describe("AI prompt helpers", () => {
  const vars = { priceInr: 999, trialDays: 14, supportEmail: "help@example.com" };
  it("grounds the prompt in the reviewed answers", () => {
    const p = buildGuidePrompt(vars);
    expect(p).toContain("2 hours");
    expect(p).toContain("₹999");
    expect(p).toContain("help@example.com");
    expect(p).not.toContain("{price}");
  });
  it("cleans markdown from replies", () => {
    expect(cleanGuideReply("**Hi**\n\n\n\n* one\n- two")).toBe("Hi\n\n• one\n• two");
  });
});
