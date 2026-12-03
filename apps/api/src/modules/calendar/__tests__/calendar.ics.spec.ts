import { describe, expect, it } from "vitest";

import {
  buildCalendarFeed,
  escapeIcsText,
  foldIcsLine,
  formatDateInTimeZone,
} from "../calendar.ics.js";

describe("calendar.ics", () => {
  it("escapes iCalendar text values", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });

  it("formats a due timestamp as a calendar day in the requested timezone", () => {
    expect(
      formatDateInTimeZone(
        new Date("2026-12-02T23:00:00.000Z"),
        "Europe/Copenhagen",
      ),
    ).toBe("2026-12-03");
  });

  it("builds an all-day event with an exclusive end date", () => {
    const ics = buildCalendarFeed({
      calendarName: "Simon's Kan tasks",
      timeZone: "Europe/Copenhagen",
      generatedAt: new Date("2026-12-03T10:20:30.000Z"),
      events: [
        {
          uid: "card-abc123@kan",
          title: "Task, one",
          description: "Assigned to: Simon\nWorkspace: LIFE",
          date: "2026-12-03",
        },
      ],
    });

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTAMP:20261203T102030Z\r\n");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261203\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20261204\r\n");
    expect(ics).toContain("SUMMARY:Task\\, one\r\n");
    expect(ics).toContain("DESCRIPTION:Assigned to: Simon\\nWorkspace: LIFE\r\n");
  });

  it("folds content lines at 75 octets", () => {
    const lines = foldIcsLine(`SUMMARY:${"x".repeat(100)}`);

    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(Buffer.byteLength(line, "utf8")).toBeLessThanOrEqual(75);
    }
  });
});
