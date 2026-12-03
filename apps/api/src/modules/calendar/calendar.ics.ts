const CRLF = "\r\n";

export interface CalendarFeedEvent {
  /** Stable event identifier, e.g. `card-abc123@kan`. */
  uid: string;
  title: string;
  description: string;
  /** Calendar day in `YYYY-MM-DD` form. */
  date: string;
  url?: string;
}

export interface CalendarFeedInput {
  calendarName: string;
  timeZone: string;
  events: CalendarFeedEvent[];
  generatedAt?: Date;
}

/** Escape a value for an iCalendar TEXT property (RFC 5545 §3.3.11). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Fold a content line at 75 octets, as required by RFC 5545 §3.1. The
 * returned entries are the physical lines; continuation lines still need the
 * single leading space that the serializer adds when joining.
 */
export function foldIcsLine(line: string): string[] {
  const lines: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const char of line) {
    const charBytes = Buffer.byteLength(char, "utf8");
    const limit = lines.length === 0 ? 75 : 74;

    if (currentBytes + charBytes > limit && current.length > 0) {
      lines.push(current);
      current = char;
      currentBytes = charBytes;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }

  if (current.length > 0) lines.push(current);
  return lines;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

/** The calendar day a due timestamp falls on in the given timezone. */
export function formatDateInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value;

  const year = value("year");
  const month = value("month");
  const day = value("day");

  if (!year || !month || !day) {
    throw new Error(`Unable to format date in timezone ${timeZone}`);
  }

  return `${year}-${month}-${day}`;
}

/** Add whole days to a `YYYY-MM-DD` date without timezone drift. */
export function addDaysToDate(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function formatIcsTimestamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

export function buildCalendarFeed(input: CalendarFeedInput): string {
  const generatedAt = input.generatedAt ?? new Date();
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kan//Kan Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(input.calendarName)}`,
    `X-WR-TIMEZONE:${input.timeZone}`,
    "X-PUBLISHED-TTL:PT1H",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  ];

  for (const event of input.events) {
    const start = event.date.replace(/-/g, "");
    const end = addDaysToDate(event.date, 1).replace(/-/g, "");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(event.uid)}`,
      `DTSTAMP:${formatIcsTimestamp(generatedAt)}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcsText(event.title)}`,
      `DESCRIPTION:${escapeIcsText(event.description)}`,
    );

    if (event.url) lines.push(`URL:${event.url}`);

    lines.push("STATUS:CONFIRMED", "TRANSP:TRANSPARENT", "END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return `${lines.flatMap(foldIcsLine).join(CRLF)}${CRLF}`;
}
