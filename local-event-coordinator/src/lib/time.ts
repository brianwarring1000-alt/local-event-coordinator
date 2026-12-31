/**
 * Parses common 12-hour ("9:30 AM", "01:15 PM", "12:00 PM") and 24-hour ("09:30", "13:15")
 * time strings into minutes since midnight for accurate chronological sorting.
 * Unparseable or empty strings sort to the end (Infinity).
 */
export function parseTimeToMinutes(timeStr: string | null | undefined): number {
  if (!timeStr) return Number.POSITIVE_INFINITY;
  const cleaned = timeStr.trim().toUpperCase();
  if (!cleaned) return Number.POSITIVE_INFINITY;

  const match = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) return Number.POSITIVE_INFINITY;

  let hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3];

  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
    return Number.POSITIVE_INFINITY;
  }

  if (meridiem === "AM") {
    if (hours === 12) hours = 0;
  } else if (meridiem === "PM") {
    if (hours < 12) hours += 12;
  }

  if (hours < 0 || hours > 23) return Number.POSITIVE_INFINITY;
  return hours * 60 + minutes;
}

export function compareTimeStrings(
  a: string | null | undefined,
  b: string | null | undefined
): number {
  const minA = parseTimeToMinutes(a);
  const minB = parseTimeToMinutes(b);
  if (minA !== minB) return minA - minB;
  return (a || "").localeCompare(b || "");
}

export function sortByStartTime<T extends { start_time?: string | null }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => compareTimeStrings(a.start_time, b.start_time));
}

export function sortByArrivalStart<
  T extends { arrival_window_start?: string | null }
>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    compareTimeStrings(a.arrival_window_start, b.arrival_window_start)
  );
}
