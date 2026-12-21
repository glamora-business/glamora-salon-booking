export const WIN_BACK_DAY_OPTIONS = [30, 45, 60, 90] as const;
export const DEFAULT_WIN_BACK_DAYS = 60;
export const OFFER_MAX_LENGTH = 140;

/** Accepts only the allowed windows; anything else falls back to the default. */
export function clampWinBackDays(value: unknown): number {
  const n = Number(value);
  return (WIN_BACK_DAY_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_WIN_BACK_DAYS;
}

/** Offer text typed by the salon: one line, trimmed and limited. Empty becomes null. */
export function cleanOffer(value: unknown): string | null {
  const text = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, OFFER_MAX_LENGTH);
  return text || null;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Month, day and year of an IST date string (YYYY-MM-DD) plus whether 29 February birthdays should also be matched today. */
export function birthdayLookup(todayIst: string): { month: number; day: number; year: number; feb29: boolean } {
  const [y, m, d] = todayIst.split("-").map(Number);
  return { month: m, day: d, year: y, feb29: m === 2 && d === 28 && !isLeapYear(y) };
}

/** A birthday must be a real past date and the person at most 110 years old. */
export function isValidBirthday(value: string, todayIst: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return false;
  const [ty] = todayIst.split("-").map(Number);
  return value <= todayIst && ty - y <= 110;
}
