// Pure time helpers for cap. 6.2 (per-product availability) and cap. 6.6 (open/pause).
// All comparisons use UTC components so behavior is deterministic and timezone-stable in tests.
export type HoursInterval = { open: string; close: string };
export type HoursJson = Record<string, HoursInterval[]>;

export function hhmm(now: Date): string {
  const h = String(now.getUTCHours()).padStart(2, '0');
  const m = String(now.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

// Half-open [from, to). null/null (or a single bound) means "always".
export function isWithinWindow(from: string | null, to: string | null, now: Date): boolean {
  if (!from || !to) return true;
  const cur = hhmm(now);
  return cur >= from && cur < to;
}

// ISO weekday 1..7 (Mon..Sun). getUTCDay() returns 0..6 (Sun..Sat).
function isoWeekday(now: Date): string {
  const dow = now.getUTCDay();
  return String(dow === 0 ? 7 : dow);
}

export function isOpenNow(hours: HoursJson, pausedUntilIso: string | null, now: Date): boolean {
  if (pausedUntilIso && new Date(pausedUntilIso).getTime() > now.getTime()) return false;
  const intervals = hours[isoWeekday(now)];
  if (!intervals || intervals.length === 0) return false;
  const cur = hhmm(now);
  return intervals.some((i) => cur >= i.open && cur < i.close);
}
