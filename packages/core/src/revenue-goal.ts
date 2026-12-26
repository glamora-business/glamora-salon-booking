export interface GoalProgress {
  collected: number;
  goal: number;
  /** 0 to 100, capped. */
  percent: number;
  remaining: number;
  /** Month total if the pace so far continues. */
  projected: number;
  status: "reached" | "on_track" | "behind";
}

/**
 * Progress towards a monthly revenue goal. `dayOfMonth` is today's day number (1-based, counting today) and
 * `daysInMonth` the length of the month. Projection is linear: collected / dayOfMonth * daysInMonth.
 */
export function goalProgress(collected: number, goal: number, dayOfMonth: number, daysInMonth: number): GoalProgress | null {
  if (!Number.isFinite(goal) || goal <= 0) return null;
  const c = Math.max(0, Number.isFinite(collected) ? collected : 0);
  const day = Math.min(Math.max(1, Math.floor(dayOfMonth)), Math.max(1, daysInMonth));
  const projected = Math.round((c / day) * daysInMonth);
  const status = c >= goal ? "reached" : projected >= goal ? "on_track" : "behind";
  return { collected: c, goal, percent: Math.min(100, Math.floor((c / goal) * 100)), remaining: Math.max(0, goal - c), projected, status };
}

/** Parses a goal typed by an owner. Returns the rounded amount, 0 for empty (clear), or null when invalid. */
export function parseGoalInput(input: string | null | undefined): number | null {
  const raw = (input ?? "").replace(/[₹,\s]/g, "");
  if (!raw) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const n = Math.round(Number(raw));
  return n <= 100000000 ? n : null;
}
