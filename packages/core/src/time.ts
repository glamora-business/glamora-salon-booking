// All business times are Indian Standard Time (UTC+05:30, no DST).
export const TIMEZONE = "Asia/Kolkata";
const IST_OFFSET_MIN = 330;

/** "YYYY-MM-DD" of the given instant, in IST. */
export function istDateString(d: Date | string = new Date()): string {
  const ist = new Date(new Date(d).getTime() + IST_OFFSET_MIN * 60_000);
  return ist.toISOString().slice(0, 10);
}

/** Build an instant from an IST calendar date and "HH:MM". */
export function istToDate(date: string, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const [y, mo, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h, m) - IST_OFFSET_MIN * 60_000);
}

/** Minutes since IST midnight for an instant. */
export function istMinutesOfDay(d: Date | string): number {
  const ist = new Date(new Date(d).getTime() + IST_OFFSET_MIN * 60_000);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

/** "HH:MM" in IST for an instant (24h, for form inputs). */
export function istTimeString(d: Date | string): string {
  const min = istMinutesOfDay(d);
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 0 = Sunday, for an IST date string. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Weeks start on Monday. */
export function startOfWeek(date: string): string {
  const wd = weekdayOf(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}

export function formatTime(d: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TIMEZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
}

export function formatDate(
  d: Date | string,
  opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" },
): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TIMEZONE, ...opts }).format(new Date(d));
}

export function formatDateTime(d: Date | string): string {
  return `${formatDate(d, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${formatTime(d)}`;
}

/** Format an IST date string ("YYYY-MM-DD") without timezone drift. */
export function formatDay(
  date: string,
  opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" },
): string {
  return formatDate(istToDate(date, "12:00"), opts);
}

/** "10:00:00" -> "10:00 am" */
export function formatClock(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}
