import { describe, expect, it } from "vitest";
import { buildIcs, directionsUrl, googleCalendarUrl, whatsappShareUrl } from "../calendar";

const event = {
  uid: "abc-123",
  title: "Haircut, at Glam; Studio",
  startsAt: "2026-12-20T04:30:00.000Z",
  endsAt: "2026-12-20T05:15:00.000Z",
  location: "Civil Lines, Patna",
  description: "Booked on Glamora\nSee you soon",
};

describe("buildIcs", () => {
  const ics = buildIcs(event, new Date("2026-12-15T00:00:00Z"));
  it("produces a valid VEVENT with UTC times", () => {
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261220T043000Z");
    expect(ics).toContain("DTEND:20261220T051500Z");
    expect(ics).toContain("UID:abc-123@glamora");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("escapes commas, semicolons and newlines", () => {
    expect(ics).toContain("SUMMARY:Haircut\\, at Glam\; Studio");
    expect(ics).toContain("DESCRIPTION:Booked on Glamora\\nSee you soon");
  });
  it("folds long lines to 75 characters", () => {
    const long = buildIcs({ ...event, description: "x".repeat(200) });
    for (const line of long.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
  it("omits location when absent", () => {
    expect(buildIcs({ ...event, location: null })).not.toContain("LOCATION");
  });
});

describe("links", () => {
  it("builds a Google Calendar link", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.searchParams.get("dates")).toBe("20261220T043000Z/20261220T051500Z");
    expect(url.searchParams.get("text")).toBe(event.title);
  });
  it("prefers coordinates for directions, then address, else null", () => {
    expect(directionsUrl({ lat: 25.6, lng: 85.1, query: "x" })).toContain("destination=25.6%2C85.1");
    expect(directionsUrl({ query: "Civil Lines, Patna" })).toContain("Civil%20Lines");
    expect(directionsUrl({})).toBeNull();
  });
  it("builds a WhatsApp share link", () => {
    expect(whatsappShareUrl("hi there")).toBe("https://wa.me/?text=hi%20there");
  });
});
